import { z } from "zod";
import { PALAVRAS_ESTILO } from "@/config/filtro";
import { EFEITOS_INICIAIS_PADRAO, mesclarEfeitosIniciais, schemaEfeitosIniciais } from "./efeitos-iniciais";
import { DADOS_LEGAIS_PADRAO, lerDadosLegais, schemaDadosLegais } from "./dados-legais";
import { DICAS_POSE_PADRAO, MAX_DICA_POSE, mesclarDicasPose } from "@/filtro/puros/dicasPose";
import { VERSOES_FILTRO, normalizarVersao } from "@/filtro/puros/versoes";

export const LINK_BASE_LOJA = "https://rommanelrevelar.app";
/** Único QR code da campanha (sem ?loja=). */
export const LINK_CAMPANHA = "https://rommanelrevelar.app";
export const MIN_PALAVRAS = 4;
export const MAX_PALAVRAS = 16;
export const MAX_TAMANHO_PALAVRA = 12;

export const UFS_BRASIL = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
] as const;

export const schemaPalavra = z
  .string()
  .transform((v) => v.trim().toLocaleUpperCase("pt-BR"))
  .refine((v) => v.length >= 1 && v.length <= MAX_TAMANHO_PALAVRA, {
    message: `Cada palavra deve ter entre 1 e ${MAX_TAMANHO_PALAVRA} caracteres.`,
  });

export const schemaListaPalavras = z
  .array(schemaPalavra)
  .min(MIN_PALAVRAS, `Mantenha pelo menos ${MIN_PALAVRAS} palavras.`)
  .max(MAX_PALAVRAS, `Limite máximo de ${MAX_PALAVRAS} palavras.`)
  .refine((lista) => new Set(lista).size === lista.length, "Não repita palavras na lista.");

export const schemaRecursos = z.object({
  revelacao_animada: z.boolean(),
  revele_se: z.object({
    ativo: z.boolean(),
    contagem_segundos: z.number().int().min(1).max(10),
    aviso_segundos: z.number().int().min(2).max(6).default(3),
  }).default({ ativo: true, contagem_segundos: 3, aviso_segundos: 3 }),
  cabine: z.object({
    ativo: z.boolean(),
    contagem_segundos: z.number().int().min(1).max(10),
    aviso_segundos: z.number().int().min(2).max(6).default(3),
  }),
  timer: z.object({
    ativo: z.boolean(),
    padrao_segundos: z.union([z.literal(0), z.literal(3), z.literal(10)]),
    aviso_segundos: z.number().int().min(2).max(6).default(3),
  }),
  boomerang: z.object({
    ativo: z.boolean(),
  }),
  combina_com: z.object({
    ativo: z.boolean(),
    max_produtos: z.number().int().min(1).max(10),
  }),
  quiosque: z.object({
    ativo: z.boolean(),
    descanso_segundos: z.number().int().min(10).max(600),
    validade_horas: z.number().int().min(1).max(48),
  }),
  brinde: z.object({
    ativo: z.boolean().default(false),
    titulo: z.string().trim().max(120).default("Ganhe 10% na sua próxima compra"),
    descricao: z.string().trim().max(240).default(""),
    tipo: z.enum(["sem_codigo", "codigo_unico", "codigos_individuais"]).default("sem_codigo"),
    codigo: z.string().trim().max(64).default(""),
    validade: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
    regulamento_url: z.string().trim().max(300).default(""),
    lojas: z.array(z.string().trim().toLowerCase()).default([]),
  }),
  cadastro: z.object({
    ativo: z.boolean(),
  }),
  metricas: z.object({
    ativo: z.boolean(),
  }),
});

export const schemaConfiguracao = z.object({
  /** Versão no ar; vence configuração geral e ajustes de loja. */
  versao: z.enum(VERSOES_FILTRO).default("completa"),
  /** Chave do dono: false mostra a página de espera ao público. */
  app_no_ar: z.boolean().default(true),
  recursos: schemaRecursos,
  palavras: schemaListaPalavras,
  dicas_pose: z.record(schemaPalavra, z.string().trim().max(MAX_DICA_POSE)).default({ ...DICAS_POSE_PADRAO }),
  efeitos_iniciais: schemaEfeitosIniciais.default(EFEITOS_INICIAIS_PADRAO),
  /** Dados da empresa exigidos pela política (somente configuração geral). */
  dados_legais: schemaDadosLegais.default(DADOS_LEGAIS_PADRAO),
});

export type RecursosConfig = z.infer<typeof schemaRecursos>;
export type ConfiguracaoSistema = z.infer<typeof schemaConfiguracao>;

/**
 * Ajustes opcionais por loja: apenas as chaves definidas sobrescrevem a configuração geral.
 * Chaves ausentes herdam automaticamente o valor geral.
 */
export const schemaAjustesLoja = z.object({
  recursos: z
    .object({
      revelacao_animada: z.boolean().optional(),
      revele_se: schemaRecursos.shape.revele_se.optional(),
      cabine: schemaRecursos.shape.cabine.optional(),
      timer: schemaRecursos.shape.timer.optional(),
      boomerang: schemaRecursos.shape.boomerang.optional(),
      combina_com: schemaRecursos.shape.combina_com.optional(),
      quiosque: schemaRecursos.shape.quiosque.optional(),
      brinde: schemaRecursos.shape.brinde.optional(),
      cadastro: schemaRecursos.shape.cadastro.optional(),
      metricas: schemaRecursos.shape.metricas.optional(),
    })
    .optional(),
  palavras: schemaListaPalavras.optional(),
  efeitos_iniciais: schemaEfeitosIniciais.partial().optional(),
});

export type AjustesLoja = z.infer<typeof schemaAjustesLoja>;

export const schemaLojaInput = z.object({
  codigo: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{1,32}$/, "Use apenas letras minúsculas, números e hífen (máx. 32)."),
  nome: z.string().trim().min(2, "Informe o nome da loja.").max(100),
  cidade: z.string().trim().min(2, "Informe a cidade.").max(80),
  uf: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Selecione a UF."),
  ativa: z.boolean().default(true),
  ajustes: schemaAjustesLoja.default({}),
});

export type LojaInput = z.infer<typeof schemaLojaInput>;
export type BrindeConfig = RecursosConfig["brinde"];

export const schemaProdutoInput = z.object({
  nome: z.string().trim().min(2, "Informe o nome do produto.").max(120),
  preco_texto: z.string().trim().max(40).default(""),
  link: z.string().trim().regex(/^https?:\/\/.+/, "Informe um link válido (https://...)."),
  imagem_url: z.string().trim().min(5, "Envie uma foto do produto."),
  palavras: z.array(z.string().trim().toUpperCase()).default([]),
  lojas: z.array(z.string().trim().toLowerCase()).default([]),
  destaque: z.boolean().default(false),
  ativo: z.boolean().default(true),
  ordem: z.number().int().min(0).max(9999).default(0),
});

export type ProdutoInput = z.infer<typeof schemaProdutoInput>;

export const BRINDE_PADRAO: BrindeConfig = {
  ativo: false,
  titulo: "Ganhe 10% na sua próxima compra",
  descricao: "",
  tipo: "sem_codigo",
  codigo: "",
  validade: "",
  regulamento_url: "",
  lojas: [],
};

export function brindeAtivoParaLoja(brinde: BrindeConfig, loja: string | null): boolean {
  if (!brinde.ativo) return false;
  if (brinde.lojas.length === 0) return true;
  if (!loja) return false;
  const slug = loja.trim().toLowerCase();
  return brinde.lojas.some((l) => l.toLowerCase() === slug);
}

export const CONFIG_PADRAO: ConfiguracaoSistema = {
  versao: "completa",
  app_no_ar: true,
  recursos: {
    revelacao_animada: true,
    revele_se: { ativo: true, contagem_segundos: 3, aviso_segundos: 3 },
    cabine: { ativo: true, contagem_segundos: 3, aviso_segundos: 3 },
    timer: { ativo: true, padrao_segundos: 0, aviso_segundos: 3 },
    boomerang: { ativo: true },
    combina_com: { ativo: false, max_produtos: 3 },
    quiosque: { ativo: false, descanso_segundos: 60, validade_horas: 24 },
    brinde: { ...BRINDE_PADRAO },
    cadastro: { ativo: true },
    metricas: { ativo: true },
  },
  palavras: [...PALAVRAS_ESTILO],
  dicas_pose: { ...DICAS_POSE_PADRAO },
  efeitos_iniciais: { ...EFEITOS_INICIAIS_PADRAO },
  dados_legais: { ...DADOS_LEGAIS_PADRAO },
};

export const DESCRICOES_RECURSOS = {
  revelacao_animada: "Mostra a foto se revelando aos poucos, como um filme instantâneo.",
  revele_se: "Sorteia uma combinação de efeitos e fotografa após a contagem.",
  cabine: "Tira uma sequência de fotos em tira com contagem regressiva.",
  timer: "Permite disparar a câmera com atraso de 3 ou 10 segundos.",
  boomerang: "Grava um clipe curto em vai e vem para compartilhar.",
  combina_com: "Sugere joias da coleção que combinam com o estilo revelado.",
  quiosque: "Ativa o modo totem para tablet em loja com QR Code e descanso automático.",
  brinde: "Libera um cupom ou brinde especial após a cliente concluir a experiência.",
  cadastro: "Exibe o cartão opcional para receber novidades da Coleção REVELAR.",
  metricas: "Registra números anônimos de uso sem identificar nenhuma cliente.",
} as const;

/** Rewrites any app URL onto the official domain, keeping path, query and hash. */
export function urlOficial(caminhoOuUrl: string): string {
  const u = new URL(caminhoOuUrl, LINK_BASE_LOJA);
  return `${LINK_BASE_LOJA}${u.pathname}${u.search}${u.hash}`;
}

export function urlLoja(codigo: string): string {
  return `${LINK_BASE_LOJA}/?loja=${encodeURIComponent(codigo.trim().toLowerCase())}`;
}

function lerObjeto(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

function aplicarParcial(base: ConfiguracaoSistema, camada: unknown): ConfiguracaoSistema {
  const obj = lerObjeto(camada);
  if (!obj) return base;

  const recBruto = lerObjeto(obj["recursos"]);
  const recursos: RecursosConfig = {
    revele_se: recBruto?.["revele_se"] !== undefined && schemaRecursos.shape.revele_se.safeParse(recBruto["revele_se"]).success
      ? schemaRecursos.shape.revele_se.parse(recBruto["revele_se"])
      : base.recursos.revele_se,
    revelacao_animada:
      typeof recBruto?.["revelacao_animada"] === "boolean"
        ? recBruto["revelacao_animada"]
        : base.recursos.revelacao_animada,
    cabine: schemaRecursos.shape.cabine.safeParse(recBruto?.["cabine"]).success
      ? schemaRecursos.shape.cabine.parse(recBruto?.["cabine"])
      : base.recursos.cabine,
    timer: schemaRecursos.shape.timer.safeParse(recBruto?.["timer"]).success
      ? schemaRecursos.shape.timer.parse(recBruto?.["timer"])
      : base.recursos.timer,
    boomerang: schemaRecursos.shape.boomerang.safeParse(recBruto?.["boomerang"]).success
      ? schemaRecursos.shape.boomerang.parse(recBruto?.["boomerang"])
      : base.recursos.boomerang,
    combina_com: schemaRecursos.shape.combina_com.safeParse(recBruto?.["combina_com"]).success
      ? schemaRecursos.shape.combina_com.parse(recBruto?.["combina_com"])
      : base.recursos.combina_com,
    quiosque: schemaRecursos.shape.quiosque.safeParse(recBruto?.["quiosque"]).success
      ? schemaRecursos.shape.quiosque.parse(recBruto?.["quiosque"])
      : base.recursos.quiosque,
    brinde: schemaRecursos.shape.brinde.safeParse(recBruto?.["brinde"]).success
      ? schemaRecursos.shape.brinde.parse(recBruto?.["brinde"])
      : base.recursos.brinde,
    cadastro: schemaRecursos.shape.cadastro.safeParse(recBruto?.["cadastro"]).success
      ? schemaRecursos.shape.cadastro.parse(recBruto?.["cadastro"])
      : base.recursos.cadastro,
    metricas: schemaRecursos.shape.metricas.safeParse(recBruto?.["metricas"]).success
      ? schemaRecursos.shape.metricas.parse(recBruto?.["metricas"])
      : base.recursos.metricas,
  };

  const palavrasParsed = schemaListaPalavras.safeParse(obj["palavras"]);
  return {
    versao: obj["versao"] === undefined ? base.versao : normalizarVersao(obj["versao"]),
    app_no_ar: typeof obj["app_no_ar"] === "boolean" ? obj["app_no_ar"] : base.app_no_ar,
    recursos,
    palavras: palavrasParsed.success ? palavrasParsed.data : base.palavras,
    dicas_pose: mesclarDicasPose(base.dicas_pose, obj["dicas_pose"]),
    efeitos_iniciais: mesclarEfeitosIniciais(base.efeitos_iniciais, obj["efeitos_iniciais"]),
    dados_legais: lerDadosLegais(obj["dados_legais"], base.dados_legais),
  };
}

/**
 * Mescla as configurações respeitando a prioridade:
 * ajustes da loja > configuração geral > padrão do código.
 */
export function mesclarConfiguracoes(
  padrao: ConfiguracaoSistema,
  geral?: unknown,
  ajustesLoja?: unknown,
): ConfiguracaoSistema {
  const comGeral = aplicarParcial(padrao, geral);
  // Legal data belongs to the company, so store adjustments never override it.
  return { ...aplicarParcial(comGeral, ajustesLoja), dados_legais: comGeral.dados_legais, versao: comGeral.versao, app_no_ar: comGeral.app_no_ar };
}