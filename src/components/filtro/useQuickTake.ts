import { useEffect, useRef, useState, type ComponentProps } from "react";
import { PARAMETROS_MIDIA } from "@/config/filtro";
import { movimentoCancelaDisparo } from "@/filtro/puros/reveleSe";

export interface QuickTakeProps {
  suportaVideo: boolean;
  bloqueado: boolean;
  onTirarFoto: () => void;
  onIniciarVideo: () => boolean;
  onPararVideo: () => void;
}

export function useQuickTake({ suportaVideo, bloqueado, onTirarFoto, onIniciarVideo, onPararVideo }: QuickTakeProps) {
  const timerRef = useRef<number | null>(null);
  const ponteiroRef = useRef<number | null>(null);
  const inicioRef = useRef({ x: 0, y: 0 });
  const iniciouVideoRef = useRef(false);
  const alvoRef = useRef<HTMLButtonElement | null>(null);
  const encerrarRef = useRef<(cancelado: boolean) => void>(() => undefined);
  const [pressionado, setPressionado] = useState(false);
  const encerrar = (cancelado: boolean) => {
    if (ponteiroRef.current === null) return;
    const id = ponteiroRef.current;
    ponteiroRef.current = null;
    if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null; }
    try { alvoRef.current?.releasePointerCapture(id); } catch { /* Document fallback remains active. */ }
    alvoRef.current = null;
    setPressionado(false);
    if (iniciouVideoRef.current) { iniciouVideoRef.current = false; onPararVideo(); }
    else if (!cancelado) onTirarFoto();
  };
  encerrarRef.current = encerrar;
  useEffect(() => {
    const soltar = (e: PointerEvent) => { if (e.pointerId === ponteiroRef.current) encerrarRef.current(false); };
    const cancelar = (e: PointerEvent) => { if (e.pointerId === ponteiroRef.current) encerrarRef.current(true); };
    const mover = (e: PointerEvent) => {
      if (e.pointerId === ponteiroRef.current && movimentoCancelaDisparo(inicioRef.current, { x: e.clientX, y: e.clientY })) encerrarRef.current(true);
    };
    const ocultar = () => { if (document.hidden) encerrarRef.current(true); };
    const desfocar = () => encerrarRef.current(true);
    document.addEventListener("pointerup", soltar);
    document.addEventListener("pointercancel", cancelar);
    document.addEventListener("pointermove", mover);
    document.addEventListener("visibilitychange", ocultar);
    window.addEventListener("blur", desfocar);
    return () => {
      encerrarRef.current(true);
      document.removeEventListener("pointerup", soltar);
      document.removeEventListener("pointercancel", cancelar);
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("visibilitychange", ocultar);
      window.removeEventListener("blur", desfocar);
    };
  }, []);
  const handlers: ComponentProps<"button"> = {
    onContextMenu: (e) => e.preventDefault(),
    onPointerDown: (e) => {
      if (e.button !== 0 || ponteiroRef.current !== null || bloqueado) return;
      // Do not preventDefault: native pan-x scrolling must retain inertia and snap.
      ponteiroRef.current = e.pointerId;
      inicioRef.current = { x: e.clientX, y: e.clientY };
      alvoRef.current = e.currentTarget;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Fallback on document. */ }
      iniciouVideoRef.current = false;
      setPressionado(true);
      if (suportaVideo) timerRef.current = window.setTimeout(() => {
        iniciouVideoRef.current = onIniciarVideo();
      }, PARAMETROS_MIDIA.quickTakeEsperaMs);
    },
    onPointerUp: (e) => { if (e.pointerId === ponteiroRef.current) encerrar(false); },
    onPointerCancel: (e) => { if (e.pointerId === ponteiroRef.current) encerrar(true); },
    onLostPointerCapture: () => encerrar(true),
  };
  return { handlers, pressionado };
}