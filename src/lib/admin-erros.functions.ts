import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { schemaFiltrosErros } from "./erros-app-schema";

export const listarErrosAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => schemaFiltrosErros.parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !admin) throw new Error("Acesso restrito");
    let query = context.supabase.from("erros_app").select("*", { count: "exact" });
    // Periods are store-local days, matching the SQL summary.
    if (data.inicio) query = query.gte("created_at", `${data.inicio}T00:00:00-03:00`);
    if (data.fim) query = query.lt("created_at", new Date(new Date(`${data.fim}T00:00:00-03:00`).getTime() + 86_400_000).toISOString());
    if (data.etapa) query = query.eq("etapa", data.etapa);
    if (data.plataforma) query = query.eq("plataforma", data.plataforma);
    if (data.loja) query = query.eq("loja", data.loja);
    const [lista, resumo] = await Promise.all([
      query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(data.pagina * 50, data.pagina * 50 + 49),
      context.supabase.rpc("resumo_erros_app", {
        ...(data.inicio ? { p_inicio: data.inicio } : {}), ...(data.fim ? { p_fim: data.fim } : {}),
        ...(data.etapa ? { p_etapa: data.etapa } : {}), ...(data.plataforma ? { p_plataforma: data.plataforma } : {}), ...(data.loja ? { p_loja: data.loja } : {}),
      }),
    ]);
    if (lista.error || resumo.error) throw new Error("Não foi possível carregar os erros. Tente novamente.");
    return { rows: lista.data ?? [], total: lista.count ?? 0, resumo: resumo.data as unknown as { etapa: string; mensagem: string; total: number }[] };
  });