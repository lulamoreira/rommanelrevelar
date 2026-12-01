import { useEffect, useRef, useState, type RefObject } from "react";
import type { EstadoEfeitos } from "@/config/filtro";
import type { RecursosConfig } from "@/lib/config-dinamica";
import { opcoesReveleSeDisponiveis, sortearReveleSe } from "@/filtro/puros/reveleSe";
import { obterApliquePadrao } from "@/filtro/puros/apliques";
import { obterRecursosSincrono } from "@/filtro/desenho/recursos";
import { registrarEvento } from "@/filtro/metricas";
import { registrarErroApp } from "@/filtro/errosApp";
import { obterOpcoes, type CategoriaEfeito } from "./opcoesCamera";

export interface TokenReveleSe { cancelado: boolean }
export interface ConfigReveleSe {
  efeitosRef: RefObject<EstadoEfeitos>;
  anteriorRef: RefObject<EstadoEfeitos | null>;
  palavras: readonly string[];
  config: RecursosConfig["revele_se"];
  bloqueado: boolean;
  modo: "foto" | "cabine";
  onAtualizar: (parcial: Partial<EstadoEfeitos>) => void;
  onPalavra: (palavra: string) => void;
  onContagem: (segundos: number, token: TokenReveleSe, subtitulo: string) => Promise<boolean>;
  onCapturar: (token: TokenReveleSe) => Promise<void>;
}

export function useReveleSe(props: ConfigReveleSe) {
  const [ativo, setAtivo] = useState(false);
  const [categoria, setCategoria] = useState<CategoriaEfeito | null>(null);
  const tokenRef = useRef<TokenReveleSe | null>(null);
  const atualRef = useRef(props);
  atualRef.current = props;
  const cancelar = () => {
    if (tokenRef.current) tokenRef.current.cancelado = true;
    tokenRef.current = null;
    setAtivo(false);
    setCategoria(null);
  };
  useEffect(() => {
    const ocultar = () => { if (document.hidden) cancelar(); };
    document.addEventListener("visibilitychange", ocultar);
    return () => {
      if (tokenRef.current) tokenRef.current.cancelado = true;
      document.removeEventListener("visibilitychange", ocultar);
    };
  }, []);
  const iniciar = async () => {
    if (tokenRef.current) { cancelar(); return; }
    const p = atualRef.current;
    if (p.bloqueado || !p.config.ativo) return;
    const token: TokenReveleSe = { cancelado: false };
    tokenRef.current = token;
    setAtivo(true);
    try {
      const opcoes = opcoesReveleSeDisponiveis(Object.keys(obterRecursosSincrono().apliques), p.palavras);
      const sorteado = sortearReveleSe(p.efeitosRef.current, opcoes, p.anteriorRef.current);
      const etapas: CategoriaEfeito[] = ["moldura", "aplique", "luz", "grao", "palavra"];
      for (const etapa of etapas) {
        if (token.cancelado) return;
        const lista = obterOpcoes(etapa, p.palavras).filter((o) => etapa !== "aplique" || opcoes.apliques.includes(o.parcial.aplique ?? "nenhum"));
        if (lista.length === 0) continue;
        setCategoria(etapa);
        for (let passo = 0; passo < 3; passo++) {
          if (token.cancelado) return;
          const previa = lista[Math.floor(Math.random() * lista.length)];
          const parcial: Partial<EstadoEfeitos> = passo < 2 ? previa?.parcial ?? {} :
            etapa === "moldura" ? { moldura: sorteado.moldura } :
            etapa === "aplique" ? { aplique: sorteado.aplique ?? "nenhum" } :
            etapa === "luz" ? { luz: sorteado.luz } :
            etapa === "grao" ? { grao: sorteado.grao } :
            { palavraAtiva: sorteado.palavraAtiva, palavraEscolhida: sorteado.palavraEscolhida };
          p.onAtualizar({ ...parcial, ...(parcial.moldura ? { transformacaoAplique: obterApliquePadrao(parcial.moldura) } : {}) });
          await new Promise<void>((resolve) => window.setTimeout(resolve, 83));
        }
      }
      if (token.cancelado) return;
      p.onAtualizar({ ...sorteado, transformacaoAplique: obterApliquePadrao(sorteado.moldura) });
      p.onPalavra(sorteado.palavraEscolhida);
      p.anteriorRef.current = sorteado;
      registrarEvento({ tipo: "revele_se", modo: p.modo, moldura: sorteado.moldura,
        aplique: sorteado.aplique ?? "nenhum", palavra: sorteado.palavraAtiva ? sorteado.palavraEscolhida : null });
      const ok = await p.onContagem(p.config.contagem_segundos, token, "Revele-se!");
      if (!ok || token.cancelado) return;
      await atualRef.current.onCapturar(token);
    } catch (erro) {
      registrarErroApp("captura", erro);
    } finally {
      if (tokenRef.current === token) { tokenRef.current = null; setAtivo(false); setCategoria(null); }
    }
  };
  return { ativo, categoria, iniciar, cancelar };
}