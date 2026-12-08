import { useEffect, useRef } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DadosLegais } from "@/lib/dados-legais";
import { ConteudoPolitica } from "./ConteudoPolitica";
import { AvisoPrivacidadeSimples } from "./AvisoPrivacidadeSimples";

export interface FolhaPoliticaProps {
  dadosLegais: DadosLegais;
  validadeHoras: number;
  rotuloVoltar?: string;
  onVoltar: () => void;
  /** Dentro de uma folha já modal (cadastro): ocupa a folha em vez da tela. */
  inline?: boolean;
  /** Versões sem coleta de dados (Light/SC) mostram só o aviso simples. */
  simples?: boolean;
}

/** Política em tela cheia dentro do app: o que estava aberto por baixo continua intacto. */
export function FolhaPolitica({ dadosLegais, validadeHoras, rotuloVoltar = "Voltar", onVoltar, inline = false, simples = false }: FolhaPoliticaProps) {
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    botao.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onVoltar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [onVoltar]);
  return (
    <div role={inline ? "region" : "dialog"} aria-modal={inline ? undefined : true} aria-label="Política de Privacidade" className={inline ? "politica-folha is-inline" : "politica-folha"}>
      <header className="politica-folha-topo">
        <Button ref={botao} type="button" variant="outline" onClick={onVoltar} className="politica-voltar">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />{rotuloVoltar}
        </Button>
      </header>
      <div className="politica-folha-corpo">
        {simples ? <AvisoPrivacidadeSimples /> : <ConteudoPolitica dadosLegais={dadosLegais} validadeHoras={validadeHoras} />}
        <Button type="button" onClick={onVoltar} className="btn-primario-campanha mt-6 w-full">{rotuloVoltar}</Button>
      </div>
    </div>
  );
}
