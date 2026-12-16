'use client';

import { useEffect, useRef, useState } from 'react';
import { liveBroker, type LiveOptions, type LiveReason, type LiveResource } from '@/lib/live-updates';

// Refresh data, never remount a page or reset the user's form state.
// skipInitialConnect: la página ya llegó con datos del servidor, así que la primera
// conexión del canal no vuelve a pedirlos (las reconexiones sí recargan, para no perder cambios).
// deferIdle: retrasa la carga del cliente realtime y WebSocket hasta que el navegador quede libre,
// evitando penalizar LCP/TBT en páginas públicas que ya traen sus datos desde SSR.
export function useLiveUpdates(
  options: LiveOptions & { skipInitialConnect?: boolean; deferIdle?: boolean },
  onRefresh: (resource: LiveResource | null, reason: LiveReason) => void | Promise<void>,
) {
  const callback = useRef(onRefresh);
  callback.current = onRefresh;
  const [connected, setConnected] = useState(false);
  const {
    scope = 'public',
    doctorId,
    authUserId,
    enabled = true,
    pollMs = 30_000,
    skipInitialConnect = false,
    deferIdle = false,
  } = options;
  const resourcesKey = [...new Set(options.resources)].sort().join(',');
  useEffect(() => {
    if (!enabled || !resourcesKey) { setConnected(false); return; }
    let active = true;
    let running = false;
    let pending = false;
    const resources = new Set<LiveResource>();
    let allResources = false;
    let reason: LiveReason = 'poll';
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let joined = false;
    let unsubscribe: (() => void) | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let idleHandle: number | undefined;
    async function flush() {
      debounce = undefined;
      if (!active) return;
      if (running) { pending = true; return; }
      running = true;
      pending = false;
      const nextResource = !allResources && resources.size === 1 ? [...resources][0] : null;
      resources.clear();
      allResources = false;
      try { await callback.current(nextResource, reason); } catch { /* API views own their error state; polling remains available. */ }
      finally {
        running = false;
        if (pending && active) debounce = setTimeout(() => void flush(), 120);
      }
    }
    const refresh = (next: LiveResource | null, source: LiveReason) => {
      if (!active) return;
      if (source === 'connected') {
        const first = !joined;
        joined = true;
        if (first && skipInitialConnect) return;
      }
      if (next) resources.add(next);
      else allResources = true;
      reason = source;
      if (running) { pending = true; return; }
      if (!debounce) debounce = setTimeout(() => void flush(), 120);
    };
    let isConnected = false;
    let lastPoll = Date.now();
    const resume = () => { if (document.visibilityState !== 'hidden') refresh(null, 'resume'); };
    const startSubscription = () => {
      if (!active) return;
      unsubscribe = liveBroker.subscribe({ scope, doctorId, authUserId, resources: resourcesKey.split(',') as LiveResource[] }, {
        resources: new Set(resourcesKey.split(',') as LiveResource[]),
        change: refresh,
        status: value => {
          isConnected = value;
          if (active) setConnected(value);
        },
      });
      timer = setInterval(() => {
        if (document.visibilityState === 'hidden') return;
        const now = Date.now();
        const targetMs = isConnected ? Math.max(pollMs, 300_000) : pollMs;
        if (now - lastPoll < targetMs) return;
        lastPoll = now;
        refresh(null, 'poll');
      }, pollMs);
      window.addEventListener('focus', resume);
      window.addEventListener('online', resume);
      document.addEventListener('visibilitychange', resume);
    };
    if (deferIdle) {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(startSubscription, { timeout: 2000 });
      } else {
        idleTimer = setTimeout(startSubscription, 1500);
      }
    } else {
      startSubscription();
    }
    return () => {
      active = false;
      if (idleHandle !== undefined) {
        const win = window as Window & { cancelIdleCallback?: (id: number) => void };
        win.cancelIdleCallback?.(idleHandle);
      }
      clearTimeout(idleTimer);
      clearTimeout(debounce);
      if (timer !== undefined) clearInterval(timer);
      unsubscribe?.();
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [scope, doctorId, authUserId, resourcesKey, enabled, pollMs, skipInitialConnect, deferIdle]);
  return enabled && connected;
}
