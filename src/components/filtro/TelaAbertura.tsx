import { Link } from "@tanstack/react-router";
import { Camera } from "lucide-react";
import { FRASES } from "@/config/filtro";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
  TiraFilmeDecorativa,
} from "./ElementosVisuais";

export interface TelaAberturaProps {
  carregando: boolean;
  modoQuiosque?: boolean;
  validadeQuiosqueHoras?: number;
  onIniciar: () => void;
}

export function TelaAbertura({
  carregando,
  modoQuiosque = false,
  validadeQuiosqueHoras = 24,
  onIniciar,
}: TelaAberturaProps) {
  const avisoPrivacidade = modoQuiosque
    ? `Sua foto fica disponível só para você por ${validadeQuiosqueHoras} h`
    : FRASES.privacidade;

  return (
    <main className="bg-campanha safe-pt safe-pb relative flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden px-10 text-center text-papel">
      <TiraFilmeDecorativa />

      <div className="relative z-10 mt-6 flex flex-col items-center">
        <BlocoColecaoRevelar />
      </div>

      <section className="relative z-10 my-auto flex max-w-xs flex-col items-center gap-4 py-8">
        <h1 className="sombra-texto-campanha text-3xl leading-tight font-bold tracking-tight text-papel sm:text-4xl">
          {FRASES.aberturaTitulo}
        </h1>
        <p className="sombra-texto-campanha text-base leading-relaxed font-normal text-papel/95">
          {FRASES.aberturaSubtitulo}
        </p>

        <button
          type="button"
          onClick={onIniciar}
          disabled={carregando}
          aria-label={FRASES.aberturaBotao}
          className="btn-primario-campanha mt-3 inline-flex w-full max-w-[290px] items-center justify-center gap-2.5 px-6 text-base disabled:opacity-70"
        >
          <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{carregando ? "Abrindo câmera..." : FRASES.aberturaBotao}</span>
        </button>
      </section>

      <footer className="relative z-10 flex flex-col items-center gap-2 pb-2">
        <LogoRommanelRodape />
        <p className="text-xs font-normal text-papel/90">{avisoPrivacidade}</p>
        <Link to="/privacidade" className="link-privacidade inline-flex min-h-11 items-center text-xs font-semibold text-papel/95">Privacidade</Link>
      </footer>
    </main>
  );
}