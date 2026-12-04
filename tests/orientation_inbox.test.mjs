import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

const inbox = loadTs('src/lib/orientation-inbox.ts');
const cita = (id, date, time, status, patientName = 'Paciente ' + id) =>
  ({ id, date, time, status, patientName, email: id + '@example.invalid', phone: '+56900000000', comfortProfile: {} });

test('Hora de Chile y término de la sesión de 15 minutos', () => {
  // 03-12-2026 01:20 UTC = 02-12-2026 22:20 en Chile (UTC-3 en verano).
  assert.equal(inbox.chileNow(new Date('2026-12-03T01:20:00Z')), '2026-12-02 22:20');
  assert.equal(inbox.appointmentEnd('2026-12-02', '19:45'), '2026-12-02 20:00');
  assert.equal(inbox.appointmentEnd('2026-12-31', '23:45'), '2027-01-01 00:00');
});

test('La bandeja separa pendientes de cerrar, próximas e historial', () => {
  const now = '2026-12-03 19:20';
  const result = inbox.splitInbox([
    cita('pasada', '2026-10-26', '19:15', 'Programada'),
    cita('en-curso', '2026-12-03', '19:15', 'Programada'),
    cita('terminada', '2026-12-03', '19:00', 'Programada'),
    cita('futura-2', '2026-12-10', '19:00', 'Programada'),
    cita('futura-1', '2026-12-04', '19:30', 'Programada'),
    cita('realizada-vieja', '2026-10-24', '19:00', 'Realizada'),
    cita('realizada-nueva', '2026-11-06', '19:15', 'Realizada'),
    cita('cancelada', '2026-11-20', '19:00', 'Cancelada'),
    cita('no-asistio', '2026-11-10', '19:00', 'No asistió'),
  ], now);
  // Programadas cuya hora ya terminó: primero la más antigua.
  assert.deepEqual([...result.pendingClose.map((a) => a.id)], ['pasada', 'terminada']);
  // Programadas que aún no terminan: primero la más cercana.
  assert.deepEqual([...result.upcoming.map((a) => a.id)], ['en-curso', 'futura-1', 'futura-2']);
  // Cerradas: de la más reciente a la más antigua.
  assert.deepEqual([...result.history.map((a) => a.id)], ['cancelada', 'no-asistio', 'realizada-nueva', 'realizada-vieja']);
});

test('Una cita recién cerrada sigue a la vista hasta cambiar de pestaña', () => {
  const citas = [cita('leo', '2026-11-06', '19:15', 'Realizada')];
  assert.equal(inbox.splitInbox(citas, '2026-12-03 22:00', ['leo']).pendingClose.length, 1);
  assert.equal(inbox.splitInbox(citas, '2026-12-03 22:00', ['leo']).history.length, 0);
  assert.equal(inbox.splitInbox(citas, '2026-12-03 22:00').history.length, 1);
});

test('El historial se agrupa por mes y la búsqueda ignora tildes y mayúsculas', () => {
  const groups = inbox.groupByMonth([
    cita('a', '2026-11-20', '19:00', 'Cancelada'),
    cita('b', '2026-11-06', '19:15', 'Realizada'),
    cita('c', '2026-10-24', '19:00', 'Realizada'),
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(groups.map((g) => [g.key, g.items.length]))), [['2026-11', 2], ['2026-10', 1]]);
  assert.match(groups[0].label, /^Noviembre de 2026$/);
  const ines = cita('x', '2026-11-06', '19:15', 'Realizada', 'Inés Ñúñez');
  assert.equal(inbox.matchesAppointment(ines, 'ines nunez'), true);
  assert.equal(inbox.matchesAppointment(ines, 'INÉS'), true);
  assert.equal(inbox.matchesAppointment(ines, 'leonardo'), false);
});

function panel(overrides) {
  const values = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = typeof initial === 'function' ? initial() : initial;
      return [values[index], (next) => { values[index] = typeof next === 'function' ? next(values[index]) : next; }];
    },
    useRef(initial) { const index = cursor++; return values[index] ??= { current: initial }; },
    useMemo: (fn) => fn(), useCallback: (fn) => fn, useEffect() {},
  };
  const confirms = [];
  const context = {
    doctorUser: { id: 'fixture', nombre: 'Fixture', email: 'fixture@example.invalid' },
    isDoctorLoggedIn: true, appointments: [], questionnaires: [], availableSlots: [], blockedDates: [],
    doctorBlogPosts: [], blogPosts: [], supabaseStatus: { connected: true },
    ...overrides,
  };
  const Page = loadTs('src/app/admin/page.tsx', {
    react, '@/lib/doctor-offline': { readDoctorOffline: () => ({}) },
    '@/components/GuideLibrary': { GuideLibrary: () => null },
    '@/context/CadoContext': { useCado: () => context },
  }, {}, { window: { confirm: (text) => { confirms.push(text); return true; }, alert() {} } }).default;
  const render = () => { cursor = 0; const element = Page(); return element.type(element.props); };
  return { render, confirms };
}
const nodes = (element) => {
  if (!element || typeof element !== 'object') return [];
  if (Array.isArray(element)) return element.flatMap(nodes);
  return [element, ...nodes(element.props?.children)];
};
const label = (element) => {
  if (typeof element === 'string' || typeof element === 'number') return String(element);
  if (!element || typeof element !== 'object') return '';
  if (Array.isArray(element)) return element.map(label).join('');
  return label(element.props?.children);
};
const button = (tree, pattern) => nodes(tree).find((n) => n.type === 'button' && pattern.test(label(n)));
const codes = (tree) => nodes(tree).filter((n) => n.type === 'article').map((n) => n.key);

test('Panel: Por atender muestra solo Programadas y el historial se pagina de a 10', () => {
  const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const realizadas = Array.from({ length: 12 }, (_, i) =>
    cita('r' + i, `2026-0${1 + (i % 9)}-1${i % 9}`, '19:00', 'Realizada'));
  const changes = [];
  const { render, confirms } = panel({
    appointments: [
      cita('leo', '2020-11-06', '19:15', 'Programada', 'Leonardo Catricura'),
      cita('futura', future, '19:00', 'Programada'),
      ...realizadas,
    ],
    updateAppointmentStatus: (id, status) => changes.push([id, status]),
  });
  button(render(), /^Orientaciones/).props.onClick();
  let tree = render();
  assert.deepEqual(codes(tree), ['leo', 'futura']);
  assert.match(label(tree), /Pendientes de cerrar \(1\)/);
  assert.match(label(tree), /Historial \(12\)/);

  // Marcar Realizada: abre el diálogo propio de confirmación, guarda al confirmar y deja la cita a la vista.
  const select = nodes(tree).find((n) => n.type === 'select' && n.props.value === 'Programada');
  select.props.onChange({ target: { value: 'Realizada' } });
  assert.equal(confirms.length, 0, 'no usa window.confirm nativo del navegador');
  assert.deepEqual(changes, [], 'espera confirmación antes de guardar');
  const dialogNode = nodes(render()).find((n) => typeof n.type === 'function' && n.props?.dialog?.onConfirm);
  assert.ok(dialogNode, 'abre el modal de confirmación propio de CADO');
  dialogNode.props.dialog.onConfirm();
  dialogNode.props.onClose();
  assert.deepEqual(changes, [['leo', 'Realizada']]);

  button(render(), /^Historial/).props.onClick();
  tree = render();
  assert.equal(codes(tree).length, 10);
  assert.match(label(tree), /Mostrando 10 de 12/);
  button(tree, /Mostrar 2 más/).props.onClick();
  assert.equal(codes(render()).length, 12);
});
