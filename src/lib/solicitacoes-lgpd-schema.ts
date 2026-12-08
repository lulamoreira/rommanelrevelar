import { z } from "zod";

export const TIPOS_SOLICITACAO = [
  { id: "confirmacao", rotulo: "Confirmar se tratam meus dados" },
  { id: "acesso", rotulo: "Acessar meus dados" },
  { id: "correcao", rotulo: "Corrigir meus dados" },
  { id: "exclusao", rotulo: "Excluir meus dados" },
  { id: "revogacao", rotulo: "Revogar meu consentimento" },
  { id: "portabilidade", rotulo: "Portabilidade dos dados" },
  { id: "informacao", rotulo: "Informação sobre compartilhamento" },
] as const;
export type TipoSolicitacao = (typeof TIPOS_SOLICITACAO)[number]["id"];
const IDS = TIPOS_SOLICITACAO.map((t) => t.id) as [TipoSolicitacao, ...TipoSolicitacao[]];

export const STATUS_SOLICITACAO = ["aberta", "em_andamento", "concluida"] as const;
export type StatusSolicitacao = (typeof STATUS_SOLICITACAO)[number];

export const schemaSolicitacao = z.object({
  tipo: z.enum(IDS, { message: "Escolha o tipo do pedido." }),
  email: z.string().trim().toLowerCase().max(254).email("Informe um e-mail válido."),
  telefone: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^\d{10,11}$/, "Informe um celular com DDD (10 ou 11 dígitos).")),
  mensagem: z.string().trim().max(1000, "Use até 1000 caracteres.").default(""),
});
export type CamposSolicitacao = z.input<typeof schemaSolicitacao>;
export type Solicitacao = z.output<typeof schemaSolicitacao>;

export const MENSAGEM_PEDIDO_RECEBIDO = "Recebemos seu pedido. Responderemos em até 15 dias no e-mail informado.";

/** Envia só as colunas permitidas ao visitante; pedido repetido no mesmo dia conta como recebido. */
export async function enviarSolicitacao(
  dados: Solicitacao,
  inserir: (linha: Solicitacao) => PromiseLike<{ error: { code?: string } | null }>,
): Promise<void> {
  const { error } = await inserir({ tipo: dados.tipo, email: dados.email, telefone: dados.telefone, mensagem: dados.mensagem });
  if (error && error.code !== "23505") throw new Error("Não foi possível enviar o pedido.");
}
