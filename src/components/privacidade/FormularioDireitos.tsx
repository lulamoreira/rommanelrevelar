import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { mascararTelefone } from "@/lib/cadastro-schema";
import {
  MENSAGEM_PEDIDO_RECEBIDO, TIPOS_SOLICITACAO, enviarSolicitacao, schemaSolicitacao,
  type CamposSolicitacao, type Solicitacao,
} from "@/lib/solicitacoes-lgpd-schema";

/** Formulário do art. 18: o visitante só insere o pedido; nada é lido de volta. */
export function FormularioDireitos() {
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const form = useForm<CamposSolicitacao, unknown, Solicitacao>({
    resolver: zodResolver(schemaSolicitacao),
    defaultValues: { tipo: "acesso", email: "", telefone: "", mensagem: "" },
  });
  const erros = form.formState.errors;
  const enviar = form.handleSubmit(async (dados) => {
    setErro(null);
    try {
      await enviarSolicitacao(dados, (linha) => supabase.from("solicitacoes_lgpd").insert(linha));
      setEnviado(true);
    } catch {
      setErro("Não foi possível enviar agora. Tente novamente em instantes.");
    }
  });

  if (enviado) {
    return <p role="status" className="direitos-sucesso"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />{MENSAGEM_PEDIDO_RECEBIDO}</p>;
  }
  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="flex flex-col gap-3">
      <label className="cadastro-label" htmlFor="direitos-tipo">Tipo do pedido
        <select id="direitos-tipo" className="direitos-select" {...form.register("tipo")}>
          {TIPOS_SOLICITACAO.map((t) => <option key={t.id} value={t.id}>{t.rotulo}</option>)}
        </select>
        {erros.tipo && <span role="alert">{erros.tipo.message}</span>}
      </label>
      <label className="cadastro-label" htmlFor="direitos-email">E-mail
        <Input id="direitos-email" type="email" autoComplete="email" maxLength={254} {...form.register("email")} aria-invalid={Boolean(erros.email)} />
        {erros.email && <span role="alert">{erros.email.message}</span>}
      </label>
      <label className="cadastro-label" htmlFor="direitos-telefone">Celular
        <Input id="direitos-telefone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(XX) XXXXX-XXXX"
          {...form.register("telefone")} onChange={(e) => form.setValue("telefone", mascararTelefone(e.target.value), { shouldValidate: form.formState.isSubmitted })}
          aria-invalid={Boolean(erros.telefone)} />
        {erros.telefone && <span role="alert">{erros.telefone.message}</span>}
      </label>
      <label className="cadastro-label" htmlFor="direitos-mensagem">Mensagem (opcional)
        <textarea id="direitos-mensagem" rows={4} maxLength={1000} className="direitos-textarea" {...form.register("mensagem")} />
        {erros.mensagem && <span role="alert">{erros.mensagem.message}</span>}
      </label>
      {erro && <p role="alert" className="cadastro-field-error">{erro}</p>}
      <Button type="submit" disabled={form.formState.isSubmitting} className="btn-primario-campanha w-full">
        {form.formState.isSubmitting && <LoaderCircle className="animate-spin" />}
        {form.formState.isSubmitting ? "Enviando…" : "Enviar pedido"}
      </Button>
    </form>
  );
}
