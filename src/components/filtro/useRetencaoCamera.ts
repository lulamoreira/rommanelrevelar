import { useEffect } from "react";
import { CAMERA_TIMEOUT_ABERTURA_MS, type TelaFiltro } from "@/filtro/puros/navegacao";

export function useRetencaoCamera(tela: TelaFiltro, desligar: () => void) {
  useEffect(() => {
    if (tela !== "abertura") return;
    const timer = window.setTimeout(desligar, CAMERA_TIMEOUT_ABERTURA_MS);
    return () => window.clearTimeout(timer);
  }, [tela, desligar]);
}