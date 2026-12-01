import { CORES, FRASES, type IdLuz, type NivelGrao } from "@/config/filtro";
import { calcularRecorteCover, type RostoNoCanvas } from "@/filtro/puros/cover";
import { desenharBorboleta, desenharEstrela4Pontas } from "./elementosMarca";
import type { CacheRecursos } from "./recursos";

export interface FlashPaparazzi {
  xNorm: number;
  yNorm: number;
  inicioMs: number;
  duracaoMs: number;
}

/**
 * Desenha o vídeo da câmera em recorte central "cover" 9:16,
 * ESPELHADO horizontalmente apenas nesta camada (transform do ctx).
 */
export function desenharVideoEspelhado(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | HTMLCanvasElement | null,
  largura: number,
  altura: number,
): void {
  if (!video) return;
  const vw = video instanceof HTMLVideoElement ? video.videoWidth : video.width;
  const vh = video instanceof HTMLVideoElement ? video.videoHeight : video.height;
  if (vw <= 0 || vh <= 0) return;

  const { sx, sy, sw, sh } = calcularRecorteCover(vw, vh, largura, altura);
  ctx.save();
  ctx.translate(largura, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, largura, altura);
  ctx.restore();
}

/**
 * Efeitos de luz na paleta da campanha com movimento lento (screen/lighter).
 */
export function desenharLuz(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  luz: IdLuz,
  tempoMs: number,
  recursos: CacheRecursos,
): void {
  if (luz === "nenhuma") return;
  const t = tempoMs * 0.00045;

  ctx.save();
  if (luz === "dourada") {
    // Luz de fim de tarde entrando pela lateral direita/superior, quente e suave
    ctx.globalCompositeOperation = "screen";
    const ox = w * (0.96 + Math.sin(t) * 0.05);
    const oy = h * (0.28 + Math.cos(t * 0.8) * 0.06);
    const raio = Math.max(w, h) * 0.92;
    const grad = ctx.createRadialGradient(ox, oy, raio * 0.04, ox, oy, raio);
    grad.addColorStop(0, "rgba(255, 226, 176, 0.52)");
    grad.addColorStop(0.38, "rgba(245, 184, 122, 0.24)");
    grad.addColorStop(0.72, "rgba(235, 180, 194, 0.10)");
    grad.addColorStop(1, "rgba(235, 180, 194, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Contra-reflexo quente discreto na base esquerda
    const g2 = ctx.createRadialGradient(w * 0.08, h * 0.82, 0, w * 0.08, h * 0.82, w * 0.72);
    g2.addColorStop(0, "rgba(255, 214, 165, 0.20)");
    g2.addColorStop(1, "rgba(255, 214, 165, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  } else if (luz === "rosa") {
    // Vazamento de luz rosa/malva pelo canto superior esquerdo, estilo filme velado
    ctx.globalCompositeOperation = "screen";
    const ox = w * (0.06 + Math.sin(t * 0.9) * 0.06);
    const oy = h * (0.14 + Math.cos(t * 0.7) * 0.05);
    const raio = Math.max(w, h) * 0.88;
    const grad = ctx.createRadialGradient(ox, oy, raio * 0.03, ox, oy, raio);
    grad.addColorStop(0, "rgba(235, 180, 194, 0.62)");
    grad.addColorStop(0.4, "rgba(206, 163, 188, 0.34)");
    grad.addColorStop(0.75, "rgba(172, 144, 181, 0.14)");
    grad.addColorStop(1, "rgba(172, 144, 181, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Vazamento secundário no canto inferior direito
    const g2 = ctx.createRadialGradient(w * 0.94, h * 0.86, 0, w * 0.94, h * 0.86, w * 0.65);
    g2.addColorStop(0, "rgba(235, 180, 194, 0.38)");
    g2.addColorStop(1, "rgba(235, 180, 194, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  } else if (luz === "brilho") {
    // Brilhos de 4 pontas brancos/champagne cintilando + borboleta luminosa ocasional
    ctx.globalCompositeOperation = "lighter";
    const pontos = [
      { x: 0.18, y: 0.22, fase: 0.0, tam: 0.036 },
      { x: 0.82, y: 0.19, fase: 1.7, tam: 0.042 },
      { x: 0.25, y: 0.56, fase: 3.1, tam: 0.028 },
      { x: 0.77, y: 0.48, fase: 4.4, tam: 0.034 },
      { x: 0.65, y: 0.73, fase: 2.3, tam: 0.030 },
      { x: 0.32, y: 0.78, fase: 5.2, tam: 0.026 },
      { x: 0.52, y: 0.15, fase: 0.9, tam: 0.030 },
    ];

    for (const p of pontos) {
      const onda = Math.sin(tempoMs * 0.0024 + p.fase);
      const intensidade = Math.pow(Math.max(0, onda), 3);
      if (intensidade > 0.04) {
        const px = (p.x + Math.sin(t + p.fase) * 0.015) * w;
        const py = (p.y + Math.cos(t * 0.8 + p.fase) * 0.015) * h;
        desenharEstrela4Pontas(ctx, px, py, w * p.tam * (0.65 + 0.5 * intensidade), intensidade * 0.92);
      }
    }

    // Borboleta luminosa aparece suavemente a cada ~6 s
    const cicloBorboleta = (tempoMs % 6400) / 6400;
    if (cicloBorboleta < 0.38) {
      const progresso = cicloBorboleta / 0.38;
      const alpha = Math.sin(progresso * Math.PI) * 0.72;
      const bx = w * (0.76 - progresso * 0.1);
      const by = h * (0.31 - progresso * 0.06);
      desenharBorboleta(ctx, bx, by, w * 0.075, alpha, -0.22 + Math.sin(progresso * 6) * 0.08, recursos);
    }
  }
  ctx.restore();
}

/**
 * Flashes estilo paparazzi: bloom branco quente que surge e some em ~250 ms.
 */
export function desenharFlashPaparazzi(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  flash: FlashPaparazzi | null,
  tempoMs: number,
): void {
  if (!flash) return;
  const decorrido = tempoMs - flash.inicioMs;
  if (decorrido < 0 || decorrido > flash.duracaoMs) return;

  const p = decorrido / flash.duracaoMs;
  // Pico rápido no início e decaimento suave
  const intensidade = p < 0.2 ? p / 0.2 : Math.pow(1 - (p - 0.2) / 0.8, 1.8);
  const cx = flash.xNorm * w;
  const cy = flash.yNorm * h;
  const raio = Math.max(w, h) * (0.45 + p * 0.32);

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, raio);
  grad.addColorStop(0, `rgba(255, 252, 245, ${0.95 * intensidade})`);
  grad.addColorStop(0.28, `rgba(255, 238, 222, ${0.58 * intensidade})`);
  grad.addColorStop(0.65, `rgba(235, 180, 194, ${0.22 * intensidade})`);
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Grão analógico + vinheta suave + tom rosado-quente (pele com blush).
 * Nunca usa ctx.filter nem getImageData por quadro.
 */
export function desenharGrao(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nivel: NivelGrao,
  tempoMs: number,
  recursos: CacheRecursos,
): void {
  if (nivel === "desligado") return;
  const forte = nivel === "forte";

  ctx.save();
  // 1) Tom rosado-quente sutil (pele com blush da campanha)
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = forte ? "rgba(235, 180, 194, 0.26)" : "rgba(235, 180, 194, 0.16)";
  ctx.fillRect(0, 0, w, h);

  // 2) Vinheta analógica suave nas bordas
  ctx.globalCompositeOperation = "multiply";
  const vinheta = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vinheta.addColorStop(0, "rgba(255, 255, 255, 1)");
  vinheta.addColorStop(0.68, "rgba(246, 236, 242, 0.96)");
  vinheta.addColorStop(1, forte ? "rgba(110, 74, 112, 0.58)" : "rgba(123, 85, 124, 0.34)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, w, h);

  // 3) Granulação de filme alternando entre os 4 tiles 256x256 pré-gerados
  const tiles = recursos.tilesGrao;
  if (tiles.length > 0) {
    const idxTile = Math.floor(tempoMs / 45) % tiles.length;
    const tile = tiles[idxTile];
    if (tile) {
      const pattern = ctx.createPattern(tile, "repeat");
      if (pattern) {
        const ox = Math.floor((Math.sin(tempoMs * 0.13) * 0.5 + 0.5) * 256);
        const oy = Math.floor((Math.cos(tempoMs * 0.17) * 0.5 + 0.5) * 256);
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = forte ? 0.22 : 0.11;
        ctx.translate(-ox, -oy);
        ctx.fillStyle = pattern;
        ctx.fillRect(ox, oy, w + 256, h + 256);
      }
    }
  }
  ctx.restore();
}

/**
 * Desenha a palavra de estilo ("sua versão" + PALAVRA em Anton branco com sombra ameixa)
 * acompanhando o rosto (ou fixa no terço superior centralizado quando sem rosto).
 */
export function desenharPalavra(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palavra: string,
  progressoBrilho: number,
  rosto: RostoNoCanvas | null,
  tempoMs: number,
  deslocamentoTopo = 0.24,
): void {
  if (!palavra) return;

  // Posição padrão: terço superior, centralizada
  let cx = w * 0.5;
  let cy = h * deslocamentoTopo;
  let tamPalavra = w * 0.115;

  if (rosto) {
    cx = Math.max(w * 0.2, Math.min(w * 0.8, rosto.x));
    cy = Math.max(h * 0.14, Math.min(h * 0.52, rosto.y));
    const proporcional = rosto.larguraPx * 0.34;
    tamPalavra = Math.max(w * 0.082, Math.min(w * 0.145, proporcional));
  }

  const tamRotulo = tamPalavra * 0.32;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = CORES.branco;
  ctx.shadowColor = "rgba(78, 48, 77, 0.55)";
  ctx.shadowBlur = tamPalavra * 0.28;
  ctx.shadowOffsetY = tamPalavra * 0.05;

  // Rótulo "sua versão"
  ctx.font = `600 ${tamRotulo}px "Urbanist", sans-serif`;
  ctx.fillText(FRASES.rotuloPalavra, cx, cy - tamPalavra * 0.94);

  // Palavra em Anton caixa alta
  ctx.font = `400 ${tamPalavra}px "Anton", sans-serif`;
  ctx.fillText(palavra.toUpperCase(), cx, cy);

  // Brilhos de 4 pontas ao parar a roleta
  if (progressoBrilho > 0 && progressoBrilho < 1) {
    ctx.shadowColor = "transparent";
    ctx.globalCompositeOperation = "lighter";
    const alpha = Math.sin(progressoBrilho * Math.PI);
    const larguraTexto = Math.min(w * 0.72, ctx.measureText(palavra.toUpperCase()).width);
    const desloc = larguraTexto * 0.56;
    const pontos = [
      { dx: -desloc, dy: -tamPalavra * 0.35, r: tamPalavra * 0.34 },
      { dx: desloc, dy: -tamPalavra * 0.25, r: tamPalavra * 0.38 },
      { dx: -desloc * 0.7, dy: tamPalavra * 0.42, r: tamPalavra * 0.24 },
      { dx: desloc * 0.75, dy: tamPalavra * 0.38, r: tamPalavra * 0.26 },
    ];
    for (const p of pontos) {
      const pulso = 0.8 + 0.2 * Math.sin(tempoMs * 0.015 + p.dx);
      desenharEstrela4Pontas(ctx, cx + p.dx, cy + p.dy, p.r * pulso, alpha);
    }
  }
  ctx.restore();
}