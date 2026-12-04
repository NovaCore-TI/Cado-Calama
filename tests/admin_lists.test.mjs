import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

// Listas largas del panel: se muestran de a poco, con búsqueda, y las derivaciones de la más nueva a la más antigua.
function hooks() {
  const values = []; let cursor = 0;
  return {
    reset: () => { cursor = 0; },
    react: {
      useState(initial) { const i = cursor++; if (!(i in values)) values[i] = typeof initial === 'function' ? initial() : initial; return [values[i], (next) => { values[i] = typeof next === 'function' ? next(values[i]) : next; }]; },
      useRef(initial) { const i = cursor++; return values[i] ??= { current: initial }; },
      useMemo: (fn) => fn(), useCallback: (fn) => fn, useEffect() {},
    },
  };
}
const nodes = (el) => (!el || typeof el !== 'object') ? [] : Array.isArray(el) ? el.flatMap(nodes) : [el, ...nodes(el.props?.children)];
const plain = (v) => JSON.parse(JSON.stringify(v));

test('La lista paginada muestra de a 10, agrega 10 más y vuelve al inicio al cambiar la búsqueda', () => {
  const store = hooks();
  const { usePagedList } = loadTs('src/hooks/usePagedList.ts', { react: store.react });
  const items = Array.from({ length: 25 }, (_, i) => i);
  const run = () => { store.reset(); return usePagedList(items, 10); };
  let pager = run();
  assert.equal(pager.visible.length, 10); assert.equal(pager.remaining, 15);
  pager.showMore(); pager = run();
  assert.equal(pager.visible.length, 20); assert.equal(pager.remaining, 5);
  pager.reset(); assert.equal(run().visible.length, 10);
});

const cita = (id, date, derivedAt) => ({ id, patientName: 'Paciente ' + id, date, time: '19:00', phone: '+56900000000', email: id + '@example.invalid',
  status: 'Realizada', derivationStatus: 'Derivada a Dentalink', ...(derivedAt ? { dentalinkAudit: { derivedAt } } : {}) });

test('Las derivaciones se ordenan de la más reciente a la más antigua', () => {
  const { sortDerivationsNewestFirst } = loadTs('src/components/admin/DerivacionesSection.tsx', { '@/components/DentalinkLink': { DentalinkLink: () => null } });
  const sorted = sortDerivationsNewestFirst([
    cita('vieja', '2026-10-24', '2026-10-25T12:00:00Z'),
    cita('nueva', '2026-11-06', '2026-12-03T22:00:00Z'),
    cita('sin-fecha', '2026-11-20'), // sin fecha de derivación: se usa la fecha de la sesión
  ]);
  assert.deepEqual(plain(sorted.map((a) => a.id)), ['nueva', 'sin-fecha', 'vieja']);
});

test('Con muchas derivaciones, el panel muestra 10 y permite ver más', () => {
  const store = hooks();
  const { DerivacionesSection } = loadTs('src/components/admin/DerivacionesSection.tsx', { react: store.react, '@/components/DentalinkLink': { DentalinkLink: () => null } });
  const derived = Array.from({ length: 12 }, (_, i) => cita('c' + String(i).padStart(2, '0'), '2026-11-01', `2026-11-${String(10 + i).padStart(2, '0')}T12:00:00Z`));
  const render = () => { store.reset(); return DerivacionesSection({ derived, clinicalUnavailable: false }); };
  let cards = nodes(render()).filter((n) => typeof n.key === 'string' && n.key.startsWith('c'));
  assert.equal(cards.length, 10);
  assert.equal(cards[0].key, 'c11'); // la más reciente primero
  const footer = nodes(render()).find((n) => n.props?.noun === 'derivaciones');
  assert.equal(footer.props.remaining, 2);
  footer.props.onMore();
  cards = nodes(render()).filter((n) => typeof n.key === 'string' && n.key.startsWith('c'));
  assert.equal(cards.length, 12);
});

test('Las guías se muestran de a 6 con buscador cuando hay muchas', () => {
  const store = hooks();
  const { GuideLibrary } = loadTs('src/components/GuideLibrary.tsx', {
    react: store.react, './Modal': { Modal: () => null }, './PdfPreview': { PdfPreview: () => null }, './GuideEditor': { GuideEditor: () => null },
    '@/hooks/useLiveUpdates': { useLiveUpdates() {} },
  });
  const guides = Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, slug: 'guia-' + i, titulo: i === 7 ? 'Cuidados después de una limpieza' : 'Guía ' + i,
    categoria: 'Prevención', descripcion: 'Descripción', contenido: [], activo: true, revisado_en: '2026-12-01', pages: 1, bytes: 1000, fileName: 'g.pdf' }));
  const render = () => { store.reset(); return GuideLibrary({ admin: true, initialGuides: guides }); };
  const cards = () => nodes(render()).filter((n) => n.type === 'article');
  assert.equal(cards().length, 6);
  const search = nodes(render()).find((n) => n.props?.label === 'Buscar guías');
  search.props.onChange('limpieza');
  assert.deepEqual(cards().map((n) => n.key), ['g7']);
});

test('Artículos registrados: de a 8, con filtro por estado y búsqueda', () => {
  const store = hooks();
  const posts = Array.from({ length: 10 }, (_, i) => ({ id: 'p' + i, title: i === 9 ? 'Bruxismo y tensión mandibular' : 'Artículo ' + i,
    category: 'Cuidados', excerpt: 'Resumen', content: '', author: 'Fixture', readTime: '3 min', date: '', published: i % 2 === 0, slug: 'a' + i }));
  const context = { doctorUser: { id: 'fixture', nombre: 'Fixture', email: 'fixture@example.invalid' }, isDoctorLoggedIn: true, appointments: [], questionnaires: [],
    availableSlots: [], blockedDates: [], doctorBlogPosts: posts, blogPosts: [], supabaseStatus: { connected: true } };
  const Page = loadTs('src/app/admin/page.tsx', { react: { ...store.react }, '@/lib/doctor-offline': { readDoctorOffline: () => ({}) },
    '@/components/GuideLibrary': { GuideLibrary: () => null }, '@/context/CadoContext': { useCado: () => context } }, {}, { window: { confirm: () => true, alert() {} } }).default;
  const text = (el) => typeof el === 'string' || typeof el === 'number' ? String(el) : !el || typeof el !== 'object' ? '' : Array.isArray(el) ? el.map(text).join('') : text(el.props?.children);
  const render = () => { store.reset(); const element = Page(); return element.type(element.props); };
  nodes(render()).find((n) => n.type === 'button' && /^Contenidos Blog/.test(text(n))).props.onClick();
  const listed = () => nodes(render()).filter((n) => n.type === 'article' && typeof n.key === 'string' && n.key.startsWith('p')).map((n) => n.key);
  assert.equal(listed().length, 8);
  nodes(render()).find((n) => n.type === 'button' && text(n) === 'Borradores').props.onClick();
  assert.deepEqual(listed(), ['p1', 'p3', 'p5', 'p7', 'p9']);
  nodes(render()).find((n) => n.props?.label === 'Buscar artículos registrados').props.onChange('tension');
  assert.deepEqual(listed(), ['p9']);
});
