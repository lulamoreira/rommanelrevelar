import { useCallback, useEffect, useRef, useState } from "react";
import { calcularFasePose, type ContagemPose, type OpcoesContagemPose } from "@/filtro/puros/contagemPose";

export interface TokenContagemPose { cancelado: boolean }

export function useContagemPose() {
  const [contagem, setContagem] = useState<ContagemPose | null>(null);
  const pendente = useRef<{ token: TokenContagemPose; encerrar: (ok: boolean) => void } | null>(null);
  const cancelar = useCallback(() => {
    if (pendente.current) { pendente.current.token.cancelado = true; pendente.current.encerrar(false); }
    setContagem(null);
  }, []);
  useEffect(() => {
    const ocultar = () => { if (document.hidden) cancelar(); };
    document.addEventListener("visibilitychange", ocultar);
    return () => {
      document.removeEventListener("visibilitychange", ocultar);
      if (pendente.current) { pendente.current.token.cancelado = true; pendente.current.encerrar(false); }
    };
  }, [cancelar]);
  const executar = useCallback((segundos: number, token: TokenContagemPose, opcoes: OpcoesContagemPose): Promise<boolean> => {
    if (pendente.current) pendente.current.encerrar(false);
    if (token.cancelado) return Promise.resolve(false);
    if (segundos <= 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      let timer: number | null = null;
      let encerrado = false;
      let numeroAnterior = 0;
      const inicio = performance.now();
      const encerrar = (ok: boolean) => {
        if (encerrado) return;
        encerrado = true;
        if (timer !== null) window.clearTimeout(timer);
        if (pendente.current?.encerrar === encerrar) { pendente.current = null; setContagem(null); }
        resolve(ok);
      };
      pendente.current = { token, encerrar };
      const passo = () => {
        if (token.cancelado || document.hidden) { encerrar(false); return; }
        const fase = calcularFasePose(performance.now() - inicio, segundos, Boolean(opcoes.revelar));
        if (fase.fase === "fim") { encerrar(true); return; }
        if (fase.fase === "contagem" && fase.numero !== numeroAnterior) {
          numeroAnterior = fase.numero;
          if (/Android/i.test(navigator.userAgent)) {
            try { navigator.vibrate?.(15); } catch { /* Haptics are optional. */ }
          }
        }
        setContagem({ ...opcoes, ...fase });
        timer = window.setTimeout(passo, 16);
      };
      passo();
    });
  }, []);
  return { contagem, executar, cancelar };
}