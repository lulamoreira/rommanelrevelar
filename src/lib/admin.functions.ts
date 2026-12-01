import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { diaSaoPaulo } from "./cadastro-schema";

const dataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""));
export const filtrosAdminSchema = z.object({
  busca: z.string().trim().max(80).default(""), loja: z.string().regex(/^[A-Za-z0-9_-]{0,32}$/).default(""),
  inicio: dataSchema.default(""), fim: dataSchema.default(""), pagina: z.number().int().min(0).max(1_000_000).default(0),
}).refine((v) => !v.inicio || !v.fim || v.inicio <= v.fim, "O período final deve vir depois do inicial.");
export type FiltrosAdmin = z.infer<typeof filtrosAdminSchema>;
export const verificarAdmin = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) throw new Error("Não foi possível verificar seu acesso.");
    return data === true;
  });

// Queries executam com a identidade da pessoa, nunca com um cliente privilegiado.
export const listarCadastros = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => filtrosAdminSchema.parse(input))
  .handler(async ({ data: input, context }) => {
    const filtros = filtrosAdminSchema.parse(input);
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Acesso restrito");
    let query = context.supabase.from("cadastros").select("*", { count: "exact" });
    if (filtros.loja) query = query.eq("loja", filtros.loja);
    if (filtros.inicio) query = query.gte("dia", filtros.inicio);
    if (filtros.fim) query = query.lte("dia", filtros.fim);
    if (filtros.busca) {
      const termo = filtros.busca.replace(/[%_,().*\\]/g, "");
      if (termo) query = query.or(`nome.ilike.%${termo}%,email.ilike.%${termo}%,telefone.ilike.%${termo}%`);
    }
    const { data, error, count } = await query.order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(filtros.pagina * 50, filtros.pagina * 50 + 49);
    if (error) throw new Error("Não foi possível carregar os cadastros.");
    return { rows: data ?? [], total: count ?? 0 };
  });

const exportSchema = z.object({ filtros: filtrosAdminSchema,
  cursor: z.object({ created_at: z.string().datetime({ offset: true }), id: z.string().uuid() }).nullable(),
  ate: z.string().datetime({ offset: true }),
});
export const exportarLote = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => exportSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Acesso restrito");
    let query = context.supabase.from("cadastros").select("*").lte("created_at", data.ate);
    const f = data.filtros;
    if (f.loja) query = query.eq("loja", f.loja);
    if (f.inicio) query = query.gte("dia", f.inicio);
    if (f.fim) query = query.lte("dia", f.fim);
    if (f.busca) {
      const termo = f.busca.replace(/[%_,().*\\]/g, "");
      if (termo) query = query.or(`nome.ilike.%${termo}%,email.ilike.%${termo}%,telefone.ilike.%${termo}%`);
    }
    if (data.cursor) query = query.or(`created_at.lt.${data.cursor.created_at},and(created_at.eq.${data.cursor.created_at},id.lt.${data.cursor.id})`);
    const { data: rows, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, 999);
    if (error) throw new Error("Não foi possível exportar os cadastros.");
    return rows ?? [];
  });

export const totaisCadastros = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Acesso restrito");
    const hoje = diaSaoPaulo();
    const data = new Date(`${hoje}T12:00:00-03:00`); data.setUTCDate(data.getUTCDate() - 6);
    const semana = diaSaoPaulo(data);
    const [dia, sete] = await Promise.all([
      context.supabase.from("cadastros").select("id", { count: "exact", head: true }).eq("dia", hoje),
      context.supabase.from("cadastros").select("id", { count: "exact", head: true }).gte("dia", semana).lte("dia", hoje),
    ]);
    if (dia.error || sete.error) throw new Error("Não foi possível carregar os totais.");
    const lojas: { loja: string | null; total: number | null }[] = [];
    for (let inicio = 0; ; inicio += 1000) {
      const { data: lote, error } = await context.supabase.from("cadastros_totais_loja").select("loja,total")
        .order("loja", { ascending: true, nullsFirst: true }).range(inicio, inicio + 999);
      if (error) throw new Error("Não foi possível carregar as lojas.");
      lojas.push(...(lote ?? []));
      if (!lote || lote.length < 1000) break;
    }
    return { hoje: dia.count ?? 0, semana: sete.count ?? 0, lojas };
  });

export const excluirCadastro = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Acesso restrito");
    const { data: removido, error } = await context.supabase.from("cadastros").delete().eq("id", data.id).select("id");
    if (error || !removido?.length) throw new Error("Não foi possível excluir este cadastro.");
    return { ok: true };
  });