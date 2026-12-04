import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './helpers/load-ts.mjs';

// Tiempos de carga: menos solicitudes repetidas al abrir el panel y un inicio de sesión que no espera los datos.
const tick = () => new Promise((resolve) => setImmediate(resolve));

function liveHook(options) {
  let subscription;
  const timeouts = [];
  const { useLiveUpdates } = loadTs('src/hooks/useLiveUpdates.ts', {
    react: { useRef: (initial) => ({ current: initial }), useState: (initial) => [initial, () => {}], useEffect: (fn) => fn() },
    '@/lib/live-updates': { liveBroker: { subscribe(_, listener) { subscription = listener; return () => {}; } } },
  }, {}, {
    document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
    window: { addEventListener() {}, removeEventListener() {} },
    setTimeout(fn) { timeouts.push(fn); return timeouts.length; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
  });
  const calls = [];
  useLiveUpdates(options, (...args) => { calls.push(args); });
  const flush = async () => { timeouts.splice(0).forEach((fn) => fn()); await tick(); };
  return { calls, flush, emit: (resource, reason) => subscription.change(resource, reason) };
}

test('Con datos del servidor, la primera conexión del canal no repite la carga; las reconexiones y los cambios sí recargan', async () => {
  const live = liveHook({ resources: ['faq'], skipInitialConnect: true });
  live.emit(null, 'connected'); await live.flush();
  assert.equal(live.calls.length, 0);
  live.emit(null, 'connected'); await live.flush();
  assert.equal(live.calls.length, 1);
  live.emit('faq', 'change'); await live.flush();
  assert.equal(live.calls.length, 2);
  // Sin la opción se mantiene el comportamiento anterior.
  const plain = liveHook({ resources: ['availability'] });
  plain.emit(null, 'connected'); await plain.flush();
  assert.equal(plain.calls.length, 1);
});

function provider({ holdOrientaciones = false } = {}) {
  const values = []; let cursor = 0;
  const react = {
    createContext: () => ({ Provider: 'fixture-provider' }),
    useState(initial) { const key = cursor++; if (!(key in values)) values[key] = typeof initial === 'function' ? initial() : initial; return [values[key], (next) => { values[key] = typeof next === 'function' ? next(values[key]) : next; }]; },
    useRef(initial) { const key = cursor++; return values[key] ??= { current: initial }; },
    useCallback: (fn) => fn, useMemo: (fn) => fn(), useEffect() {},
  };
  const requests = []; const live = []; let release;
  const ok = (body) => Response.json({ ok: true, ...body });
  const fetch = async (url) => {
    requests.push(url);
    if (url === '/api/auth/login') return ok({ doctor: { id: 'd1', nombre: 'Fixture' }, session: {} });
    if (url === '/api/auth/session') return ok({ doctor: { id: 'd1', nombre: 'Fixture' } });
    if (url.startsWith('/api/blog')) return ok({ data: [] });
    if (url.startsWith('/api/bloques')) return ok({ slots: [], blockedDates: [] });
    if (url === '/api/orientaciones') {
      const answer = ok({ data: [{ codigo: 'c1', nombre_paciente: 'Fixture', fecha: '2099-01-01', hora: '19:00' }] });
      return holdOrientaciones ? new Promise((resolve) => { release = () => resolve(answer); }) : answer;
    }
    throw Error('Solicitud inesperada ' + url);
  };
  const { CadoProvider } = loadTs('src/context/CadoContext.tsx', {
    react,
    '@/hooks/useLiveUpdates': { useLiveUpdates: (options, callback) => { live.push({ options, callback }); return true; } },
    '@/lib/supabase': { supabase: { auth: { setSession: async () => ({ error: null }), signOut: async () => {} } } },
  }, {}, { fetch, performance: { now: () => 0 } });
  const render = () => { cursor = 0; live.length = 0; return CadoProvider({ children: null }).props.value; };
  return { render, requests, live, release: () => release() };
}

test('Al conectarse los canales en vivo solo se recarga lo que cada canal vigila', async () => {
  const fixture = provider();
  await fixture.render().loginDoctor('d@example.invalid', 'fixture');
  fixture.render();
  const [publicChannel, privateChannel] = fixture.live;
  fixture.requests.length = 0;
  await publicChannel.callback(null, 'connected');
  assert.deepEqual([...fixture.requests].sort(), ['/api/blog', '/api/blog?admin=1', '/api/bloques?admin=1']);
  fixture.requests.length = 0;
  await privateChannel.callback(null, 'connected');
  assert.deepEqual([...fixture.requests], ['/api/orientaciones']);
  // Volver a la pestaña sí revisa todo, incluida la sesión.
  fixture.requests.length = 0;
  await privateChannel.callback(null, 'resume');
  assert.ok(fixture.requests.includes('/api/auth/session'));
});

test('El formulario de acceso entra al panel sin esperar la carga de las citas', async () => {
  const fixture = provider({ holdOrientaciones: true });
  const result = await fixture.render().loginDoctor('d@example.invalid', 'fixture', { background: true });
  assert.equal(result.ok, true);
  assert.equal(fixture.render().isDoctorLoggedIn, true);
  assert.equal(fixture.render().appointmentsLoading, true);
  assert.equal(fixture.render().appointments.length, 0);
  fixture.release(); await tick(); await tick();
  assert.equal(fixture.render().appointments[0].id, 'c1');
  assert.equal(fixture.render().appointmentsLoading, false);
});
