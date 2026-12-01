import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  CONFIG_PADRAO,
  mesclarConfiguracoes,
  schemaConfiguracao,
  schemaLojaInput,
  type ConfiguracaoSistema,
} from "./config-dinamica";

async function exigirAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Acesso restrito");
}

export interface ConfiguracaoAdminDTO {
  dados: ConfiguracaoSistema;
  atualizado_em: string | null;
  atualizado_por_email: string | null;
}

export const obterConfiguracaoAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ConfiguracaoAdminDTO> => {
    await exigirAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("configuracoes")
      .select("dados, atualizado_em, atualizado_por_email")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error("Não foi possível carregar as configurações.");
    return {
      dados: mesclarConfiguracoes(CONFIG_PADRAO, data?.dados),
      atualizado_em: data?.atualizado_em ?? null,
      atualizado_por_email: data?.atualizado_por_email ?? null,
    };
  });

export const salvarConfiguracaoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => schemaConfiguracao.parse(input))
  .handler(async ({ data, context }): Promise<ConfiguracaoAdminDTO> => {
    await exigirAdmin(context.supabase, context.userId);
    const { data: userRes } = await context.supabase.auth.getUser();
    const email = userRes.user?.email ?? null;
    const agora = new Date().toISOString();
    const jsonDados = data as unknown as NonNullable<Json>;

    const { error: errUp } = await context.supabase
      .from("configuracoes")
      .upsert(
        {
          id: 1,
          dados: jsonDados,
          atualizado_em: agora,
          atualizado_por: context.userId,
          atualizado_por_email: email,
        },
        { onConflict: "id" },
      );
    if (errUp) throw new Error("Não foi possível salvar as configurações.");

    const { error: errHist } = await context.supabase.from("configuracoes_historico").insert({
      dados: jsonDados,
      salvo_em: agora,
      salvo_por: context.userId,
      salvo_por_email: email,
    });
    if (errHist) throw new Error("Configuração salva, mas não foi possível registrar o histórico.");

    return {
      dados: data,
      atualizado_em: agora,
      atualizado_por_email: email,
    };
  });

const filtrosLojasSchema = z.object({
  busca: z.string().trim().max(80).default(""),
  pagina: z.number().int().min(0).max(1_000_000).default(0),
});

export const listarLojasAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => filtrosLojasSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    let query = context.supabase.from("lojas").select("*", { count: "exact" });
    if (data.busca) {
      const termo = data.busca.replace(/[%_,().*\\]/g, "");
      if (termo) {
        query = query.or(`codigo.ilike.%${termo}%,nome.ilike.%${termo}%,cidade.ilike.%${termo}%`);
      }
    }
    const { data: rows, error, count } = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(data.pagina * 50, data.pagina * 50 + 49);
    if (error) throw new Error("Não foi possível carregar as lojas.");
    return { rows: rows ?? [], total: count ?? 0 };
  });

export const listarCodigosLojasAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("lojas")
      .select("codigo, nome, ativa")
      .order("nome", { ascending: true })
      .limit(500);
    if (error) throw new Error("Não foi possível listar as lojas.");
    return data ?? [];
  });

const salvarLojaSchema = z.object({
  id: z.string().uuid().optional(),
  loja: schemaLojaInput,
});

export const salvarLojaAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => salvarLojaSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const payload = {
      codigo: data.loja.codigo,
      nome: data.loja.nome,
      cidade: data.loja.cidade,
      uf: data.loja.uf,
      ativa: data.loja.ativa,
      ajustes: data.loja.ajustes as unknown as NonNullable<Json>,
    };
    if (data.id) {
      const { data: atualizada, error } = await context.supabase
        .from("lojas")
        .update(payload)
        .eq("id", data.id)
        .select("*")
        .single();
      if (error) {
        if (error.code === "23505") throw new Error("Já existe uma loja com este código.");
        throw new Error("Não foi possível atualizar a loja.");
      }
      return atualizada;
    }
    const { data: criada, error } = await context.supabase
      .from("lojas")
      .insert(payload)
      .select("*")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("Já existe uma loja com este código.");
      throw new Error("Não foi possível criar a loja.");
    }
    return criada;
  });

export const alternarAtivaLojaAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), ativa: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("lojas")
      .update({ ativa: data.ativa })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível alterar o status da loja.");
    return { ok: true };
  });

const dataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""));
const filtrosMetricasSchema = z
  .object({
    inicio: dataSchema.default(""),
    fim: dataSchema.default(""),
    loja: z.string().regex(/^[A-Za-z0-9_-]{0,32}$/).default(""),
  })
  .refine((v) => !v.inicio || !v.fim || v.inicio <= v.fim, "O período final deve vir depois do inicial.");

export interface ResultadoMetricas {
  totais: {
    abriu: number;
    camera_ok: number;
    camera_negada: number;
    foto: number;
    video: number;
    cabine: number;
    boomerang: number;
    compartilhou: number;
    baixou: number;
    cadastro: number;
    taxa_cadastro_foto: number;
  };
  por_dia: { dia: string; abriu: number; foto: number; video: number; cadastro: number }[];
  por_loja: {
    loja: string;
    abriu: number;
    camera_ok: number;
    foto: number;
    video: number;
    compartilhou: number;
    baixou: number;
    cadastro: number;
  }[];
  ranking_palavras: { item: string; total: number }[];
  ranking_molduras: { item: string; total: number }[];
  ranking_apliques: { item: string; total: number }[];
}

export const obterMetricasAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => filtrosMetricasSchema.parse(input))
  .handler(async ({ data, context }): Promise<ResultadoMetricas> => {
    await exigirAdmin(context.supabase, context.userId);
    const { data: res, error } = await context.supabase.rpc("metricas", {
      ...(data.inicio ? { inicio: data.inicio } : {}),
      ...(data.fim ? { fim: data.fim } : {}),
      ...(data.loja ? { p_loja: data.loja } : {}),
    });
    if (error) throw new Error("Não foi possível carregar as métricas.");
    return res as unknown as ResultadoMetricas;
  });