"use client";

import { useEffect } from "react";

// Enhance server-rendered content only after the browser confirms it is offscreen.
// Without JavaScript, IntersectionObserver, or motion enabled, everything stays visible.
export function ScrollReveal({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || preference.matches || !("IntersectionObserver" in window)) return;

    const targets = root.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        // content-visibility can temporarily give offscreen descendants empty bounds.
        // Keep observing them until their section is laid out near the viewport.
        if (!entry.boundingClientRect.height) continue;
        if (entry.isIntersecting) {
          target.dataset.revealState = "visible";
          observer.unobserve(target);
        } else if (entry.boundingClientRect.bottom > 0) {
          target.dataset.revealState = "pending";
        } else {
          target.dataset.revealState = "settled";
          observer.unobserve(target);
        }
      }
    }, { threshold: 0, rootMargin: "0px 0px 90px 0px" });

    targets.forEach(target => observer.observe(target));

    // Progressive 3D micro-tilt for desktop pointer devices only (cached rect + rAF to avoid layout thrashing)
    const cleanups: (() => void)[] = [];
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (finePointer.matches) {
      root.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
        let cachedRect: DOMRect | null = null;
        let tiltFrame = 0;
        let pointerX = 0;
        let pointerY = 0;
        const applyTilt = () => {
          tiltFrame = 0;
          const rect = cachedRect ?? card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = Math.max(-0.5, Math.min(0.5, (pointerX - rect.left) / rect.width - 0.5));
          const y = Math.max(-0.5, Math.min(0.5, (pointerY - rect.top) / rect.height - 0.5));
          card.style.transform = `perspective(960px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
        };
        const onEnter = () => {
          cachedRect = card.getBoundingClientRect();
        };
        const onMove = (event: MouseEvent) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
        };
        const onLeave = () => {
          cachedRect = null;
          if (tiltFrame) {
            window.cancelAnimationFrame(tiltFrame);
            tiltFrame = 0;
          }
          card.style.transform = "";
        };
        card.addEventListener("mouseenter", onEnter, { passive: true });
        card.addEventListener("mousemove", onMove, { passive: true });
        card.addEventListener("mouseleave", onLeave);
        cleanups.push(() => {
          if (tiltFrame) window.cancelAnimationFrame(tiltFrame);
          card.removeEventListener("mouseenter", onEnter);
          card.removeEventListener("mousemove", onMove);
          card.removeEventListener("mouseleave", onLeave);
          card.style.transform = "";
        });
      });
    }

    const settle = () => {
      observer.disconnect();
      targets.forEach(target => { delete target.dataset.revealState; });
      cleanups.forEach(fn => fn());
      cleanups.length = 0;
    };
    const revealFocused = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>("[data-reveal]");
      if (target && root.contains(target)) {
        target.dataset.revealState = "settled";
        observer.unobserve(target);
      }
    };
    root.addEventListener("focusin", revealFocused);
    preference.addEventListener("change", settle);
    return () => {
      settle();
      root.removeEventListener("focusin", revealFocused);
      preference.removeEventListener("change", settle);
    };
  }, [rootId]);

  return null;
}
