import { FRASES } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { ehIOS } from "@/filtro/puros/ambiente";

export type ResultadoCompartilhamento = "compartilhado" | "cancelado" | "baixado" | "aberto_ios";

/**
 * Baixa o arquivo diretamente; no iOS para imagens, abre uma aba com instrução
 * "Toque e segure na imagem para salvar" (comportamento padrão confiável no Safari iOS).
 */
export function baixarMidia(midia: MidiaCapturada): "baixado" | "aberto_ios" {
  const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const touchPoints = typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0;

  if (midia.tipo === "foto" && ehIOS(userAgent, touchPoints)) {
    const novaAba = window.open("", "_blank");
    if (novaAba) {
      novaAba.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>Salvar foto — Filtro REVELAR</title>
<style>
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 20px; background: linear-gradient(180deg, #AC90B5 0%, #CEA3BC 50%, #EBB4C2 100%); color: #fff; font-family: -apple-system, BlinkMacSystemFont, sans-serif; text-align: center; }
  p { margin: 0; font-size: 16px; font-weight: 600; background: rgba(123,85,124,0.88); padding: 12px 18px; border-radius: 999px; }
  img { max-width: 100%; max-height: 78vh; border-radius: 14px; box-shadow: 0 18px 40px rgba(78,48,77,0.35); }
</style>
</head>
<body>
  <p>Toque e segure na imagem para salvar</p>
  <img src="${midia.url}" alt="Foto Filtro REVELAR" />
</body>
</html>`);
      novaAba.document.close();
      return "aberto_ios";
    }
  }

  const link = document.createElement("a");
  link.href = midia.url;
  link.download = midia.nomeArquivo;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return "baixado";
}

/**
 * Compartilha a foto ou vídeo via Web Share API com o arquivo e legenda da campanha.
 * - AbortError = cliente cancelou → não faz nada.
 * - Sem suporte a compartilhar arquivos → cai para baixarMidia.
 */
export async function compartilharMidia(
  midia: MidiaCapturada,
): Promise<ResultadoCompartilhamento> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const arquivo = new File([midia.blob], midia.nomeArquivo, { type: midia.mimeType });
      const dados: ShareData = {
        files: [arquivo],
        text: FRASES.textoCompartilhar,
      };
      const podeCompartilharArquivo =
        typeof navigator.canShare === "function" ? navigator.canShare({ files: [arquivo] }) : false;

      if (podeCompartilharArquivo) {
        await navigator.share(dados);
        return "compartilhado";
      }
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === "AbortError") {
        return "cancelado";
      }
      // Qualquer outra falha cai para download
    }
  }

  return baixarMidia(midia);
}