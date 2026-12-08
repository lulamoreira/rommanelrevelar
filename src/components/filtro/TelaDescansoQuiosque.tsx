import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
  TiraFilmeDecorativa,
} from "./ElementosVisuais";

const EXEMPLOS_MOLDURA = [
  { id: "polaroid", titulo: "Polaroid", palavra: "AUTÊNTICA", estilo: "border-[10px] border-b-[32px] border-papel bg-ameixa/45" },
  { id: "filme", titulo: "Filme 35mm", palavra: "LIVRE", estilo: "border-x-[14px] border-y-[8px] border-ameixa bg-ameixa-escura/40" },
  { id: "post", titulo: "Post", palavra: "ILUMINADA", estilo: "border-[8px] border-papel/90 bg-ameixa/35" },
  { id: "capa", titulo: "Capa", palavra: "ÚNICA", estilo: "border-2 border-papel/60 bg-ameixa-escura/30" },
] as const;

export interface TelaDescansoQuiosqueProps {
  onComecar: () => void;
}

export function TelaDescansoQuiosque({ onComecar }: TelaDescansoQuiosqueProps) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndice((atual) => (atual + 1) % EXEMPLOS_MOLDURA.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const exemplo = EXEMPLOS_MOLDURA[indice] ?? EXEMPLOS_MOLDURA[0];

  return (
    <main
      role="button"
      tabIndex={0}
      aria-label="Toque para começar a experiência REVELAR"
      onClick={onComecar}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onComecar();
        }
      }}
      className="quiosque-descanso safe-pt safe-pb relative flex min-h-app w-full cursor-pointer flex-col items-center justify-between overflow-hidden px-10 text-center text-papel select-none"
    >
      <TiraFilmeDecorativa />

      <div className="relative z-10 mt-6 flex flex-col items-center">
        <BlocoColecaoRevelar />
      </div>

      <section className="relative z-10 my-auto flex flex-col items-center gap-6 py-6">
        <div className="relative flex h-[270px] w-[168px] items-center justify-center">
          <div
            key={exemplo.id}
            className={`flex h-full w-full flex-col items-center justify-between rounded-2xl p-4 shadow-[0_24px_54px_rgba(78,48,77,0.42)] transition-all duration-700 ${exemplo.estilo}`}
          >
            <span className="text-[11px] font-semibold tracking-widest uppercase text-papel/85">
              {exemplo.titulo}
            </span>
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-semibold text-papel/85">sua versão</span>
              <span className="font-destaque text-2xl tracking-wide text-papel">
                {exemplo.palavra}
              </span>
            </div>
            <Sparkles className="h-5 w-5 text-papel/80" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="sombra-texto-campanha text-2xl font-bold tracking-tight text-papel">
            Toque para começar
          </p>
          <p className="text-sm text-papel/85">
            Experimente molduras, luzes e palavras da Coleção REVELAR
          </p>
        </div>
      </section>

      <footer className="relative z-10 pb-2">
        <LogoRommanelRodape />
      </footer>
    </main>
  );
}