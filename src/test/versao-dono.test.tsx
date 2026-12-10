import { cleanup, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG_PADRAO } from "@/lib/config-dinamica";
import { versaoParaSalvar } from "@/filtro/puros/versoes";
import { AbaConfiguracoes } from "@/components/admin/AbaConfiguracoes";

vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/admin-painel.functions", () => ({ obterConfiguracaoAdmin: vi.fn(), salvarConfiguracaoAdmin: vi.fn(), contarDadosTesteAdmin: vi.fn(), zerarDadosTesteAdmin: vi.fn() }));
vi.mock("@/components/admin/GestaoCupons", () => ({ GestaoCupons: () => null }));

afterEach(cleanup);

describe("versaoParaSalvar", () => {
  it("dono troca SC para Completa", () => {
    expect(versaoParaSalvar("sc", "completa", true)).toBe("completa");
  });
  it("não-dono preserva SC mesmo pedindo Completa", () => {
    expect(versaoParaSalvar("sc", "completa", false)).toBe("sc");
  });
  it("não-dono mantém a versão quando pedida e atual são iguais", () => {
    expect(versaoParaSalvar("sc", "sc", false)).toBe("sc");
  });
});

function montar(podeTrocar: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["admin-configuracoes"], {
    dados: { ...CONFIG_PADRAO, versao: "sc" },
    atualizado_em: null,
    atualizado_por_email: null,
    pode_trocar_versao: podeTrocar,
  });
  render(<QueryClientProvider client={client}><AbaConfiguracoes /></QueryClientProvider>);
}

describe("acesso ao seletor comercial", () => {
  it("não oferece a troca de versão para outro admin", () => {
    montar(false);
    expect(screen.queryByRole("radiogroup", { name: "Versão no ar" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restaurar padrão" })).toBeInTheDocument();
  });
  it("oferece as três versões somente ao dono", () => {
    montar(true);
    expect(screen.getByRole("radiogroup", { name: "Versão no ar" })).toBeInTheDocument();
    expect(within(screen.getByRole("radiogroup", { name: "Versão no ar" })).getAllByRole("radio")).toHaveLength(3);
  });
});