import { useRef, type PointerEvent, type RefObject } from "react";
import { ASSETS_MARCA } from "@/config/filtro";
import { BotaoLoja } from "./BotaoLoja";

export function HeroEspera({ marcadorBotao }: { marcadorBotao: RefObject<HTMLDivElement | null> }) {
  const colagem = useRef<HTMLDivElement | null>(null);
  // Gentle mouse parallax via CSS variables (desktop only; ignored for touch).
  const mover = (e: PointerEvent<HTMLElement>) => {
    const el = colagem.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <section className="espera-hero" aria-labelledby="espera-titulo" onPointerMove={mover}>
      <div className="espera-hero-texto">
        <img src={ASSETS_MARCA.rommanelBranco} alt="Rommanel" width={1068} height={362} className="espera-logo-topo" />
        <span className="espera-chip">Chega em fevereiro</span>
        <h1 id="espera-titulo" className="espera-titulo">
          <span className="espera-colecao">Coleção</span>
          <span className="espera-wordmark">
            <img src={ASSETS_MARCA.wordmarkBranco} alt="REVELAR" width={1636} height={482} fetchPriority="high" />
          </span>
        </h1>
        <p className="espera-frase">Revele o que faz você ser única.</p>
        <p className="espera-sub">A partir de fevereiro, volte aqui para uma experiência incrível.</p>
        <div ref={marcadorBotao}><BotaoLoja /></div>
        <a href="#vitrine" className="espera-rolar">Enquanto isso, veja a loja Rommanel <span aria-hidden="true">↓</span></a>
      </div>
      {/* "Revelation" visual with no product: the REVELAR collection cannot appear yet. */}
      <div ref={colagem} className="espera-colagem" aria-hidden="true">
        <span className="espera-fotograma is-fundo-2" />
        <span className="espera-fotograma is-fundo-1" />
        <span className="espera-fotograma is-frente">
          <span className="espera-revele-se">
            <img src={ASSETS_MARCA.reveleSeBranco} alt="" width={1105} height={348} />
          </span>
          <span className="espera-fotograma-mes">Fevereiro</span>
        </span>
      </div>
    </section>
  );
}
