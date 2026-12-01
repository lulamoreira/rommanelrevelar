import { PARAMETROS_MIDIA } from "@/config/filtro";
import { desenharQuadro, type DadosQuadro } from "@/filtro/desenho/desenharQuadro";
import { carregarFontesCampanha } from "@/filtro/desenho/recursos";
import { escolherMimeVideo, gerarNomeArquivo } from "@/filtro/puros/ambiente";
import {
  converterRostoParaEspelhado,
  type RostoNormalizado,
} from "@/filtro/puros/cover";

export interface MidiaCapturada {
  tipo: "foto" | "video";
  blob: Blob;
  url: string;
  nomeArquivo: string;
  mimeType: string;
}

/**
 * Verifica se o aparelho suporta gravação de vídeo em MP4 via canvas.captureStream + MediaRecorder.
 * Regra do Android: se o aparelho só conseguir gravar WebM, retorna false para esconder o botão "Vídeo".
 */
export function detectarSuporteVideoMp4(): { suportado: boolean; mime: string | null } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { suportado: false, mime: null };
  }
  if (typeof MediaRecorder === "undefined") {
    return { suportado: false, mime: null };
  }
  const testeCanvas = document.createElement("canvas");
  if (typeof testeCanvas.captureStream !== "function") {
    return { suportado: false, mime: null };
  }
  const resultado = escolherMimeVideo(
    typeof MediaRecorder.isTypeSupported === "function"
      ? (m) => MediaRecorder.isTypeSupported(m)
      : null,
  );
  return {
    suportado: resultado.suportaMp4 && resultado.mime !== null,
    mime: resultado.suportaMp4 ? resultado.mime : null,
  };
}

/**
 * Gera a FOTO final em 1080x1920 JPEG (qualidade 0,92) usando a MESMA função desenharQuadro do preview.
 */
export async function capturarFotoAltaResolucao(
  dados: DadosQuadro,
  tempoMs: number,
  rostoNormalizado: RostoNormalizado | null,
): Promise<MidiaCapturada> {
  await carregarFontesCampanha();

  const largura = PARAMETROS_MIDIA.fotoLargura;
  const altura = PARAMETROS_MIDIA.fotoAltura;
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível inicializar o canvas para a foto.");
  }

  let rostoCanvas = null;
  if (rostoNormalizado && dados.video) {
    const vw = dados.video instanceof HTMLVideoElement ? dados.video.videoWidth : dados.video.width;
    const vh = dados.video instanceof HTMLVideoElement ? dados.video.videoHeight : dados.video.height;
    if (vw > 0 && vh > 0) {
      rostoCanvas = converterRostoParaEspelhado(rostoNormalizado, vw, vh, largura, altura);
    }
  }

  desenharQuadro(ctx, largura, altura, dados, tempoMs, rostoCanvas);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Falha ao gerar o arquivo JPEG da foto."));
      },
      "image/jpeg",
      PARAMETROS_MIDIA.fotoQualidadeJpeg,
    );
  });

  return {
    tipo: "foto",
    blob,
    url: URL.createObjectURL(blob),
    nomeArquivo: gerarNomeArquivo(new Date(), "jpg"),
    mimeType: "image/jpeg",
  };
}

export interface GravacaoEmAndamento {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  iniciadaEmMs: number;
  parar: () => Promise<MidiaCapturada | null>;
  cancelar: () => void;
}

/**
 * Inicia gravação de VÍDEO em canvas próprio 720x1280 (dimensões pares), 30 fps, sem áudio.
 */
export function iniciarGravacaoVideo(mime: string): GravacaoEmAndamento {
  const canvas = document.createElement("canvas");
  canvas.width = PARAMETROS_MIDIA.previewLargura;
  canvas.height = PARAMETROS_MIDIA.previewAltura;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível preparar o canvas de vídeo.");
  }

  const stream = canvas.captureStream(PARAMETROS_MIDIA.fpsDesenho);
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 4_000_000,
  });

  const pedacos: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      pedacos.push(ev.data);
    }
  };

  let finalizado = false;
  let cancelado = false;
  const iniciadaEmMs = performance.now();

  const promessaConclusao = new Promise<MidiaCapturada | null>((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (cancelado || pedacos.length === 0) {
        resolve(null);
        return;
      }
      const mimeFinal = recorder.mimeType || mime;
      const ehMp4 = mimeFinal.includes("mp4");
      const blob = new Blob(pedacos, { type: mimeFinal });
      resolve({
        tipo: "video",
        blob,
        url: URL.createObjectURL(blob),
        nomeArquivo: gerarNomeArquivo(new Date(), ehMp4 ? "mp4" : "webm"),
        mimeType: mimeFinal,
      });
    };
  });

  recorder.start(250);

  return {
    canvas,
    ctx,
    iniciadaEmMs,
    parar: () => {
      if (!finalizado) {
        finalizado = true;
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }
      return promessaConclusao;
    },
    cancelar: () => {
      cancelado = true;
      if (!finalizado) {
        finalizado = true;
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }
    },
  };
}