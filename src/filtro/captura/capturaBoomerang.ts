import { PARAMETROS_MIDIA } from "@/config/filtro";
import { desenharQuadro, type DadosQuadro } from "@/filtro/desenho/desenharQuadro";
import { carregarFontesCampanha } from "@/filtro/desenho/recursos";
import { gerarNomeArquivo } from "@/filtro/puros/ambiente";
import { converterRostoParaEspelhado, type RostoNormalizado } from "@/filtro/puros/cover";
import { gerarIndicesBoomerang } from "@/filtro/puros/experiencia";
import type { MidiaCapturada } from "./capturaMidia";
import { registrarErroApp } from "@/filtro/errosApp";

const BOOMERANG_FPS_CAPTURA = 12;
const BOOMERANG_DURACAO_CAPTURA_MS = 1500;
const BOOMERANG_QUADROS_ALVO = Math.round((BOOMERANG_DURACAO_CAPTURA_MS / 1000) * BOOMERANG_FPS_CAPTURA); // 18
const BOOMERANG_CAPTURA_W = 540;
const BOOMERANG_CAPTURA_H = 960;
const BOOMERANG_CICLOS = 2;
const BOOMERANG_SAIDA_DURACAO_MS = 6000;

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Captura 1,5 s de quadros (12 qps, 540x960) como ImageBitmap logo após o disparo da foto.
 */
export async function capturarQuadrosBoomerang(
  video: HTMLVideoElement,
): Promise<ImageBitmap[]> {
  if (typeof createImageBitmap !== "function" || video.videoWidth <= 0 || video.videoHeight <= 0) {
    return [];
  }

  const temp = document.createElement("canvas");
  temp.width = BOOMERANG_CAPTURA_W;
  temp.height = BOOMERANG_CAPTURA_H;
  const ctx = temp.getContext("2d");
  if (!ctx) return [];

  const quadros: ImageBitmap[] = [];
  const intervalo = 1000 / BOOMERANG_FPS_CAPTURA;

  try {
    for (let i = 0; i < BOOMERANG_QUADROS_ALVO; i++) {
      const inicio = performance.now();
      if (video.readyState >= 2) {
        // Preserva proporção cover 9:16 sem espelhar (desenharQuadro fará o espelhamento único)
        const propOrigem = video.videoWidth / video.videoHeight;
        const propAlvo = BOOMERANG_CAPTURA_W / BOOMERANG_CAPTURA_H;
        let sx = 0;
        let sy = 0;
        let sw = video.videoWidth;
        let sh = video.videoHeight;
        if (propOrigem > propAlvo) {
          sw = video.videoHeight * propAlvo;
          sx = (video.videoWidth - sw) / 2;
        } else {
          sh = video.videoWidth / propAlvo;
          sy = (video.videoHeight - sh) / 2;
        }
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, BOOMERANG_CAPTURA_W, BOOMERANG_CAPTURA_H);
        const bmp = await createImageBitmap(temp);
        quadros.push(bmp);
      }
      const gasto = performance.now() - inicio;
      if (i < BOOMERANG_QUADROS_ALVO - 1 && gasto < intervalo) {
        await esperar(intervalo - gasto);
      }
    }
    return quadros;
  } catch (erro) {
    registrarErroApp("boomerang", erro);
    quadros.forEach((b) => b.close());
    return [];
  }
}

/**
 * Monta em segundo plano o vídeo MP4 720x1280 indo e voltando 2 vezes (~6 s),
 * desenhando cada quadro com a mesma desenharQuadro (moldura + aplique + palavra).
 * Libera todos os ImageBitmaps com close() ao terminar ou em caso de erro.
 */
export async function montarVideoBoomerang(
  quadros: ImageBitmap[],
  mime: string,
  dadosBase: Omit<DadosQuadro, "video">,
  tempoBaseMs: number,
  rostoNormalizado: RostoNormalizado | null,
): Promise<MidiaCapturada | null> {
  if (quadros.length < 4) {
    quadros.forEach((b) => b.close());
    return null;
  }

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  try {
    await carregarFontesCampanha();
    const W = PARAMETROS_MIDIA.previewLargura; // 720
    const H = PARAMETROS_MIDIA.previewAltura; // 1280
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas do Boomerang indisponível");

    const fonte = document.createElement("canvas");
    fonte.width = BOOMERANG_CAPTURA_W;
    fonte.height = BOOMERANG_CAPTURA_H;
    const fCtx = fonte.getContext("2d");
    if (!fCtx) throw new Error("Canvas de quadros do Boomerang indisponível");

    const rostoCanvas = rostoNormalizado
      ? converterRostoParaEspelhado(rostoNormalizado, BOOMERANG_CAPTURA_W, BOOMERANG_CAPTURA_H, W, H)
      : null;

    stream = canvas.captureStream(PARAMETROS_MIDIA.fpsDesenho);
    recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 4_000_000,
    });

    const pedacos: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) pedacos.push(ev.data);
    };

    const gravador = recorder;
    let falhou = false;
    const finalizado = new Promise<MidiaCapturada | null>((resolve) => {
      gravador.onerror = (evento) => { falhou = true; registrarErroApp("boomerang", "error" in evento ? evento.error : new Error("Falha do gravador Boomerang")); resolve(null); };
      gravador.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop());
        if (falhou) { resolve(null); return; }
        if (pedacos.length === 0) {
          resolve(null);
          return;
        }
        const mimeFinal = gravador.mimeType || mime;
        const blob = new Blob(pedacos, { type: mimeFinal });
        resolve({
          tipo: "video",
          blob,
          url: URL.createObjectURL(blob),
          nomeArquivo: gerarNomeArquivo(new Date(), mimeFinal.includes("mp4") ? "mp4" : "webm"),
          mimeType: mimeFinal,
        });
      };
    });

    const indices = gerarIndicesBoomerang(quadros.length, BOOMERANG_CICLOS);
    const passoMs = Math.max(40, Math.round(BOOMERANG_SAIDA_DURACAO_MS / indices.length));

    recorder.start(250);
    for (let i = 0; i < indices.length; i++) {
      if (falhou || document.hidden) return null;
      const idx = indices[i] ?? 0;
      const bmp = quadros[idx];
      if (!bmp) continue;
      fCtx.drawImage(bmp, 0, 0, BOOMERANG_CAPTURA_W, BOOMERANG_CAPTURA_H);
      desenharQuadro(
        ctx,
        W,
        H,
        {
          ...dadosBase,
          video: fonte,
        },
        tempoBaseMs + i * passoMs,
        rostoCanvas,
      );
      await esperar(passoMs);
    }

    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    return await Promise.race([finalizado, esperar(4000).then(() => { throw new Error("Tempo excedido ao concluir Boomerang"); })]);
  } catch (erro) {
    registrarErroApp("boomerang", erro);
    return null;
  } finally {
    try { if (recorder && recorder.state !== "inactive") recorder.stop(); } catch (erro) { registrarErroApp("boomerang", erro); }
    stream?.getTracks().forEach((t) => t.stop());
    quadros.forEach((b) => {
      try {
        b.close();
      } catch (erro) {
        registrarErroApp("boomerang", erro);
        // já liberado
      }
    });
  }
}