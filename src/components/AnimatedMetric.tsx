'use client';

import { useEffect, useRef, useState } from 'react';

export function AnimatedMetric({
  value,
  prefix = '',
  suffix = '',
  durationMs = 950,
  className = '',
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasAnimated.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      return;
    }

    let frame = 0;
    const startAnimation = () => {
      if (hasAnimated.current) return;
      hasAnimated.current = true;
      const started = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - started) / durationMs);
        // Ease-out expo for a crisp editorial deceleration
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        setDisplay(Math.round(eased * value));
        if (progress < 1) frame = window.requestAnimationFrame(tick);
      };
      setDisplay(0);
      frame = window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startAnimation();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
