import { FRASES } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { ehIOS, ehNavegadorDeApp } from "@/filtro/puros/ambiente";
import { registrarErroApp } from "@/filtro/errosApp";

export type AcaoMidia = "salvar" | "compartilhar";
export type ResultadoCompartilhamento = "salvo_menu" | "compartilhado" | "cancelado" | "baixado" | "sobreposicao" | "salvo_pasta" | "baixado_desktop";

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

function downloadDireto(midia: MidiaCapturada, acao: AcaoMidia, aoFalhar?: () => void): ResultadoCompartilhamento {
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
  } catch (erro) {
    registrarErroApp(acao, erro);
    aoFalhar?.();
    return "sobreposicao";
  } finally {
    link.remove();
  }
}

interface JanelaSalvar {
  showSaveFilePicker?: (opcoes: {
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<{ createWritable: () => Promise<{ write: (dados: Blob) => Promise<void>; close: () => Promise<void> }> }>;
}

export const DICA_DOWNLOADS_DESKTOP = "Salvo em Downloads (para escolher a pasta, ative 'Perguntar onde salvar' nas configurações do navegador)";

/**
 * Desktop: "Salvar como" com escolha de pasta quando existir showSaveFilePicker
 * (chamado no próprio clique, sem await antes); senão download comum.
 */
export function salvarNoDesktop(midia: MidiaCapturada, arquivo: File, janela: JanelaSalvar = window as unknown as JanelaSalvar): Promise<ResultadoCompartilhamento> {
  const seletor = janela.showSaveFilePicker;
  if (typeof seletor !== "function") return Promise.resolve(downloadDireto(midia, "salvar") === "baixado" ? "baixado_desktop" : "sobreposicao");
  const video = midia.tipo === "video";
  let pedido: ReturnType<NonNullable<JanelaSalvar["showSaveFilePicker"]>>;
  try {
    pedido = seletor.call(janela, {
      suggestedName: arquivo.name,
      types: [video
        ? { description: "Vídeo MP4", accept: { "video/mp4": [".mp4"] } }
        : { description: "Foto JPEG", accept: { "image/jpeg": [".jpg", ".jpeg"] } }],
    });
  } catch (erro) {
    if (foiCancelado(erro)) return Promise.resolve("cancelado");
    registrarErroApp("salvar", erro);
    return Promise.resolve(downloadDireto(midia, "salvar") === "baixado" ? "baixado_desktop" : "sobreposicao");
  }
  return pedido.then(async (handle) => {
    const escrita = await handle.createWritable();
    await escrita.write(arquivo);
    await escrita.close();
    return "salvo_pasta" as const;
  }, (erro: unknown) => {
    if (foiCancelado(erro)) return "cancelado" as const;
    registrarErroApp("salvar", erro);
    return downloadDireto(midia, "salvar") === "baixado" ? "baixado_desktop" as const : "sobreposicao" as const;
  });
}

export function executarAcaoMidia(
  midia: MidiaCapturada, arquivo: File, acao: AcaoMidia, aoAbrirMenu?: () => void, aoFalhar?: () => void,
  desktop = false,
): Promise<ResultadoCompartilhamento> {
  // Só o Salvar no desktop muda; Compartilhar e celular/tablet seguem o fluxo de sempre.
  if (desktop && acao === "salvar") return salvarNoDesktop(midia, arquivo);
  const alternativa = () => ehNavegadorDeApp(navigator.userAgent ?? "", navigator.maxTouchPoints ?? 0)
    ? "sobreposicao" as const : downloadDireto(midia, acao, aoFalhar);
  try {
    if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [arquivo] })) {
      const dados: ShareData = acao === "compartilhar"
        ? { files: [arquivo], text: FRASES.textoCompartilhar } : { files: [arquivo] };
      // Called synchronously in the original gesture: preserve iOS user activation.
      const envio = navigator.share(dados);
      aoAbrirMenu?.();
      return envio.then(() => acao === "salvar" ? "salvo_menu" : "compartilhado", (erro: unknown) => {
        if (foiCancelado(erro)) return "cancelado";
        registrarErroApp(acao, erro);
        aoFalhar?.();
        return alternativa();
      });
    }
  } catch (erro) {
    if (foiCancelado(erro)) return Promise.resolve("cancelado");
    registrarErroApp(acao, erro);
    aoFalhar?.();
  }
  return Promise.resolve(alternativa());
}