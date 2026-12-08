import { ExternalLink, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { instrucaoNavegadorApp } from "@/filtro/puros/ambiente";
import { CopiarLinkAtual } from "./CopiarLinkAtual";
import { BotaoRetorno } from "./BotaoRetorno";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
  TiraFilmeDecorativa,
} from "./ElementosVisuais";

export interface TelaNavegadorAppProps {
  onContinuarMesmoAssim: () => void;
  onInicio: () => void;
  carregando?: boolean;
}

export function TelaNavegadorApp({ onContinuarMesmoAssim, onInicio, carregando = false }: TelaNavegadorAppProps) {
  return (
    <main className="bg-campanha safe-pt safe-pb relative flex min-h-app w-full flex-col items-center justify-between overflow-hidden px-10 text-center text-papel">
      <TiraFilmeDecorativa />
      <header className="screen-return-bar"><BotaoRetorno onClick={onInicio} /></header>

      <div className="relative z-10 mt-6">
        <BlocoColecaoRevelar />
      </div>

      <section className="relative z-10 my-auto flex w-full max-w-sm flex-col items-center gap-5 py-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ameixa text-papel">
          <ExternalLink className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold leading-snug">Abra no navegador para usar a câmera</h1>
        <p className="text-sm leading-relaxed">{instrucaoNavegadorApp(navigator.userAgent, navigator.maxTouchPoints)}</p>
        <CopiarLinkAtual />
        <Button variant="camera" disabled={carregando} onClick={onContinuarMesmoAssim} className="min-h-12 w-full border border-papel/40">
          <Camera size={18} /><span>{carregando ? "Abrindo câmera…" : "Tentar mesmo assim"}</span>
        </Button>
      </section>

      <footer className="relative z-10 pb-2">
        <LogoRommanelRodape />
      </footer>
    </main>
  );
}