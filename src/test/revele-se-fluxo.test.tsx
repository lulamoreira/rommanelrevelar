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
  const atualizacoes: Partial<EstadoEfeitos>[] = [];
  const props: ConfigReveleSe = { efeitosRef, anteriorRef, palavras: ["ÚNICA", "LIVRE"],
    config: { ativo: true, contagem_segundos: 3, aviso_segundos: 3 }, bloqueado: false, modo,
    onAtualizar: (p) => { atualizacoes.push(p); efeitosRef.current = { ...efeitosRef.current, ...p }; },
    onPalavra: vi.fn(), onContagem, onCapturar };
  const hook = renderHook((p: ConfigReveleSe) => useReveleSe(p), { initialProps: props });
  return { ...hook, onCapturar, anteriorRef, efeitosRef, props, atualizacoes };
}

describe("sequência cancelável Revele-se", () => {
  it("sorteia sem grão, espera o selo de 800ms, conta 3 segundos e captura", async () => {
    const contar = vi.fn().mockResolvedValue(true);
    const h = preparar(contar);
    let fim: Promise<void> | undefined;
    act(() => { fim = h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(2419); });
    expect(contar).not.toHaveBeenCalled();
    expect(h.result.current.seloSorteado).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); await fim; });
    expect(contar).toHaveBeenCalledWith(3, { cancelado: false }, "Revele-se!");
    expect(h.onCapturar).toHaveBeenCalledTimes(1);
    expect(h.onCapturar).toHaveBeenCalledWith({ cancelado: false });
    expect(h.efeitosRef.current.palavraAtiva).toBe(true);
    expect(h.efeitosRef.current.aplique).toBe("instax");
    expect(h.efeitosRef.current).not.toHaveProperty("grao");
    expect(h.anteriorRef.current && mesmaCombinacao(h.anteriorRef.current, h.efeitosRef.current)).toBe(true);
  });
  it("não gira a luz: aplica a luz sorteada uma única vez no fim", async () => {
    const contar = vi.fn().mockResolvedValue(true);
    const h = preparar(contar);
    act(() => { void h.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(h.atualizacoes.filter((p) => Object.hasOwn(p, "luz"))).toHaveLength(0);
    expect(h.efeitosRef.current.luz).toBe(PRESET_INICIAL.luz);
    await act(async () => { await vi.advanceTimersByTimeAsync(620); });
    expect(h.atualizacoes.filter((p) => Object.hasOwn(p, "luz"))).toHaveLength(1);
    expect(h.result.current.seloSorteado).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
    expect(contar).toHaveBeenCalledTimes(1);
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
    await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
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
    await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
    const anterior = h.anteriorRef.current;
    h.unmount();
    const reaberto = renderHook(() => useReveleSe(h.props));
    act(() => { void reaberto.result.current.iniciar(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(2500); });
    const novo = h.anteriorRef.current;
    expect(anterior && novo && mesmaCombinacao(anterior, novo)).toBe(false);
    expect(h.onCapturar).toHaveBeenCalledTimes(2);
  });
  it("desativado pela loja não inicia sorteio nem captura", () => {
    const h = preparar();
    h.rerender({ ...h.props, config: { ativo: false, contagem_segundos: 3, aviso_segundos: 3 } });
    act(() => { void h.result.current.iniciar(); });
    expect(h.result.current.ativo).toBe(false);
    expect(h.onCapturar).not.toHaveBeenCalled();
    expect(h.efeitosRef.current).toEqual(PRESET_INICIAL);
  });
});
