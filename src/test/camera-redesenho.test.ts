import { describe, expect, it } from "vitest";
import { converterRostoParaEspelhado } from "@/filtro/puros/cover";
import { calcularDestinoPalavra, obterRetanguloPalavra, intersecta, garantirDestinoSeguro, SuavizadorDestinoPalavra } from "@/filtro/puros/posicaoPalavra";
import { extrairGeometriaRosto, FACE_OVAL } from "@/filtro/puros/geometriaRosto";
import { PARAMETROS_MIDIA, MOLDURAS } from "@/config/filtro";

describe("geometria da palavra no rosto real", () => {
  it("usa testa 10, queixo 152 e âncora 0,35 acima da testa", () => {
    const pontos = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5 }));
    for (const indice of FACE_OVAL) pontos[indice] = { x: indice % 2 ? 0.4 : 0.6, y: 0.5 };
    pontos[10] = { x: 0.5, y: 0.3 };
    pontos[152] = { x: 0.5, y: 0.7 };
    const rosto = extrairGeometriaRosto(pontos, 10);
    expect(rosto?.y).toBeCloseTo(0.3 - 0.35 * 0.4);
    expect(rosto?.limites?.y).toBeCloseTo(0.3 - 0.4 * 0.06);
    expect(rosto?.limites?.altura).toBeCloseTo(0.4 * 1.12);
  });

  it.each([[1280, 720], [640, 480]])("converte limites e âncora no mesmo cover espelhado %ix%i", (w, h) => {
    const rosto = converterRostoParaEspelhado({ x: 0.45, y: 0.16, largura: 0.2, testaY: 0.3,
      queixoY: 0.7, limites: { x: 0.35, y: 0.276, largura: 0.2, altura: 0.448 } }, w, h, 720, 1280);
    expect(rosto.y).toBeCloseTo(204.8);
    expect(rosto.testaY).toBeCloseTo(384);
    expect(rosto.limites?.y).toBeCloseTo(353.28);
    expect(rosto.limites?.altura).toBeCloseTo(573.44);
    expect(rosto.x).toBeGreaterThan(360);
  });

  it("não intersecta o rosto central em nenhuma das cinco molduras", () => {
    const rosto = { x: 360, y: 367, testaY: 500, queixoY: 880, larguraPx: 260,
      limites: { x: 214.4, y: 477.2, largura: 291.2, altura: 425.6 } };
    for (const moldura of MOLDURAS) {
      const destino = calcularDestinoPalavra("SOFISTICADA", rosto, 720, 1280, moldura.areaSeguraPalavra);
      expect(destino.oculta).not.toBe(true);
      expect(intersecta(obterRetanguloPalavra("SOFISTICADA", destino, rosto, 720, 1280), rosto.limites)).toBe(false);
    }
  });

  it("mantém a segurança durante a passagem suavizada pelo rosto", () => {
    const rosto = { x: 360, y: 100, testaY: 300, queixoY: 700, larguraPx: 260,
      limites: { x: 200, y: 280, largura: 320, altura: 450 } };
    const destino = calcularDestinoPalavra("SOFISTICADA", rosto, 720, 1280,
      { x: 0.08, y: 0.075, largura: 0.84, altura: 0.825 });
    expect(destino.posicao).toBe("abaixo");
    expect(destino.escala).toBe(0.7);
    expect(intersecta(obterRetanguloPalavra("SOFISTICADA", destino, rosto, 720, 1280), rosto.limites)).toBe(false);
    const filtro = new SuavizadorDestinoPalavra();
    filtro.suavizar({ xNorm: 0.5, yNorm: 0.2, escala: 1, posicao: "acima" }, 0);
    for (let tempo = 16; tempo <= 2000; tempo += 16) {
      const suavizado = filtro.suavizar(destino, tempo);
      const seguro = garantirDestinoSeguro("SOFISTICADA", suavizado, rosto, 720, 1280,
        { x: 0.08, y: 0.075, largura: 0.84, altura: 0.825 });
      expect(seguro.oculta).not.toBe(true);
      expect(intersecta(obterRetanguloPalavra("SOFISTICADA", seguro, rosto, 720, 1280), rosto.limites)).toBe(false);
    }
  });
});

describe("limites QuickTake", () => {
  it("inicia somente após 350ms e limita a gravação a 10 segundos", () => {
    expect(PARAMETROS_MIDIA.quickTakeEsperaMs).toBe(350);
    expect(PARAMETROS_MIDIA.videoDuracaoMaxMs).toBe(10_000);
  });
});