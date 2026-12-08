import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { EstadoEfeitos } from "@/config/filtro";
import { cn } from "@/lib/utils";
import { MiniaturaEfeito, type QuadroMiniaturas } from "./MiniaturaEfeito";
import { obterOpcoes, opcaoSelecionada, type CategoriaEfeito, type OpcaoCamera } from "./opcoesCamera";
import { carregarRecursosFiltro } from "@/filtro/desenho/recursos";
import { obterApliquePadrao } from "@/filtro/puros/apliques";
import { CategoriasEfeitos } from "./CategoriasEfeitos";
import { ControlesDisparo } from "./ControlesDisparo";
import { BotaoReveleSe } from "./BotaoReveleSe";
import { useQuickTake, type QuickTakeProps } from "./useQuickTake";
import { useCarrosselDisparo } from "./useCarrosselDisparo";

export interface BarraEfeitosProps extends Omit<QuickTakeProps, "bloqueado"> {
  efeitos: EstadoEfeitos;
  palavras: readonly string[];
  quadroRef: RefObject<QuadroMiniaturas | null>;
  gravando: boolean;
  progressoVideo: number;
  capturandoFoto: boolean;
  ocultarLaterais: boolean;
  sorteando: boolean;
  categoriaSorteio: CategoriaEfeito | null;
  reveleSeAtivo: boolean;
  onReveleSe: () => void;
  onAtualizar: (parcial: Partial<EstadoEfeitos>) => void;
  onSortearPalavra: () => void;
  onEscolherPalavra: (palavra: string) => void;
  /** Categorias visíveis (padrão: todas). */
  categorias?: readonly CategoriaEfeito[] | undefined;
}
export function BarraEfeitos({ efeitos, palavras, quadroRef, gravando, onAtualizar,
  onSortearPalavra, onEscolherPalavra, progressoVideo, capturandoFoto, ocultarLaterais,
  sorteando, categoriaSorteio, reveleSeAtivo, onReveleSe, suportaVideo,
  onTirarFoto, onIniciarVideo, onPararVideo, categorias }: BarraEfeitosProps) {
  const [categoria, setCategoria] = useState<CategoriaEfeito>("moldura");
  const [sorteioPalavra, setSorteioPalavra] = useState(false);
  const [dica, setDica] = useState(false);
  const bloqueado = gravando || capturandoFoto || sorteando || ocultarLaterais;
  const quickTake = useQuickTake({ suportaVideo, bloqueado, onTirarFoto, onIniciarVideo, onPararVideo });
  const [disponiveis, setDisponiveis] = useState<readonly string[]>([]);
  useEffect(() => { let ativo = true; void carregarRecursosFiltro().then((r) => {
    if (ativo) setDisponiveis(Object.keys(r.apliques));
  }); return () => { ativo = false; }; }, []);
  const opcoes = useMemo(() => obterOpcoes(categoria, palavras).filter((o) => categoria !== "aplique" ||
    o.id === "nenhum" || disponiveis.includes(o.id)), [categoria, disponiveis, palavras]);
  const trilhoOpcoesRef = useRef<HTMLDivElement | null>(null);
  const opcaoAtiva = categoria === "palavra" && sorteioPalavra ? "sortear" : opcoes.find((o) => opcaoSelecionada(o, efeitos))?.id ?? opcoes[0]?.id ?? null;
  const nome = opcoes.find((o) => o.id === opcaoAtiva)?.nome ?? "";
  useEffect(() => {
    if (categoriaSorteio) { setSorteioPalavra(false); setCategoria(categoriaSorteio); }
  }, [categoriaSorteio]);
  useEffect(() => {
    let mostrar = true;
    try { mostrar = !sessionStorage.getItem("revelar-dica-disparo"); sessionStorage.setItem("revelar-dica-disparo", "1"); } catch { /* Private mode keeps controls available. */ }
    setDica(mostrar);
    const timer = window.setTimeout(() => setDica(false), 3500);
    return () => window.clearTimeout(timer);
  }, []);
  const mudar = (nova: CategoriaEfeito) => {
    setSorteioPalavra(false);
    setCategoria(nova);
  };
  const selecionar = (o: OpcaoCamera) => {
    if (bloqueado || o.id === opcaoAtiva) return;
    setSorteioPalavra(Boolean(o.sortear));
    if (/Android/i.test(navigator.userAgent)) navigator.vibrate?.(6);
    if (categoria === "aplique") { onAtualizar({ ...o.parcial, transformacaoAplique: obterApliquePadrao(efeitos.moldura) }); return; }
    if (o.sortear) {
      onAtualizar({ palavraAtiva: true });
      onSortearPalavra();
    } else if (o.palavra) {
      onAtualizar({ palavraAtiva: true });
      onEscolherPalavra(o.palavra);
    } else onAtualizar(o.parcial);
  };
  const { centrar } = useCarrosselDisparo({ trilhoRef: trilhoOpcoesRef, categoria, opcaoAtiva, bloqueado,
    onSelecionar: (id) => { const o = opcoes.find((item) => item.id === id); if (o) selecionar(o); } });
  return (
    <div className={cn("camera-effects", ocultarLaterais && "is-capturing", sorteando && "is-surprise")}>
      <CategoriasEfeitos categoria={categoria} bloqueado={bloqueado} onMudar={mudar} visiveis={categorias} />
      <div className="camera-selected-name" aria-live={sorteando ? "off" : "polite"}><span key={nome}>{nome}</span></div>
      <div className="camera-carousel-row">
        <div key={categoria} ref={trilhoOpcoesRef} role="listbox" aria-label={`Opções de ${categoria}`}
          className="camera-options" onKeyDown={(e) => {
            if (bloqueado || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
            e.preventDefault();
            const i = opcoes.findIndex((o) => o.id === opcaoAtiva);
            const o = opcoes[Math.max(0, Math.min(opcoes.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
            if (o) { selecionar(o); centrar(o.id); }
          }}>
          {opcoes.map((o) => <MiniaturaEfeito key={o.id} opcao={o} categoria={categoria}
            quadroRef={quadroRef} selecionada={o.id === opcaoAtiva} tabIndex={o.id === opcaoAtiva ? 0 : -1}
            disabled={bloqueado && !gravando} {...(o.id === opcaoAtiva ? quickTake.handlers : {})}
            onSelecionar={(e) => {
              if (bloqueado) return;
              if (o.id === opcaoAtiva) { if (e.detail === 0) onTirarFoto(); }
              else { selecionar(o); centrar(o.id); }
            }} />)}
        </div>
        <ControlesDisparo gravando={gravando} progressoVideo={progressoVideo} capturandoFoto={bloqueado}
          pressionado={quickTake.pressionado} onTirarFoto={onTirarFoto} />
        {reveleSeAtivo && !gravando && <BotaoReveleSe emSorteio={sorteando} disabled={capturandoFoto || (ocultarLaterais && !sorteando)} onClick={onReveleSe} />}
      </div>
      <div className="camera-carousel-hint">{dica && !ocultarLaterais && "Toque para foto · segure para vídeo"}</div>
    </div>
  );
}
