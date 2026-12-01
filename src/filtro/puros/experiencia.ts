export type ValorTimer = 0 | 3 | 10;

/** Alterna o temporizador na ordem: Desligado (0) → 3 s → 10 s → Desligado (0). */
export function proximoValorTimer(atual: ValorTimer): ValorTimer {
  if (atual === 0) return 3;
  if (atual === 3) return 10;
  return 0;
}

/**
 * Sorteia uma palavra ainda não usada na sequência da Cabine.
 * Se todas já tiverem sido usadas, reinicia a partir da lista completa.
 */
export function sortearPalavraSemRepetir(
  palavras: readonly string[],
  usadas: readonly string[],
  rng: () => number = Math.random,
): string {
  if (palavras.length === 0) return "ÚNICA";
  const usadasSet = new Set(usadas);
  const disponiveis = palavras.filter((p) => !usadasSet.has(p));
  const base = disponiveis.length > 0 ? disponiveis : palavras;
  const idx = Math.min(base.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * base.length));
  return base[idx] ?? "ÚNICA";
}

export interface RecorteFonte {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Calcula um recorte 4:3 dentro de um quadro vertical (ex.: 9:16),
 * centralizado no rosto quando disponível (em coordenadas já espelhadas 0..1)
 * ou no centro da imagem quando não houver rosto.
 */
export function calcularRecorte4x3NoRosto(
  larguraOrigem: number,
  alturaOrigem: number,
  centroRostoNorm?: { x: number; y: number } | null,
): RecorteFonte {
  const proporcaoAlvo = 4 / 3;
  let sw = larguraOrigem;
  let sh = sw / proporcaoAlvo;
  if (sh > alturaOrigem) {
    sh = alturaOrigem;
    sw = sh * proporcaoAlvo;
  }

  const cx = (centroRostoNorm?.x ?? 0.5) * larguraOrigem;
  const cy = (centroRostoNorm?.y ?? 0.46) * alturaOrigem;

  const sx = Math.max(0, Math.min(larguraOrigem - sw, cx - sw / 2));
  const sy = Math.max(0, Math.min(alturaOrigem - sh, cy - sh / 2));

  return { sx, sy, sw, sh };
}

/**
 * Gera a sequência de índices ida-e-volta para o Boomerang (padrão: 2 ciclos completos).
 * Ex.: para 4 quadros e 2 ciclos -> [0,1,2,3,2,1,0,1,2,3,2,1,0].
 */
export function gerarIndicesBoomerang(totalQuadros: number, ciclos = 2): number[] {
  if (totalQuadros <= 0) return [];
  if (totalQuadros === 1) return [0];
  const indices: number[] = [0];
  for (let c = 0; c < Math.max(1, ciclos); c++) {
    for (let i = 1; i < totalQuadros; i++) indices.push(i);
    for (let i = totalQuadros - 2; i >= 0; i--) indices.push(i);
  }
  return indices;
}