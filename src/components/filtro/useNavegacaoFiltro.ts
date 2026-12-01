import { useCallback, useEffect, useRef, useState } from "react";
import { lerEntradaFiltro, type EntradaFiltro, type TelaFiltro } from "@/filtro/puros/navegacao";

/** Local screen history preserves the router's state and the store query string. */
export function useNavegacaoFiltro(inicial: TelaFiltro) {
  const [tela, setTela] = useState<TelaFiltro>(inicial);
  const entradaRef = useRef<EntradaFiltro>({ tela: inicial, passo: 0 });

  useEffect(() => {
    // Reload never restores a camera, personal media or an open registration.
    history.replaceState({ ...history.state, tela: inicial, revelar: entradaRef.current }, "");
    const aoVoltar = (evento: PopStateEvent) => {
      const entrada = lerEntradaFiltro(evento.state);
      if (!entrada) return; // At the opening screen, browser Back leaves normally.
      entradaRef.current = entrada;
      setTela(entrada.tela);
    };
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, [inicial]);

  const navegar = useCallback((proxima: TelaFiltro, substituir = false) => {
    const anterior = entradaRef.current;
    if (anterior.tela === proxima) return;
    const entrada = { tela: proxima, passo: substituir ? anterior.passo : anterior.passo + 1 };
    entradaRef.current = entrada;
    const state = { ...history.state, tela: proxima, revelar: entrada };
    if (substituir) history.replaceState(state, "");
    else history.pushState(state, "");
    setTela(proxima);
  }, []);

  const voltar = useCallback(() => {
    if (entradaRef.current.passo > 0) history.back();
    else navegar("abertura", true);
  }, [navegar]);

  const inicio = useCallback(() => {
    const passo = entradaRef.current.passo;
    if (passo > 0) history.go(-passo);
    else navegar("abertura", true);
  }, [navegar]);

  return { tela, navegar, voltar, inicio };
}