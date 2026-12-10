import { estadoPublicoDe, type EstadoPublico } from "@/filtro/puros/telaInicial";

/** Reads only dados->app_no_ar. Any read failure returns app_no_ar=false (waiting page). */
export async function lerEstadoPublico(): Promise<EstadoPublico> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("configuracoes")
      .select("app_no_ar:dados->app_no_ar")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) return { app_no_ar: false };
    return estadoPublicoDe((data as { app_no_ar?: unknown }).app_no_ar);
  } catch {
    return { app_no_ar: false };
  }
}
