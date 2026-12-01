import { useCallback, useEffect, useRef } from "react";
import { PARAMETROS_MIDIA } from "@/config/filtro";
import type { TelaFiltro } from "@/filtro/puros/navegacao";
import type { GerenciadorCamera } from "@/filtro/camera/gerenciadorCamera";

export interface RetencaoCameraProps {
  tela: TelaFiltro;
  modoQuiosque: boolean;
  gerenciador: Pick<GerenciadorCamera, "desligar" | "precisaRecuperar">;
  onRetomar: () => boolean | void;
}

/** A tela não controla a stream: só uma saída da página ou ocultação prolongada a encerra. */
export function useRetencaoCamera(props: RetencaoCameraProps) {
  const atualRef = useRef(props);
  atualRef.current = props;
  const tentadaRef = useRef(false);
  const ocultoDesdeRef = useRef<number | null>(null);
  const desligouOcultoRef = useRef(false);
  const saiuDaPaginaRef = useRef(false);
  const permitirNovaTentativa = useCallback(() => { tentadaRef.current = false; }, []);
  const recuperar = useCallback(() => {
    const atual = atualRef.current;
    if (document.hidden || saiuDaPaginaRef.current || atual.tela !== "camera" || tentadaRef.current
      || !atual.gerenciador.precisaRecuperar()) return;
    // Marcar antes da chamada evita loops de ended/falha e pedidos concorrentes.
    tentadaRef.current = true;
    // Se outra abertura ainda está terminando, não gastar a tentativa sem fazer um pedido.
    if (atual.onRetomar() === false) tentadaRef.current = false;
  }, []);

  useEffect(() => {
    permitirNovaTentativa();
    if (props.tela === "camera") recuperar();
  }, [props.tela, permitirNovaTentativa, recuperar]);

  useEffect(() => {
    let timer: number | null = null;
    const limparTimer = () => { if (timer !== null) window.clearTimeout(timer); timer = null; };
    const onVisibility = () => {
      limparTimer();
      const atual = atualRef.current;
      if (document.hidden) {
        if (ocultoDesdeRef.current === null) {
          ocultoDesdeRef.current = Date.now();
          desligouOcultoRef.current = false;
          permitirNovaTentativa();
        }
        if (atual.modoQuiosque || desligouOcultoRef.current) return;
        const restante = Math.max(0, PARAMETROS_MIDIA.cameraTimeoutOcultoMs + 1 - (Date.now() - ocultoDesdeRef.current));
        timer = window.setTimeout(() => {
          if (!document.hidden || atualRef.current.modoQuiosque) return;
          atualRef.current.gerenciador.desligar();
          desligouOcultoRef.current = true;
        }, restante);
      } else {
        // iOS pode suspender os timers: conferir também o tempo real ao retornar.
        if (!atual.modoQuiosque && !desligouOcultoRef.current && ocultoDesdeRef.current !== null
          && Date.now() - ocultoDesdeRef.current > PARAMETROS_MIDIA.cameraTimeoutOcultoMs) {
          atual.gerenciador.desligar();
        }
        ocultoDesdeRef.current = null;
        recuperar();
      }
    };
    const onPageHide = () => {
      saiuDaPaginaRef.current = true;
      limparTimer();
      atualRef.current.gerenciador.desligar();
    };
    const onPageShow = () => {
      saiuDaPaginaRef.current = false;
      permitirNovaTentativa();
      recuperar();
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.hidden) onVisibility();
    return () => {
      limparTimer();
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [props.modoQuiosque, permitirNovaTentativa, recuperar]);

  // Desmontar o app corresponde a trocar de página, não a mudar de tela interna.
  useEffect(() => () => atualRef.current.gerenciador.desligar(), []);
  return { recuperar, permitirNovaTentativa };
}