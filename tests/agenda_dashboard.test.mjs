import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

function dashboard(save, overrides = {}) {
  const values = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = typeof initial === 'function' ? initial() : initial;
      return [values[index], next => { values[index] = typeof next === 'function' ? next(values[index]) : next; }];
    },
    useRef(initial) { const index = cursor++; return values[index] ??= { current: initial }; },
    useMemo: fn => fn(), useCallback: fn => fn, useEffect() {},
  };
  const context = {
    doctorUser: { id: 'fixture', nombre: 'Fixture', email: 'fixture@example.invalid' },
    isDoctorLoggedIn: true, appointments: [], questionnaires: [], availableSlots: [], blockedDates: [],
    doctorBlogPosts: [], blogPosts: [], supabaseStatus: { connected: true }, toggleSlotAvailability: save,
    ...overrides,
  };
  const Page = loadTs('src/app/admin/page.tsx', {
    react, '@/lib/doctor-offline': { readDoctorOffline: () => ({}) },
    '@/components/GuideLibrary': { GuideLibrary: () => null },
    '@/context/CadoContext': { useCado: () => context },
  }, {}, { window: { confirm: () => true, alert() {} } }).default;
  return () => { cursor = 0; const element = Page(); return element.type(element.props); };
}
function nodes(element) {
  if (!element || typeof element !== 'object') return [];
  if (Array.isArray(element)) return element.flatMap(nodes);
  return [element, ...nodes(element.props?.children)];
}
function label(element) {
  if (typeof element === 'string' || typeof element === 'number') return String(element);
  if (!element || typeof element !== 'object') return '';
  if (Array.isArray(element)) return element.map(label).join('');
  return label(element.props?.children);
}

test('Agenda dashboard waits for persistence, disables controls and prevents duplicate batch submissions', async () => {
  let release, calls = 0;
  const render = dashboard(async () => {
    calls++;
    if (calls === 1) return new Promise(resolve => { release = resolve; });
    return false;
  });
  let tree = render();
  const navigation = nodes(tree).find(node => node.type === 'button' && /Disponibilidad|Agenda/.test(label(node)));
  assert.ok(navigation);
  navigation.props.onClick();
  tree = render();
  const generate = nodes(tree).find(node => node.type === 'button' && /Generar semana estándar/.test(label(node)));
  assert.ok(generate);
  const pending = generate.props.onClick();
  assert.equal(calls, 1);
  await generate.props.onClick();
  assert.equal(calls, 1);
  tree = render();
  assert.equal(nodes(tree).find(node => node.type === 'fieldset').props.disabled, true);
  assert.match(label(tree), /Guardando cambios de agenda/);
  assert.doesNotMatch(label(tree), /Se guardaron 1 cambios/);
  release(true);
  await pending;
  tree = render();
  assert.equal(nodes(tree).find(node => node.type === 'fieldset').props.disabled, false);
  assert.match(label(tree), /Se guardaron 1 cambios/);
  assert.match(label(tree), /No se pudieron guardar/);
});

test('Habilitar never removes an existing block or offers a blocked date or active booking', async () => {
  const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  for (const [overrides, message] of [
    [{ availableSlots: [`${date}|19:00`] }, /ya está habilitado/],
    [{ blockedDates: [date] }, /fecha está bloqueada/],
    [{ appointments: [{ id: 'booked', date, time: '19:00', status: 'Programada', comfortProfile: {} }] }, /tiene una reserva/],
  ]) {
    let calls = 0;
    const render = dashboard(async () => { calls++; return true; }, overrides);
    nodes(render()).find(node => node.type === 'button' && label(node) === 'Disponibilidad').props.onClick();
    let tree = render();
    const dateInput = nodes(tree).find(node => node.type === 'input' && node.props.type === 'date' && !node.props['aria-label']);
    dateInput.props.onChange({ target: { value: date } });
    tree = render();
    await nodes(tree).find(node => node.type === 'button' && label(node) === 'Habilitar').props.onClick();
    assert.equal(calls, 0);
    assert.match(label(render()), message);
  }
});

test('Quitar un bloque lo muestra difuminado y con "Quitando bloque…" hasta que el servidor confirma', async () => {
  const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  let release;
  const saved = [];
  const render = dashboard(async (slot) => {
    saved.push(slot);
    return new Promise(resolve => { release = resolve; });
  }, { availableSlots: [`${date}|19:00`, `${date}|19:15`] });
  nodes(render()).find(node => node.type === 'button' && label(node) === 'Disponibilidad').props.onClick();
  let tree = render();
  const quitar = nodes(tree).filter(node => node.type === 'button' && /Quitar este bloque/.test(label(node)));
  assert.equal(quitar.length, 2);
  const pending = quitar[0].props.onClick();
  assert.deepEqual(saved, [`${date}|19:00`]);

  tree = render();
  const busyCards = nodes(tree).filter(node => node.type === 'div' && node.props['aria-busy'] === true);
  assert.equal(busyCards.length, 1, 'solo el bloque que se quita queda marcado como ocupado');
  assert.match(label(busyCards[0]), /19:00/);
  assert.match(label(busyCards[0]), /Quitando bloque…/);
  assert.ok(nodes(busyCards[0]).some(node => /blur/.test(node.props?.className || '')), 'el contenido se difumina');
  assert.equal(nodes(tree).filter(node => node.type === 'button' && /Quitar este bloque/.test(label(node))).length, 1);
  assert.match(label(tree), /Quitando…/, 'el botón "Quitar libres" del día también avisa');

  release(true);
  await pending;
  tree = render();
  assert.equal(nodes(tree).filter(node => node.props?.['aria-busy'] === true).length, 0);
  assert.doesNotMatch(label(tree), /Quitando/);
});

test('Agregar hora manual acepta cualquier hora válida y avisa junto al botón si no se puede', async () => {
  const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  let release;
  const saved = [];
  const render = dashboard(async (slot) => {
    saved.push(slot);
    return new Promise(resolve => { release = resolve; });
  }, { availableSlots: [`${date}|19:00`] });
  nodes(render()).find(node => node.type === 'button' && label(node) === 'Disponibilidad').props.onClick();
  const input = () => nodes(render()).find(node => node.type === 'input' && node.props.id === `hora-manual-${date}`);
  const agregar = () => nodes(render()).find(node => node.type === 'button' && label(node) === 'Agregar');
  assert.ok(input(), 'cada día tiene un campo de hora libre');
  assert.equal(input().props.step, 300);

  for (const [time, message] of [
    ['19:07', /pasos de 5 minutos/],
    ['19:10', /Se cruza con el bloque de las 19:00/],
    ['19:00', /ya está habilitado/],
  ]) {
    input().props.onChange({ target: { value: time } });
    await agregar().props.onClick();
    assert.equal(saved.length, 0, `no se guarda ${time}`);
    const alert = nodes(render()).find(node => node.props?.role === 'alert');
    assert.ok(alert, `muestra el aviso junto al botón para ${time}`);
    assert.match(label(alert), message);
  }

  input().props.onChange({ target: { value: '10:05' } });
  assert.equal(nodes(render()).some(node => node.props?.role === 'alert'), false, 'escribir otra hora borra el aviso');
  const pending = agregar().props.onClick();
  assert.deepEqual(saved, [`${date}|10:05`], 'una hora de la mañana fuera de la grilla estándar se guarda');
  assert.match(label(render()), /Agregando…/);
  release(true);
  await pending;
  assert.doesNotMatch(label(render()), /Agregando…/);
  assert.equal(input().props.value, '', 'el campo se limpia al guardar');
});

test('El tablero ordena los bloques por hora y permite ver las reservadas primero', () => {
  const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const render = dashboard(async () => true, {
    availableSlots: [`${date}|19:30`, `${date}|19:15`],
    appointments: [
      { id: 'b', date, time: '19:45', status: 'Programada', patientName: 'Paciente B', comfortProfile: {} },
      { id: 'a', date, time: '19:00', status: 'Programada', patientName: 'Paciente A', comfortProfile: {} },
    ],
  });
  nodes(render()).find(node => node.type === 'button' && label(node) === 'Disponibilidad').props.onClick();
  const order = () => {
    const grid = nodes(render()).find(node => node.type === 'div' && /lg:grid-cols-4/.test(node.props?.className || ''));
    return [...label(grid).matchAll(/(\d{2}:\d{2}) hrs/g)].map(match => match[1]);
  };
  const button = text => nodes(render()).find(node => node.type === 'button' && label(node) === text);

  assert.deepEqual(order(), ['19:00', '19:15', '19:30', '19:45'], 'por defecto, ordenados por hora');
  assert.equal(button('Por hora').props['aria-pressed'], true);

  button('Reservadas primero').props.onClick();
  assert.deepEqual(order(), ['19:00', '19:45', '19:15', '19:30'], 'citas primero y luego bloques libres, cada grupo por hora');
  assert.equal(button('Reservadas primero').props['aria-pressed'], true);

  button('Por hora').props.onClick();
  assert.deepEqual(order(), ['19:00', '19:15', '19:30', '19:45']);
});

test('Generar semana estándar muestra "Creando bloques…" y nunca "Quitando bloque…"', async () => {
  const slots = [];
  let releaseFirst;
  let calls = 0;
  const render = dashboard(async (slot) => {
    calls++;
    slots.push(slot);
    if (calls === 1) return new Promise(resolve => { releaseFirst = resolve; });
    return true;
  }, { availableSlots: slots });
  nodes(render()).find(node => node.type === 'button' && label(node) === 'Disponibilidad').props.onClick();
  let tree = render();
  const generate = nodes(tree).find(node => node.type === 'button' && /Generar semana estándar/.test(label(node)));
  assert.ok(generate);
  const pending = generate.props.onClick();
  assert.equal(calls, 1);
  tree = render();
  assert.match(label(tree), /Creando bloques…/);
  assert.doesNotMatch(label(tree), /Quitando bloque/);
  assert.doesNotMatch(label(tree), /Quitando…/);
  releaseFirst(true);
  await pending;
  tree = render();
  assert.doesNotMatch(label(tree), /Creando bloques…/);
  assert.doesNotMatch(label(tree), /Quitando/);
});
