import type { IdAplique, TransformacaoAplique } from "@/config/filtro";

/** Rasteriza só uma vez: dilatação do alfa com 10px brancos, sem ctx.filter. */
export function prepararAdesivo(img: HTMLImageElement): HTMLCanvasElement | null {
  const w = 600;
  const h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const borda = Math.ceil(10 / (.28 * 1080) * w);
  const c = document.createElement("canvas");
  c.width = w + borda * 2; c.height = h + borda * 2;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) {
    ctx.drawImage(img, borda + Math.cos(a) * borda, borda + Math.sin(a) * borda, w, h);
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(img, borda, borda, w, h);
  return c;
}
export function desenharAplique(ctx: CanvasRenderingContext2D, w: number, h: number,
  _id: IdAplique, t: TransformacaoAplique, adesivo: HTMLCanvasElement): void {
  const largura = t.largura * w + 20 / 1080 * w;
  const altura = largura * adesivo.height / adesivo.width;
  ctx.save();
  ctx.translate(t.x * w, t.y * h); ctx.rotate(t.rotacao * Math.PI / 180);
  ctx.shadowColor = "rgba(78,48,77,0.30)";
  ctx.shadowBlur = 18 * w / 1080; ctx.shadowOffsetY = 6 * w / 1080;
  ctx.drawImage(adesivo, -largura / 2, -altura / 2, largura, altura);
  ctx.restore();
}