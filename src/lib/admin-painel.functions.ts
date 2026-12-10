import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { normalizarVersao, versaoParaSalvar } from "@/filtro/puros/versoes";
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
  pode_trocar_versao: boolean;
  atualizado_em: string | null;
  atualizado_por_email: string | null;
}

export const obterConfiguracaoAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ConfiguracaoAdminDTO> => {
    await exigirAdmin(context.supabase, context.userId);
    const [{ data, error }, historico, dono] = await Promise.all([
      context.supabase.from("configuracoes").select("dados, atualizado_em").eq("id", 1).maybeSingle(),
      context.supabase.from("configuracoes_historico").select("salvo_em, salvo_por_email")
        .order("salvo_em", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle(),
      context.supabase.rpc("e_dono_do_app"),
    ]);
    if (error || historico.error || dono.error) throw new Error("Não foi possível carregar as configurações.");
    return {
      dados: mesclarConfiguracoes(CONFIG_PADRAO, data?.dados),
      pode_trocar_versao: dono.data === true,
      atualizado_em: historico.data?.salvo_em ?? data?.atualizado_em ?? null,
      atualizado_por_email: historico.data?.salvo_por_email ?? null,
    };
  });

export const salvarConfiguracaoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => schemaConfiguracao.parse(input))
  .handler(async ({ data, context }): Promise<ConfiguracaoAdminDTO> => {
    await exigirAdmin(context.supabase, context.userId);
    const dono = await context.supabase.rpc("e_dono_do_app");
    if (dono.error) throw new Error("Não foi possível verificar a permissão para salvar.");
    const podeTrocar = dono.data === true;
    let versaoAtual = data.versao;
    let appNoArAtual = data.app_no_ar;
    if (!podeTrocar) {
      const atual = await context.supabase.from("configuracoes").select("dados").eq("id", 1).single();
      if (atual.error) throw new Error("Não foi possível carregar a versão atual.");
      const salvo = mesclarConfiguracoes(CONFIG_PADRAO, atual.data.dados);
      versaoAtual = normalizarVersao(salvo.versao);
      appNoArAtual = salvo.app_no_ar;
    }
    // Versão e chave "App no ar" são do dono: para os demais, prevalece o valor salvo.
    const dadosParaSalvar = {
      ...data,
      versao: versaoParaSalvar(versaoAtual, data.versao, podeTrocar),
      app_no_ar: podeTrocar ? data.app_no_ar : appNoArAtual,
    };
    const { data: userRes } = await context.supabase.auth.getUser();
    const email = userRes.user?.email ?? null;
    const agora = new Date().toISOString();
    const jsonDados = dadosParaSalvar as unknown as NonNullable<Json>;

    const { error: errUp } = await context.supabase
      .from("configuracoes")
      .upsert(
        {
          id: 1,
          dados: jsonDados,
          atualizado_em: agora,
        },
        { onConflict: "id" },
      );
    if (errUp) {
      if (errUp.code === "42501") {
        throw new Error(errUp.message.includes("ligar ou desligar")
          ? "Somente o responsável pelo contrato pode ligar ou desligar o app."
          : "Somente o responsável pelo contrato pode trocar a versão do app.");
      }
      throw new Error("Não foi possível salvar as configurações.");
    }

    // Database trigger writes the private history atomically with this configuration.

    return {
      dados: dadosParaSalvar,
      pode_trocar_versao: podeTrocar,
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
      .select("codigo, nome, cidade, uf, ativa")
      .order("nome", { ascending: true })
      .limit(5000);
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

const importarLojasSchema = z.object({
  lojas: z.array(z.object({
    codigo: schemaLojaInput.shape.codigo,
    nome: schemaLojaInput.shape.nome,
    cidade: schemaLojaInput.shape.cidade,
    uf: schemaLojaInput.shape.uf,
  })).min(1).max(1000),
});

/** Cria em lote as lojas confirmadas na prévia; códigos já existentes são ignorados. */
export const importarLojasAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => importarLojasSchema.parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const linhas = data.lojas.map((l) => ({ ...l, ativa: true, ajustes: {} as NonNullable<Json> }));
    const { data: criadas, error } = await context.supabase
      .from("lojas")
      .upsert(linhas, { onConflict: "codigo", ignoreDuplicates: true })
      .select("id");
    if (error) throw new Error("Não foi possível importar as lojas.");
    return { criadas: criadas?.length ?? 0 };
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
    espera_abriu?: number;
    espera_loja?: number;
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
export interface ContagemDadosTeste { eventos: number; erros: number; cadastros: number; cupons_liberados: number }

const MSG_DONO_ZERAR = "Somente o responsável pelo contrato pode zerar os dados.";

/** Contagem prévia (count exato, sem baixar linhas) do que o "Zerar dados de teste" apagará. */
export const contarDadosTesteAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContagemDadosTeste> => {
    await exigirAdmin(context.supabase, context.userId);
    const [ev, er, ca, cu] = await Promise.all([
      context.supabase.from("eventos").select("id", { count: "exact", head: true }),
      context.supabase.from("erros_app").select("id", { count: "exact", head: true }),
      context.supabase.from("cadastros").select("id", { count: "exact", head: true }),
      context.supabase.from("cupons").select("id", { count: "exact", head: true }).or("cadastro_id.not.is.null,usado_em.not.is.null"),
    ]);
    if (ev.error || er.error || ca.error || cu.error) throw new Error("Não foi possível contar os dados.");
    return { eventos: ev.count ?? 0, erros: er.count ?? 0, cadastros: ca.count ?? 0, cupons_liberados: cu.count ?? 0 };
  });

/** Apaga métricas, erros e cadastros; só o dono do app (verificado no banco). */
export const zerarDadosTesteAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContagemDadosTeste> => {
    const { data, error } = await context.supabase.rpc("zerar_dados_teste");
    if (error) throw new Error(error.code === "42501" ? MSG_DONO_ZERAR : "Não foi possível zerar os dados.");
    const r = (data ?? {}) as Record<string, unknown>;
    const n = (k: string) => (typeof r[k] === "number" ? (r[k] as number) : 0);
    return { eventos: n("eventos"), erros: n("erros"), cadastros: n("cadastros"), cupons_liberados: n("cupons_liberados") };
  });
