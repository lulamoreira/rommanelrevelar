import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG_PADRAO } from "@/lib/config-dinamica";
import { MOLDURAS } from "@/config/filtro";
import { abasVisiveis } from "@/components/admin/abasVisiveis";
import { carregarPngOpcional } from "@/filtro/desenho/recursos";
import { AbaConfiguracoes } from "@/components/admin/AbaConfiguracoes";

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/admin-painel.functions", () => ({ obterConfiguracaoAdmin: vi.fn(), salvarConfiguracaoAdmin: vi.fn(), contarDadosTesteAdmin: vi.fn(), zerarDadosTesteAdmin: vi.fn() }));
vi.mock("@/components/admin/GestaoCupons", () => ({ GestaoCupons: () => null }));
afterEach(cleanup);

describe("abas visíveis por versão", () => {
  it("SC sem Lojas, LGPD e Cadastros", () => {
    const a = abasVisiveis("sc");
    expect(a).not.toContain("lojas"); expect(a).not.toContain("lgpd"); expect(a).not.toContain("cadastros");
    expect(a).toContain("produtos");
  });
  it("Completa com todas", () => { expect(abasVisiveis("completa")).toHaveLength(8); });
  it("config carregando não mostra Lojas nem LGPD", () => {
    const a = abasVisiveis(null);
    expect(a).not.toContain("lojas"); expect(a).not.toContain("lgpd");
  });
});

describe("molduras PNG opcionais", () => {
  it("sem caminho não cria pedido de imagem", async () => {
    const spy = vi.spyOn(globalThis, "Image");
    expect(MOLDURAS.every((m) => m.pngOpcional === null)).toBe(true);
    await Promise.all(MOLDURAS.map((m) => carregarPngOpcional(m.pngOpcional)));
    expect(spy).not.toHaveBeenCalled();
  });
});

function montar(podeTrocar: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["admin-configuracoes"], { dados: { ...CONFIG_PADRAO, versao: "sc" }, atualizado_em: null, atualizado_por_email: null, pode_trocar_versao: podeTrocar });
  render(<QueryClientProvider client={client}><AbaConfiguracoes /></QueryClientProvider>);
}

describe("cartão Zerar dados de teste", () => {
  it("não aparece para outro admin", () => {
    montar(false);
    expect(screen.queryByRole("region", { name: "Zerar dados de teste" })).not.toBeInTheDocument();
  });
  it("aparece para o dono", () => {
    montar(true);
    expect(screen.getByRole("region", { name: "Zerar dados de teste" })).toBeInTheDocument();
  });
});
