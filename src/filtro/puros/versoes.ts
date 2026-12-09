/**
 * Versões do filtro no ar. A versão só liga/desliga recursos; nunca apaga
 * valores salvos, e SEMPRE vence a configuração geral e os ajustes de loja.
 */
import type { ConfiguracaoSistema, RecursosConfig } from "@/lib/config-dinamica";

export const VERSOES_FILTRO = ["light", "sc", "completa"] as const;
export type VersaoFiltro = (typeof VERSOES_FILTRO)[number];
export const VERSAO_PADRAO: VersaoFiltro = "completa";

export interface CapacidadesVersao {
  /** Aplique, luz, flash e palavra na câmera. */
  efeitosExtras: boolean;
  video: boolean;
  lojas: boolean;
  cadastro: boolean;
  brinde: boolean;
  quiosque: boolean;
  produtos: boolean;
  /** Política LGPD completa (com coleta de dados); senão aviso simples. */
  lgpdCompleta: boolean;
}

const CAPACIDADES: Record<VersaoFiltro, CapacidadesVersao> = {
  light: { efeitosExtras: false, video: false, lojas: false, cadastro: false, brinde: false, quiosque: false, produtos: false, lgpdCompleta: false },
  sc: { efeitosExtras: true, video: true, lojas: false, cadastro: false, brinde: false, quiosque: false, produtos: true, lgpdCompleta: false },
  completa: { efeitosExtras: true, video: true, lojas: true, cadastro: true, brinde: true, quiosque: true, produtos: true, lgpdCompleta: true },
};

export const NOMES_VERSAO: Record<VersaoFiltro, string> = {
  light: "Light",
  sc: "SC (sem cadastro)",
  completa: "Completa",
};

export const INCLUI_VERSAO: Record<VersaoFiltro, readonly string[]> = {
  light: ["5 molduras", "Foto", "Salvar e compartilhar"],
  sc: ["Todos os efeitos da câmera", "Revele-se, Cabine, timer, vídeo e boomerang", "Combina com você", "Sem cadastro e sem lojas"],
  completa: ["Tudo da SC", "Lojas", "Cadastro, cupom e brinde", "Quiosque", "Política LGPD completa"],
};

export function normalizarVersao(valor: unknown): VersaoFiltro {
  return typeof valor === "string" && (VERSOES_FILTRO as readonly string[]).includes(valor)
    ? (valor as VersaoFiltro) : VERSAO_PADRAO;
}

/** Non-owners preserve the freshly read version, never a stale editor value. */
export function versaoParaSalvar(atual: VersaoFiltro, pedida: VersaoFiltro, podeTrocar: boolean): VersaoFiltro {
  return podeTrocar ? pedida : atual;
}

export function capacidadesDaVersao(versao: VersaoFiltro): CapacidadesVersao {
  return CAPACIDADES[versao];
}

/** Recursos efetivos: a versão desliga; nunca liga o que a configuração desligou. */
export function recursosDaVersao(versao: VersaoFiltro, r: RecursosConfig): RecursosConfig {
  const c = CAPACIDADES[versao];
  const efeitos = c.efeitosExtras;
  return {
    ...r,
    revelacao_animada: efeitos && r.revelacao_animada,
    revele_se: { ...r.revele_se, ativo: efeitos && r.revele_se.ativo },
    cabine: { ...r.cabine, ativo: efeitos && r.cabine.ativo },
    timer: efeitos ? r.timer : { ...r.timer, ativo: false, padrao_segundos: 0 },
    boomerang: { ativo: c.video && r.boomerang.ativo },
    combina_com: { ...r.combina_com, ativo: c.produtos && r.combina_com.ativo },
    quiosque: { ...r.quiosque, ativo: c.quiosque && r.quiosque.ativo },
    brinde: { ...r.brinde, ativo: c.brinde && r.brinde.ativo },
    cadastro: { ativo: c.cadastro && r.cadastro.ativo },
    metricas: r.metricas,
  };
}

/** Configuração vista pela cliente: recursos e efeitos iniciais limitados pela versão. */
export function configuracaoDaVersao(config: ConfiguracaoSistema): ConfiguracaoSistema {
  const versao = normalizarVersao(config.versao);
  const recursos = recursosDaVersao(versao, config.recursos);
  const efeitos_iniciais = CAPACIDADES[versao].efeitosExtras
    ? config.efeitos_iniciais
    : { ...config.efeitos_iniciais, aplique: "nenhum" as const, luz: "nenhuma" as const, palavra: "desligada" as const, flash: false };
  return { ...config, versao, recursos, efeitos_iniciais };
}

/** Lista nomeada do que muda para as clientes ao trocar de versão. */
export function diferencasVersao(de: VersaoFiltro, para: VersaoFiltro): { liga: string[]; desliga: string[] } {
  const nomes: Record<keyof CapacidadesVersao, string> = {
    efeitosExtras: "apliques, luzes, palavra, Revele-se, Cabine e timer",
    video: "vídeo e boomerang",
    lojas: "lojas",
    cadastro: "cadastro",
    brinde: "cupom/brinde",
    quiosque: "quiosque",
    produtos: "Combina com você",
    lgpdCompleta: "política LGPD",
  };
  const a = CAPACIDADES[de];
  const b = CAPACIDADES[para];
  const liga: string[] = [];
  const desliga: string[] = [];
  for (const k of Object.keys(nomes) as (keyof CapacidadesVersao)[]) {
    if (!a[k] && b[k]) liga.push(nomes[k]);
    if (a[k] && !b[k]) desliga.push(nomes[k]);
  }
  return { liga, desliga };
}

export const AVISO_PRIVACIDADE_SIMPLES =
  "Sua foto é criada e fica só no seu aparelho. Não pedimos nome, telefone ou e-mail e não guardamos suas imagens. Contamos apenas números anônimos de uso (ex.: quantas fotos foram feitas), sem identificar ninguém. Câmera: usada só enquanto o app está aberto.";
