import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/**
 * Limpeza horária de arquivos vencidos no bucket "quiosque".
 * Apaga exclusivamente pela API de Storage (nunca por DELETE direto em storage.objects).
 */
export const Route = createFileRoute("/api/public/jobs/limpar-quiosque")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const agoraSegundos = Math.floor(Date.now() / 1000);

        const { data: pastas, error: errPastas } = await supabaseAdmin.storage
          .from("quiosque")
          .list("", { limit: 1000 });

        if (errPastas) {
          return Response.json({ ok: false, error: errPastas.message }, { status: 500 });
        }

        const caminhosVencidos: string[] = [];

        for (const pasta of pastas ?? []) {
          if (!/^[0-9]{10,13}$/.test(pasta.name)) continue;
          const num = Number(pasta.name);
          const expiraSeg = pasta.name.length >= 13 ? Math.floor(num / 1000) : num;
          if (expiraSeg > agoraSegundos) continue;

          const { data: arquivos } = await supabaseAdmin.storage
            .from("quiosque")
            .list(pasta.name, { limit: 1000 });

          for (const arq of arquivos ?? []) {
            if (arq.name && !arq.name.startsWith(".")) {
              caminhosVencidos.push(`${pasta.name}/${arq.name}`);
            }
          }
        }

        let removidos = 0;
        for (let i = 0; i < caminhosVencidos.length; i += 100) {
          const lote = caminhosVencidos.slice(i, i + 100);
          const { error: errDel } = await supabaseAdmin.storage.from("quiosque").remove(lote);
          if (!errDel) removidos += lote.length;
        }

        return Response.json({
          ok: true,
          encontrados: caminhosVencidos.length,
          removidos,
        });
      },
    },
  },
});