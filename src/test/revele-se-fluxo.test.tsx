import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRESET_INICIAL, type EstadoEfeitos } from "@/config/filtro";
import { useReveleSe, type ConfigReveleSe } from "@/components/filtro/useReveleSe";
import { mesmaCombinacao } from "@/filtro/puros/reveleSe";

vi.mock("@/filtro/desenho/recursos", () => ({ obterRecursosSincrono: () => ({ apliques: { instax: {} } }) }));
vi.mock("@/filtro/metricas", () => ({ registrarEvento: vi.fn() }));
vi.mock("@/filtro/errosApp", () => ({ registrarErroApp: vi.fn() }));
beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

function preparar(onContagem: ConfigReveleSe["onContagem"] = vi.fn().mockResolvedValue(true), modo: "foto" | "cabine" = "foto") {
  const anteriorRef: { current: EstadoEfeitos | null } = { current: null };
  const efeitosRef = { current: { ...PRESET_INICIAL } };
  const onCapturar = vi.fn().mockResolvedValue(undefined);
  const props: ConfigReveleSe = { efeitosRef, anteriorRef, palavras: ["ÚNICA", "LIVRE"],
    config: { ativo: true, contagem_segundos: 3 }, bloqueado: false, modo,
    onAtualizar: (p) => { efeitosRef.current = { ...efeitosRef.current, ...p }; },
    onPalavra: vi.fn(), onContagem, onCapturar };
  const hook = renderHook((p: ConfigReveleSe) => useReveleSe(p), { initialProps: props });
  return { ...hook, onCapturar, anteriorRef, efeitosRef, props };
}

describe("sequência cancelável Revele-se", () => {
  it("sorteia quatro categorias sem grão, conta 3 segundos e entrega o token à captura", async () => {
    const contar = vi.fn().mockResolvedValue(true);
    const h = preparar(contar);
    let fim: Promise<void> | undefined;
    act(() => { fim = h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1300); await fim; });
    expect(contar).toHaveBeenCalledWith(3, { cancelado: false }, "Revele-se!");
    expect(h.onCapturar).toHaveBeenCalledTimes(1);
    expect(h.onCapturar).toHaveBeenCalledWith({ cancelado: false });
    expect(h.efeitosRef.current.palavraAtiva).toBe(true);
    expect(h.efeitosRef.current.aplique).toBe("instax");
    expect(h.efeitosRef.current).not.toHaveProperty("grao");
    expect(h.anteriorRef.current && mesmaCombinacao(h.anteriorRef.current, h.efeitosRef.current)).toBe(true);
  });
  it("tocar novamente durante o sorteio cancela sem desfazer os efeitos já aplicados", async () => {
    const h = preparar();
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    const sorteados = { ...h.efeitosRef.current };
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(h.onCapturar).not.toHaveBeenCalled();
    expect(h.efeitosRef.current).toEqual(sorteados);
    expect(h.result.current.ativo).toBe(false);
  });
  it("cancelar durante a contagem impede a foto atrasada", async () => {
    let resolver: (ok: boolean) => void = () => undefined;
    const contar = vi.fn(() => new Promise<boolean>((resolve) => { resolver = resolve; }));
    const h = preparar(contar);
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1300); });
    expect(contar).toHaveBeenCalledTimes(1);
    act(() => h.result.current.cancelar());
    await act(async () => { resolver(true); });
    expect(h.onCapturar).not.toHaveBeenCalled();
  });
  it("sair da câmera cancela a sequência pendente", async () => {
    const h = preparar();
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    h.unmount();
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(h.onCapturar).not.toHaveBeenCalled();
  });
  it("reabrir a câmera na mesma visita não repete a última combinação", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const h = preparar();
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1300); });
    const anterior = h.anteriorRef.current;
    h.unmount();
    const reaberto = renderHook(() => useReveleSe(h.props));
    act(() => { void reaberto.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1300); });
    const novo = h.anteriorRef.current;
    expect(anterior && novo && mesmaCombinacao(anterior, novo)).toBe(false);
    expect(h.onCapturar).toHaveBeenCalledTimes(2);
  });
  it("desativado pela loja não inicia sorteio nem captura", () => {
    const h = preparar();
    h.rerender({ ...h.props, config: { ativo: false, contagem_segundos: 3 } });
    act(() => { void h.result.current.iniciar(); });
    expect(h.result.current.ativo).toBe(false);
    expect(h.onCapturar).not.toHaveBeenCalled();
    expect(h.efeitosRef.current).toEqual(PRESET_INICIAL);
  });
});