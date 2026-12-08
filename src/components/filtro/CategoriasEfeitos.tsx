import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CATEGORIAS, type CategoriaEfeito } from "./opcoesCamera";

export interface CategoriasEfeitosProps { categoria: CategoriaEfeito; bloqueado: boolean; onMudar: (categoria: CategoriaEfeito) => void; visiveis?: readonly CategoriaEfeito[] | undefined }
export function CategoriasEfeitos({ categoria, bloqueado, onMudar, visiveis }: CategoriasEfeitosProps) {
  const LISTA = visiveis ? CATEGORIAS.filter((c) => visiveis.includes(c.id)) : CATEGORIAS;
  const trilhoRef = useRef<HTMLDivElement | null>(null);
  const programatico = useRef(false);
  const timerRef = useRef<number | null>(null);
  const mudar = (nova: CategoriaEfeito) => {
    if (bloqueado || nova === categoria) return;
    onMudar(nova);
    if (/Android/i.test(navigator.userAgent)) navigator.vibrate?.(8);
  };
  useEffect(() => {
    const trilho = trilhoRef.current;
    const ativo = trilho?.querySelector<HTMLElement>(`[data-category="${categoria}"]`);
    if (!trilho || !ativo) return;
    programatico.current = true;
    trilho.scrollTo({ left: ativo.offsetLeft - (trilho.clientWidth - ativo.clientWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    const timer = window.setTimeout(() => { programatico.current = false; }, 450);
    return () => window.clearTimeout(timer);
  }, [categoria]);
  useEffect(() => () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); }, []);
  const onScroll = () => {
    if (programatico.current || bloqueado) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const trilho = trilhoRef.current;
      if (!trilho) return;
      const centro = trilho.scrollLeft + trilho.clientWidth / 2;
      let melhor = categoria;
      let distancia = Infinity;
      for (const item of LISTA) {
        const elemento = trilho.querySelector<HTMLElement>(`[data-category="${item.id}"]`);
        if (!elemento) continue;
        const d = Math.abs(elemento.offsetLeft + elemento.clientWidth / 2 - centro);
        if (d < distancia) { distancia = d; melhor = item.id; }
      }
      mudar(melhor);
    }, 120);
  };
  return <div ref={trilhoRef} onScroll={onScroll} role="tablist" aria-label="Categorias de efeitos"
    className="camera-categories" onKeyDown={(e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const i = LISTA.findIndex((c) => c.id === categoria);
      const nova = LISTA[Math.max(0, Math.min(LISTA.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
      if (nova) { mudar(nova.id); trilhoRef.current?.querySelector<HTMLElement>(`[data-category="${nova.id}"]`)?.focus(); }
    }}>
    {LISTA.map((c) => <Button key={c.id} variant="camera" role="tab" data-category={c.id}
      disabled={bloqueado} aria-selected={categoria === c.id} tabIndex={categoria === c.id ? 0 : -1}
      onClick={() => mudar(c.id)} className={cn("camera-category", categoria === c.id && "is-selected")}>{c.nome}</Button>)}
  </div>;
}