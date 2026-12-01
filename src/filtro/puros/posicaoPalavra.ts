import type { AreaSeguraPalavra } from "@/config/filtro";
import type { RetanguloRosto, RostoNoCanvas } from "./cover";
import { FiltroOneEuro } from "./oneEuro";

export type PosicaoPalavra = "acima" | "abaixo" | "fixa";
export interface DestinoPalavra {
  xNorm: number;
  yNorm: number;
  escala: number;
  posicao: PosicaoPalavra;
  /** Caso extremo: rosto ocupa toda a área segura. O rosto tem prioridade. */
  oculta?: boolean;
}
export const ESCALA_MINIMA_PALAVRA = 0.7;
const limitar = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function calcularTamanhoBasePalavra(w: number, rosto: RostoNoCanvas | null): number {
  return rosto ? limitar(rosto.larguraPx * 0.34, w * 0.082, w * 0.145) : w * 0.115;
}
export function intersecta(a: RetanguloRosto, b: RetanguloRosto): boolean {
  return a.x < b.x + b.largura && a.x + a.largura > b.x &&
    a.y < b.y + b.altura && a.y + a.altura > b.y;
}
/** Conservador: inclui rótulo, corpo Anton e margem; mesma largura máxima no desenho. */
export function obterRetanguloPalavra(palavra: string, d: DestinoPalavra,
  rosto: RostoNoCanvas | null, w: number, h: number): RetanguloRosto {
  const t = calcularTamanhoBasePalavra(w, rosto) * d.escala;
  const largura = Math.min(w * 0.72, Math.max(palavra.length * 0.56, 2.4) * t);
  return { x: d.xNorm * w - largura / 2, y: d.yNorm * h - t * 1.18,
    largura, altura: t * 1.8 };
}
export function destinoSeguro(palavra: string, d: DestinoPalavra, rosto: RostoNoCanvas | null,
  w: number, h: number, area: AreaSeguraPalavra, exclusoes: readonly RetanguloRosto[] = []): boolean {
  const r = obterRetanguloPalavra(palavra, d, rosto, w, h);
  const margem = 0.01;
  return r.x >= area.x * w - margem && r.x + r.largura <= (area.x + area.largura) * w + margem &&
    r.y >= area.y * h - margem && r.y + r.altura <= (area.y + area.altura) * h + margem &&
    (!rosto?.limites || !intersecta(r, rosto.limites)) && exclusoes.every((b) => !intersecta(r, b));
}
export function calcularDestinoPalavra(palavra: string, rosto: RostoNoCanvas | null,
  w: number, h: number, area: AreaSeguraPalavra, exclusoes: readonly RetanguloRosto[] = []): DestinoPalavra {
  const t = calcularTamanhoBasePalavra(w, rosto);
  const topo = area.y * h;
  const base = (area.y + area.altura) * h;
  const criar = (x: number, y: number, escala: number, posicao: PosicaoPalavra): DestinoPalavra => {
    const metade = Math.min(w * 0.72, Math.max(palavra.length * 0.56, 2.4) * t * escala) / 2;
    return { xNorm: limitar(x, area.x * w + metade, (area.x + area.largura) * w - metade) / w,
      yNorm: y / h, escala, posicao };
  };
  if (rosto) {
    for (const escala of [1, ESCALA_MINIMA_PALAVRA]) {
      // O detector fornece testa - 0,35 altura. Subtrai metade do bloco completo.
      const y = rosto.y - (rosto.testaY === undefined ? 0 : t * escala * 0.9);
      const d = criar(rosto.x, y, escala, "acima");
      if (destinoSeguro(palavra, d, rosto, w, h, area, exclusoes)) return d;
    }
    const y = Math.max(rosto.queixoY, rosto.limites ? rosto.limites.y + rosto.limites.altura : 0) + t * 0.7 * 1.28;
    const d = criar(rosto.x, y, 0.7, "abaixo");
    if (destinoSeguro(palavra, d, rosto, w, h, area, exclusoes)) return d;
  }
  const escala = rosto ? 0.7 : 1;
  // Posição fixa preferida no terço superior; tenta bordas seguras se o rosto a ocupar.
  const ys = [limitar(h * 0.24, topo + t * escala * 1.18, base - t * escala * 0.62),
    topo + t * escala * 1.18, base - t * escala * 0.62];
  for (const y of ys) {
    for (const x of [w / 2, area.x * w, (area.x + area.largura) * w]) {
      const d = criar(x, y, escala, "fixa");
      if (destinoSeguro(palavra, d, rosto, w, h, area, exclusoes)) return d;
    }
  }
  return { ...criar(w / 2, ys[0] ?? h / 3, escala, "fixa"), oculta: true };
}
/** Não permite que uma transição suave atravesse o rosto ou a arte reservada. */
export function garantirDestinoSeguro(palavra: string, d: DestinoPalavra | null,
  rosto: RostoNoCanvas | null, w: number, h: number, area: AreaSeguraPalavra, exclusoes: readonly RetanguloRosto[] = []): DestinoPalavra {
  if (d && !d.oculta && destinoSeguro(palavra, d, rosto, w, h, area, exclusoes)) return d;
  return calcularDestinoPalavra(palavra, rosto, w, h, area, exclusoes);
}
export class SuavizadorDestinoPalavra {
  private readonly filtroX = new FiltroOneEuro(1.8, 0.025);
  private readonly filtroY = new FiltroOneEuro(1.8, 0.025);
  private readonly filtroEscala = new FiltroOneEuro(2.2, 0.02);
  suavizar(d: DestinoPalavra, tempoMs: number): DestinoPalavra {
    return { ...d, xNorm: this.filtroX.filtrar(d.xNorm, tempoMs),
      yNorm: this.filtroY.filtrar(d.yNorm, tempoMs), escala: this.filtroEscala.filtrar(d.escala, tempoMs) };
  }
  reset(): void { this.filtroX.reset(); this.filtroY.reset(); this.filtroEscala.reset(); }
}
