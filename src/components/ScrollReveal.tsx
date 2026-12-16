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

    // Progressive 3D micro-tilt, magnetic CTAs & editorial spotlight for desktop pointer devices (cached rect + rAF)
    const cleanups: (() => void)[] = [];
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (finePointer.matches) {
      root.querySelectorAll<HTMLElement>("[data-tilt], [data-spotlight], [data-magnetic]").forEach((card) => {
        const hasTilt = card.hasAttribute("data-tilt");
        const hasSpotlight = card.hasAttribute("data-spotlight");
        const hasMagnetic = card.hasAttribute("data-magnetic");
        let cachedRect: DOMRect | null = null;
        let tiltFrame = 0;
        let pointerX = 0;
        let pointerY = 0;
        const applyEffects = () => {
          tiltFrame = 0;
          const rect = cachedRect ?? card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const relX = pointerX - rect.left;
          const relY = pointerY - rect.top;
          if (hasSpotlight) {
            card.style.setProperty("--spot-x", `${relX.toFixed(0)}px`);
            card.style.setProperty("--spot-y", `${relY.toFixed(0)}px`);
          }
          if (hasTilt) {
            const x = Math.max(-0.5, Math.min(0.5, relX / rect.width - 0.5));
            const y = Math.max(-0.5, Math.min(0.5, relY / rect.height - 0.5));
            card.style.transform = `perspective(960px) rotateX(${(-y * 4.5).toFixed(2)}deg) rotateY(${(x * 4.5).toFixed(2)}deg) translateY(-4px)`;
          } else if (hasMagnetic) {
            const mx = Math.max(-1, Math.min(1, (relX / rect.width - 0.5) * 2)) * 5;
            const my = Math.max(-1, Math.min(1, (relY / rect.height - 0.5) * 2)) * 4;
            card.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0)`;
          }
        };
        const onEnter = () => {
          cachedRect = card.getBoundingClientRect();
        };
        const onMove = (event: MouseEvent) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyEffects);
        };
        const onLeave = () => {
          cachedRect = null;
          if (tiltFrame) {
            window.cancelAnimationFrame(tiltFrame);
            tiltFrame = 0;
          }
          if (hasTilt || hasMagnetic) card.style.transform = "";
        };
        card.addEventListener("mouseenter", onEnter, { passive: true });
        card.addEventListener("mousemove", onMove, { passive: true });
        card.addEventListener("mouseleave", onLeave);
        cleanups.push(() => {
          if (tiltFrame) window.cancelAnimationFrame(tiltFrame);
          card.removeEventListener("mouseenter", onEnter);
          card.removeEventListener("mousemove", onMove);
          card.removeEventListener("mouseleave", onLeave);
          if (hasTilt || hasMagnetic) card.style.transform = "";
        });
      });
    }

    // Subtle scroll-linked parallax depth for hero & editorial accents (bounded, GPU-only)
    const parallaxNodes = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"));
    if (parallaxNodes.length > 0) {
      let parallaxFrame = 0;
      const updateParallax = () => {
        parallaxFrame = 0;
        const vh = window.innerHeight || 900;
        for (const el of parallaxNodes) {
          const speed = Number(el.dataset.parallax) || 18;
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -120 || rect.top > vh + 120) continue;
          const ratio = (rect.top + rect.height / 2 - vh / 2) / vh;
          const offset = Math.max(-speed, Math.min(speed, ratio * -speed));
          el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        }
      };
      const onScroll = () => {
        if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(updateParallax);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => {
        if (parallaxFrame) window.cancelAnimationFrame(parallaxFrame);
        window.removeEventListener("scroll", onScroll);
        parallaxNodes.forEach((el) => { el.style.transform = ""; });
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
