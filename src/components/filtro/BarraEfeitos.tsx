import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { EstadoEfeitos } from "@/config/filtro";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MiniaturaEfeito, type QuadroMiniaturas } from "./MiniaturaEfeito";
import { CATEGORIAS, obterOpcoes, opcaoSelecionada, type CategoriaEfeito, type OpcaoCamera } from "./opcoesCamera";
import { carregarRecursosFiltro } from "@/filtro/desenho/recursos";
import { obterApliquePadrao } from "@/filtro/puros/apliques";

export interface BarraEfeitosProps {
  efeitos: EstadoEfeitos;
  palavras: readonly string[];
  quadroRef: RefObject<QuadroMiniaturas | null>;
  gravando: boolean;
  onAtualizar: (parcial: Partial<EstadoEfeitos>) => void;
  onSortearPalavra: () => void;
  onEscolherPalavra: (palavra: string) => void;
}
export function BarraEfeitos({ efeitos, palavras, quadroRef, gravando, onAtualizar,
  onSortearPalavra, onEscolherPalavra }: BarraEfeitosProps) {
  const [categoria, setCategoria] = useState<CategoriaEfeito>("moldura");
  const trilhoRef = useRef<HTMLDivElement | null>(null);
  const categoriaRef = useRef(categoria);
  const programatico = useRef(false);
  const timerRef = useRef<number | null>(null);
  const [disponiveis, setDisponiveis] = useState<readonly string[]>([]);
  useEffect(() => { let ativo = true; void carregarRecursosFiltro().then((r) => {
    if (ativo) setDisponiveis(Object.keys(r.apliques));
  }); return () => { ativo = false; }; }, []);
  const opcoes = useMemo(() => obterOpcoes(categoria, palavras).filter((o) => categoria !== "aplique" ||
    o.id === "nenhum" || disponiveis.includes(o.id)), [categoria, disponiveis, palavras]);
  // A opção escolhida fica sempre no eixo do disparo (como nos filtros do app Fotos).
  const trilhoOpcoesRef = useRef<HTMLDivElement | null>(null);
  const categoriaAnterior = useRef<CategoriaEfeito>(categoria);
  const opcaoAtiva = useMemo(() => opcoes.find((o) => opcaoSelecionada(o, efeitos))?.id ?? null, [opcoes, efeitos]);
  useEffect(() => {
    const trilho = trilhoOpcoesRef.current;
    if (!trilho || opcaoAtiva === null) return;
    const item = trilho.querySelector<HTMLElement>(`[data-option="${opcaoAtiva}"]`);
    if (!item) return;
    const mesmaCategoria = categoriaAnterior.current === categoria;
    categoriaAnterior.current = categoria;
    const suave = mesmaCategoria && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trilho.scrollTo({
      left: item.offsetLeft - (trilho.clientWidth - item.clientWidth) / 2,
      behavior: suave ? "smooth" : "instant",
    });
  }, [categoria, opcaoAtiva]);
  const mudar = (nova: CategoriaEfeito) => {
    if (categoriaRef.current === nova) return;
    categoriaRef.current = nova;
    setCategoria(nova);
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
    if (programatico.current) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const trilho = trilhoRef.current;
      if (!trilho) return;
      const centro = trilho.scrollLeft + trilho.clientWidth / 2;
      let melhor: CategoriaEfeito = categoriaRef.current;
      let distancia = Infinity;
      for (const item of CATEGORIAS) {
        const elemento = trilho.querySelector<HTMLElement>(`[data-category="${item.id}"]`);
        if (!elemento) continue;
        const d = Math.abs(elemento.offsetLeft + elemento.clientWidth / 2 - centro);
        if (d < distancia) { distancia = d; melhor = item.id; }
      }
      mudar(melhor);
    }, 120);
  };
  const selecionar = (o: OpcaoCamera) => {
    if (categoria === "aplique") { onAtualizar({ ...o.parcial, transformacaoAplique: obterApliquePadrao(efeitos.moldura) }); return; }
    if (o.sortear) {
      onAtualizar({ palavraAtiva: true });
      onSortearPalavra();
    } else if (o.palavra) {
      onAtualizar({ palavraAtiva: true });
      onEscolherPalavra(o.palavra);
    } else onAtualizar(o.parcial);
  };
  return (
    <div className={cn("camera-effects", gravando && "is-recording")} inert={gravando}>
      <div key={categoria} ref={trilhoOpcoesRef} role="group" aria-label={`Opções de ${categoria}`} className="camera-options">
        {!gravando && opcoes.map((o) => <MiniaturaEfeito key={o.id} opcao={o} categoria={categoria}
          quadroRef={quadroRef} selecionada={opcaoSelecionada(o, efeitos)} onSelecionar={() => selecionar(o)} />)}
      </div>
      <div ref={trilhoRef} onScroll={onScroll} role="tablist" aria-label="Categorias de efeitos"
        className="camera-categories" onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const i = CATEGORIAS.findIndex((c) => c.id === categoria);
          const nova = CATEGORIAS[Math.max(0, Math.min(CATEGORIAS.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
          if (nova) { mudar(nova.id); trilhoRef.current?.querySelector<HTMLElement>(`[data-category="${nova.id}"]`)?.focus(); }
        }}>
        {CATEGORIAS.map((c) => <Button key={c.id} variant="camera" role="tab" data-category={c.id}
          aria-selected={categoria === c.id} tabIndex={categoria === c.id ? 0 : -1}
          onClick={() => mudar(c.id)} className={cn("camera-category", categoria === c.id && "is-selected")}>
          {c.nome}
        </Button>)}
      </div>
    </div>
  );
}
