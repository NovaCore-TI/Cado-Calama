'use client';

import { useEffect, useRef } from 'react';

/**
 * Architectural full-page dental backdrop inspired by Cartesian (compass rings & hairlines)
 * and Grove (monumental restraint). Uses passive scroll + rAF + direct DOM transform so it
 * never triggers React re-renders, stays gracefully visible across the entire page length,
 * and respects prefers-reduced-motion.
 */
export function DentalBackdropCanvas() {
  const topRightRef = useRef<HTMLDivElement>(null);
  const bottomLeftRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches) return;

    let frame = 0;
    const reset = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      if (topRightRef.current) topRightRef.current.style.transform = '';
      if (bottomLeftRef.current) bottomLeftRef.current.style.transform = '';
    };
    const apply = () => {
      frame = 0;
      const y = window.scrollY;
      // Gentle bounded wave anchored at 0 when scrollY === 0 (zero post-hydration jump)
      const waveA = Math.sin(y * 0.0014) * 34;
      const waveB = (Math.cos(y * 0.0012) - 1) * 28;
      const rotA = Math.sin(y * 0.0007) * 4;
      const rotB = (Math.cos(y * 0.0007) - 1) * 3.5;
      if (topRightRef.current) {
        topRightRef.current.style.transform = `translate3d(0, ${waveA.toFixed(1)}px, 0) rotate(${rotA.toFixed(2)}deg)`;
      }
      if (bottomLeftRef.current) {
        bottomLeftRef.current.style.transform = `translate3d(0, ${waveB.toFixed(1)}px, 0) rotate(${rotB.toFixed(2)}deg)`;
      }
    };

    const onScroll = () => {
      if (!reduced.matches && !frame) frame = window.requestAnimationFrame(apply);
    };
    const onMotionChange = () => {
      if (reduced.matches) reset();
      else onScroll();
    };

    if (window.scrollY > 0) apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    reduced.addEventListener('change', onMotionChange);
    return () => {
      reset();
      window.removeEventListener('scroll', onScroll);
      reduced.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div
      className="cado-paper-canvas pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Escultura monumental superior derecha: silueta dental + arcos de compás Cartesian */}
      <div
        ref={topRightRef}
        className="absolute -right-24 top-4 h-[520px] w-[520px] will-change-transform sm:-right-16 sm:top-6 sm:h-[640px] sm:w-[640px]"
      >
        <svg viewBox="0 0 640 640" fill="none" className="h-full w-full">
          <defs>
            <radialGradient id="cadoBackdropGlowA" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#A14B92" stopOpacity="0.075" />
              <stop offset="65%" stopColor="#B3BFBF" stopOpacity="0.035" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="320" cy="320" r="290" fill="url(#cadoBackdropGlowA)" />
          <circle cx="320" cy="320" r="268" stroke="#B3BFBF" strokeOpacity="0.38" strokeWidth="1" />
          <circle cx="320" cy="320" r="222" stroke="#A14B92" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="6 10" />
          <line x1="320" y1="22" x2="320" y2="78" stroke="#B3BFBF" strokeOpacity="0.34" strokeWidth="1" />
          <line x1="320" y1="562" x2="320" y2="618" stroke="#B3BFBF" strokeOpacity="0.34" strokeWidth="1" />
          <line x1="22" y1="320" x2="78" y2="320" stroke="#B3BFBF" strokeOpacity="0.34" strokeWidth="1" />
          <line x1="562" y1="320" x2="618" y2="320" stroke="#B3BFBF" strokeOpacity="0.34" strokeWidth="1" />
          {/* Silueta dental arquitectónica monumental */}
          <path
            d="M242 146C195 146 165 186 165 237C165 282 184 318 197 357C208 394 216 460 249 475C273 486 284 452 293 417C298 400 309 400 314 417C323 452 334 486 358 475C391 460 399 394 410 357C423 318 442 282 442 237C442 186 412 146 365 146C336 146 318 161 303.5 161C289 161 271 146 242 146Z"
            stroke="#A14B92"
            strokeOpacity="0.11"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Reflejo interno minimalista de esmalte + cubo CADO sutil */}
          <path
            d="M248 206C226 213 213 231 213 255"
            stroke="#513D49"
            strokeOpacity="0.09"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M303.5 232L346 254L303.5 276L261 254L303.5 232Z"
            stroke="#A14B92"
            strokeOpacity="0.1"
            strokeWidth="1.2"
          />
          <path
            d="M261 254V300L303.5 322L346 300V254"
            stroke="#B3BFBF"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <line x1="303.5" y1="276" x2="303.5" y2="322" stroke="#B3BFBF" strokeOpacity="0.22" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Contrapeso arquitectónico inferior izquierdo (anclado para acompañar toda la bajada) */}
      <div
        ref={bottomLeftRef}
        className="absolute -bottom-16 -left-24 h-[460px] w-[460px] will-change-transform sm:-bottom-12 sm:-left-16 sm:h-[560px] sm:w-[560px]"
      >
        <svg viewBox="0 0 560 560" fill="none" className="h-full w-full">
          <defs>
            <radialGradient id="cadoBackdropGlowB" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#B3BFBF" stopOpacity="0.12" />
              <stop offset="60%" stopColor="#A14B92" stopOpacity="0.045" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="280" cy="280" r="245" fill="url(#cadoBackdropGlowB)" />
          <circle cx="280" cy="280" r="220" stroke="#B3BFBF" strokeOpacity="0.34" strokeWidth="1" />
          <circle cx="280" cy="280" r="172" stroke="#A14B92" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="4 9" />
          <path
            d="M226 146C188 146 164 178 164 219C164 255 179 284 190 315C199 345 205 398 232 410C251 419 260 392 267 364C271 350 280 350 284 364C291 392 300 419 319 410C346 398 352 345 361 315C372 284 387 255 387 219C387 178 363 146 325 146C302 146 287 158 275.5 158C264 158 249 146 226 146Z"
            stroke="#513D49"
            strokeOpacity="0.09"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="430" cy="138" r="3" fill="#A14B92" fillOpacity="0.22" />
          <circle cx="132" cy="422" r="3" fill="#B3BFBF" fillOpacity="0.4" />
        </svg>
      </div>
    </div>
  );
}
