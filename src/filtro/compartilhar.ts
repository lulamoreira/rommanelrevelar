import { FRASES } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { ehIOS } from "@/filtro/puros/ambiente";

export type AcaoMidia = "salvar" | "compartilhar";
export type ResultadoCompartilhamento = "salvo_menu" | "compartilhado" | "cancelado" | "baixado" | "sobreposicao";

function foiCancelado(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && "name" in erro && erro.name === "AbortError";
}

/** Create once when the result is rendered, never after an async operation in a tap. */
export function criarArquivoMidia(midia: MidiaCapturada): File {
  return new File([midia.blob], midia.nomeArquivo, { type: midia.tipo === "video" ? "video/mp4" : "image/jpeg" });
}

export function dicaSalvar(midia: MidiaCapturada): string {
  return ehIOS(navigator.userAgent, navigator.maxTouchPoints)
    ? `Toque em '${midia.tipo === "video" ? "Salvar Vídeo" : "Salvar Imagem"}'`
    : "Escolha Galeria ou Fotos";
}

function downloadDireto(midia: MidiaCapturada): ResultadoCompartilhamento {
  const link = document.createElement("a");
  try {
    if (!("download" in link)) return "sobreposicao";
    link.href = midia.url;
    link.download = midia.nomeArquivo;
    link.target = "_self";
    document.body.appendChild(link);
    link.click();
    // Browsers do not expose confirmation that a file was written to Downloads.
    return "baixado";
  } catch {
    return "sobreposicao";
  } finally {
    link.remove();
  }
}

export function executarAcaoMidia(
  midia: MidiaCapturada, arquivo: File, acao: AcaoMidia, aoAbrirMenu?: () => void,
): Promise<ResultadoCompartilhamento> {
  try {
    if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [arquivo] })) {
      const dados: ShareData = acao === "compartilhar"
        ? { files: [arquivo], text: FRASES.textoCompartilhar } : { files: [arquivo] };
      // Called synchronously in the original gesture: preserve iOS user activation.
      const envio = navigator.share(dados);
      aoAbrirMenu?.();
      return envio.then(() => acao === "salvar" ? "salvo_menu" : "compartilhado", (erro: unknown) => {
        if (foiCancelado(erro)) return "cancelado";
        return downloadDireto(midia);
      });
    }
  } catch (erro) {
    if (foiCancelado(erro)) return Promise.resolve("cancelado");
  }
  return Promise.resolve(downloadDireto(midia));
}