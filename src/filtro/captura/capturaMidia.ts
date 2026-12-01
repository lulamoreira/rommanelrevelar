import { PARAMETROS_MIDIA } from "@/config/filtro";
import { desenharQuadro, type DadosQuadro } from "@/filtro/desenho/desenharQuadro";
import { carregarFontesCampanha } from "@/filtro/desenho/recursos";
import { escolherMimeVideo, gerarNomeArquivo } from "@/filtro/puros/ambiente";
import { registrarErroApp } from "@/filtro/errosApp";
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
export function iniciarGravacaoVideo(mime: string, onFalha?: () => void): GravacaoEmAndamento {
  const canvas = document.createElement("canvas");
  canvas.width = PARAMETROS_MIDIA.previewLargura;
  canvas.height = PARAMETROS_MIDIA.previewAltura;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível preparar o canvas de vídeo.");
  }

  const stream = canvas.captureStream(PARAMETROS_MIDIA.fpsDesenho);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  } catch (erro) {
    stream.getTracks().forEach((t) => t.stop());
    registrarErroApp("video", erro);
    throw erro;
  }

  const pedacos: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      pedacos.push(ev.data);
    }
  };

  let finalizado = false;
  let cancelado = false;
  let falha: unknown = null;
  let concluir: (midia: MidiaCapturada | null) => void = () => undefined;
  let limiteParada: ReturnType<typeof setTimeout> | null = null;
  const iniciadaEmMs = performance.now();

  const promessaConclusao = new Promise<MidiaCapturada | null>((resolve) => {
    concluir = (midia) => { if (limiteParada) clearTimeout(limiteParada); resolve(midia); };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (cancelado || falha || pedacos.length === 0) {
        if (!cancelado && !falha) falha = new Error("O gravador não gerou quadros de vídeo");
        concluir(null);
        return;
      }
      try {
      const mimeFinal = recorder.mimeType || mime;
      const ehMp4 = mimeFinal.includes("mp4");
      const blob = new Blob(pedacos, { type: mimeFinal });
      concluir({
        tipo: "video",
        blob,
        url: URL.createObjectURL(blob),
        nomeArquivo: gerarNomeArquivo(new Date(), ehMp4 ? "mp4" : "webm"),
        mimeType: mimeFinal,
      });
      } catch (erro) { falha = erro; registrarErroApp("video", erro); concluir(null); }
    };
    recorder.onerror = (evento) => {
      falha = "error" in evento ? evento.error : new Error("Falha do MediaRecorder");
      registrarErroApp("video", falha);
      stream.getTracks().forEach((t) => t.stop());
      concluir(null);
      if (!cancelado) onFalha?.();
    };
  });

  try { recorder.start(250); }
  catch (erro) { stream.getTracks().forEach((t) => t.stop()); registrarErroApp("video", erro); throw erro; }
  const pararRecorder = () => {
    if (finalizado) return;
    finalizado = true;
    try {
      if (recorder.state !== "inactive") {
        limiteParada = setTimeout(() => {
          falha = new Error("Tempo excedido ao concluir o vídeo");
          registrarErroApp("video", falha);
          stream.getTracks().forEach((t) => t.stop()); concluir(null);
        }, 4000);
        recorder.stop();
      } else concluir(null);
    } catch (erro) { falha = erro; registrarErroApp("video", erro); stream.getTracks().forEach((t) => t.stop()); concluir(null); }
  };

  return {
    canvas,
    ctx,
    iniciadaEmMs,
    parar: () => {
      pararRecorder();
      return promessaConclusao.then((midia) => { if (falha && !cancelado) throw falha; return midia; });
    },
    cancelar: () => {
      cancelado = true;
      pararRecorder();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}