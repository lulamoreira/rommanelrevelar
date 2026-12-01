import { APLIQUES, LUZES, MOLDURAS, PALAVRAS_ESTILO, type EstadoEfeitos } from "@/config/filtro";
export type CategoriaEfeito = "moldura" | "aplique" | "luz" | "flash" | "grao" | "palavra";
export const CATEGORIAS: readonly { id: CategoriaEfeito; nome: string }[] = [
  { id: "moldura", nome: "Moldura" }, { id: "aplique", nome: "Aplique" }, { id: "luz", nome: "Luz" },
  { id: "flash", nome: "Flash" }, { id: "grao", nome: "Grão" }, { id: "palavra", nome: "Palavra" },
];
export interface OpcaoCamera {
  id: string;
  nome: string;
  parcial: Partial<EstadoEfeitos>;
  icone?: "dado" | "raio" | "sem-raio";
  sortear?: boolean;
  palavra?: string;
}
export function obterOpcoes(
  categoria: CategoriaEfeito,
  palavras: readonly string[] = PALAVRAS_ESTILO,
): readonly OpcaoCamera[] {
  switch (categoria) {
    case "aplique": return [{ id: "nenhum", nome: "Nenhum", parcial: { aplique: "nenhum" } },
      ...APLIQUES.map((a) => ({ id: a.id, nome: a.nome, parcial: { aplique: a.id } }))];
    case "moldura": return MOLDURAS.map((m) => ({ id: m.id, nome: m.nome, parcial: { moldura: m.id } }));
    case "luz": return [...LUZES].sort((a, b) => Number(b.id === "nenhuma") - Number(a.id === "nenhuma"))
      .map((l) => ({ id: l.id, nome: l.nome, parcial: { luz: l.id } }));
    case "flash": return [
      { id: "off", nome: "Desligado", parcial: { flash: false }, icone: "sem-raio" },
      { id: "on", nome: "Flashes", parcial: { flash: true }, icone: "raio" },
    ];
    case "grao": return [
      { id: "desligado", nome: "Nenhum", parcial: { grao: "desligado" } },
      { id: "leve", nome: "Leve", parcial: { grao: "leve" } },
      { id: "forte", nome: "Forte", parcial: { grao: "forte" } },
    ];
    case "palavra": return [
      { id: "off", nome: "Sem palavra", parcial: { palavraAtiva: false } },
      { id: "sortear", nome: "Sortear", parcial: { palavraAtiva: true }, icone: "dado", sortear: true },
      ...palavras.map((p) => ({ id: p, nome: p.charAt(0) + p.slice(1).toLowerCase(),
        palavra: p, parcial: { palavraAtiva: true, palavraEscolhida: p } })),
    ];
  }
}
export function opcaoSelecionada(o: OpcaoCamera, efeitos: EstadoEfeitos): boolean {
  return !o.sortear && Object.entries(o.parcial).every(([chave, valor]) =>
    (chave === "aplique" ? efeitos.aplique ?? "nenhum" : efeitos[chave as keyof EstadoEfeitos]) === valor);
}
