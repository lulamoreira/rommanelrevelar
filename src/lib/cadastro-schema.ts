import { z } from "zod";
import { VERSAO_TERMO, type EstadoEfeitos } from "@/config/filtro";

export const schemaCadastro = z.object({
  nome: z.string().trim().min(2, "Informe seu nome (mínimo 2 caracteres).").max(80, "Use até 80 caracteres."),
  telefone: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^\d{10,11}$/, "Informe um celular com DDD (10 ou 11 dígitos).")),
  email: z.string().trim().toLowerCase().max(254).email("Informe um e-mail válido."),
  aceite_termos: z.boolean().refine((v) => v === true, "Para enviar, confirme que leu e concorda com a Política de Privacidade."),
  aceite_comunicacoes: z.boolean().refine((v) => v === true, "Para enviar, autorize o envio de novidades."),
  declara_maioridade: z.boolean().refine((v) => v === true, "O cadastro é só para maiores de 18 anos."),
  empresa: z.string().max(200).default(""),
});
export type CamposCadastro = z.input<typeof schemaCadastro>;
export function mascararTelefone(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length < 3) return d ? `(${d}` : "";
  const resto = d.slice(2);
  const divisor = d.length > 10 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${resto.slice(0, divisor)}${resto.length > divisor ? `-${resto.slice(divisor)}` : ""}`;
}
export function prepararCadastro(input: unknown, efeitos: EstadoEfeitos, loja: string | null) {
  const dados = schemaCadastro.parse(input);
  return { nome: dados.nome, telefone: dados.telefone, email: dados.email, aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: true,
    versao_termo: VERSAO_TERMO, loja: loja && /^[A-Za-z0-9_-]{1,32}$/.test(loja) ? loja : null,
    moldura: efeitos.moldura, aplique: efeitos.aplique ?? "nenhum",
    palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null };
}
export function diaSaoPaulo(data = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(data);
}
export function escaparCelulaCsv(v: unknown): string {
  let s = v == null ? "" : String(v);
  // Impede fórmulas ao abrir dados enviados por visitantes no Excel.
  if (/^[\s]*[=+@-]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
export function gerarCsvCadastros(rows: readonly Record<string, unknown>[]): string {
  const colunas = ["created_at", "nome", "telefone", "email", "loja", "moldura", "aplique", "palavra", "aceite_termos", "aceite_comunicacoes", "declara_maioridade", "versao_termo"];
  return "\uFEFF" + [colunas.join(";"), ...rows.map((r) => colunas.map((c) => escaparCelulaCsv(r[c])).join(";"))].join("\r\n");
}