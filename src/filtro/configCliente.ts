import { supabase } from "@/integrations/supabase/client";
import { registrarErroApp } from "@/filtro/errosApp";
import {
  CONFIG_PADRAO,
  mesclarConfiguracoes,
  type ConfiguracaoSistema,
} from "@/lib/config-dinamica";
import { configuracaoDaVersao } from "@/filtro/puros/versoes";

const CHAVE_STORAGE = "revelar_config_ativa_v2";
const TIMEOUT_MS = 2000;

interface CacheConfig {
  loja: string | null;
  config: ConfiguracaoSistema;
  salvoEm?: number;
}

/** Cached config younger than this is used immediately and refreshed in the background. */
export const VALIDADE_CACHE_MS = 10 * 60 * 1000;

/** Returns the cached config only when it is fresh enough for stale-while-revalidate. */
export function lerConfiguracaoCacheRecente(codigoLoja: string | null, agora = Date.now()): ConfiguracaoSistema | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_STORAGE);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as CacheConfig;
    if (typeof parsed.salvoEm !== "number" || agora - parsed.salvoEm < 0 || agora - parsed.salvoEm >= VALIDADE_CACHE_MS) return null;
    return lerConfiguracaoCache(codigoLoja);
  } catch {
    return null;
  }
}

export function lerConfiguracaoCache(codigoLoja: string | null): ConfiguracaoSistema | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_STORAGE);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as CacheConfig;
    const mesclada = mesclarConfiguracoes(CONFIG_PADRAO, parsed.config);
    // Fora da Completa a loja é ignorada, então o cache sem loja vale para qualquer link.
    if (mesclada.versao === "completa" && (parsed.loja ?? null) !== (codigoLoja?.toLowerCase() ?? null)) return null;
    return configuracaoDaVersao(mesclada);
  } catch {
    return null;
  }
}

function salvarConfiguracaoCache(codigoLoja: string | null, config: ConfiguracaoSistema): void {
  try {
    const payload: CacheConfig = { loja: codigoLoja?.toLowerCase() ?? null, config, salvoEm: Date.now() };
    sessionStorage.setItem(CHAVE_STORAGE, JSON.stringify(payload));
  } catch {
    // sessionStorage indisponível — segue normalmente em memória
  }
}

/**
 * Busca a configuração geral e (se existir ?loja=) os ajustes da loja ativa,
 * com timeout de 2 s. Nunca lança exceção nem bloqueia a abertura ou a câmera.
 */
export async function carregarConfiguracaoAtiva(
  codigoLoja: string | null,
): Promise<ConfiguracaoSistema> {
  const fallback = lerConfiguracaoCache(codigoLoja) ?? configuracaoDaVersao(CONFIG_PADRAO);
  const recente = lerConfiguracaoCacheRecente(codigoLoja);
  const slugLoja = codigoLoja?.trim().toLowerCase() || null;

  const busca = (async (): Promise<ConfiguracaoSistema> => {
    const resConfig = await supabase.from("configuracoes").select("dados").eq("id", 1).maybeSingle();
    if (resConfig.error) {
      registrarErroApp("abertura", resConfig.error);
      return fallback;
    }
    const geral = mesclarConfiguracoes(CONFIG_PADRAO, resConfig.data?.dados);
    // Light e SC não leem lojas: a versão vem antes de qualquer ajuste por loja.
    const usaLoja = geral.versao === "completa" && slugLoja !== null;
    const resLoja = usaLoja
      ? await supabase.from("lojas").select("ajustes").eq("codigo", slugLoja).eq("ativa", true).maybeSingle()
      : { data: null, error: null };
    if (resLoja.error) registrarErroApp("abertura", resLoja.error);

    const mesclada = mesclarConfiguracoes(CONFIG_PADRAO, resConfig.data?.dados, resLoja.data?.ajustes);
    salvarConfiguracaoCache(usaLoja ? slugLoja : null, mesclada);
    return configuracaoDaVersao(mesclada);
  })();

  if (recente) {
    // Stale-while-revalidate: the background fetch only refreshes sessionStorage for the next load.
    void busca.catch((erro: unknown) => registrarErroApp("abertura", erro));
    return recente;
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<ConfiguracaoSistema>((resolve) => {
    timer = setTimeout(() => resolve(fallback), TIMEOUT_MS);
  });

  try {
    return await Promise.race([busca.catch((erro: unknown) => { registrarErroApp("abertura", erro); return fallback; }), timeout]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}