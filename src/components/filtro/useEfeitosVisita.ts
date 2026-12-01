import { useCallback, useRef, useState } from "react";
import { PRESET_INICIAL, type EstadoEfeitos } from "@/config/filtro";
import { estadoDosEfeitosIniciais, type EfeitosIniciais } from "@/lib/efeitos-iniciais";
import { obterApliquePadrao } from "@/filtro/puros/apliques";
import type { ValorTimer } from "@/filtro/puros/experiencia";
import type { ModoCamera } from "./ControlesTopoCamera";

export function useEfeitosVisita() {
  const [efeitos, setEfeitos] = useState<EstadoEfeitos>(PRESET_INICIAL);
  const [modo, setModo] = useState<ModoCamera>("foto");
  const [timer, setTimer] = useState<ValorTimer>(0);
  const escolheu = useRef(false);
  const aplicado = useRef(false);
  const atualizar = useCallback((parcial: Partial<EstadoEfeitos>) => {
    escolheu.current = true;
    setEfeitos((anterior) => ({ ...anterior, ...parcial,
      ...(parcial.moldura && parcial.moldura !== anterior.moldura ? { transformacaoAplique: obterApliquePadrao(parcial.moldura) } : {}) }));
  }, []);
  const aplicarConfiguracao = useCallback((iniciais: EfeitosIniciais): boolean => {
    if (aplicado.current) return false;
    aplicado.current = true;
    if (escolheu.current) return false;
    setEfeitos(estadoDosEfeitosIniciais(iniciais));
    return true;
  }, []);
  const resetar = useCallback((iniciais: EfeitosIniciais) => {
    setEfeitos(estadoDosEfeitosIniciais(iniciais));
    setModo("foto");
    setTimer(0);
    escolheu.current = false;
  }, []);
  return { efeitos, atualizar, aplicarConfiguracao, resetar, modo, setModo, timer, setTimer };
}