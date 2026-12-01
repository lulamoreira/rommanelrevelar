import type { RostoNormalizado } from "./cover";

/** Índices oficiais do contorno MediaPipe; margens de 6% em cada lado = 12% total. */
export const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132,
  93, 234, 127, 162, 21, 54, 103, 67, 109] as const;

export function extrairGeometriaRosto(
  pontos: readonly { x: number; y: number }[], detectadoEm: number,
): RostoNormalizado | null {
  const testa = pontos[10];
  const queixo = pontos[152];
  if (!testa || !queixo) return null;
  const oval = FACE_OVAL.map((i) => pontos[i]);
  if (oval.some((p) => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const validos = oval.filter((p): p is { x: number; y: number } => Boolean(p));
  const minX = Math.min(...validos.map((p) => p.x));
  const maxX = Math.max(...validos.map((p) => p.x));
  const minY = Math.min(...validos.map((p) => p.y));
  const maxY = Math.max(...validos.map((p) => p.y));
  const largura = maxX - minX;
  const altura = maxY - minY;
  if (largura <= 0 || altura <= 0) return null;
  return {
    x: testa.x, y: testa.y - Math.abs(queixo.y - testa.y) * 0.35,
    testaY: testa.y, queixoY: queixo.y, largura, detectadoEm,
    limites: { x: minX - largura * 0.06, y: minY - altura * 0.06,
      largura: largura * 1.12, altura: altura * 1.12 },
  };
}