import { MOLDURAS, LUZES, APLIQUES, type EstadoEfeitos, type IdAplique, type IdMoldura, type IdLuz } from "@/config/filtro";

export interface OpcoesReveleSe {
  molduras: readonly IdMoldura[];
  apliques: readonly IdAplique[];
  luzes: readonly IdLuz[];
  palavras: readonly string[];
}

export function opcoesReveleSeDisponiveis(apliquesCarregados: readonly string[], palavras: readonly string[]): OpcoesReveleSe {
  return {
    molduras: MOLDURAS.map((m) => m.id),
    apliques: APLIQUES.filter((a) => apliquesCarregados.includes(a.id)).map((a) => a.id),
    luzes: LUZES.filter((l) => l.id !== "nenhuma").map((l) => l.id),
    palavras,
  };
}

export function mesmaCombinacao(a: EstadoEfeitos, b: EstadoEfeitos): boolean {
  return a.moldura === b.moldura && a.aplique === b.aplique && a.luz === b.luz &&
    a.grao === b.grao && a.palavraAtiva === b.palavraAtiva && a.palavraEscolhida === b.palavraEscolhida;
}

/** Bounded draws and deterministic fallback prevent repeated combinations even with a constant RNG. */
export function sortearReveleSe(atual: EstadoEfeitos, opcoes: OpcoesReveleSe,
  anterior: EstadoEfeitos | null, aleatorio: () => number = Math.random): EstadoEfeitos {
  const escolher = <T,>(lista: readonly T[], fallback: T): T =>
    lista[Math.min(lista.length - 1, Math.max(0, Math.floor(aleatorio() * lista.length)))] ?? fallback;
  const nova: EstadoEfeitos = {
    ...atual,
    moldura: escolher(opcoes.molduras, atual.moldura),
    aplique: escolher(opcoes.apliques.filter((a) => a !== "nenhum"), atual.aplique ?? "nenhum"),
    luz: escolher(opcoes.luzes.filter((l) => l !== "nenhuma"), atual.luz),
    grao: aleatorio() < 0.7 ? "leve" : "forte",
    palavraAtiva: opcoes.palavras.length > 0 ? true : atual.palavraAtiva,
    palavraEscolhida: escolher(opcoes.palavras, atual.palavraEscolhida),
  };
  if (anterior && mesmaCombinacao(nova, anterior)) nova.grao = nova.grao === "leve" ? "forte" : "leve";
  return nova;
}

export function movimentoCancelaDisparo(inicio: { x: number; y: number }, atual: { x: number; y: number }): boolean {
  return Math.hypot(atual.x - inicio.x, atual.y - inicio.y) > 10;
}