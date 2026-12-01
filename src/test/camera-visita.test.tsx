import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GerenciadorCamera } from "@/filtro/camera/gerenciadorCamera";
import { useRetencaoCamera } from "@/components/filtro/useRetencaoCamera";
import type { TelaFiltro } from "@/filtro/puros/navegacao";

function ocultar(oculto: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, value: oculto });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
}
beforeEach(() => { vi.useFakeTimers(); ocultar(false); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); ocultar(false); });

function preparar(tela: TelaFiltro = "camera", modoQuiosque = false) {
  const gerenciador = { desligar: vi.fn(), precisaRecuperar: vi.fn(() => false) };
  const onRetomar = vi.fn<() => boolean | void>();
  const props = { tela, modoQuiosque, gerenciador, onRetomar };
  const hook = renderHook((p: typeof props) => useRetencaoCamera(p), { initialProps: props });
  return { ...hook, props, gerenciador, onRetomar };
}

describe("retenção da câmera durante a visita", () => {
  it.each(["abertura", "resultado", "cadastro"] as const)("não desliga por tempo na tela %s", (tela) => {
    const h = preparar(tela);
    act(() => vi.advanceTimersByTime(600_000));
    expect(h.gerenciador.desligar).not.toHaveBeenCalled();
  });
  it("mantém até 2 minutos oculto e desliga somente após esse limite", () => {
    const h = preparar(); ocultar(true);
    act(() => vi.advanceTimersByTime(120_000));
    expect(h.gerenciador.desligar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(h.gerenciador.desligar).toHaveBeenCalledTimes(1);
  });
  it("voltar antes de 2 minutos cancela o desligamento e reutiliza a câmera viva", () => {
    const h = preparar(); ocultar(true);
    act(() => vi.advanceTimersByTime(119_999)); ocultar(false);
    act(() => vi.advanceTimersByTime(600_000));
    expect(h.gerenciador.desligar).not.toHaveBeenCalled();
    expect(h.onRetomar).not.toHaveBeenCalled();
  });
  it("quiosque nunca desliga por tempo, inclusive oculto e no descanso", () => {
    const h = preparar("descanso", true); ocultar(true);
    act(() => vi.advanceTimersByTime(3_600_000)); ocultar(false);
    expect(h.gerenciador.desligar).not.toHaveBeenCalled();
  });
  it.each([false, true])("pagehide desliga, incluindo quiosque=%s", (quiosque) => {
    const h = preparar("camera", quiosque);
    act(() => window.dispatchEvent(new Event("pagehide")));
    expect(h.gerenciador.desligar).toHaveBeenCalledTimes(1);
  });
  it("tenta uma única recuperação automática quando a stream é interrompida", () => {
    const h = preparar(); h.gerenciador.precisaRecuperar.mockReturnValue(true);
    act(() => { h.result.current.recuperar(); h.result.current.recuperar(); });
    expect(h.onRetomar).toHaveBeenCalledTimes(1);
  });
  it("não recupera fora da câmera; tenta uma vez ao voltar à tela", () => {
    const h = preparar("resultado"); h.gerenciador.precisaRecuperar.mockReturnValue(true);
    act(() => h.result.current.recuperar());
    expect(h.onRetomar).not.toHaveBeenCalled();
    h.rerender({ ...h.props, tela: "camera" });
    act(() => h.result.current.recuperar());
    expect(h.onRetomar).toHaveBeenCalledTimes(1);
  });
  it("retorno do segundo plano recupera track interrompida apenas uma vez", () => {
    const h = preparar(); ocultar(true);
    h.gerenciador.precisaRecuperar.mockReturnValue(true); ocultar(false);
    act(() => h.result.current.recuperar());
    expect(h.onRetomar).toHaveBeenCalledTimes(1);
  });
  it("não gasta a tentativa enquanto a abertura anterior ainda está em andamento", () => {
    const h = preparar(); h.gerenciador.precisaRecuperar.mockReturnValue(true);
    h.onRetomar.mockReturnValueOnce(false).mockReturnValue(true);
    act(() => { h.result.current.recuperar(); h.result.current.recuperar(); h.result.current.recuperar(); });
    expect(h.onRetomar).toHaveBeenCalledTimes(2);
  });
  it("desativar quiosque já oculto arma o limite sem precisar de novo evento", () => {
    const h = preparar("camera", true); ocultar(true);
    act(() => vi.advanceTimersByTime(120_001));
    h.rerender({ ...h.props, modoQuiosque: false });
    act(() => vi.advanceTimersByTime(1));
    expect(h.gerenciador.desligar).toHaveBeenCalledTimes(1);
  });
  it("confere tempo real ao retornar mesmo quando timers do iOS foram suspensos", () => {
    const h = preparar(); ocultar(true);
    vi.setSystemTime(Date.now() + 120_001); ocultar(false);
    expect(h.gerenciador.desligar).toHaveBeenCalledTimes(1);
  });
});

function streamFalsa() {
  const track = { readyState: "live", muted: false, onended: null as (() => void) | null,
    stop: vi.fn(() => { track.readyState = "ended"; }) };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream;
  return { track, stream };
}

describe("stream única e recuperação da câmera", () => {
  it("não chama getUserMedia novamente enquanto a track atual está live", async () => {
    const { stream } = streamFalsa(); const abrir = vi.fn().mockResolvedValue(stream);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: abrir } });
    const camera = new GerenciadorCamera();
    expect(await camera.garantirStream()).toBe(stream);
    expect(await camera.garantirStream()).toBe(stream);
    expect(abrir).toHaveBeenCalledTimes(1);
  });
  it("aberturas concorrentes compartilham o mesmo pedido de permissão", async () => {
    const { stream } = streamFalsa(); const abrir = vi.fn().mockResolvedValue(stream);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: abrir } });
    const camera = new GerenciadorCamera();
    expect(await Promise.all([camera.garantirStream(), camera.garantirStream()])).toEqual([stream, stream]);
    expect(abrir).toHaveBeenCalledTimes(1);
  });
  it("detecta ended e muted e encerra a track inutilizável antes de abrir outra", async () => {
    const primeira = streamFalsa(), segunda = streamFalsa();
    const abrir = vi.fn().mockResolvedValueOnce(primeira.stream).mockImplementationOnce(() => {
      expect(primeira.track.readyState).toBe("ended"); return Promise.resolve(segunda.stream);
    });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: abrir } });
    const camera = new GerenciadorCamera(); await camera.garantirStream();
    expect(camera.precisaRecuperar()).toBe(false);
    primeira.track.muted = true; expect(camera.precisaRecuperar()).toBe(true);
    expect(await camera.garantirStream()).toBe(segunda.stream);
    expect(primeira.track.stop).toHaveBeenCalledTimes(1);
    segunda.track.readyState = "ended";
    expect(camera.precisaRecuperar()).toBe(true);
  });
  it("pagehide durante a permissão não deixa uma stream tardia ligada", async () => {
    const { stream, track } = streamFalsa();
    let resolver: (stream: MediaStream) => void = () => undefined;
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => new Promise<MediaStream>((r) => { resolver = r; }) } });
    const camera = new GerenciadorCamera(); const pendente = camera.garantirStream();
    const falha = expect(pendente).rejects.toThrow();
    camera.desligar(); resolver(stream); await falha;
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(camera.estaAtiva()).toBe(false);
  });
  it("falha de reprodução sem metadata não prende a recuperação", async () => {
    const camera = new GerenciadorCamera(); const { stream } = streamFalsa();
    const video = document.createElement("video");
    vi.spyOn(video, "play").mockRejectedValue(new DOMException("Reprodução indisponível", "NotAllowedError"));
    const pendente = camera.anexarAoVideo(video, stream);
    const falha = expect(pendente).rejects.toThrow("Reprodução indisponível");
    await vi.advanceTimersByTimeAsync(2000); await falha;
  });
});