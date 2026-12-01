import { useState } from "react";
import { z } from "zod";
import { Mail, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export function LoginAdmin() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  return <main className="admin-page min-h-dvh flex items-center justify-center px-5">
    <section className="w-full max-w-sm">
      <p className="admin-eyebrow">ROMMANEL · COLEÇÃO REVELAR</p>
      <h1 className="mt-3 text-3xl font-semibold">Acesso administrativo</h1>
      <form className="mt-8 flex flex-col gap-4" onSubmit={async (e) => {
        e.preventDefault();
        const resultado = z.string().trim().toLowerCase().email().safeParse(email);
        if (!resultado.success) { setMensagem("Informe um e-mail válido."); return; }
        setEnviando(true); setMensagem("");
        try {
          const { error } = await supabase.auth.signInWithOtp({ email: resultado.data,
            options: { emailRedirectTo: `${window.location.origin}/admin` } });
          setMensagem(error ? "Não foi possível enviar o link. Tente novamente em instantes." : "Confira seu e-mail: enviamos um link seguro para entrar.");
        } catch { setMensagem("Não foi possível conectar. Tente novamente."); }
        finally { setEnviando(false); }
      }}>
        <label className="admin-label" htmlFor="admin-email">E-mail<Input id="admin-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <Button type="submit" disabled={enviando}><Mail strokeWidth={1.5} />{enviando ? <LoaderCircle className="animate-spin" /> : "Receber link de acesso"}</Button>
        {mensagem && <p role="status" className="text-sm">{mensagem}</p>}
      </form>
    </section>
  </main>;
}