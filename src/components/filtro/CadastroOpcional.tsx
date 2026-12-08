import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Gift, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import type { EstadoEfeitos } from "@/config/filtro";
import { FolhaPolitica } from "@/components/privacidade/FolhaPolitica";
import { DADOS_LEGAIS_PADRAO, type DadosLegais } from "@/lib/dados-legais";
import { cn } from "@/lib/utils";
import { mascararTelefone, prepararCadastro, schemaCadastro, type CamposCadastro } from "@/lib/cadastro-schema";
import { BRINDE_PADRAO, brindeAtivoParaLoja, type BrindeConfig } from "@/lib/config-dinamica";
import { supabase } from "@/integrations/supabase/client";
import { registrarEvento } from "@/filtro/metricas";
import { registrarErroApp } from "@/filtro/errosApp";
import { toast } from "sonner";
import { SeletorLojaCadastro } from "./SeletorLojaCadastro";

interface RespostaBrinde {
  titulo?: string;
  descricao?: string;
  tipo?: string;
  validade?: string;
  regulamento_url?: string;
  codigo?: string | null;
  esgotado?: boolean;
}

export interface CadastroOpcionalProps {
  efeitos: EstadoEfeitos;
  brinde?: BrindeConfig;
  loja?: string | null;
  abertoControlado?: boolean;
  onAbertoChange?: ((aberto: boolean) => void) | undefined;
  dadosLegais?: DadosLegais;
  validadeHoras?: number;
}

function formatarValidade(iso: string | undefined): string | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

export default function CadastroOpcional({
  efeitos,
  brinde = BRINDE_PADRAO,
  loja: lojaProp = null,
  abertoControlado,
  onAbertoChange,
  dadosLegais = DADOS_LEGAIS_PADRAO,
  validadeHoras = 24,
}: CadastroOpcionalProps) {
  const [vendoPolitica, setVendoPolitica] = useState(false);
  const [abertoLocal, setAbertoLocal] = useState(false);
  const aberto = abertoControlado ?? abertoLocal;
  const setAberto = (valor: boolean) => {
    if (valor === aberto) return;
    if (onAbertoChange) onAbertoChange(valor);
    else setAbertoLocal(valor);
  };
  const [oculto, setOculto] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [brindeRecebido, setBrindeRecebido] = useState<RespostaBrinde | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const form = useForm<CamposCadastro, unknown, ReturnType<typeof schemaCadastro.parse>>({
    resolver: zodResolver(schemaCadastro), defaultValues: { nome: "", telefone: "", email: "", aceite_termos: false, aceite_comunicacoes: false, declara_maioridade: false, empresa: "" },
  });

  let lojaAtual = lojaProp;
  if (!lojaAtual) {
    try { lojaAtual = sessionStorage.getItem("revelar_codigo_loja"); } catch { /* opcional */ }
  }
  const [lojaEscolhida, setLojaEscolhida] = useState<string | null>(null);
  const temBrindeAtivo = brindeAtivoParaLoja(brinde, lojaEscolhida ?? lojaAtual);

  useEffect(() => { try { setOculto(sessionStorage.getItem("revelar-cadastro-dispensado") === "1"); } catch { /* Sem armazenamento, segue opcional. */ } }, []);
  const dispensar = () => { setOculto(true); try { sessionStorage.setItem("revelar-cadastro-dispensado", "1"); } catch { /* Não bloqueia a foto. */ } };
  const enviar = form.handleSubmit(async (campos) => {
    setErro(null);
    try {
      // Honeypot: nunca transmite nem grava entradas automatizadas identificadas.
      if (!campos.empresa) {
        const payload = prepararCadastro(campos, efeitos, lojaEscolhida);
        const { data, error } = await supabase.rpc("registrar_cadastro", {
          p_nome: payload.nome,
          p_telefone: payload.telefone,
          p_email: payload.email,
          p_aceite_termos: payload.aceite_termos,
          p_aceite_comunicacoes: payload.aceite_comunicacoes,
          p_maioridade: payload.declara_maioridade,
          p_versao_termo: payload.versao_termo,
          ...(payload.loja ? { p_loja: payload.loja } : {}),
          p_moldura: payload.moldura,
          p_aplique: payload.aplique,
          ...(payload.palavra ? { p_palavra: payload.palavra } : {}),
          p_dry_run: false,
        });
        if (error) throw error;
        const resp = data as { ok?: boolean; brinde?: RespostaBrinde | null } | null;
        if (resp?.brinde) setBrindeRecebido(resp.brinde);
        registrarEvento({
          tipo: "cadastro",
          loja: lojaEscolhida,
          moldura: efeitos.moldura,
          aplique: efeitos.aplique ?? "nenhum",
          palavra: efeitos.palavraAtiva ? efeitos.palavraEscolhida : null,
        });
      }
      setSucesso(true); setAberto(false); dispensar();
    } catch (falha) {
      registrarErroApp("cadastro", falha);
      setErro("Não foi possível enviar agora. Sua foto continua disponível; tente novamente.");
      toast.error("Não conseguimos enviar. Sua foto continua disponível.");
    }
  });

  const copiarCodigo = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch (falha) { registrarErroApp("cadastro", falha); toast.error("Não conseguimos copiar. Tente novamente."); }
  };

  const validadeFmt = formatarValidade(brindeRecebido?.validade);

  return <>
    {sucesso && (
      <div role="status" className="cadastro-success flex w-full flex-col items-center gap-2">
        <p>Pronto! Obrigada por se revelar com a gente ✨</p>
        {brindeRecebido?.esgotado && (
          <p className="text-xs font-medium text-papel/90">Os brindes desta ação esgotaram.</p>
        )}
        {brindeRecebido && !brindeRecebido.esgotado && (
          <div className="mt-1 flex w-full flex-col items-center gap-2 rounded-2xl bg-papel/95 p-3 text-ameixa-escura shadow-md">
            {brindeRecebido.titulo && <p className="text-xs font-semibold">{brindeRecebido.titulo}</p>}
            {brindeRecebido.descricao && <p className="text-xs text-ameixa-escura/80">{brindeRecebido.descricao}</p>}
            {brindeRecebido.codigo && (
              <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-ameixa/20 bg-ameixa/5 px-3 py-2">
                <span className="font-mono text-lg font-bold tracking-wider text-ameixa-escura">
                  {brindeRecebido.codigo}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => { if (brindeRecebido.codigo) void copiarCodigo(brindeRecebido.codigo); }}
                >
                  {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiado ? "Copiado" : "Copiar"}
                </Button>
              </div>
            )}
            {validadeFmt && <p className="text-[11px] text-ameixa-escura/70">Válido até {validadeFmt}</p>}
            {brindeRecebido.regulamento_url && (
              <a
                href={brindeRecebido.regulamento_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] underline text-ameixa"
              >
                Ver regulamento
              </a>
            )}
          </div>
        )}
      </div>
    )}
    {!oculto && <aside className="cadastro-convite">
      <p className="flex items-center justify-center gap-1.5">
        {temBrindeAtivo && <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span>{temBrindeAtivo && brinde.titulo ? brinde.titulo : "Quer receber as novidades da Coleção REVELAR?"}</span>
      </p>
      <div className="flex items-center justify-center gap-3">
        <Button variant="camera" className="cadastro-convite-button" onClick={() => setAberto(true)}>
          {temBrindeAtivo ? "Quero meu brinde" : "Quero receber"}
        </Button>
        <Button variant="link" className="text-papel text-xs" onClick={dispensar}>Agora não</Button>
      </div>
    </aside>}
    <Drawer open={aberto} onOpenChange={(v) => { if (!v) setVendoPolitica(false); setAberto(v); }} shouldScaleBackground={false}>
      <DrawerContent className={cn("cadastro-sheet", vendoPolitica && "is-politica")}>
        {vendoPolitica && <FolhaPolitica inline dadosLegais={dadosLegais} validadeHoras={validadeHoras} rotuloVoltar="Voltar ao cadastro" onVoltar={() => setVendoPolitica(false)} />}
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
            <SeletorLojaCadastro inicial={lojaAtual} valor={lojaEscolhida} onChange={setLojaEscolhida} />
            <label className="cadastro-consent">
              <input type="checkbox" {...form.register("aceite_termos")} aria-invalid={Boolean(form.formState.errors.aceite_termos)} />
              <span>Li e concordo com a <button type="button" className="link-privacidade font-semibold" onClick={() => setVendoPolitica(true)}>Política de Privacidade</button> do Filtro REVELAR</span>
            </label>
            {form.formState.errors.aceite_termos && <p role="alert" className="cadastro-field-error">{form.formState.errors.aceite_termos.message}</p>}
            <label className="cadastro-consent">
              <input type="checkbox" {...form.register("aceite_comunicacoes")} aria-invalid={Boolean(form.formState.errors.aceite_comunicacoes)} />
              <span>Autorizo a Rommanel a me enviar novidades e ofertas por WhatsApp, SMS e e-mail</span>
            </label>
            {form.formState.errors.aceite_comunicacoes && <p role="alert" className="cadastro-field-error">{form.formState.errors.aceite_comunicacoes.message}</p>}
            <label className="cadastro-consent">
              <input type="checkbox" {...form.register("declara_maioridade")} aria-invalid={Boolean(form.formState.errors.declara_maioridade)} />
              <span>Declaro ter 18 anos ou mais</span>
            </label>
            {form.formState.errors.declara_maioridade && <p role="alert" className="cadastro-field-error">{form.formState.errors.declara_maioridade.message}</p>}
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