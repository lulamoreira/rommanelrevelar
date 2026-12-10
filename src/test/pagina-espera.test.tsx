import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { decidirTela, estadoPublicoDe } from "@/filtro/puros/telaInicial";
import { CONFIG_PADRAO, schemaConfiguracao } from "@/lib/config-dinamica";

const selectSpy = vi.fn();
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: (cols: string) => {
        selectSpy(cols);
        return { eq: () => ({ maybeSingle: async () => ({ data: { app_no_ar: false, versao: "sc", dados_legais: { x: 1 } }, error: null }) }) };
      },
    }),
  },
}));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a> }));
vi.mock("@/filtro/metricas", () => ({ registrarEvento: vi.fn(), descarregarEventos: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/admin-painel.functions", () => ({ obterConfiguracaoAdmin: vi.fn(), salvarConfiguracaoAdmin: vi.fn(), contarDadosTesteAdmin: vi.fn(), zerarDadosTesteAdmin: vi.fn() }));
vi.mock("@/components/admin/GestaoCupons", () => ({ GestaoCupons: () => null }));

afterEach(cleanup);

describe("decidirTela", () => {
  const base = { previaPedida: false, ehAdmin: false };
  it("app no ar mostra o app", () => { expect(decidirTela({ ...base, appNoAr: true })).toBe("app"); });
  it("app desligado mostra a espera", () => { expect(decidirTela({ ...base, appNoAr: false })).toBe("espera"); });
  it("erro ou indefinido mostra a espera", () => {
    expect(decidirTela({ ...base, appNoAr: undefined })).toBe("espera");
    expect(decidirTela({ ...base, appNoAr: null })).toBe("espera");
  });
  it("prévia só abre o app para admin", () => {
    expect(decidirTela({ appNoAr: false, previaPedida: true, ehAdmin: false })).toBe("espera");
    expect(decidirTela({ appNoAr: false, previaPedida: true, ehAdmin: true })).toBe("app");
  });
});

describe("estado público", () => {
  it("lê só app_no_ar e não devolve mais nada", async () => {
    const { lerEstadoPublico } = await import("@/lib/estado-publico.server");
    const r = await lerEstadoPublico();
    expect(selectSpy).toHaveBeenCalledWith("app_no_ar:dados->app_no_ar");
    expect(Object.keys(r)).toEqual(["app_no_ar"]);
    expect(r.app_no_ar).toBe(false);
  });
  it("chave ausente mantém o padrão ligado; schema antigo ganha app_no_ar = true", () => {
    expect(estadoPublicoDe(undefined)).toEqual({ app_no_ar: true });
    expect(estadoPublicoDe("x")).toEqual({ app_no_ar: false });
    const { app_no_ar: _omit, ...antigo } = CONFIG_PADRAO;
    expect(schemaConfiguracao.parse(antigo).app_no_ar).toBe(true);
  });
});

describe("PaginaEspera", () => {
  it("links da loja com UTMs, 6 produtos com alt e botão principal", async () => {
    const { PaginaEspera } = await import("@/components/espera/PaginaEspera");
    const { PRODUTOS_ESPERA } = await import("@/components/espera/conteudoEspera");
    render(<PaginaEspera />);
    const botoes = screen.getAllByRole("link", { name: "Conheça a loja Rommanel" });
    expect(botoes.length).toBeGreaterThanOrEqual(2);
    const externos = screen.getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("https://www.rommanel.com.br"));
    expect(externos.length).toBe(botoes.length + 6);
    for (const a of externos) {
      const u = new URL(a.getAttribute("href") ?? "");
      expect(u.searchParams.get("utm_source")).toBe("app_revelar");
      expect(u.searchParams.get("utm_medium")).toBe("pagina_espera");
      expect(u.searchParams.get("utm_campaign")).toBe("colecao_revelar");
    }
    expect(PRODUTOS_ESPERA).toHaveLength(6);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section");
    const srcProdutos = PRODUTOS_ESPERA.map((p) => p.imagem);
    for (const img of Array.from(hero?.querySelectorAll("img") ?? [])) expect(srcProdutos).not.toContain(img.getAttribute("src"));
    expect(screen.getByRole("heading", { name: "Enquanto isso, na loja Rommanel" })).toBeInTheDocument();
    expect(screen.getAllByText("Na loja")).toHaveLength(6);
    for (const p of PRODUTOS_ESPERA) expect(screen.getByRole("img", { name: p.nome })).toBeInTheDocument();
  });
});

describe("chave App no ar no painel", () => {
  function montar(podeTrocar: boolean) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["admin-configuracoes"], { dados: { ...CONFIG_PADRAO, versao: "sc" }, atualizado_em: null, atualizado_por_email: null, pode_trocar_versao: podeTrocar });
    return import("@/components/admin/AbaConfiguracoes").then(({ AbaConfiguracoes }) =>
      render(<QueryClientProvider client={client}><AbaConfiguracoes /></QueryClientProvider>));
  }
  it("desabilitada para quem não é dono", async () => {
    await montar(false);
    expect(screen.getByRole("radio", { name: "APP Ativo" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "APP Desativado" })).toBeDisabled();
  });
  it("habilitada para o dono", async () => {
    await montar(true);
    expect(screen.getByRole("radio", { name: "APP Desativado" })).toBeEnabled();
  });
});
