import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PRESET_INICIAL } from "@/config/filtro";
import { CONFIG_PADRAO, mesclarConfiguracoes, schemaConfiguracao, schemaLojaInput } from "@/lib/config-dinamica";
import { EFEITOS_INICIAIS_PADRAO } from "@/lib/efeitos-iniciais";
import { useEfeitosVisita } from "@/components/filtro/useEfeitosVisita";
afterEach(cleanup);

describe("efeitos iniciais", () => {
  it("inicia Filme, Nenhum, Brilho de joia, palavra/Flashes desligados", () => {
    expect(PRESET_INICIAL).toMatchObject({ moldura: "filme", aplique: "nenhum", luz: "brilho", palavraAtiva: false, flash: false });
    expect(CONFIG_PADRAO.efeitos_iniciais).toEqual(EFEITOS_INICIAIS_PADRAO);
  });
  it("campos ausentes ou inválidos usam os padrões seguros", () => {
    const config = mesclarConfiguracoes(CONFIG_PADRAO, { efeitos_iniciais: { moldura: "erro", aplique: 4, luz: null, grao: "erro", palavra: true, flash: "sim" } });
    expect(config.efeitos_iniciais).toEqual({ moldura: "filme", aplique: "nenhum", luz: "brilho", palavra: "desligada", flash: false });
  });
  it("ignora grão legado geral e da loja sem alterar os demais efeitos", () => {
    const config = mesclarConfiguracoes(CONFIG_PADRAO,
      { efeitos_iniciais: { grao: "forte", luz: "rosa" } },
      { efeitos_iniciais: { grao: "leve", moldura: "capa" } });
    expect(config.efeitos_iniciais).not.toHaveProperty("grao");
    expect(config.efeitos_iniciais).toMatchObject({ luz: "rosa", moldura: "capa" });
    const loja = schemaLojaInput.parse({ codigo: "teste", nome: "Teste", cidade: "São Paulo", uf: "SP",
      ajustes: { efeitos_iniciais: { grao: "forte", flash: false } } });
    expect(loja.ajustes.efeitos_iniciais).toEqual({ flash: false });
  });
  it("loja sobrescreve somente os itens definidos e ausentes herdam a geral", () => {
    const config = mesclarConfiguracoes(CONFIG_PADRAO, { efeitos_iniciais: { moldura: "post", luz: "rosa", flash: false } }, { efeitos_iniciais: { moldura: "capa" } });
    expect(config.efeitos_iniciais).toMatchObject({ moldura: "capa", luz: "rosa", flash: false, palavra: "desligada" });
  });
  it("invalidade explícita na loja cai no código e não mantém o valor geral", () => {
    expect(mesclarConfiguracoes(CONFIG_PADRAO, { efeitos_iniciais: { moldura: "post" } }, { efeitos_iniciais: { moldura: "erro" } }).efeitos_iniciais.moldura).toBe("filme");
  });
  it("o painel salva a nova chave e a loja preserva Usar geral", () => {
    expect(schemaConfiguracao.parse({ ...CONFIG_PADRAO, efeitos_iniciais: { ...EFEITOS_INICIAIS_PADRAO, luz: "rosa" } }).efeitos_iniciais.luz).toBe("rosa");
    const loja = schemaLojaInput.parse({ codigo: "teste", nome: "Teste", cidade: "São Paulo", uf: "SP", ajustes: { efeitos_iniciais: { flash: false } } });
    expect(loja.ajustes.efeitos_iniciais).toEqual({ flash: false });
  });
});

describe("efeitos da visita", () => {
  it("uma nova visita inicia Foto e timer desligado", () => {
    const { result } = renderHook(() => useEfeitosVisita());
    expect(result.current.modo).toBe("foto");
    expect(result.current.timer).toBe(0);
  });
  it("mantém escolhas em novas renderizações e não reaplica configuração", () => {
    const { result, rerender } = renderHook(() => useEfeitosVisita());
    act(() => { result.current.aplicarConfiguracao(EFEITOS_INICIAIS_PADRAO); result.current.atualizar({ moldura: "post" }); });
    rerender();
    act(() => result.current.aplicarConfiguracao(EFEITOS_INICIAIS_PADRAO));
    expect(result.current.efeitos.moldura).toBe("post");
  });
  it("configuração atrasada nunca apaga uma escolha da cliente", () => {
    const { result } = renderHook(() => useEfeitosVisita());
    act(() => result.current.atualizar({ luz: "rosa" }));
    act(() => result.current.aplicarConfiguracao({ ...EFEITOS_INICIAIS_PADRAO, luz: "dourada" }));
    expect(result.current.efeitos.luz).toBe("rosa");
  });
  it("descanso do quiosque restaura configuração da loja e zera Foto/timer", () => {
    const { result } = renderHook(() => useEfeitosVisita());
    act(() => { result.current.atualizar({ moldura: "post", palavraAtiva: true }); result.current.setModo("cabine"); result.current.setTimer(10); });
    act(() => result.current.resetar({ ...EFEITOS_INICIAIS_PADRAO, moldura: "capa" }));
    expect(result.current.efeitos).toMatchObject({ moldura: "capa", luz: "brilho", palavraAtiva: false, flash: false, aplique: "nenhum" });
    expect(result.current.modo).toBe("foto");
    expect(result.current.timer).toBe(0);
  });
});