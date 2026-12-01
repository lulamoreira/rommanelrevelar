import { describe, expect, it, vi } from "vitest";
import { PRESET_INICIAL } from "@/config/filtro";
import { desenharGrao, OPACIDADE_GRAO_FIXO } from "@/filtro/desenho/camadas";
import { desenharQuadro } from "@/filtro/desenho/desenharQuadro";
import { obterRecursosSincrono } from "@/filtro/desenho/recursos";

vi.mock("@/filtro/desenho/molduras", () => ({ desenharMoldura: vi.fn() }));

function preparar() {
  const pattern = {} as CanvasPattern;
  const ctx = {
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(),
    createPattern: vi.fn((_tile: CanvasImageSource, _repetition: string) => pattern), fillRect: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(), globalAlpha: 1,
    globalCompositeOperation: "source-over", fillStyle: "",
  };
  const recursos = { ...obterRecursosSincrono(), tilesGrao: Array.from({ length: 4 }, () => document.createElement("canvas")) };
  return { ctx, canvasCtx: ctx as unknown as CanvasRenderingContext2D, recursos };
}

describe("grão fixo neutro", () => {
  it("usa 25% da opacidade do antigo Leve em soft-light, apenas uma camada de textura", () => {
    const { ctx, canvasCtx, recursos } = preparar();
    desenharGrao(canvasCtx, 720, 1280, 0, recursos);
    expect(OPACIDADE_GRAO_FIXO).toBe(0.0275);
    expect(ctx.globalAlpha).toBe(0.0275);
    expect(ctx.globalCompositeOperation).toBe("soft-light");
    expect(ctx.createRadialGradient).not.toHaveBeenCalled();
    expect(ctx.fillRect).toHaveBeenCalledTimes(1);
    expect(ctx.save).toHaveBeenCalledTimes(1);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
  it("alterna os mesmos quatro tiles pré-gerados a cada 45 ms", () => {
    const { ctx, canvasCtx, recursos } = preparar();
    for (const tempo of [0, 45, 90, 135, 180]) desenharGrao(canvasCtx, 720, 1280, tempo, recursos);
    expect(ctx.createPattern.mock.calls.map(([tile]) => tile)).toEqual([
      recursos.tilesGrao[0], recursos.tilesGrao[1], recursos.tilesGrao[2], recursos.tilesGrao[3], recursos.tilesGrao[0],
    ]);
  });
  it.each([
    [720, 1280, false], [1080, 1920, false], [180, 320, false], [720, 1280, true],
  ])("aplica sempre textura no pipeline %ix%i (base da cabine: %s), ignorando grão legado", (largura, altura, somenteCamadasBase) => {
    for (const grao of ["desligado", "leve", "forte"]) {
      const { ctx, canvasCtx, recursos } = preparar();
      desenharQuadro(canvasCtx, largura, altura, {
        video: null, efeitos: { ...PRESET_INICIAL, luz: "nenhuma", ...{ grao } },
        palavraAtual: "", progressoBrilhoPalavra: 0, flashAtivo: null, recursos, somenteCamadasBase,
      }, 0, null);
      expect(ctx.createPattern).toHaveBeenCalledTimes(1);
      expect(ctx.globalAlpha).toBe(0.0275);
      expect(ctx.globalCompositeOperation).toBe("soft-light");
    }
  });
});