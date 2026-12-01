import { z } from "zod";
import { PRESET_INICIAL, PADROES_APLIQUE, type EstadoEfeitos } from "@/config/filtro";

export const schemaEfeitosIniciais = z.object({
  moldura: z.enum(["filme", "polaroid", "post", "capa", "livre"]).catch("filme"),
  aplique: z.enum(["nenhum", "polaroid", "instax", "bicamera"]).catch("nenhum"),
  luz: z.enum(["nenhuma", "dourada", "rosa", "brilho"]).catch("brilho"),
  grao: z.enum(["desligado", "leve", "forte"]).catch("desligado"),
  palavra: z.enum(["desligada", "sortear"]).catch("desligada"),
  flash: z.boolean().catch(false),
});

export type EfeitosIniciais = z.infer<typeof schemaEfeitosIniciais>;
export const EFEITOS_INICIAIS_PADRAO: EfeitosIniciais = schemaEfeitosIniciais.parse({});

/** Missing store fields inherit; explicitly invalid values use the safe code default. */
export function mesclarEfeitosIniciais(base: EfeitosIniciais, camada: unknown): EfeitosIniciais {
  if (camada === undefined) return { ...base };
  if (!camada || typeof camada !== "object" || Array.isArray(camada)) return { ...EFEITOS_INICIAIS_PADRAO };
  return schemaEfeitosIniciais.parse({ ...base, ...camada });
}

export function estadoDosEfeitosIniciais(iniciais: EfeitosIniciais): EstadoEfeitos {
  return { ...PRESET_INICIAL, moldura: iniciais.moldura, aplique: iniciais.aplique,
    luz: iniciais.luz, grao: iniciais.grao, flash: iniciais.flash,
    palavraAtiva: iniciais.palavra === "sortear", transformacaoAplique: { ...PADROES_APLIQUE[iniciais.moldura] } };
}