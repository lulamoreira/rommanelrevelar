/**
 * Funções puras para Produtos ("Combina com"), Brinde/Cupons e Modo Quiosque.
 * Isomórficas para uso tanto no navegador quanto nos testes Vitest.
 */

export interface ProdutoVitrine {
  id: string;
  nome: string;
  preco_texto: string | null;
  link: string;
  imagem_url: string;
  palavras: string[];
  lojas: string[];
  destaque: boolean;
  ativo: boolean;
  ordem: number;
}

function produtoPertenceALoja(lojasProduto: readonly string[], loja: string | null): boolean {
  if (lojasProduto.length === 0) return true;
  if (!loja) return false;
  const alvo = loja.trim().toLowerCase();
  return lojasProduto.some((l) => l.trim().toLowerCase() === alvo);
}

/**
 * Seleciona até maxProdutos produtos ativos na ordem:
 * 1) produtos que combinam com a palavra E com a loja
 * 2) produtos em destaque (compatíveis com a loja)
 * 3) vazio se nenhum atender (a seção fica oculta).
 */
export function selecionarProdutosCombinaCom(
  produtos: readonly ProdutoVitrine[],
  palavra: string | null,
  loja: string | null,
  maxProdutos: number,
  ignorarLojas = false,
): ProdutoVitrine[] {
  if (maxProdutos <= 0) return [];
  const ativos = produtos
    .filter((p) => p.ativo && p.imagem_url?.trim() && p.link?.trim()
      && (ignorarLojas || produtoPertenceALoja(p.lojas, loja)))
    .slice()
    .sort((a, b) => a.ordem - b.ordem);

  const palavraNorm = palavra?.trim().toLocaleUpperCase("pt-BR") ?? "";
  const escolhidos: ProdutoVitrine[] = [];
  const ids = new Set<string>();

  if (palavraNorm) {
    for (const p of ativos) {
      if (escolhidos.length >= maxProdutos) break;
      const batePalavra = p.palavras.some((w) => w.trim().toLocaleUpperCase("pt-BR") === palavraNorm);
      if (batePalavra) {
        escolhidos.push(p);
        ids.add(p.id);
      }
    }
  }

  for (const p of ativos) {
    if (escolhidos.length >= maxProdutos) break;
    if (p.destaque && !ids.has(p.id)) {
      escolhidos.push(p);
      ids.add(p.id);
    }
  }

  return escolhidos;
}

/**
 * Adiciona parâmetros UTM da campanha ao link do produto preservando query existente.
 */
export function montarUrlProdutoComUtm(link: string, loja: string | null): string {
  try {
    const url = new URL(link);
    url.searchParams.set("utm_source", "filtro_revelar");
    url.searchParams.set("utm_medium", "qrcode");
    url.searchParams.set("utm_campaign", "colecao_revelar");
    url.searchParams.set("utm_content", loja?.trim().toLowerCase() || "geral");
    return url.toString();
  } catch {
    return link;
  }
}

/**
 * Extrai códigos individuais de cupom de um texto (um por linha), sem duplicatas.
 */
export function extrairCodigosCupomEmLote(texto: string): string[] {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const linha of texto.split(/\r?\n/)) {
    const limpo = linha.trim();
    if (limpo.length < 2 || limpo.length > 64) continue;
    if (!vistos.has(limpo)) {
      vistos.add(limpo);
      resultado.push(limpo);
    }
  }
  return resultado;
}

/**
 * Verifica se a URL solicita explicitamente o modo quiosque (?modo=quiosque).
 */
export function lerModoQuiosqueDaUrl(search: string): boolean {
  try {
    const params = new URLSearchParams(search);
    return params.get("modo")?.trim().toLowerCase() === "quiosque";
  } catch {
    return false;
  }
}

export const TAMANHO_MAX_QUIOSQUE_BYTES = 15 * 1024 * 1024;

/**
 * Monta o caminho {expira_em_epoch}/{uuid}.{ext} para o bucket "quiosque".
 */
export function montarCaminhoQuiosque(
  validadeHoras: number,
  ext: "jpg" | "mp4",
  agoraMs: number,
  uuid: string,
): { expiraEpoch: number; caminho: string; arquivo: string } {
  const horas = Math.max(1, Math.min(168, Math.round(validadeHoras)));
  const expiraEpoch = Math.floor(agoraMs / 1000) + horas * 3600;
  const arquivo = `${uuid}.${ext}`;
  return { expiraEpoch, arquivo, caminho: `${expiraEpoch}/${arquivo}` };
}

export function validarParametrosQuiosque(expira: string, arquivo: string): boolean {
  return /^[0-9]{10,13}$/.test(expira) && /^[0-9a-f-]{36}\.(jpg|mp4)$/i.test(arquivo);
}

export function linkQuiosqueExpirado(expira: string, agoraMs = Date.now()): boolean {
  if (!/^[0-9]{10,13}$/.test(expira)) return true;
  const num = Number(expira);
  if (!Number.isFinite(num)) return true;
  // Suporta epoch em segundos (10 dígitos) ou ms (13 dígitos)
  const expiraMs = expira.length >= 13 ? num : num * 1000;
  return expiraMs <= agoraMs;
}