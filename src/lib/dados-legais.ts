import { z } from "zod";

/** Versão da Política de Privacidade aceita no cadastro (espelhada na função registrar_cadastro). */
export const VERSAO_POLITICA = "politica-revelar-2026-12-08-v1";
/** Prazo legal de resposta aos pedidos do titular (art. 19 da LGPD). */
export const PRAZO_RESPOSTA_DIAS = 15;

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Mantém só dígitos e aplica a máscara 00.000.000/0000-00. */
export function mascararCnpj(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 14);
  const partes = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8), d.slice(8, 12), d.slice(12, 14)];
  let saida = partes[0] ?? "";
  if (d.length > 2) saida += `.${partes[1]}`;
  if (d.length > 5) saida += `.${partes[2]}`;
  if (d.length > 8) saida += `/${partes[3]}`;
  if (d.length > 12) saida += `-${partes[4]}`;
  return saida;
}

/** Valida os dois dígitos verificadores do CNPJ. */
export function cnpjValido(valor: string): boolean {
  const d = valor.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calcular = (base: string): number => {
    let pesoAtual = base.length - 7;
    let soma = 0;
    for (const ch of base) {
      soma += Number(ch) * pesoAtual;
      pesoAtual = pesoAtual === 2 ? 9 : pesoAtual - 1;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const dv1 = calcular(d.slice(0, 12));
  const dv2 = calcular(d.slice(0, 12) + String(dv1));
  return d.endsWith(`${dv1}${dv2}`);
}

const cnpjOpcional = z.string().trim().max(18).default("")
  .refine((v) => v === "" || cnpjValido(v), "CNPJ inválido.")
  .transform((v) => (v === "" ? "" : mascararCnpj(v)));
const dataOpcional = z.string().trim().default("").refine((v) => v === "" || DATA_ISO.test(v), "Data inválida.");

export const OPERADOR_PADRAO = "LAM Produção e Serviços de Impressão 3D";

export const schemaDadosLegais = z.object({
  controlador_razao_social: z.string().trim().max(160).default(""),
  controlador_cnpj: cnpjOpcional,
  controlador_endereco: z.string().trim().max(300).default(""),
  encarregado_nome: z.string().trim().max(120).default(""),
  encarregado_email: z.string().trim().toLowerCase().max(254).default("")
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "E-mail inválido."),
  operador_razao_social: z.string().trim().max(160).default(OPERADOR_PADRAO),
  operador_cnpj: cnpjOpcional,
  retencao_meses: z.number().int().min(1).max(60).default(12),
  data_vigencia: dataOpcional,
  data_fim_campanha: dataOpcional,
});
export type DadosLegais = z.infer<typeof schemaDadosLegais>;

export const DADOS_LEGAIS_PADRAO: DadosLegais = schemaDadosLegais.parse({});

/** Lê dados legais vindos da configuração pública; qualquer valor inválido volta ao padrão (cadastro bloqueado). */
export function lerDadosLegais(bruto: unknown, base: DadosLegais = DADOS_LEGAIS_PADRAO): DadosLegais {
  if (bruto === undefined) return base;
  const r = schemaDadosLegais.safeParse(bruto);
  return r.success ? r.data : base;
}

/** Sem razão social, CNPJ válido e e-mail do encarregado não há política completa, logo não se coleta dado. */
export function pendenciasDadosLegais(d: DadosLegais): string[] {
  const faltas: string[] = [];
  if (!d.controlador_razao_social.trim()) faltas.push("Razão social da controladora");
  if (!cnpjValido(d.controlador_cnpj)) faltas.push("CNPJ da controladora");
  if (!d.encarregado_email.trim()) faltas.push("E-mail do encarregado");
  return faltas;
}
export function dadosLegaisCompletos(d: DadosLegais): boolean {
  return pendenciasDadosLegais(d).length === 0;
}

function formatarData(iso: string): string {
  if (!DATA_ISO.test(iso)) return "";
  const [a, m, dia] = iso.split("-");
  return `${dia}/${m}/${a}`;
}

const A_DEFINIR = "(a definir)";

/** Preenche as marcações {{...}} da política; nada fica sem substituir. */
export function renderizarPolitica(md: string, d: DadosLegais, quiosqueValidadeHoras: number): string {
  const vars: Record<string, string> = {
    VERSAO: VERSAO_POLITICA,
    DATA_VIGENCIA: formatarData(d.data_vigencia),
    CONTROLADOR_RAZAO_SOCIAL: d.controlador_razao_social,
    CONTROLADOR_CNPJ: d.controlador_cnpj,
    CONTROLADOR_ENDERECO: d.controlador_endereco,
    ENCARREGADO_NOME: d.encarregado_nome,
    ENCARREGADO_EMAIL: d.encarregado_email,
    OPERADOR_RAZAO_SOCIAL: d.operador_razao_social,
    OPERADOR_CNPJ: d.operador_cnpj,
    RETENCAO_MESES: String(d.retencao_meses),
    QUIOSQUE_VALIDADE_HORAS: String(quiosqueValidadeHoras),
  };
  return md.replace(/\{\{([A-Z_]+)\}\}/g, (_m, nome: string) => {
    const v = vars[nome];
    return v && v.trim() ? v : A_DEFINIR;
  });
}

/** Data a partir da qual os cadastros ficam vencidos: fim da campanha + meses de retenção (fim do dia em São Paulo). */
export function limiteRetencao(dataFimCampanha: string, meses: number): Date | null {
  if (!DATA_ISO.test(dataFimCampanha)) return null;
  const [a, m, d] = dataFimCampanha.split("-").map(Number) as [number, number, number];
  const alvoMes = m - 1 + meses;
  const ano = a + Math.floor(alvoMes / 12);
  const mes = alvoMes % 12;
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const dia = Math.min(d, ultimoDia);
  // 23:59:59.999 em São Paulo (UTC-3) do dia-limite.
  return new Date(Date.UTC(ano, mes, dia, 23 + 3, 59, 59, 999));
}

/** Dias que faltam para o prazo de 15 dias; negativo quando vencido. */
export function diasRestantesPrazo(criadoEm: string | Date, agora: Date = new Date()): number {
  const inicio = new Date(criadoEm).getTime();
  const prazo = inicio + PRAZO_RESPOSTA_DIAS * 86_400_000;
  return Math.ceil((prazo - agora.getTime()) / 86_400_000);
}

export function extrairSumario(md: string): { id: string; titulo: string }[] {
  return md.split("\n").filter((l) => l.startsWith("## ")).map((l) => {
    const titulo = l.slice(3).trim();
    return { id: slugTitulo(titulo), titulo };
  });
}
export function slugTitulo(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
