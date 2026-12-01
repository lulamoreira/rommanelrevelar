import type { AreaSeguraPalavra } from "@/config/filtro";
import type { RostoNoCanvas } from "@/filtro/puros/cover";
import { FiltroOneEuro } from "@/filtro/puros/oneEuro";

export type PosicaoPalavra = "acima" | "abaixo" | "fixa";

/** Destino normalizado, reutilizável sem distorção no preview, na foto e no vídeo. */
export interface DestinoPalavra {
  xNorm: number;
  yNorm: number;
  escala: number;
  posicao: PosicaoPalavra;
}

export const ESCALA_MINIMA_PALAVRA = 0.7;

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}

/** Mesma regra de tamanho usada pelo desenho e pelo cálculo da área ocupada. */
export function calcularTamanhoBasePalavra(
  larguraCanvas: number,
  rosto: RostoNoCanvas | null,
): number {
  if (!rosto) return larguraCanvas * 0.115;
  const proporcional = rosto.larguraPx * 0.34;
  return limitar(proporcional, larguraCanvas * 0.082, larguraCanvas * 0.145);
}

/**
 * Posiciona todo o bloco ("sua versão" + palavra) dentro da área segura da moldura.
 * Prioridade: acima da cabeça em 100%; acima em 70%; por fim, abaixo do queixo em 70%.
 */
export function calcularDestinoPalavra(
  palavra: string,
  rosto: RostoNoCanvas | null,
  larguraCanvas: number,
  alturaCanvas: number,
  area: AreaSeguraPalavra,
): DestinoPalavra {
  const esquerda = area.x * larguraCanvas;
  const topo = area.y * alturaCanvas;
  const direita = (area.x + area.largura) * larguraCanvas;
  const base = (area.y + area.altura) * alturaCanvas;
  const tamanhoBase = calcularTamanhoBasePalavra(larguraCanvas, rosto);

  const limitarHorizontal = (x: number, escala: number): number => {
    // Estimativa conservadora para Anton caixa alta; o desenho ainda usa a medida real para os brilhos.
    const metadeTexto = (Math.max(1, palavra.length) * tamanhoBase * 0.56 * escala) / 2;
    if (metadeTexto * 2 >= direita - esquerda) return (esquerda + direita) / 2;
    return limitar(x, esquerda + metadeTexto, direita - metadeTexto);
  };

  const limitarVertical = (y: number, escala: number): number => {
    const tamanho = tamanhoBase * escala;
    // O rótulo fica acima da palavra: 1,18 em cima e 0,62 embaixo incluem seus corpos tipográficos.
    return limitar(y, topo + tamanho * 1.18, base - tamanho * 0.62);
  };

  if (!rosto) {
    const escala = 1;
    return {
      xNorm: limitarHorizontal(larguraCanvas * 0.5, escala) / larguraCanvas,
      yNorm: limitarVertical(alturaCanvas * 0.24, escala) / alturaCanvas,
      escala,
      posicao: "fixa",
    };
  }

  const cabeAcima = (escala: number): boolean => {
    const tamanho = tamanhoBase * escala;
    return (
      rosto.y - tamanho * 1.18 >= topo &&
      rosto.y + tamanho * 0.62 <= base
    );
  };

  const escala = cabeAcima(1) ? 1 : ESCALA_MINIMA_PALAVRA;
  if (cabeAcima(escala)) {
    return {
      xNorm: limitarHorizontal(rosto.x, escala) / larguraCanvas,
      yNorm: rosto.y / alturaCanvas,
      escala,
      posicao: "acima",
    };
  }

  // Abaixo do queixo, o rótulo também fica abaixo dele; o clamp garante a área segura.
  const tamanhoReduzido = tamanhoBase * ESCALA_MINIMA_PALAVRA;
  const yAbaixo = limitarVertical(rosto.queixoY + tamanhoReduzido * 1.28, ESCALA_MINIMA_PALAVRA);
  return {
    xNorm: limitarHorizontal(rosto.x, ESCALA_MINIMA_PALAVRA) / larguraCanvas,
    yNorm: yAbaixo / alturaCanvas,
    escala: ESCALA_MINIMA_PALAVRA,
    posicao: "abaixo",
  };
}

/** Suaviza centro e escala para evitar saltos ao alternar entre acima e abaixo do rosto. */
export class SuavizadorDestinoPalavra {
  private readonly filtroX = new FiltroOneEuro(1.8, 0.025);
  private readonly filtroY = new FiltroOneEuro(1.8, 0.025);
  private readonly filtroEscala = new FiltroOneEuro(2.2, 0.02);

  suavizar(destino: DestinoPalavra, tempoMs: number): DestinoPalavra {
    return {
      xNorm: this.filtroX.filtrar(destino.xNorm, tempoMs),
      yNorm: this.filtroY.filtrar(destino.yNorm, tempoMs),
      escala: this.filtroEscala.filtrar(destino.escala, tempoMs),
      posicao: destino.posicao,
    };
  }

  reset(): void {
    this.filtroX.reset();
    this.filtroY.reset();
    this.filtroEscala.reset();
  }
}
