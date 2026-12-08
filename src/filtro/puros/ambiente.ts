import { PARAMETROS_MIDIA } from "@/config/filtro";

const PADRAO_LOJA = /^[A-Za-z0-9_-]{1,32}$/;
const CHAVE_LOJA_SESSION = "revelar_codigo_loja";

export interface ResultadoMimeVideo {
  /** Primeiro mime suportado na ordem de preferência, ou null se nenhum for suportado. */
  mime: string | null;
  /** Extensão correspondente ("mp4" ou "webm") ou null. */
  extensao: "mp4" | "webm" | null;
  /** Verdadeiro apenas quando o mime escolhido é MP4 (regra Android/Stories). */
  suportaMp4: boolean;
}

/**
 * Seleciona o primeiro mime-type suportado na ordem definida em PARAMETROS_MIDIA.ordemMimeVideo.
 * Também sinaliza se o resultado é MP4 — em aparelhos que só gravam WebM, o botão Vídeo é ocultado.
 */
export function escolherMimeVideo(
  isTypeSupported: ((mime: string) => boolean) | null | undefined,
): ResultadoMimeVideo {
  if (!isTypeSupported) {
    return { mime: null, extensao: null, suportaMp4: false };
  }

  for (const candidato of PARAMETROS_MIDIA.ordemMimeVideo) {
    try {
      if (isTypeSupported(candidato)) {
        const ehMp4 = candidato.startsWith("video/mp4");
        return {
          mime: candidato,
          extensao: ehMp4 ? "mp4" : "webm",
          suportaMp4: ehMp4,
        };
      }
    } catch {
      // Alguns navegadores antigos lançam erro em codecs desconhecidos
    }
  }

  return { mime: null, extensao: null, suportaMp4: false };
}

/**
 * Detecta se o acesso vem de um navegador embutido de aplicativo (WebView)
 * onde a câmera costuma falhar (Instagram, Facebook, Line, Android WebView).
 */
export function ehNavegadorDeApp(userAgent: string, maxTouchPoints = 0): boolean {
  if (!userAgent) return false;
  return /WhatsApp|Instagram|FBAN|FBAV|Line\/|Snapchat|TikTok|musical_ly|; wv\)/i.test(userAgent)
    || (ehIOS(userAgent, maxTouchPoints) && /AppleWebKit/i.test(userAgent) && !/Safari\//i.test(userAgent));
}

export function instrucaoNavegadorApp(userAgent: string, maxTouchPoints = 0): string {
  if (/Android/i.test(userAgent)) return "Toque em ⋮ e escolha 'Abrir no Chrome'";
  if (ehIOS(userAgent, maxTouchPoints) && /WhatsApp/i.test(userAgent)) return "Toque em ⋯ ou no ícone de compartilhar e escolha 'Abrir no Safari'";
  if (/Instagram|FBAN|FBAV/i.test(userAgent)) return "Toque em ⋯ e escolha 'Abrir no navegador'";
  return "Toque em ⋯ ou no ícone de compartilhar e escolha 'Abrir no Safari'";
}

/**
 * Detecta iOS (iPhone, iPad, iPod — incluindo iPadOS com userAgent de Mac + touch).
 */
export function ehIOS(userAgent: string, maxTouchPoints = 0): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
  return /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
}

/**
 * Extrai e valida o parâmetro ?loja=CODIGO da querystring.
 * Aceita apenas letras, números, "-" e "_" com no máximo 32 caracteres.
 */
export function extrairCodigoLoja(search: string): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const bruto = params.get("loja")?.trim();
  if (!bruto || !PADRAO_LOJA.test(bruto)) return null;
  return bruto;
}

/**
 * Lê ?loja= da URL atual e salva em sessionStorage quando válido.
 */
/** Guarda a loja da URL só quando a versão usa lojas; senão apaga a lembrada. */
export function aplicarCodigoLojaDaVersao(usaLojas: boolean): string | null {
  if (!usaLojas) {
    if (typeof window !== "undefined") {
      try { window.sessionStorage.removeItem(CHAVE_LOJA_SESSION); } catch { /* opcional */ }
    }
    return null;
  }
  return salvarCodigoLojaDaUrl();
}

export function salvarCodigoLojaDaUrl(): string | null {
  if (typeof window === "undefined") return null;
  const codigo = extrairCodigoLoja(window.location.search);
  if (codigo) {
    try {
      window.sessionStorage.setItem(CHAVE_LOJA_SESSION, codigo);
    } catch {
      // Ignora em modo privado restrito
    }
    return codigo;
  }
  try {
    return window.sessionStorage.getItem(CHAVE_LOJA_SESSION);
  } catch {
    return null;
  }
}

/**
 * Gera nome de arquivo padronizado: revelar-AAAA-MM-DD-HHMMSS.jpg | .mp4 | .webm
 */
export function gerarNomeArquivo(data: Date, extensao: "jpg" | "mp4" | "webm"): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const ano = data.getFullYear();
  const mes = pad(data.getMonth() + 1);
  const dia = pad(data.getDate());
  const hora = pad(data.getHours());
  const min = pad(data.getMinutes());
  const seg = pad(data.getSeconds());
  return `revelar-${ano}-${mes}-${dia}-${hora}${min}${seg}.${extensao}`;
}