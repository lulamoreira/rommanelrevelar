import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { schemaProdutoInput } from "./config-dinamica";

async function exigirAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Acesso restrito");
}

export const listarProdutosAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        busca: z.string().trim().max(80).default(""),
        pagina: z.number().int().min(0).max(1_000_000).default(0),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    let query = context.supabase.from("produtos").select("*", { count: "exact" });
    if (data.busca) {
      const termo = data.busca.replace(/[%_,().*\\]/g, "");
      if (termo) query = query.ilike("nome", `%${termo}%`);
    }
    const { data: rows, error, count } = await query
      .order("ordem", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(data.pagina * 50, data.pagina * 50 + 49);
    if (error) throw new Error("Não foi possível carregar os produtos.");
    return { rows: rows ?? [], total: count ?? 0 };
  });

export const salvarProdutoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid().optional(), produto: schemaProdutoInput }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const payload = {
      nome: data.produto.nome,
      preco_texto: data.produto.preco_texto || null,
      link: data.produto.link,
      imagem_url: data.produto.imagem_url,
      palavras: data.produto.palavras,
      lojas: data.produto.lojas,
      destaque: data.produto.destaque,
      ativo: data.produto.ativo,
      ordem: data.produto.ordem,
    };
    if (data.id) {
      const { data: atualizado, error } = await context.supabase
        .from("produtos")
        .update(payload)
        .eq("id", data.id)
        .select("*")
        .single();
      if (error) throw new Error("Não foi possível atualizar o produto.");
      return atualizado;
    }
    const { data: criado, error } = await context.supabase
      .from("produtos")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw new Error("Não foi possível criar o produto.");
    return criado;
  });

export const alternarAtivoProdutoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), ativo: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("produtos")
      .update({ ativo: data.ativo })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível alterar o status do produto.");
    return { ok: true };
  });

export const reordenarProdutosAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ itens: z.array(z.object({ id: z.string().uuid(), ordem: z.number().int().min(0) })).max(100) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    for (const item of data.itens) {
      const { error } = await context.supabase
        .from("produtos")
        .update({ ordem: item.ordem })
        .eq("id", item.id);
      if (error) throw new Error("Não foi possível reordenar os produtos.");
    }
    return { ok: true };
  });

export const excluirProdutoAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("produtos").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir o produto.");
    return { ok: true };
  });

export const obterEstoqueCuponsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const [totRes, dispRes] = await Promise.all([
      context.supabase.from("cupons").select("id", { count: "exact", head: true }),
      context.supabase.from("cupons").select("id", { count: "exact", head: true }).is("cadastro_id", null),
    ]);
    if (totRes.error || dispRes.error) throw new Error("Não foi possível consultar o estoque de cupons.");
    const total = totRes.count ?? 0;
    const disponiveis = dispRes.count ?? 0;
    return { total, disponiveis, usados: Math.max(0, total - disponiveis) };
  });

export const importarCuponsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        codigos: z.array(z.string().trim().min(2).max(64)).min(1).max(2000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const unicos = Array.from(new Set(data.codigos));
    const { data: inseridos, error } = await context.supabase
      .from("cupons")
      .upsert(
        unicos.map((codigo) => ({ codigo })),
        { onConflict: "codigo", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error("Não foi possível importar os cupons.");
    const qtdInseridos = inseridos?.length ?? 0;
    return { inseridos: qtdInseridos, ignorados: Math.max(0, unicos.length - qtdInseridos) };
  });

export const contarArquivosVencidosQuiosqueAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const agoraSegundos = Math.floor(Date.now() / 1000);

    const { data: pastas, error } = await supabaseAdmin.storage
      .from("quiosque")
      .list("", { limit: 1000 });
    if (error) throw new Error("Não foi possível verificar o armazenamento do quiosque.");

    let vencidos = 0;
    let ativos = 0;
    for (const pasta of pastas ?? []) {
      if (!/^[0-9]{10,13}$/.test(pasta.name)) continue;
      const num = Number(pasta.name);
      const expiraSeg = pasta.name.length >= 13 ? Math.floor(num / 1000) : num;
      const { data: arquivos } = await supabaseAdmin.storage
        .from("quiosque")
        .list(pasta.name, { limit: 1000 });
      const qtd = (arquivos ?? []).filter((a) => a.name && !a.name.startsWith(".")).length;
      if (expiraSeg <= agoraSegundos) vencidos += qtd;
      else ativos += qtd;
    }
    return { vencidos, ativos };
  });