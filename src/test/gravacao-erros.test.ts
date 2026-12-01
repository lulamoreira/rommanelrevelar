import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarGravacaoVideo } from "@/filtro/captura/capturaMidia";
vi.mock("@/filtro/errosApp", () => ({ registrarErroApp: vi.fn() }));
class RecorderTeste {
  static atual: RecorderTeste | null = null;
  static erroStart = false;
  static erroStop = false;
  state = "inactive";
  mimeType = "video/mp4";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((e: { error: Error }) => void) | null = null;
  constructor() { RecorderTeste.atual = this; }
  start() { if (RecorderTeste.erroStart) throw new Error("Start falhou"); this.state = "recording"; }
  stop() { if (RecorderTeste.erroStop) throw new Error("Stop falhou"); this.state = "inactive"; this.onstop?.(); }
}
const stopTrack = vi.fn();
beforeEach(() => {
  stopTrack.mockClear(); RecorderTeste.erroStart = false; RecorderTeste.erroStop = false;
  vi.stubGlobal("MediaRecorder", RecorderTeste);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
  Object.defineProperty(HTMLCanvasElement.prototype, "captureStream", { configurable: true, value: () => ({ getTracks: () => [{ stop: stopTrack }] }) });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("falhas do MediaRecorder não prendem a captura", () => {
  it("falha em start libera as tracks e permite tentar novamente", () => {
    RecorderTeste.erroStart = true;
    expect(() => iniciarGravacaoVideo("video/mp4")).toThrow("Start falhou");
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });
  it("erro assíncrono encerra e rejeita a finalização sem esperar onstop", async () => {
    const onFalha = vi.fn();
    const gravacao = iniciarGravacaoVideo("video/mp4", onFalha);
    RecorderTeste.atual?.onerror?.({ error: new Error("Encoder falhou") });
    expect(onFalha).toHaveBeenCalledTimes(1);
    await expect(gravacao.parar()).rejects.toThrow("Encoder falhou");
    expect(stopTrack).toHaveBeenCalled();
  });
  it("stop pode lançar sem deixar a promessa pendente", async () => {
    const gravacao = iniciarGravacaoVideo("video/mp4");
    RecorderTeste.erroStop = true;
    await expect(gravacao.parar()).rejects.toThrow("Stop falhou");
    expect(stopTrack).toHaveBeenCalled();
  });
  it("cancelamento encerra sem erro ou mídia", async () => {
    const gravacao = iniciarGravacaoVideo("video/mp4");
    gravacao.cancelar();
    await expect(gravacao.parar()).resolves.toBeNull();
    expect(stopTrack).toHaveBeenCalled();
  });
});