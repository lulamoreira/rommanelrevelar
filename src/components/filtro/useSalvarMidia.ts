import { useEffect, useMemo, useRef, useState } from "react";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { CONSULTA_DESKTOP, ehDesktopMoldura } from "@/lib/moldura-desktop";
import { DICA_DOWNLOADS_DESKTOP, criarArquivoMidia, dicaSalvar, executarAcaoMidia, type AcaoMidia, type ResultadoCompartilhamento } from "@/filtro/compartilhar";
import { toast } from "sonner";
import { registrarErroApp } from "@/filtro/errosApp";

export function useSalvarMidia(midia: MidiaCapturada | null, onResultado?: (resultado: ResultadoCompartilhamento) => void) {
  const arquivo = useMemo(() => midia ? criarArquivoMidia(midia) : null, [midia]);
  const [ocupado, setOcupado] = useState(false);
  const [dica, setDica] = useState<string | null>(null);
  const [sobreposicao, setSobreposicao] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ativo = useRef(true);
  const abrirSobreposicao = () => {
    history.pushState({ ...history.state, salvarOverlay: true }, "");
    setSobreposicao(true);
  };
  const fechar = () => {
    if (history.state?.salvarOverlay) history.back();
    else setSobreposicao(false);
  };
  useEffect(() => {
    ativo.current = true;
    const pop = () => setSobreposicao(Boolean(history.state?.salvarOverlay));
    window.addEventListener("popstate", pop);
    return () => {
      ativo.current = false;
      window.removeEventListener("popstate", pop);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const mostrarDica = (texto: string) => {
    if (timer.current) clearTimeout(timer.current);
    setDica(texto);
    timer.current = setTimeout(() => setDica(null), 4000);
  };
  const executar = (acao: AcaoMidia) => {
    if (!midia || !arquivo || ocupado) return;
    // No await, fetching or file conversion before the native share call.
    const promessa = executarAcaoMidia(midia, arquivo, acao, () => mostrarDica(dicaSalvar(midia)),
      () => toast.error("O menu não abriu. Vamos tentar salvar de outra forma."),
      ehDesktopMoldura(window.matchMedia?.(CONSULTA_DESKTOP).matches ?? false, navigator.maxTouchPoints ?? 0));
    setOcupado(true);
    void promessa.then((resultado) => {
      if (!ativo.current) return;
      setOcupado(false);
      if (resultado === "baixado") mostrarDica(midia.tipo === "video" ? "Vídeo salvo em Downloads" : "Foto salva em Downloads");
      if (resultado === "baixado_desktop") mostrarDica(DICA_DOWNLOADS_DESKTOP);
      if (resultado === "salvo_pasta") mostrarDica(midia.tipo === "video" ? "Vídeo salvo" : "Foto salva");
      if (resultado === "sobreposicao") { setDica(null); abrirSobreposicao(); }
      if (resultado === "cancelado") setDica(null);
      onResultado?.(resultado);
    }).catch((erro: unknown) => {
      registrarErroApp(acao, erro);
      if (!ativo.current) return;
      setOcupado(false);
      toast.error("Não foi possível concluir. Tente novamente.");
    });
  };
  return { ocupado, dica, sobreposicao, fechar, executar };
}