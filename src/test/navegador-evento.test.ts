import { afterEach, describe, expect, it, vi } from "vitest";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
describe("evento navegador_app anônimo", () => {
  it("envia o evento da loja sem dados pessoais", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "https://backend.test");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_teste");
    vi.stubGlobal("navigator", { userAgent: "iPhone AppleWebKit/605.1 WhatsApp/2", maxTouchPoints: 1 });
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 201 })));
    vi.stubGlobal("fetch", fetchMock);
    const { registrarEvento, descarregarEventos } = await import("@/filtro/metricas");
    registrarEvento({ tipo: "navegador_app", loja: "loja-1" });
    descarregarEventos(true);
    const chamada = fetchMock.mock.calls[0] as unknown as [string, RequestInit] | undefined;
    expect(chamada?.[0]).toBe("https://backend.test/rest/v1/eventos");
    expect(JSON.parse(String(chamada?.[1].body))).toEqual([{ tipo: "navegador_app", loja: "loja-1", plataforma: "ios", moldura: null, aplique: null, palavra: null, modo: null }]);
    expect(new Headers(chamada?.[1].headers).get("Authorization")).toBeNull();
  });
  it("respeita métricas desativadas", async () => {
    vi.resetModules();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { registrarEvento, definirMetricasAtivas, descarregarEventos } = await import("@/filtro/metricas");
    definirMetricasAtivas(false);
    registrarEvento({ tipo: "navegador_app" }); descarregarEventos();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});