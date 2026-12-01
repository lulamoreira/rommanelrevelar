import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { URL_POLITICA_PRIVACIDADE, type EstadoEfeitos } from "@/config/filtro";
import { mascararTelefone, prepararCadastro, schemaCadastro, type CamposCadastro } from "@/lib/cadastro-schema";
import { supabase } from "@/integrations/supabase/client";
import { registrarEvento } from "@/filtro/metricas";

export interface CadastroOpcionalProps { efeitos: EstadoEfeitos }
export default function CadastroOpcional({ efeitos }: CadastroOpcionalProps) {
  const [aberto, setAberto] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const form = useForm<CamposCadastro, unknown, ReturnType<typeof schemaCadastro.parse>>({
    resolver: zodResolver(schemaCadastro), defaultValues: { nome: "", telefone: "", email: "", aceite_termos: false, empresa: "" },
  });
  useEffect(() => { try { setOculto(sessionStorage.getItem("revelar-cadastro-dispensado") === "1"); } catch { /* Sem armazenamento, segue opcional. */ } }, []);
  const dispensar = () => { setOculto(true); try { sessionStorage.setItem("revelar-cadastro-dispensado", "1"); } catch { /* Não bloqueia a foto. */ } };
  const enviar = form.handleSubmit(async (campos) => {
    setErro(null);
    try {
      // Honeypot: nunca transmite nem grava entradas automatizadas identificadas.
      if (!campos.empresa) {
        let loja: string | null = null;
        try { loja = sessionStorage.getItem("revelar_codigo_loja"); } catch { /* Loja é opcional. */ }
        const payload = prepararCadastro(campos, efeitos, loja);
        const { error } = await supabase.from("cadastros").insert(payload);
        if (error && error.code !== "23505") throw new Error("Falha no envio");
        registrarEvento({
          tipo: "cadastro",
          loja,
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      }
      setSucesso(true); setAberto(false); dispensar();
    } catch { setErro("Não foi possível enviar agora. Sua foto continua disponível; tente novamente."); }
  });
  return <>
    {sucesso && <p role="status" className="cadastro-success">Pronto! Obrigada por se revelar com a gente ✨</p>}
    {!oculto && <aside className="cadastro-convite">
      <p>Quer receber as novidades da Coleção REVELAR?</p>
      <div className="flex items-center justify-center gap-3">
        <Button variant="camera" className="cadastro-convite-button" onClick={() => setAberto(true)}>Quero receber</Button>
        <Button variant="link" className="text-papel text-xs" onClick={dispensar}>Agora não</Button>
      </div>
    </aside>}
    <Drawer open={aberto} onOpenChange={setAberto} shouldScaleBackground={false}>
      <DrawerContent className="cadastro-sheet">
        <div className="cadastro-sheet-inner">
          <Button variant="camera" className="cadastro-close" aria-label="Fechar cadastro" onClick={() => setAberto(false)}><X strokeWidth={1.5} /></Button>
          <DrawerTitle className="text-xl leading-tight">Novidades da Coleção REVELAR</DrawerTitle>
          <DrawerDescription className="mt-2 text-sm text-ameixa-escura/75">Queremos conhecer você.</DrawerDescription>
          <form onSubmit={(e) => {
            if (form.getValues("empresa")) { e.preventDefault(); setSucesso(true); setAberto(false); dispensar(); return; }
            void enviar(e);
          }} className="mt-5 flex flex-col gap-3" noValidate>
            <label htmlFor="cadastro-nome" className="cadastro-label">Nome
              <Input id="cadastro-nome" autoComplete="name" maxLength={80} {...form.register("nome")} aria-invalid={Boolean(form.formState.errors.nome)} />
              {form.formState.errors.nome && <span role="alert">{form.formState.errors.nome.message}</span>}
            </label>
            <label htmlFor="cadastro-telefone" className="cadastro-label">Celular
              <Input id="cadastro-telefone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(XX) XXXXX-XXXX"
                {...form.register("telefone")} onChange={(e) => form.setValue("telefone", mascararTelefone(e.target.value), { shouldValidate: form.formState.isSubmitted })} aria-invalid={Boolean(form.formState.errors.telefone)} />
              {form.formState.errors.telefone && <span role="alert">{form.formState.errors.telefone.message}</span>}
            </label>
            <label htmlFor="cadastro-email" className="cadastro-label">E-mail
              <Input id="cadastro-email" type="email" inputMode="email" autoComplete="email" maxLength={254} {...form.register("email")} aria-invalid={Boolean(form.formState.errors.email)} />
              {form.formState.errors.email && <span role="alert">{form.formState.errors.email.message}</span>}
            </label>
            <div className="cadastro-honeypot" aria-hidden="true"><label>Empresa<Input tabIndex={-1} autoComplete="off" {...form.register("empresa")} /></label></div>
            <label className="cadastro-consent">
              <input type="checkbox" {...form.register("aceite_termos")} />
              <span>Li e concordo com a <a href={URL_POLITICA_PRIVACIDADE} target="_blank" rel="noopener noreferrer">Política de Privacidade</a> e autorizo a Rommanel a usar meus dados para me enviar novidades e ofertas.</span>
            </label>
            {form.formState.errors.aceite_termos && <p role="alert" className="cadastro-field-error">{form.formState.errors.aceite_termos.message}</p>}
            <p className="text-xs text-ameixa-escura/70">Você pode pedir a exclusão dos seus dados a qualquer momento.</p>
            {erro && <p role="alert" className="cadastro-field-error">{erro}</p>}
            <Button type="submit" disabled={form.formState.isSubmitting} className="btn-primario-campanha w-full">
              {form.formState.isSubmitting && <LoaderCircle className="animate-spin" />} {form.formState.isSubmitting ? "Enviando…" : "Enviar"}
            </Button>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  </>;
}