import { CORES, PARAMETROS_MIDIA, type EstadoEfeitos } from "@/config/filtro";
import { desenharAplique } from "@/filtro/desenho/apliques";
import { desenharQuadro } from "@/filtro/desenho/desenharQuadro";
import {
  caminhoRetanguloArredondado,
  criarDegradeCampanha,
  desenharBlocoColecaoRevelar,
  desenharFaixaFilmeLateral,
  desenharImagemAjustada,
} from "@/filtro/desenho/elementosMarca";
import { carregarFontesCampanha, obterRecursosSincrono } from "@/filtro/desenho/recursos";
import { gerarNomeArquivo } from "@/filtro/puros/ambiente";
import { converterRostoParaEspelhado, type RostoNormalizado } from "@/filtro/puros/cover";
import { calcularRecorte4x3NoRosto } from "@/filtro/puros/experiencia";
import type { MidiaCapturada } from "./capturaMidia";

export interface PoseCabine {
  canvas: HTMLCanvasElement;
  palavra: string;
  centroRostoEspelhado: { x: number; y: number } | null;
  miniaturaUrl: string;
}

/**
 * Captura uma pose individual da Cabine usando a mesma desenharQuadro (vídeo espelhado + luz + grão).
 */
export function capturarPoseCabine(
  video: HTMLVideoElement,
  efeitos: EstadoEfeitos,
  tempoMs: number,
  rostoNorm: RostoNormalizado | null,
  palavra: string,
): PoseCabine {
  const w = 540;
  const h = 960;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível preparar o quadro da cabine.");
  }

  desenharQuadro(
    ctx,
    w,
    h,
    {
      video,
      efeitos,
      palavraAtual: palavra,
      progressoBrilhoPalavra: 0,
      flashAtivo: null,
      recursos: obterRecursosSincrono(),
      somenteCamadasBase: true,
    },
    tempoMs,
    null,
  );

  let centroRostoEspelhado: { x: number; y: number } | null = null;
  if (rostoNorm && video.videoWidth > 0 && video.videoHeight > 0) {
    const convertido = converterRostoParaEspelhado(rostoNorm, video.videoWidth, video.videoHeight, w, h);
    const topoY = convertido.testaY ?? convertido.y;
    centroRostoEspelhado = {
      x: convertido.x / w,
      y: (topoY + convertido.queixoY) / 2 / h,
    };
  }

  // Miniatura leve para mostrar no topo durante a sequência
  const thumb = document.createElement("canvas");
  thumb.width = 96;
  thumb.height = 72;
  const tCtx = thumb.getContext("2d");
  if (tCtx) {
    const rec = calcularRecorte4x3NoRosto(w, h, centroRostoEspelhado);
    tCtx.drawImage(canvas, rec.sx, rec.sy, rec.sw, rec.sh, 0, 0, thumb.width, thumb.height);
  }

  return {
    canvas,
    palavra,
    centroRostoEspelhado,
    miniaturaUrl: thumb.toDataURL("image/jpeg", 0.72),
  };
}

/**
 * Monta a peça final 1080x1920 da Cabine "Suas 4 Versões":
 * degradê da campanha ao fundo + tira de filme 35 mm vertical (~640px) ao centro
 * com cabeçalho Coleção/REVELAR, 4 quadros 4:3 com palavra em Anton, aplique e rodapé.
 */
export async function montarFotoCabine(
  poses: readonly PoseCabine[],
  efeitos: EstadoEfeitos,
): Promise<MidiaCapturada> {
  await carregarFontesCampanha();
  const recursos = obterRecursosSincrono();

  const W = PARAMETROS_MIDIA.fotoLargura; // 1080
  const H = PARAMETROS_MIDIA.fotoAltura; // 1920
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível montar a tira da cabine.");

  // 1. Fundo no degradê oficial da campanha
  ctx.fillStyle = criarDegradeCampanha(ctx, 0, H);
  ctx.fillRect(0, 0, W, H);

  // 2. Tira de filme 35 mm vertical (~640px de largura) centralizada
  const tiraW = 640;
  const tiraH = 1848;
  const tiraX = Math.round((W - tiraW) / 2);
  const tiraY = Math.round((H - tiraH) / 2);
  const faixaW = 54;

  ctx.save();
  ctx.shadowColor = "rgba(78, 48, 77, 0.35)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = CORES.ameixa;
  caminhoRetanguloArredondado(ctx, tiraX, tiraY, tiraW, tiraH, 24);
  ctx.fill();
  ctx.restore();

  // Clip interno da tira para os furos acompanharem os cantos arredondados
  ctx.save();
  caminhoRetanguloArredondado(ctx, tiraX, tiraY, tiraW, tiraH, 24);
  ctx.clip();
  desenharFaixaFilmeLateral(ctx, tiraX, tiraY, faixaW, tiraH, H);
  desenharFaixaFilmeLateral(ctx, tiraX + tiraW - faixaW, tiraY, faixaW, tiraH, H);

  // 3. Cabeçalho "Coleção / REVELAR"
  desenharBlocoColecaoRevelar(ctx, W / 2, tiraY + 34, 300, recursos);

  // 4. Quatro quadros 4:3 centralizados no rosto com palavra em Anton no rodapé
  const mioloX = tiraX + faixaW + 18;
  const quadroW = tiraW - faixaW * 2 - 36; // 496px
  const quadroH = Math.round((quadroW * 3) / 4); // 372px
  const espacoY = 16;
  const inicioY = tiraY + 178;

  poses.slice(0, 4).forEach((pose, idx) => {
    const qy = inicioY + idx * (quadroH + espacoY);
    const rec = calcularRecorte4x3NoRosto(
      pose.canvas.width,
      pose.canvas.height,
      pose.centroRostoEspelhado,
    );

    ctx.save();
    caminhoRetanguloArredondado(ctx, mioloX, qy, quadroW, quadroH, 12);
    ctx.clip();
    ctx.drawImage(pose.canvas, rec.sx, rec.sy, rec.sw, rec.sh, mioloX, qy, quadroW, quadroH);

    // Véu suave no rodapé do quadro para legibilidade da palavra
    const scrim = ctx.createLinearGradient(0, qy + quadroH - 86, 0, qy + quadroH);
    scrim.addColorStop(0, "rgba(78, 48, 77, 0)");
    scrim.addColorStop(1, "rgba(78, 48, 77, 0.62)");
    ctx.fillStyle = scrim;
    ctx.fillRect(mioloX, qy + quadroH - 86, quadroW, 86);

    ctx.font = `400 32px "Anton", sans-serif`;
    ctx.fillStyle = CORES.branco;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(78, 48, 77, 0.65)";
    ctx.shadowBlur = 10;
    ctx.fillText(pose.palavra.toUpperCase(), mioloX + quadroW / 2, qy + quadroH - 14);
    ctx.restore();
  });

  // 5. Rodapé dentro da tira: Revele-se + logo Rommanel
  const rodapeCentroY = tiraY + tiraH - 72;
  desenharImagemAjustada(ctx, recursos.reveleSeBranco, W / 2 - 115, rodapeCentroY, 195, 62, "centro");
  desenharImagemAjustada(ctx, recursos.rommanelBranco, W / 2 + 125, rodapeCentroY, 190, 56, "centro");
  ctx.restore();

  // 6. Aplique escolhido colado na tira (canto inferior direito, +8°)
  const idAplique = efeitos.aplique ?? "nenhum";
  const adesivo = recursos.apliques[idAplique];
  if (idAplique !== "nenhum" && adesivo) {
    desenharAplique(
      ctx,
      W,
      H,
      idAplique,
      { x: 0.79, y: 0.87, largura: 0.25, rotacao: 8 },
      adesivo,
    );
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Falha ao gerar imagem da cabine."))),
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