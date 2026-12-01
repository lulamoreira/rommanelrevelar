import { lazy, Suspense, useState } from "react";
import { Download, RotateCcw, Share2 } from "lucide-react";
import { FRASES, type EstadoEfeitos } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { baixarMidia, compartilharMidia } from "@/filtro/compartilhar";
import { registrarEvento } from "@/filtro/metricas";
const CadastroOpcional = lazy(() => import("./CadastroOpcional"));

export interface TelaResultadoProps {
  midia: MidiaCapturada;
  onTirarOutra: () => void;
  efeitos: EstadoEfeitos;
  mostrarCadastro?: boolean;
}

export function TelaResultado({
  midia,
  efeitos,
  mostrarCadastro = true,
  onTirarOutra,
}: TelaResultadoProps) {
  const [compartilhando, setCompartilhando] = useState(false);

  const handleCompartilhar = async () => {
    if (compartilhando) return;
    setCompartilhando(true);
    try {
      const resultado = await compartilharMidia(midia);
      if (resultado === "compartilhado") {
        registrarEvento({
          tipo: "compartilhou",
          modo: midia.tipo === "video" ? "video" : "foto",
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      } else if (resultado === "baixado" || resultado === "aberto_ios") {
        registrarEvento({
          tipo: "baixou",
          modo: midia.tipo === "video" ? "video" : "foto",
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      }
    } finally {
      setCompartilhando(false);
    }
  };

  const handleBaixar = () => {
    baixarMidia(midia);
    registrarEvento({
      tipo: "baixou",
      modo: midia.tipo === "video" ? "video" : "foto",
      moldura: efeitos.moldura,
      aplique: efeitos.aplique ?? "nenhum",
      palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
    });
  };

  return (
    <main className="bg-campanha safe-pt safe-pb flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden px-5 text-center text-papel">
      {/* Peça final inclinada (-2°) com sombra suave, como uma foto apoiada na mesa */}
      <div className="my-auto flex w-full max-w-[330px] flex-col items-center py-4">
        <div className="-rotate-2 overflow-hidden rounded-2xl bg-papel/20 shadow-[0_22px_50px_rgba(78,48,77,0.42)] ring-1 ring-papel/40">
          {midia.tipo === "foto" ? (
            <img
              src={midia.url}
              alt="Sua foto no Filtro REVELAR"
              className="block max-h-[48dvh] w-auto object-contain"
            />
          ) : (
            <video
              src={midia.url}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="block max-h-[48dvh] w-auto object-contain"
            />
          )}
        </div>
      </div>

      {/* Ações principais */}
      <section className="flex w-full max-w-xs flex-col items-center gap-3 pb-1">
        <button
          type="button"
          onClick={() => void handleCompartilhar()}
          disabled={compartilhando}
          className="btn-primario-campanha inline-flex w-full items-center justify-center gap-2 px-6 text-base disabled:opacity-70"
        >
          <Share2 className="h-5 w-5" aria-hidden="true" />
          <span>{compartilhando ? "Preparando..." : "Compartilhar"}</span>
        </button>

        <div className="grid w-full grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleBaixar}
            className="btn-contorno-campanha inline-flex items-center justify-center gap-2 px-4 text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Baixar</span>
          </button>

          <button
            type="button"
            onClick={onTirarOutra}
            className="btn-contorno-campanha inline-flex items-center justify-center gap-2 px-4 text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Tirar outra</span>
          </button>
        </div>

        {mostrarCadastro && (
          <Suspense fallback={null}><CadastroOpcional efeitos={efeitos} /></Suspense>
        )}
        <p className="sombra-texto-campanha mt-2 text-xs font-normal text-papel/95">
          {FRASES.rodapeResultado}
        </p>
      </section>
    </main>
  );
}