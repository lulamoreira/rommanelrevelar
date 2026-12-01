import { APLIQUES, PADROES_APLIQUE, type IdAplique, type IdMoldura, type TransformacaoAplique } from "@/config/filtro";
import type { RetanguloRosto, RostoNoCanvas } from "./cover";
import { intersecta } from "./posicaoPalavra";

/** Zonas da marca no mesmo espaço normalizado 9:16 que o desenho. */
export const ZONAS_MARCA: Record<IdMoldura, readonly RetanguloRosto[]> = {
  polaroid: [{ x: .09, y: .06, largura: .38, altura: .06 }, { x: .49, y: .845, largura: .45, altura: .135 }],
  filme: [{ x: .25, y: .84, largura: .5, altura: .155 }],
  post: [{ x: .045, y: .01, largura: .46, altura: .10 }, { x: .57, y: .9, largura: .39, altura: .1 }],
  capa: [{ x: .14, y: .04, largura: .72, altura: .22 }, { x: .18, y: .835, largura: .64, altura: .15 }],
  livre: [{ x: .56, y: .918, largura: .39, altura: .07 }],
};
export const limitar = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
export function normalizarAplique(t: TransformacaoAplique): TransformacaoAplique {
  return { x: limitar(t.x, 0, 1), y: limitar(t.y, 0, 1), largura: limitar(t.largura, .15, .45), rotacao: limitar(t.rotacao, -25, 25) };
}
export function retanguloAplique(id: IdAplique, t: TransformacaoAplique): RetanguloRosto {
  const proporcao = APLIQUES.find((a) => a.id === id)?.proporcao ?? 1;
  const w = t.largura + 20 / 1080;
  const h = w / proporcao;
  const angulo = t.rotacao * Math.PI / 180;
  const largura = Math.abs(Math.cos(angulo)) * w + Math.abs(Math.sin(angulo)) * h;
  const altura = (Math.abs(Math.sin(angulo)) * w + Math.abs(Math.cos(angulo)) * h) * 9 / 16;
  return { x: t.x - largura / 2, y: t.y - altura / 2, largura, altura };
}
export function bloqueiosAplique(moldura: IdMoldura, rosto: RostoNoCanvas | null, w: number, h: number): readonly RetanguloRosto[] {
  return [...ZONAS_MARCA[moldura], ...(rosto?.limites ? [{ x: rosto.limites.x / w, y: rosto.limites.y / h,
    largura: rosto.limites.largura / w, altura: rosto.limites.altura / h }] : [])];
}
export function apliqueSeguro(id: IdAplique, t: TransformacaoAplique, bloqueios: readonly RetanguloRosto[]): boolean {
  const r = retanguloAplique(id, t);
  return r.x >= 0 && r.y >= 0 && r.x + r.largura <= 1 && r.y + r.altura <= 1 &&
    bloqueios.every((b) => !intersecta(r, b));
}
/** Projeta no ponto seguro mais próximo. Nunca retorna uma posição sobre rosto ou marca. */
export function resolverColisaoAplique(id: IdAplique, pedido: TransformacaoAplique,
  moldura: IdMoldura, rosto: RostoNoCanvas | null, w: number, h: number): TransformacaoAplique | null {
  const t = normalizarAplique(pedido);
  const bloqueios = bloqueiosAplique(moldura, rosto, w, h);
  if (apliqueSeguro(id, t, bloqueios)) return t;
  const r = retanguloAplique(id, t);
  const xs = [t.x, r.largura / 2, 1 - r.largura / 2];
  const ys = [t.y, r.altura / 2, 1 - r.altura / 2];
  for (const b of bloqueios) {
    xs.push(b.x - r.largura / 2 - .002, b.x + b.largura + r.largura / 2 + .002);
    ys.push(b.y - r.altura / 2 - .002, b.y + b.altura + r.altura / 2 + .002);
  }
  let melhor: TransformacaoAplique | null = null;
  let distancia = Infinity;
  for (const x of xs) for (const y of ys) {
    const candidato = { ...t, x, y };
    if (!apliqueSeguro(id, candidato, bloqueios)) continue;
    const d = Math.hypot(x - t.x, (y - t.y) * 16 / 9);
    if (d < distancia) { melhor = candidato; distancia = d; }
  }
  return melhor;
}
export function obterApliquePadrao(moldura: IdMoldura): TransformacaoAplique { return { ...PADROES_APLIQUE[moldura] }; }