import { useState } from "react";
import { Shuffle } from "lucide-react";
import {
  LUZES,
  MOLDURAS,
  PALAVRAS_ESTILO,
  type EstadoEfeitos,
  type NivelGrao,
} from "@/config/filtro";
import { cn } from "@/lib/utils";

type AbaEfeito = "moldura" | "luz" | "flash" | "grao" | "palavra";

const ABAS: readonly { id: AbaEfeito; rotulo: string }[] = [
  { id: "moldura", rotulo: "Moldura" },
  { id: "luz", rotulo: "Luz" },
  { id: "flash", rotulo: "Flash" },
  { id: "grao", rotulo: "Grão" },
  { id: "palavra", rotulo: "Palavra" },
];

const NIVEIS_GRAO: readonly { id: NivelGrao; rotulo: string }[] = [
  { id: "desligado", rotulo: "Desligado" },
  { id: "leve", rotulo: "Leve" },
  { id: "forte", rotulo: "Forte" },
];

export interface BarraEfeitosProps {
  efeitos: EstadoEfeitos;
  onAtualizar: (parcial: Partial<EstadoEfeitos>) => void;
  onSortearPalavra: () => void;
  onEscolherPalavra: (palavra: string) => void;
}

export function BarraEfeitos({
  efeitos,
  onAtualizar,
  onSortearPalavra,
  onEscolherPalavra,
}: BarraEfeitosProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaEfeito>("moldura");

  return (
    <div className="flex w-full flex-col gap-2">
      {/* Opções da aba selecionada */}
      <div
        role="group"
        aria-label={`Opções de ${abaAtiva}`}
        className="flex w-full items-center gap-2 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {abaAtiva === "moldura" &&
          MOLDURAS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onAtualizar({ moldura: m.id })}
              aria-pressed={efeitos.moldura === m.id}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                efeitos.moldura === m.id ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              {m.nome}
            </button>
          ))}

        {abaAtiva === "luz" &&
          LUZES.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => onAtualizar({ luz: l.id })}
              aria-pressed={efeitos.luz === l.id}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                efeitos.luz === l.id ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              {l.nome}
            </button>
          ))}

        {abaAtiva === "flash" && (
          <>
            <button
              type="button"
              onClick={() => onAtualizar({ flash: false })}
              aria-pressed={!efeitos.flash}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                !efeitos.flash ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              Desligado
            </button>
            <button
              type="button"
              onClick={() => onAtualizar({ flash: true })}
              aria-pressed={efeitos.flash}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                efeitos.flash ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              Flashes
            </button>
          </>
        )}

        {abaAtiva === "grao" &&
          NIVEIS_GRAO.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onAtualizar({ grao: g.id })}
              aria-pressed={efeitos.grao === g.id}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                efeitos.grao === g.id ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              {g.rotulo}
            </button>
          ))}

        {abaAtiva === "palavra" && (
          <>
            <button
              type="button"
              onClick={() => onAtualizar({ palavraAtiva: !efeitos.palavraAtiva })}
              aria-pressed={efeitos.palavraAtiva}
              className={cn(
                "shrink-0 px-4 text-xs font-semibold",
                efeitos.palavraAtiva ? "chip-efeito-ativo" : "chip-efeito",
              )}
            >
              {efeitos.palavraAtiva ? "Ligada" : "Desligada"}
            </button>
            {efeitos.palavraAtiva && (
              <>
                <button
                  type="button"
                  onClick={onSortearPalavra}
                  className="chip-efeito inline-flex shrink-0 items-center gap-1.5 px-4 text-xs font-semibold"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sortear de novo</span>
                </button>
                {PALAVRAS_ESTILO.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onEscolherPalavra(p)}
                    aria-pressed={efeitos.palavraEscolhida === p}
                    className={cn(
                      "shrink-0 px-3.5 text-xs font-semibold",
                      efeitos.palavraEscolhida === p ? "chip-efeito-ativo" : "chip-efeito",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </>
            )}
          </>
        )}
      </div>

      {/* Abas principais */}
      <div
        role="tablist"
        aria-label="Categorias de efeitos"
        className="flex w-full items-center justify-center gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ABAS.map((aba) => (
          <button
            key={aba.id}
            type="button"
            role="tab"
            aria-selected={abaAtiva === aba.id}
            onClick={() => setAbaAtiva(aba.id)}
            className={cn(
              "shrink-0 px-3.5 text-xs font-bold tracking-wide",
              abaAtiva === aba.id ? "chip-efeito-ativo" : "chip-efeito",
            )}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}