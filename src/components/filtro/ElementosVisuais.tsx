import { useState } from "react";
import { ASSETS_MARCA, FRASES } from "@/config/filtro";
import { cn } from "@/lib/utils";

const FUROS = Array.from({ length: 14 }, (_, i) => i);

/**
 * Faixas laterais estilo filme 35 mm em ameixa (#7B557C) com furos arredondados
 * que deixam o degradê da campanha aparecer por baixo.
 */
export function TiraFilmeDecorativa({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-0 z-0 flex justify-between", className)}
    >
      {(["esquerda", "direita"] as const).map((lado) => (
        <div
          key={lado}
          className="flex h-full w-7 flex-col items-center justify-around bg-ameixa py-3 sm:w-9"
        >
          {FUROS.map((furo) => (
            <span
              key={furo}
              className="block h-5 w-3.5 rounded-[3px] bg-campanha-malva/85 sm:h-6 sm:w-4"
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Bloco "Coleção / REVELAR": "Coleção" em Open Sans 600 branco + wordmark PNG oficial.
 */
export function BlocoColecaoRevelar({ className }: { className?: string }) {
  const [falhouPng, setFalhouPng] = useState(false);

  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <span
        className="sombra-texto-campanha text-base font-semibold tracking-[0.14em] text-papel sm:text-lg"
        style={{ fontFamily: "var(--font-label)" }}
      >
        {FRASES.colecao}
      </span>
      {!falhouPng ? (
        <img
          src={ASSETS_MARCA.wordmarkBranco}
          alt="REVELAR"
          className="mt-1 h-16 w-auto max-w-[260px] object-contain drop-shadow-md sm:h-20"
          onError={() => setFalhouPng(true)}
        />
      ) : (
        <span
          className="sombra-texto-campanha mt-0.5 text-6xl leading-none tracking-[0.04em] text-papel sm:text-7xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          REVELAR
        </span>
      )}
    </div>
  );
}

/**
 * Logo Rommanel branco no rodapé das telas.
 */
export function LogoRommanelRodape({ className }: { className?: string }) {
  const [falhouPng, setFalhouPng] = useState(false);

  if (falhouPng) {
    return (
      <span
        className={cn(
          "sombra-texto-campanha text-sm font-bold tracking-[0.28em] text-papel/95",
          className,
        )}
      >
        ROMMANEL
      </span>
    );
  }

  return (
    <img
      src={ASSETS_MARCA.rommanelBranco}
      alt="Rommanel"
      className={cn("h-7 w-auto max-w-[160px] object-contain opacity-95", className)}
      onError={() => setFalhouPng(true)}
    />
  );
}