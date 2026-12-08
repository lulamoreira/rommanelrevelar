import { Input } from "@/components/ui/input";
import { cnpjValido, mascararCnpj, type DadosLegais } from "@/lib/dados-legais";

export interface CamposDadosLegaisProps {
  valor: DadosLegais;
  onChange: (valor: DadosLegais) => void;
  desabilitado?: boolean;
}

type CampoTexto = Exclude<keyof DadosLegais, "retencao_meses">;

/** Dados públicos da empresa usados na política; o contato do encarregado é público por lei (art. 41 da LGPD). */
export function CamposDadosLegais({ valor, onChange, desabilitado = false }: CamposDadosLegaisProps) {
  const set = <K extends keyof DadosLegais>(k: K, v: DadosLegais[K]) => onChange({ ...valor, [k]: v });
  const texto = (k: CampoTexto, rotulo: string, extra: { type?: string; max?: number; erro?: string | null; mascara?: boolean } = {}) => (
    <label className="admin-label">{rotulo}
      <Input type={extra.type ?? "text"} value={valor[k]} maxLength={extra.max ?? 160} disabled={desabilitado}
        inputMode={extra.mascara ? "numeric" : undefined} aria-invalid={Boolean(extra.erro)}
        onChange={(e) => set(k, extra.mascara ? mascararCnpj(e.target.value) : e.target.value)} />
      {extra.erro && <span role="alert" className="text-xs text-destructive">{extra.erro}</span>}
    </label>
  );
  const erroCnpj = (v: string) => (v && !cnpjValido(v) ? "CNPJ inválido." : null);
  const emailOk = !valor.encarregado_email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.encarregado_email.trim());
  return (
    <section className="admin-settings-group" aria-label="Dados legais (LGPD)">
      <h3 className="admin-settings-title">Dados legais (LGPD)</h3>
      <div className="admin-settings-card grid gap-4 p-4 sm:grid-cols-2">
        <p className="admin-secondary sm:col-span-2">Aparecem na Política de Privacidade. Sem razão social, CNPJ da controladora e e-mail do encarregado, o cadastro fica oculto no app.</p>
        {texto("controlador_razao_social", "Razão social da controladora")}
        {texto("controlador_cnpj", "CNPJ da controladora", { max: 18, mascara: true, erro: erroCnpj(valor.controlador_cnpj) })}
        <div className="sm:col-span-2">{texto("controlador_endereco", "Endereço da controladora", { max: 300 })}</div>
        {texto("encarregado_nome", "Nome do encarregado (DPO)", { max: 120 })}
        {texto("encarregado_email", "E-mail do encarregado", { type: "email", max: 254, erro: emailOk ? null : "E-mail inválido." })}
        {texto("operador_razao_social", "Razão social da operadora")}
        {texto("operador_cnpj", "CNPJ da operadora", { max: 18, mascara: true, erro: erroCnpj(valor.operador_cnpj) })}
        <label className="admin-label">Retenção após o fim da campanha (meses)
          <Input type="number" min={1} max={60} value={valor.retencao_meses} disabled={desabilitado}
            onChange={(e) => set("retencao_meses", Math.min(60, Math.max(1, Math.round(Number(e.target.value) || 1))))} />
        </label>
        {texto("data_vigencia", "Vigência da política", { type: "date", max: 10 })}
        {texto("data_fim_campanha", "Fim da campanha", { type: "date", max: 10 })}
      </div>
    </section>
  );
}

export function dadosLegaisComErro(v: DadosLegais): boolean {
  return Boolean((v.controlador_cnpj && !cnpjValido(v.controlador_cnpj)) || (v.operador_cnpj && !cnpjValido(v.operador_cnpj))
    || (v.encarregado_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.encarregado_email.trim())));
}
