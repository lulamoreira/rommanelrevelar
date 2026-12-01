import { CORES, FRASES } from "@/config/filtro";
import type { CacheRecursos } from "./recursos";

/** Desenha retângulo com cantos arredondados de forma compatível com Safari iOS antigo. */
export function caminhoRetanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  iniciarCaminho = true,
): void {
  const raio = Math.min(r, w / 2, h / 2);
  if (iniciarCaminho) ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.lineTo(x + w - raio, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + raio);
  ctx.lineTo(x + w, y + h - raio);
  ctx.quadraticCurveTo(x + w, y + h, x + w - raio, y + h);
  ctx.lineTo(x + raio, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - raio);
  ctx.lineTo(x, y + raio);
  ctx.quadraticCurveTo(x, y, x + raio, y);
  ctx.closePath();
}

/** Cria o degradê vertical oficial da campanha (#AC90B5 → #CEA3BC → #EBB4C2). */
export function criarDegradeCampanha(
  ctx: CanvasRenderingContext2D,
  y0: number,
  y1: number,
): CanvasGradient {
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, CORES.degradeTopo);
  grad.addColorStop(0.5, CORES.degradeMeio);
  grad.addColorStop(1, CORES.degradeBase);
  return grad;
}

/**
 * Desenha uma faixa TiraFilme ameixa (#7B557C) com furos retangulares arredondados
 * revelando o degradê da campanha por baixo.
 */
export function desenharFaixaFilmeLateral(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  larguraFaixa: number,
  alturaFaixa: number,
  alturaTotalCanvas: number,
): void {
  ctx.save();
  ctx.fillStyle = CORES.ameixa;
  ctx.fillRect(x, y, larguraFaixa, alturaFaixa);

  const furoW = larguraFaixa * 0.48;
  const furoH = larguraFaixa * 0.72;
  const furoX = x + (larguraFaixa - furoW) / 2;
  const passo = furoH * 1.55;
  const raio = furoW * 0.24;

  // Furos preenchidos com o degradê da campanha na mesma coordenada vertical (efeito semitransparente)
  const degrade = criarDegradeCampanha(ctx, 0, alturaTotalCanvas);
  ctx.fillStyle = degrade;
  ctx.globalAlpha = 0.88;

  for (let fy = y + passo * 0.35; fy + furoH < y + alturaFaixa - passo * 0.2; fy += passo) {
    caminhoRetanguloArredondado(ctx, furoX, fy, furoW, furoH, raio);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Desenha uma imagem proporcionalmente contida em uma caixa máxima (larguraMax x alturaMax),
 * alinhada pelo ponto (cx, cy) ou canto superior esquerdo.
 */
export function desenharImagemAjustada(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  larguraMax: number,
  alturaMax: number,
  alinhamento: "centro" | "esquerda" | "direita" = "centro",
): boolean {
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return false;
  const escala = Math.min(larguraMax / img.naturalWidth, alturaMax / img.naturalHeight);
  const w = img.naturalWidth * escala;
  const h = img.naturalHeight * escala;
  let drawX = x;
  if (alinhamento === "centro") drawX = x - w / 2;
  else if (alinhamento === "direita") drawX = x - w;
  const drawY = y - h / 2;
  ctx.drawImage(img, drawX, drawY, w, h);
  return true;
}

/**
 * Bloco "Coleção / REVELAR":
 * "Coleção" em Open Sans 600 branco + wordmark branco logo abaixo, centralizados.
 * Usa sempre o PNG oficial do wordmark quando disponível.
 */
export function desenharBlocoColecaoRevelar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topoY: number,
  larguraAlvo: number,
  recursos: CacheRecursos,
): void {
  ctx.save();
  const tamColecao = Math.max(14, larguraAlvo * 0.115);
  ctx.font = `600 ${tamColecao}px "Open Sans", sans-serif`;
  ctx.fillStyle = CORES.branco;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.shadowColor = "rgba(78, 48, 77, 0.32)";
  ctx.shadowBlur = tamColecao * 0.5;
  ctx.fillText(FRASES.colecao, cx, topoY);

  const yWordmark = topoY + tamColecao * 1.15;
  const alturaWordmark = larguraAlvo * 0.34;
  const desenhouPng = desenharImagemAjustada(
    ctx,
    recursos.wordmarkBranco,
    cx,
    yWordmark + alturaWordmark / 2,
    larguraAlvo,
    alturaWordmark,
    "centro",
  );

  // Fallback elegante apenas caso o PNG ainda não tenha sido colocado em public/filtro/marca/
  if (!desenhouPng) {
    ctx.font = `400 ${larguraAlvo * 0.32}px "Anton", sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText("REVELAR", cx, yWordmark);
  }
  ctx.restore();
}

/**
 * Brilho de 4 pontas (estilo joia / câmera analógica).
 */
export function desenharEstrela4Pontas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  raio: number,
  alpha: number,
  cor: string = CORES.champagne,
): void {
  if (alpha <= 0.01 || raio <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Halo suave
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, raio * 0.9);
  halo.addColorStop(0, cor);
  halo.addColorStop(0.4, "rgba(255, 243, 220, 0.35)");
  halo.addColorStop(1, "rgba(255, 243, 220, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, raio * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // 4 pontas finas
  const interno = raio * 0.14;
  ctx.fillStyle = CORES.branco;
  ctx.beginPath();
  ctx.moveTo(0, -raio);
  ctx.quadraticCurveTo(interno, -interno, raio, 0);
  ctx.quadraticCurveTo(interno, interno, 0, raio);
  ctx.quadraticCurveTo(-interno, interno, -raio, 0);
  ctx.quadraticCurveTo(-interno, -interno, 0, -raio);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Borboleta luminosa: recorta a borboleta do rommanel_logo_branco.png quando carregado,
 * ou desenha silhueta vetorial delicada como fallback.
 */
export function desenharBorboleta(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tamanho: number,
  alpha: number,
  rotacaoRad: number,
  recursos: CacheRecursos,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotacaoRad);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const logo = recursos.rommanelBranco;
  if (logo && logo.naturalWidth > 0 && logo.naturalHeight > 0) {
    // A borboleta fica no terço esquerdo do logo horizontal Rommanel
    const sx = 0;
    const sy = 0;
    const sw = Math.min(logo.naturalWidth * 0.24, logo.naturalHeight * 1.15);
    const sh = logo.naturalHeight;
    ctx.drawImage(logo, sx, sy, sw, sh, -tamanho / 2, -tamanho / 2, tamanho, tamanho);
    ctx.restore();
    return;
  }

  // Fallback vetorial delicado
  const s = tamanho * 0.45;
  ctx.fillStyle = CORES.champagne;
  ctx.beginPath();
  // Asa esquerda superior e inferior
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.95, -s * 1.35, -s * 0.05, -s * 0.35, s * 0.15);
  ctx.bezierCurveTo(-s * 0.95, s * 0.55, -s * 0.55, s * 1.05, 0, s * 0.35);
  // Asa direita
  ctx.bezierCurveTo(s * 0.55, s * 1.05, s * 0.95, s * 0.55, s * 0.35, s * 0.15);
  ctx.bezierCurveTo(s * 1.35, -s * 0.05, s * 1.1, -s * 0.95, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}