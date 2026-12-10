import { useEffect, useRef, useState, type RefObject } from "react";

/** Staggered fade-up for [data-revelar] children; skipped entirely with reduced motion. */
export function useRevelarAoRolar(raiz: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("espera-anima");
    const obs = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) { e.target.classList.add("is-visivel"); obs.unobserve(e.target); }
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    el.querySelectorAll("[data-revelar]").forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [raiz]);
}

/** True once the observed element (hero button) has scrolled above the viewport. */
export function usePassouDoHero(): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => {
      if (e) setPassou(!e.isIntersecting && e.boundingClientRect.top < 0);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, passou];
}
