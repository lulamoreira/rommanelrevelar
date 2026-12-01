import { lazy, Suspense, useEffect, useState } from "react";
import { Download, LoaderCircle, RotateCcw, Share2 } from "lucide-react";
import { FRASES, type EstadoEfeitos } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { baixarMidia, compartilharMidia } from "@/filtro/compartilhar";
import { registrarEvento } from "@/filtro/metricas";
import { cn } from "@/lib/utils";
const CadastroOpcional = lazy(() => import("./CadastroOpcional"));

export interface TelaResultadoProps {
  midia: MidiaCapturada;
  modoCaptura?: "foto" | "cabine" | "video";
  boomerangMidia?: MidiaCapturada | null;
  boomerangStatus?: "inativo" | "montando" | "pronto";
  revelacaoAnimada?: boolean;
  onTirarOutra: () => void;
  efeitos: EstadoEfeitos;
  mostrarCadastro?: boolean;
}

export function TelaResultado({
  midia,
  modoCaptura = "foto",
  boomerangMidia = null,
  boomerangStatus = "inativo",
  revelacaoAnimada = true,
  efeitos,
  mostrarCadastro = true,
  onTirarOutra,
}: TelaResultadoProps) {
  const [compartilhando, setCompartilhando] = useState(false);
  const [selecao, setSelecao] = useState<"foto" | "boomerang">("foto");
  const [pulouRevelacao, setPulouRevelacao] = useState(!revelacaoAnimada);

  useEffect(() => {
    setSelecao("foto");
    setPulouRevelacao(!revelacaoAnimada);
  }, [midia.url, revelacaoAnimada]);

  const usarBoomerang = selecao === "boomerang" && boomerangStatus === "pronto" && boomerangMidia !== null;
  const midiaAtiva = usarBoomerang ? boomerangMidia : midia;
  const modoAtivo = usarBoomerang ? "boomerang" : modoCaptura;

  const handleCompartilhar = async () => {
    if (compartilhando) return;
    setCompartilhando(true);
    try {
      const resultado = await compartilharMidia(midiaAtiva);
      if (resultado === "compartilhado") {
        registrarEvento({
          tipo: "compartilhou",
          modo: modoAtivo,
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      } else if (resultado === "baixado" || resultado === "aberto_ios") {
        registrarEvento({
          tipo: "baixou",
          modo: modoAtivo,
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
    baixarMidia(midiaAtiva);
    registrarEvento({
      tipo: "baixou",
      modo: modoAtivo,
      moldura: efeitos.moldura,
      aplique: efeitos.aplique ?? "nenhum",
      palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
    });
  };

  const mostrarSeletorBoomerang = boomerangStatus === "montando" || (boomerangStatus === "pronto" && boomerangMidia !== null);

  return (
    <main className="bg-campanha safe-pt safe-pb flex min-h-dvh w-full flex-col items-center justify-between overflow-hidden px-5 text-center text-papel">
      {/* Peça final inclinada (-2°) com sombra suave, como uma foto apoiada na mesa */}
      <div className="my-auto flex w-full max-w-[330px] flex-col items-center gap-3 py-4">
        <div
          onClick={() => {
            if (!pulouRevelacao) setPulouRevelacao(true);
          }}
          className={cn(
            "resultado-peca relative -rotate-2 overflow-hidden rounded-2xl bg-papel/20 shadow-[0_22px_50px_rgba(78,48,77,0.42)] ring-1 ring-papel/40",
            revelacaoAnimada && !pulouRevelacao && "is-revelando",
          )}
        >
          {midiaAtiva.tipo === "foto" ? (
            <img
              src={midiaAtiva.url}
              alt="Sua foto no Filtro REVELAR"
              className="resultado-midia block max-h-[48dvh] w-auto object-contain"
            />
          ) : (
            <video
              key={midiaAtiva.url}
              src={midiaAtiva.url}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="resultado-midia block max-h-[48dvh] w-auto object-contain"
            />
          )}
          {revelacaoAnimada && !pulouRevelacao && (
            <span aria-hidden="true" className="resultado-veu" />
          )}
        </div>

        {mostrarSeletorBoomerang && (
          <div role="tablist" aria-label="Formato da peça" className="resultado-seletor-midia">
            <button
              type="button"
              role="tab"
              aria-selected={selecao === "foto"}
              className={cn("resultado-seletor-pill", selecao === "foto" && "is-active")}
              onClick={() => setSelecao("foto")}
            >
              Foto
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selecao === "boomerang"}
              disabled={boomerangStatus === "montando"}
              className={cn("resultado-seletor-pill", selecao === "boomerang" && "is-active")}
              onClick={() => setSelecao("boomerang")}
            >
              {boomerangStatus === "montando" && (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Boomerang
            </button>
          </div>
        )}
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