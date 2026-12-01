import { describe, expect, it } from "vitest";
import {
  calcularRecorte4x3NoRosto,
  gerarIndicesBoomerang,
  proximoValorTimer,
  sortearPalavraSemRepetir,
} from "@/filtro/puros/experiencia";

describe("Novos recursos de experiência (Cabine, Timer e Boomerang)", () => {
  it("alterna o temporizador na sequência Desligado -> 3 s -> 10 s -> Desligado", () => {
    expect(proximoValorTimer(0)).toBe(3);
    expect(proximoValorTimer(3)).toBe(10);
    expect(proximoValorTimer(10)).toBe(0);
  });

  it("sorteia 4 palavras distintas na Cabine sem repetir", () => {
    const lista = ["ÚNICA", "LIVRE", "SOLAR", "FORTE", "ELEGANTE"];
    const usadas: string[] = [];
    for (let i = 0; i < 4; i++) {
      const p = sortearPalavraSemRepetir(lista, usadas, () => 0.1);
      expect(usadas).not.toContain(p);
      usadas.push(p);
    }
    expect(new Set(usadas).size).toBe(4);
  });

  it("calcula recorte 4:3 centralizado no rosto e preso aos limites da imagem", () => {
    const recCentro = calcularRecorte4x3NoRosto(540, 960, null);
    expect(recCentro.sw).toBe(540);
    expect(recCentro.sh).toBeCloseTo(405, 1);
    expect(recCentro.sx).toBe(0);
    expect(recCentro.sy).toBeGreaterThanOrEqual(0);
    expect(recCentro.sy + recCentro.sh).toBeLessThanOrEqual(960);

    const recTopo = calcularRecorte4x3NoRosto(540, 960, { x: 0.5, y: 0.02 });
    expect(recTopo.sy).toBe(0);

    const recBase = calcularRecorte4x3NoRosto(540, 960, { x: 0.5, y: 0.99 });
    expect(recBase.sy + recBase.sh).toBeCloseTo(960, 1);
  });

  it("gera sequência ida e volta em 2 ciclos para o Boomerang", () => {
    expect(gerarIndicesBoomerang(4, 2)).toEqual([0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0]);
  });
});