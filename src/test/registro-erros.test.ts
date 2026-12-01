import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
async function preparar() {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_URL", "https://backend.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "chave-publica-teste");
  const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 201 })));
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, ...await import("@/filtro/errosApp") };
}
describe("registro anônimo sempre ligado", () => {
  it("envia sem depender de recursos.metricas e sem sessão", async () => {
    const { fetchMock, registrarErroApp } = await preparar();
    registrarErroApp("camera", new Error("Camera indisponível"));
    const chamada = fetchMock.mock.calls[0] as unknown as [string, RequestInit] | undefined;
    expect(chamada?.[0]).toBe("https://backend.test/rest/v1/erros_app");
    const headers = new Headers(chamada?.[1].headers);
    expect(headers.get("Authorization")).toBeNull();
    expect(headers.get("apikey")).toBe("chave-publica-teste");
    expect(chamada?.[1].keepalive).toBe(true);
  });
  it("todos os emissores compartilham o limite de 10 por visita", async () => {
    const { fetchMock, registrarErroApp } = await preparar();
    const repetido = new Error("Falha repetida");
    for (let i = 0; i < 20; i++) registrarErroApp("video", repetido);
    for (let i = 0; i < 20; i++) registrarErroApp("camera", new Error(`Falha ${i}`));
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
  it("AbortError em salvar e compartilhar não é registrado", async () => {
    const { fetchMock, registrarErroApp } = await preparar();
    registrarErroApp("salvar", new DOMException("Cancelou", "AbortError"));
    registrarErroApp("compartilhar", new DOMException("Cancelou", "AbortError"));
    expect(fetchMock).not.toHaveBeenCalled();
    registrarErroApp("camera", new DOMException("Camera interrompida", "AbortError"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("mesma mensagem e etapa não repetem mesmo com pilhas diferentes", async () => {
    const { fetchMock, registrarErroApp } = await preparar();
    const primeira = new Error("Falha igual"); primeira.stack = "Error\norigem1";
    const segunda = new Error("Falha igual"); segunda.stack = "Error\norigem2";
    registrarErroApp("captura", primeira);
    registrarErroApp("captura", segunda);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("captura error e unhandledrejection e remove listeners", async () => {
    const { fetchMock, iniciarRegistroGlobalErros, definirContextoErros } = await preparar();
    definirContextoErros("captura", "loja-1");
    const remove = vi.spyOn(window, "removeEventListener");
    const parar = iniciarRegistroGlobalErros();
    window.dispatchEvent(new ErrorEvent("error", { error: new Error("Erro global") }));
    const rejeicao = new Event("unhandledrejection");
    Object.defineProperty(rejeicao, "reason", { value: new Error("Rejeição global") });
    window.dispatchEvent(rejeicao);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    parar();
    expect(remove).toHaveBeenCalledWith("error", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("unhandledrejection", expect.any(Function));
    remove.mockRestore();
  });
  it("falha no envio dos erros nunca lança nem gera novo relato", async () => {
    const { fetchMock, registrarErroApp } = await preparar();
    fetchMock.mockRejectedValue(new Error("Sem rede"));
    expect(() => registrarErroApp("camera", new Error("Erro original"))).not.toThrow();
    await Promise.resolve();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});