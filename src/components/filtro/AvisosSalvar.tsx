import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { ehIOS, ehNavegadorDeApp } from "@/filtro/puros/ambiente";
import { CopiarLinkAtual } from "./CopiarLinkAtual";

export interface AvisosSalvarProps {
  midia: MidiaCapturada | null;
  dica: string | null;
  sobreposicao: boolean;
  fechar: () => void;
}

export function AvisosSalvar({ midia, dica, sobreposicao, fechar }: AvisosSalvarProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const videoEmbutido = midia?.tipo === "video" && ehNavegadorDeApp(navigator.userAgent, navigator.maxTouchPoints);
  useEffect(() => {
    if (!sobreposicao) return;
    const anterior = document.activeElement;
    ref.current?.focus();
    const teclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
      if (e.key === "Tab") {
        const itens = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, video[controls]') ?? []);
        const primeiro = itens[0], ultimo = itens.at(-1);
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus(); }
      }
    };
    document.addEventListener("keydown", teclado);
    return () => { document.removeEventListener("keydown", teclado); if (anterior instanceof HTMLElement) anterior.focus(); };
  }, [sobreposicao, fechar]);
  return <>
    {dica && <span role="status" className="salvar-dica">{dica}</span>}
    {sobreposicao && midia && <section ref={dialogRef} role="dialog" aria-modal="true" aria-label="Salvar sua peça" className="salvar-overlay">
      <header className="salvar-overlay-top"><Button ref={ref} variant="camera" onClick={fechar} className="salvar-fechar" aria-label="Fechar">
        <X size={24} aria-hidden="true" /><span>Fechar</span>
      </Button></header>
      {videoEmbutido ? <div className="my-auto flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <p className="text-xl font-semibold">Para salvar o vídeo, abra no {ehIOS(navigator.userAgent, navigator.maxTouchPoints) ? "Safari" : "Chrome"}</p>
        <CopiarLinkAtual />
      </div> : <>
        {midia.tipo === "foto" ? <img src={midia.url} alt="Sua foto para salvar" className="salvar-overlay-midia" />
          : <video src={midia.url} controls playsInline className="salvar-overlay-midia" />}
        <p>{midia.tipo === "foto" ? "Pressione a imagem e escolha Salvar" : "Pressione o vídeo e escolha Salvar"}</p>
      </>}
    </section>}
  </>;
}