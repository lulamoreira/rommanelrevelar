import { readFileSync, existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { agendarOcioso, podePreCarregarModelo } from "@/filtro/puros/preCarregamento";
import { lerConfiguracaoCacheRecente, VALIDADE_CACHE_MS } from "@/filtro/configCliente";
import { CONFIG_PADRAO } from "@/lib/config-dinamica";

describe("pré-carregamento do modelo de rosto", () => {
  it("respeita economia de dados e 2g", () => {
    expect(podePreCarregarModelo({ saveData: true, effectiveType: "4g" })).toBe(false);
    expect(podePreCarregarModelo({ effectiveType: "2g" })).toBe(false);
    expect(podePreCarregarModelo({ effectiveType: "slow-2g" })).toBe(false);
    expect(podePreCarregarModelo({ effectiveType: "4g" })).toBe(true);
    expect(podePreCarregarModelo(undefined)).toBe(true);
  });
  it("sem requestIdleCallback usa 1,5 s", () => {
    vi.useFakeTimers();
    const f = vi.fn();
    agendarOcioso(f, {} as typeof globalThis);
    vi.advanceTimersByTime(1499); expect(f).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(f).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});

describe("cache de configuração", () => {
  afterEach(() => sessionStorage.clear());
  const salvar = (salvoEm: number) => sessionStorage.setItem("revelar_config_ativa_v2", JSON.stringify({ loja: null, config: CONFIG_PADRAO, salvoEm }));
  it("usa cache com menos de 10 minutos", () => {
    salvar(1_000);
    expect(lerConfiguracaoCacheRecente(null, 1_000 + VALIDADE_CACHE_MS - 1)).not.toBeNull();
  });
  it("ignora cache vencido, sem data ou de outra loja", () => {
    salvar(1_000);
    expect(lerConfiguracaoCacheRecente(null, 1_000 + VALIDADE_CACHE_MS)).toBeNull();
    expect(lerConfiguracaoCacheRecente("outra", 2_000)).toBeNull();
    sessionStorage.setItem("revelar_config_ativa_v2", JSON.stringify({ loja: null, config: CONFIG_PADRAO }));
    expect(lerConfiguracaoCacheRecente(null, 2_000)).toBeNull();
  });
});

describe("imagens fixas importadas pelo bundler", () => {
  it("apliques e marca saem de src/assets, não de public", () => {
    const cfg = readFileSync("src/config/filtro.ts", "utf8");
    expect(cfg).not.toMatch(/"\/filtro\/(apliques|marca)\//);
    expect(cfg).toMatch(/from "@\/assets\/filtro\/marca\/revelar_wordmark_branco\.png"/);
    expect(existsSync("public/filtro/marca")).toBe(false);
    expect(existsSync("public/filtro/apliques")).toBe(false);
    expect(existsSync("public/sw.js")).toBe(false);
  });
});
