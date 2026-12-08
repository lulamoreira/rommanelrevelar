import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { CONFIG_PADRAO, mesclarConfiguracoes } from "./config-dinamica";
import { limiteRetencao } from "./dados-legais";
import { STATUS_SOLICITACAO } from "./solicitacoes-lgpd-schema";

async function exigirAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Acesso restrito");
}

const COLUNAS_TITULAR = "id, created_at, nome, telefone, email, loja";

async function buscarSolicitacao(supabase: SupabaseClient<Database>, id: string) {
  const { data, error } = await supabase.from("solicitacoes_lgpd").select("id, email, telefone").eq("id", id).maybeSingle();
  if (error || !data) throw new Error("Pedido não encontrado.");
  return data;
}

/** Cadastros do mesmo e-mail ou celular do pedido (valores já validados pelo banco). */
async function cadastrosDoTitular(supabase: SupabaseClient<Database>, email: string, telefone: string) {
  const { data, error } = await supabase.from("cadastros").select(COLUNAS_TITULAR)
    .or(`email.eq.${email},telefone.eq.${telefone}`)
    .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(500);
  if (error) throw new Error("Não foi possível localizar os cadastros.");
  return data ?? [];
}

export const listarSolicitacoesAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ pagina: z.number().int().min(0).max(1_000_000).default(0) }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { data: rows, count, error } = await context.supabase.from("solicitacoes_lgpd").select("*", { count: "exact" })
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(data.pagina * 50, data.pagina * 50 + 49);
    if (error) throw new Error("Não foi possível carregar os pedidos.");
    return { rows: rows ?? [], total: count ?? 0 };
  });

export const atualizarSolicitacaoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    id: z.string().uuid(), status: z.enum(STATUS_SOLICITACAO), nota_interna: z.string().trim().max(2000).optional(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("solicitacoes_lgpd")
      .update({ status: data.status, ...(data.nota_interna !== undefined ? { nota_interna: data.nota_interna } : {}) }).eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar o pedido.");
    return { ok: true };
  });

export const localizarTitularAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const s = await buscarSolicitacao(context.supabase, data.id);
    return cadastrosDoTitular(context.supabase, s.email, s.telefone);
  });

export const excluirTitularAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), ids: z.array(z.string().uuid()).max(500) }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const s = await buscarSolicitacao(context.supabase, data.id);
    // Only delete what the admin confirmed and still belongs to this holder.
    const atuais = new Set((await cadastrosDoTitular(context.supabase, s.email, s.telefone)).map((c) => c.id));
    const alvo = data.ids.filter((id) => atuais.has(id));
    let excluidos = 0;
    if (alvo.length) {
      const { error, count } = await context.supabase.from("cadastros").delete({ count: "exact" }).in("id", alvo);
      if (error) throw new Error("Não foi possível excluir os cadastros.");
      excluidos = count ?? 0;
    }
    const { error: errStatus } = await context.supabase.from("solicitacoes_lgpd").update({ status: "concluida" }).eq("id", data.id);
    if (errStatus) throw new Error("Cadastros excluídos, mas não foi possível concluir o pedido.");
    return { excluidos };
  });

async function lerLimite(supabase: SupabaseClient<Database>) {
  const { data } = await supabase.from("configuracoes").select("dados").eq("id", 1).maybeSingle();
  const legais = mesclarConfiguracoes(CONFIG_PADRAO, data?.dados).dados_legais;
  return { limite: limiteRetencao(legais.data_fim_campanha, legais.retencao_meses), legais };
}

export const resumoRetencaoAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { limite, legais } = await lerLimite(context.supabase);
    const base = { data_fim_campanha: legais.data_fim_campanha, retencao_meses: legais.retencao_meses, limite: limite?.toISOString() ?? null };
    if (!limite || limite.getTime() > Date.now()) return { ...base, vencidos: 0 };
    const { count, error } = await context.supabase.from("cadastros").select("id", { count: "exact", head: true }).lte("created_at", limite.toISOString());
    if (error) throw new Error("Não foi possível calcular a retenção.");
    return { ...base, vencidos: count ?? 0 };
  });

export const eliminarVencidosAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { limite } = await lerLimite(context.supabase);
    if (!limite || limite.getTime() > Date.now()) return { excluidos: 0 };
    const { count, error } = await context.supabase.from("cadastros").delete({ count: "exact" }).lte("created_at", limite.toISOString());
    if (error) throw new Error("Não foi possível eliminar os cadastros vencidos.");
    return { excluidos: count ?? 0 };
  });
