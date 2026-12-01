/**
 * Filtro One Euro para suavização de baixa latência da posição do rosto.
 * Reduz tremores quando o rosto está parado e responde rápido quando se move.
 */

class FiltroPassaBaixa {
  private inicializado = false;
  private valorAnterior = 0;

  filtrar(valor: number, alpha: number): number {
    if (!this.inicializado) {
      this.inicializado = true;
      this.valorAnterior = valor;
      return valor;
    }
    const filtrado = alpha * valor + (1 - alpha) * this.valorAnterior;
    this.valorAnterior = filtrado;
    return filtrado;
  }

  ultimo(): number {
    return this.valorAnterior;
  }

  reset(): void {
    this.inicializado = false;
    this.valorAnterior = 0;
  }
}

export class FiltroOneEuro {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private readonly xFiltro = new FiltroPassaBaixa();
  private readonly dxFiltro = new FiltroPassaBaixa();
  private ultimoTempoMs: number | null = null;

  constructor(minCutoff = 1.4, beta = 0.015, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dtSeg: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(dtSeg, 1e-4));
  }

  filtrar(valor: number, tempoMs: number): number {
    if (this.ultimoTempoMs === null) {
      this.ultimoTempoMs = tempoMs;
      this.dxFiltro.filtrar(0, 1);
      return this.xFiltro.filtrar(valor, 1);
    }

    const dtSeg = Math.max((tempoMs - this.ultimoTempoMs) / 1000, 1 / 120);
    this.ultimoTempoMs = tempoMs;

    const dx = (valor - this.xFiltro.ultimo()) / dtSeg;
    const edx = this.dxFiltro.filtrar(dx, this.alpha(this.dCutoff, dtSeg));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);

    return this.xFiltro.filtrar(valor, this.alpha(cutoff, dtSeg));
  }

  reset(): void {
    this.ultimoTempoMs = null;
    this.xFiltro.reset();
    this.dxFiltro.reset();
  }
}