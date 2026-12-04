import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server.js';
import { loadTs } from './helpers/load-ts.mjs';

// CADO-43 · RF-03: el buscador de preguntas frecuentes ignora tildes y mayúsculas.
const { normalizeSearch, matchesSearchTerms } = loadTs('src/lib/text-search.ts');

const FAQS = [
  { id: 1, category: 'miedo', q: '¿Puedo pedir pausas durante una atención?', a: 'Puedes acordar una señal manual con el Dr. Javier Beiza.' },
  { id: 2, category: 'vespertino', q: '¿Cuánto dura la Sesión de Acercamiento Virtual?', a: 'Dura 15 minutos por Google Meet.' },
  { id: 3, category: 'dentalink', q: '¿Dónde agendo la consulta presencial?', a: 'En la agenda en línea de Dentalink.' },
];

test('La normalización quita tildes, mayúsculas y espacios de más', () => {
  assert.equal(normalizeSearch('  ATENCIÓN   Clínica '), 'atencion clinica');
  assert.equal(normalizeSearch('Sesión'), normalizeSearch('sesion'));
  assert.equal(normalizeSearch('Señal'), 'senal');
});

test('Cada palabra buscada debe aparecer, sin importar tildes ni el orden', () => {
  const pausa = [FAQS[0].q, FAQS[0].a];
  for (const term of ['atencion', 'atención', 'ATENCION', 'Atención']) assert.equal(matchesSearchTerms(pausa, term), true, term);
  assert.equal(matchesSearchTerms([FAQS[1].q, FAQS[1].a], 'sesion dura'), true);
  assert.equal(matchesSearchTerms([FAQS[1].q, FAQS[1].a], 'sesion anestesia'), false);
  assert.equal(matchesSearchTerms(pausa, '   '), true);
  assert.equal(matchesSearchTerms(pausa, 'dentalink'), false);
});

function faqPage() {
  const values = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = typeof initial === 'function' ? initial() : initial;
      return [values[index], (next) => { values[index] = typeof next === 'function' ? next(values[index]) : next; }];
    },
    useRef(initial) { const index = cursor++; return values[index] ??= { current: initial }; },
    useMemo: (fn) => fn(),
  };
  const { FaqDirectory } = loadTs('src/components/FaqDirectory.tsx', {
    react,
    'next/navigation': { useRouter: () => ({ refresh() {} }) },
    '@/hooks/useLiveUpdates': { useLiveUpdates() {} },
  });
  return () => { cursor = 0; return FaqDirectory({ items: FAQS }); };
}
const nodes = (element) => {
  if (!element || typeof element !== 'object') return [];
  if (Array.isArray(element)) return element.flatMap(nodes);
  return [element, ...nodes(element.props?.children)];
};
const text = (element) => {
  if (typeof element === 'string' || typeof element === 'number') return String(element);
  if (!element || typeof element !== 'object') return '';
  if (Array.isArray(element)) return element.map(text).join('');
  return text(element.props?.children);
};

test('Página /faq: escribir "atencion" sin tilde encuentra la pregunta con tilde', () => {
  const render = faqPage();
  const search = nodes(render()).find((n) => n.type === 'input');
  search.props.onChange({ target: { value: 'atencion' } });
  const tree = render();
  assert.match(text(tree), /durante una atención/);
  assert.doesNotMatch(text(tree), /Cuánto dura/);
  assert.match(text(tree), /1 preguntas encontradas/);
});

test('API /api/faq?q= aplica la misma búsqueda sin tildes', async () => {
  const route = loadTs('src/app/api/faq/route.ts', {
    '@/lib/faqs': { getPublicFaqs: async () => ({ items: FAQS, source: 'fixture' }) },
    '@/lib/server-db': { getServerDatabase: () => { throw new Error('no se usa en la consulta pública'); } },
  });
  const search = async (q) => (await (await route.GET(new NextRequest('https://cado.example/api/faq?q=' + encodeURIComponent(q)))).json()).data.map((item) => item.id);
  assert.deepEqual([...await search('atencion')], [1]);
  assert.deepEqual([...await search('donde agendo')], [3]);
  assert.deepEqual([...await search('')], [1, 2, 3]);
});
