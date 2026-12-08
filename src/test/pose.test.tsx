import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DICAS_POSE_PADRAO, DICA_POSE_GENERICA, obterDicaPose } from "@/filtro/puros/dicasPose";
import { calcularFasePose } from "@/filtro/puros/contagemPose";
import { useContagemPose } from "@/components/filtro/useContagemPose";
import { CONFIG_PADRAO, mesclarConfiguracoes, schemaConfiguracao } from "@/lib/config-dinamica";
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("dicas de pose", () => {
  it.each([
    ["AUTÊNTICA", "Sorria do seu jeito"], ["LIVRE", "Solte o cabelo e mexa-se"],
    ["OUSADA", "Olhar firme para a câmera"], ["ROMÂNTICA", "Mão perto do rosto, olhar suave"],
    ["SOFISTICADA", "Queixo levemente erguido"], ["NATURAL", "Respire e sorria leve"],
    ["MARCANTE", "Vire de lado e olhe por cima do ombro"], ["ILUMINADA", "Rosto para a luz, sorriso aberto"],
    ["ÚNICA", "Faça a pose que é só sua"], ["ELEGANTE", "Postura reta, mãos à mostra"],
    ["MODERNA", "Incline a cabeça, atitude"], ["DELICADA", "Toque leve no colar ou no brinco"],
  ])("%s usa a dica definida para aquela palavra", (palavra, dica) => {
    expect(obterDicaPose(palavra, DICAS_POSE_PADRAO)).toBe(dica);
  });
  it("sem palavra e palavra nova sem dica usam a frase genérica", () => {
    expect(obterDicaPose(null, DICAS_POSE_PADRAO)).toBe("Mostre suas joias: mão perto do rosto");
    expect(obterDicaPose("RADIANTE", DICAS_POSE_PADRAO)).toBe("Mostre suas joias: mão perto do rosto");
  });
  it("dica opcional em branco usa a genérica e mantém as outras dicas", () => {
    const cfg = mesclarConfiguracoes(CONFIG_PADRAO, { dicas_pose: { OUSADA: "", LIVRE: "Olhe para o horizonte" } });
    expect(obterDicaPose("OUSADA", cfg.dicas_pose)).toBe(DICA_POSE_GENERICA);
    expect(obterDicaPose("LIVRE", cfg.dicas_pose)).toBe("Olhe para o horizonte");
    expect(obterDicaPose("ÚNICA", cfg.dicas_pose)).toBe("Faça a pose que é só sua");
  });
  it("salvamento aceita até 40 caracteres e rejeita 41", () => {
    expect(schemaConfiguracao.safeParse({ ...CONFIG_PADRAO, dicas_pose: { LIVRE: "a".repeat(40) } }).success).toBe(true);
    expect(schemaConfiguracao.safeParse({ ...CONFIG_PADRAO, dicas_pose: { LIVRE: "a".repeat(41) } }).success).toBe(false);
  });
});

describe("aviso e contagem compartilhados", () => {
  it("aviso dura 3s, mostra progresso e números mudam a cada segundo", () => {
    expect(calcularFasePose(2999, 3, false).fase).toBe("aviso");
    expect(calcularFasePose(1500, 3, false)).toEqual({ fase: "aviso", progresso: 0.5 });
    expect(calcularFasePose(3000, 3, false)).toEqual({ fase: "contagem", numero: 3, progresso: 0 });
    expect(calcularFasePose(4000, 3, false)).toMatchObject({ fase: "contagem", numero: 2 });
    expect(calcularFasePose(5000, 3, false)).toMatchObject({ fase: "contagem", numero: 1 });
    expect(calcularFasePose(6000, 3, false).fase).toBe("fim");
  });
  it("Revele-se ocupa os 300ms finais sem prolongar aviso + contagem", () => {
    expect(calcularFasePose(5699, 3, true)).toMatchObject({ fase: "contagem", numero: 1 });
    expect(calcularFasePose(5700, 3, true).fase).toBe("revelar");
    expect(calcularFasePose(5999, 3, true).fase).toBe("revelar");
    expect(calcularFasePose(6000, 3, true).fase).toBe("fim");
  });
  it("timer de 10 segundos mantém seus 10 segundos depois do aviso", () => {
    expect(calcularFasePose(3000, 10, false)).toMatchObject({ numero: 10 });
    expect(calcularFasePose(13000, 10, false).fase).toBe("fim");
  });
  it("entre poses aceita aviso de 2,5 segundos", () => {
    expect(calcularFasePose(2499, 3, false, 2.5).fase).toBe("aviso");
    expect(calcularFasePose(2500, 3, false, 2.5)).toMatchObject({ fase: "contagem", numero: 3 });
  });
  it("toque no cartão pula o aviso direto para a contagem", async () => {
    vi.useFakeTimers();
    const h = renderHook(() => useContagemPose());
    const token = { cancelado: false };
    let fim: Promise<boolean> = Promise.resolve(true);
    act(() => { fim = h.result.current.executar(3, token, { titulo: "Faça sua pose!", dica: DICA_POSE_GENERICA }); });
    expect(h.result.current.contagem?.fase).toBe("aviso");
    act(() => h.result.current.pularAviso());
    expect(h.result.current.contagem).toMatchObject({ fase: "contagem", numero: 3 });
    act(() => h.result.current.cancelar());
    await expect(fim).resolves.toBe(false);
  });
  it("cancelamento remove o aviso imediatamente e resolve sem fotografar", async () => {
    vi.useFakeTimers();
    const h = renderHook(() => useContagemPose());
    const token = { cancelado: false };
    let fim: Promise<boolean> = Promise.resolve(true);
    act(() => { fim = h.result.current.executar(3, token, { titulo: "Faça sua pose!", dica: "Olhar firme para a câmera" }); });
    expect(h.result.current.contagem?.fase).toBe("aviso");
    act(() => h.result.current.cancelar());
    expect(h.result.current.contagem).toBe(null);
    expect(token.cancelado).toBe(true);
    await expect(fim).resolves.toBe(false);
  });
  it("Android vibra 15ms somente no início da contagem", async () => {
    vi.useFakeTimers();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla Android 14");
    const vibrar = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrar });
    const h = renderHook(() => useContagemPose());
    act(() => { void h.result.current.executar(3, { cancelado: false }, { titulo: "Faça sua pose!", dica: DICA_POSE_GENERICA }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(2990); });
    expect(vibrar).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(30); });
    expect(vibrar.mock.calls).toEqual([[15]]);
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(vibrar.mock.calls).toEqual([[15]]);
  });
  it("Próxima pose conserva a dica da nova palavra durante a contagem", async () => {
    vi.useFakeTimers();
    const h = renderHook(() => useContagemPose());
    act(() => { void h.result.current.executar(3, { cancelado: false }, {
      titulo: "Próxima pose!", dica: obterDicaPose("DELICADA", DICAS_POSE_PADRAO), avisoSegundos: 2.5,
    }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(2520); });
    expect(h.result.current.contagem).toMatchObject({ fase: "contagem", titulo: "Próxima pose!", dica: "Toque leve no colar ou no brinco", numero: 3 });
  });
});
