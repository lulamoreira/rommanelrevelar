import { capacidadesDaVersao, type VersaoFiltro } from "@/filtro/puros/versoes";

export type AbaAdmin = "resultados" | "cadastros" | "lojas" | "produtos" | "configuracoes" | "lgpd" | "erros" | "diagnostico";

export const ABAS_ADMIN: readonly { id: AbaAdmin; rotulo: string }[] = [
  { id: "resultados", rotulo: "Resultados" },
  { id: "cadastros", rotulo: "Cadastros" },
  { id: "lojas", rotulo: "Lojas" },
  { id: "produtos", rotulo: "Produtos" },
  { id: "configuracoes", rotulo: "Configurações" },
  { id: "lgpd", rotulo: "LGPD" },
  { id: "erros", rotulo: "Erros" },
  { id: "diagnostico", rotulo: "Diagnóstico" },
];

/** Abas visíveis; sem versão carregada (null) mostra só Resultados, sem assumir Completa. */
export function abasVisiveis(versao: VersaoFiltro | null): AbaAdmin[] {
  if (versao === null) return ["resultados"];
  const c = capacidadesDaVersao(versao);
  return ABAS_ADMIN.map((a) => a.id).filter((id) =>
    (id !== "lojas" || c.lojas) && (id !== "lgpd" || c.lgpdCompleta)
    && (id !== "produtos" || c.produtos) && (id !== "cadastros" || c.cadastro));
}
