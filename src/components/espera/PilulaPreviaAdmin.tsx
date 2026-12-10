import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { decidirTela } from "@/filtro/puros/telaInicial";
import { ativarPreviaAdmin } from "@/lib/previa-admin";

/** Client-only: shown solely to a session with a verified admin role. */
export function PilulaPreviaAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user.id;
        if (!uid) return;
        const r = await supabase.rpc("has_role", { _user_id: uid, _role: "admin" });
        if (!vivo || r.data !== true) return;
        setAdmin(true);
        const pedida = new URLSearchParams(window.location.search).get("previa") === "1";
        if (decidirTela({ appNoAr: false, previaPedida: pedida, ehAdmin: true }) === "app") ativarPreviaAdmin();
      } catch {
        // No admin check: visitor keeps the waiting page.
      }
    })();
    return () => { vivo = false; };
  }, []);
  if (!admin) return null;
  return (
    <button type="button" className="espera-pilula" onClick={ativarPreviaAdmin}>
      <Eye className="h-4 w-4" aria-hidden="true" /> Prévia de admin · abrir o app
    </button>
  );
}
