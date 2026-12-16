import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server.js';
import { loadTs, database } from './helpers/load-ts.mjs';

// RF-04: el doctor crea y edita guías desde el panel; quedan sin publicar hasta su revisión.
const input = loadTs('src/lib/guide-input.ts');
const plain = (value) => JSON.parse(JSON.stringify(value));
const valid = {
  titulo: '  Cuidados después de una   limpieza dental ',
  categoria: 'Prevención',
  descripcion: 'Qué hacer las primeras horas después de una limpieza profesional.',
  contenido: [{ heading: '1. Primeras horas', points: ['Evitar alimentos muy calientes.', '', '  Cepillar con cepillo suave. '] }],
};

test('La guía se limpia y valida antes de guardarse', () => {
  const guide = plain(input.parseGuideInput(valid));
  assert.equal(guide.titulo, 'Cuidados después de una limpieza dental');
  assert.deepEqual(guide.contenido, [{ heading: '1. Primeras horas', points: ['Evitar alimentos muy calientes.', 'Cepillar con cepillo suave.'] }]);
  const fails = (patch, pattern) => assert.throws(() => input.parseGuideInput({ ...valid, ...patch }), pattern);
  fails({ titulo: 'Hola' }, /Título: escribe al menos 5/);
  fails({ descripcion: 'Muy corta' }, /Descripción/);
  fails({ contenido: [] }, /al menos una sección/);
  fails({ contenido: 'texto' }, /al menos una sección/);
  fails({ contenido: [{ heading: 'Sección', points: ['', ' '] }] }, /Sección 1: agrega al menos un punto/);
  fails({ contenido: [{ heading: 'Sección', points: Array.from({ length: 11 }, (_, i) => 'Punto ' + i) }] }, /máximo 10 puntos/);
  fails({ contenido: Array.from({ length: 9 }, () => valid.contenido[0]) }, /Máximo 8 secciones/);
});

test('El identificador de la guía sale del título, sin tildes y sin repetirse', () => {
  assert.equal(input.guideSlugFromTitle('Cuidados después de una limpieza'), 'guia-cuidados-despues-de-una-limpieza');
  assert.equal(input.guideSlugFromTitle('Guía de alivio: ¡Ñandú!'), 'guia-de-alivio-nandu');
  assert.equal(input.uniqueGuideSlug('guia-x', []), 'guia-x');
  assert.equal(input.uniqueGuideSlug('guia-x', ['guia-x', 'guia-x-2']), 'guia-x-3');
});

test('El formulario convierte cada línea en una indicación', () => {
  const { pointsFromText } = loadTs('src/components/GuideEditor.tsx', { './Modal': { Modal: () => null } });
  assert.deepEqual(plain(pointsFromText('- Primera\n\n• Segunda\r\n  Tercera  ')), ['Primera', 'Segunda', 'Tercera']);
});

function api(resolve) {
  const db = database(resolve);
  const route = loadTs('src/app/api/recursos/route.ts', {
    '@/lib/server-db': { getServerDatabase: () => db }, './server-db': { getServerDatabase: () => db },
    '@/lib/doctor-auth': { ...loadTs('src/lib/doctor-auth.ts'), requireDoctor: async () => ({ doctor: { id: 'doctor-1' } }) },
  });
  return { db, route };
}
const send = (method, body) => new NextRequest('https://cado.example/api/recursos', { method, body: JSON.stringify(body) });

test('Crear guía: queda como borrador sin publicar, con identificador único y auditoría', async () => {
  const { db, route } = api(({ table, operation, payload }) => {
    if (table === 'guias_clinicas' && operation === 'select') return { data: [{ slug: 'guia-cuidados-despues-de-una-limpieza-dental' }], error: null };
    if (table === 'guias_clinicas' && operation === 'insert') return { data: { id: 'nueva', slug: payload.slug }, error: null };
    return { data: null, error: null };
  });
  const response = await route.POST(send('POST', valid));
  assert.equal(response.status, 201);
  const insert = db.calls.find((c) => c.table === 'guias_clinicas' && c.operation === 'insert');
  assert.equal(insert.payload.slug, 'guia-cuidados-despues-de-una-limpieza-dental-2');
  assert.equal(insert.payload.activo, false);
  assert.equal(insert.payload.revisado_en, undefined);
  assert.equal(insert.payload.url_descarga, '/api/recursos/download?id=guia-cuidados-despues-de-una-limpieza-dental-2');
  assert.ok(db.calls.some((c) => c.table === 'logs_auditoria' && c.payload.accion === 'GUIA_CREADA'));
});

test('Crear guía con datos inválidos responde 400 y no guarda nada', async () => {
  const { db, route } = api(() => ({ data: [], error: null }));
  const response = await route.POST(send('POST', { ...valid, titulo: '' }));
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /Título/);
  assert.equal(db.calls.length, 0);
});

test('Editar una guía la retira hasta que se vuelva a revisar', async () => {
  const { db, route } = api(({ table, operation }) =>
    table === 'guias_clinicas' && operation === 'update' ? { data: { id: 'g1', slug: 'guia-x' }, error: null } : { data: null, error: null });
  assert.equal((await route.PUT(send('PUT', { ...valid, id: 'g1' }))).status, 200);
  const update = db.calls.find((c) => c.operation === 'update');
  assert.equal(update.payload.activo, false);
  assert.equal(update.payload.revisado_en, null);
  assert.ok(update.filters.some((f) => f[0] === 'eq' && f[1] === 'id' && f[2] === 'g1'));
  assert.ok(db.calls.some((c) => c.table === 'logs_auditoria' && c.payload.accion === 'GUIA_EDITADA'));
  const missing = api(() => ({ data: null, error: null }));
  assert.equal((await missing.route.PUT(send('PUT', { ...valid, id: 'no-existe' }))).status, 404);
});

test('Crear o editar guías exige sesión de doctor', async () => {
  const db = database(() => { throw Error('No debe consultar la base sin sesión'); });
  const route = loadTs('src/app/api/recursos/route.ts', { '@/lib/server-db': { getServerDatabase: () => db }, './server-db': { getServerDatabase: () => db } });
  assert.equal((await route.POST(send('POST', valid))).status, 401);
  assert.equal((await route.PUT(send('PUT', { ...valid, id: 'g1' }))).status, 401);
});

test('Modal ignora soltar selección fuera del cuadro y closeOnBackdrop=false protege editores de texto', () => {
  const { Modal } = loadTs('src/components/Modal.tsx', {
    react: {
      useRef: (initial) => ({ current: initial }),
      useEffect() {},
    },
  });
  let closed = 0;
  const dialog = Modal({ labelledBy: 't', onClose: () => { closed++; }, children: 'contenido' });
  const backdrop = dialog.props.children;
  const fakeBackdrop = {};
  const fakeTextarea = {};

  // Arrastrar texto desde dentro hacia afuera (mousedown en textarea, click en backdrop): NO debe cerrar.
  backdrop.props.onMouseDown({ target: fakeTextarea, currentTarget: fakeBackdrop });
  backdrop.props.onClick({ target: fakeBackdrop, currentTarget: fakeBackdrop });
  assert.equal(closed, 0, 'soltar el clic afuera al seleccionar texto nunca debe cerrar el modal');

  // Clic genuino en el backdrop cuando closeOnBackdrop=true sí cierra.
  backdrop.props.onMouseDown({ target: fakeBackdrop, currentTarget: fakeBackdrop });
  backdrop.props.onClick({ target: fakeBackdrop, currentTarget: fakeBackdrop });
  assert.equal(closed, 1);

  // Con closeOnBackdrop=false (usado en GuideEditor y edición de testimonios), ni siquiera un clic directo cierra.
  const lockedDialog = Modal({ labelledBy: 't', onClose: () => { closed++; }, closeOnBackdrop: false, children: 'editor' });
  const lockedBackdrop = lockedDialog.props.children;
  lockedBackdrop.props.onMouseDown({ target: fakeBackdrop, currentTarget: fakeBackdrop });
  lockedBackdrop.props.onClick({ target: fakeBackdrop, currentTarget: fakeBackdrop });
  assert.equal(closed, 1, 'closeOnBackdrop=false impide cierres accidentales al hacer clic afuera');
});

test('GuideEditor bloquea el cierre por clic fuera del modal para no perder texto editado', () => {
  let receivedModalProps = null;
  const values = []; let cursor = 0;
  const react = {
    useState(initial) {
      const idx = cursor++;
      if (!(idx in values)) values[idx] = typeof initial === 'function' ? initial() : initial;
      return [values[idx], (next) => { values[idx] = typeof next === 'function' ? next(values[idx]) : next; }];
    },
    useRef(initial) { const idx = cursor++; return values[idx] ??= { current: initial }; },
    useCallback: (fn) => fn,
    useEffect() {},
  };
  const { GuideEditor } = loadTs('src/components/GuideEditor.tsx', {
    react,
    './Modal': { Modal: (props) => { receivedModalProps = props; return null; } },
  });
  const element = GuideEditor({ guide: null, categories: [], onClose() {}, onSaved() {} });
  element.type(element.props);
  assert.equal(receivedModalProps.closeOnBackdrop, false);
});
