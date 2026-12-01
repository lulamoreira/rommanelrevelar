import { ExternalLink, MoreHorizontal } from "lucide-react";
import { BotaoRetorno } from "./BotaoRetorno";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
  TiraFilmeDecorativa,
} from "./ElementosVisuais";

export interface TelaNavegadorAppProps {
  onContinuarMesmoAssim: () => void;
  onInicio: () => void;
}

export function TelaNavegadorApp({ onContinuarMesmoAssim, onInicio }: TelaNavegadorAppProps) {
  return (
    <main className="bg-campanha safe-pt safe-pb relative flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden px-10 text-center text-papel">
      <TiraFilmeDecorativa />
      <header className="screen-return-bar"><BotaoRetorno onClick={onInicio} /></header>

      <div className="relative z-10 mt-6">
        <BlocoColecaoRevelar />
      </div>

      <section className="relative z-10 my-auto flex max-w-xs flex-col items-center gap-4 rounded-3xl bg-papel/90 p-6 text-ameixa-escura shadow-xl backdrop-blur-md">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ameixa text-papel">
          <ExternalLink className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold leading-snug">Abra no Safari ou Chrome</h1>
        <p className="text-sm leading-relaxed text-ameixa-escura/90">
          Para usar a câmera sem falhas, toque no menu{" "}
          <span className="inline-flex items-center rounded-md bg-ameixa/15 px-1.5 py-0.5 font-semibold text-ameixa">
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </span>{" "}
          no canto da tela e escolha <strong>Abrir no navegador</strong>.
        </p>

        <button
          type="button"
          onClick={onContinuarMesmoAssim}
          className="btn-primario-campanha mt-1 w-full px-5 text-sm"
        >
          Tentar abrir a câmera aqui
        </button>
      </section>

      <footer className="relative z-10 pb-2">
        <LogoRommanelRodape />
      </footer>
    </main>
  );
}