import { useCallback, useEffect, useRef, type RefObject } from "react";

export interface CarrosselDisparoConfig {
  trilhoRef: RefObject<HTMLDivElement | null>;
  categoria: string;
  opcaoAtiva: string | null;
  bloqueado: boolean;
  onSelecionar: (id: string) => void;
}

export function useCarrosselDisparo({ trilhoRef, categoria, opcaoAtiva, bloqueado, onSelecionar }: CarrosselDisparoConfig) {
  const selecionarRef = useRef(onSelecionar);
  selecionarRef.current = onSelecionar;
  const programatico = useRef(false);
  const anterior = useRef(categoria);
  const timerRef = useRef<number | null>(null);
  const centrar = useCallback((id: string, suave = true) => {
    const trilho = trilhoRef.current;
    const item = trilho ? Array.from(trilho.querySelectorAll<HTMLElement>("[data-option]")).find((e) => e.dataset["option"] === id) : null;
    if (!trilho || !item) return;
    programatico.current = true;
    trilho.scrollTo({ left: item.offsetLeft - (trilho.clientWidth - item.clientWidth) / 2,
      behavior: suave && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => { programatico.current = false; }, suave ? 450 : 0);
  }, [trilhoRef]);
  useEffect(() => {
    if (opcaoAtiva) centrar(opcaoAtiva, anterior.current === categoria);
    anterior.current = categoria;
  }, [categoria, opcaoAtiva, centrar]);
  useEffect(() => {
    const trilho = trilhoRef.current;
    if (!trilho) return;
    let debounce: number | null = null;
    const terminar = () => {
      if (bloqueado || programatico.current) return;
      const centro = trilho.scrollLeft + trilho.clientWidth / 2;
      let melhor: HTMLElement | null = null;
      let distancia = Infinity;
      for (const item of trilho.querySelectorAll<HTMLElement>("[data-option]")) {
        const d = Math.abs(item.offsetLeft + item.clientWidth / 2 - centro);
        if (d < distancia) { melhor = item; distancia = d; }
      }
      const id = melhor?.dataset["option"];
      if (id) selecionarRef.current(id);
    };
    const rolar = () => {
      if ("onscrollend" in trilho) return;
      if (debounce !== null) window.clearTimeout(debounce);
      debounce = window.setTimeout(terminar, 120);
    };
    const iniciar = () => { programatico.current = false; if (timerRef.current !== null) window.clearTimeout(timerRef.current); };
    trilho.addEventListener("scroll", rolar);
    trilho.addEventListener("scrollend", terminar);
    trilho.addEventListener("pointerdown", iniciar);
    return () => {
      trilho.removeEventListener("scroll", rolar);
      trilho.removeEventListener("scrollend", terminar);
      trilho.removeEventListener("pointerdown", iniciar);
      if (debounce !== null) window.clearTimeout(debounce);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [categoria, bloqueado, trilhoRef]);
  return { centrar };
}