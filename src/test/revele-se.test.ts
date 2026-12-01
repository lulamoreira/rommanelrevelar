import { describe, expect, it, vi, afterEach } from "vitest";
import { PRESET_INICIAL, type EstadoEfeitos } from "@/config/filtro";
import { mesmaCombinacao, opcoesReveleSeDisponiveis, sortearReveleSe } from "@/filtro/puros/reveleSe";
import { CONFIG_PADRAO, mesclarConfiguracoes } from "@/lib/config-dinamica";
import { definirMetricasAtivas, registrarEvento, descarregarEventos } from "@/filtro/metricas";
afterEach(() => { definirMetricasAtivas(false); vi.unstubAllGlobals(); });
const opcoes = opcoesReveleSeDisponiveis(["instax", "polaroid"], ["ÚNICA", "LIVRE"]);
describe("Revele-se", () => {
  it("começa ativo e com contagem de 3 segundos", () => {
    expect(CONFIG_PADRAO.recursos.revele_se).toEqual({ ativo: true, contagem_segundos: 3 });
  });
  it("ajuste da loja tem prioridade sobre o geral", () => {
    const config = mesclarConfiguracoes(CONFIG_PADRAO, { recursos: { revele_se: { ativo: true, contagem_segundos: 5 } } },
      { recursos: { revele_se: { ativo: false, contagem_segundos: 2 } } });
    expect(config.recursos.revele_se).toEqual({ ativo: false, contagem_segundos: 2 });
  });
  it("contagem inválida mantém a camada válida anterior", () => {
    const config = mesclarConfiguracoes(CONFIG_PADRAO, { recursos: { revele_se: { ativo: true, contagem_segundos: 5 } } },
      { recursos: { revele_se: { ativo: true, contagem_segundos: -1 } } });
    expect(config.recursos.revele_se.contagem_segundos).toBe(5);
  });
  it("sorteia câmera carregada, luz sem Nenhuma e liga a palavra", () => {
    const sorteado = sortearReveleSe(PRESET_INICIAL, opcoes, null, () => 0.99);
    expect(opcoes.apliques).toEqual(["polaroid", "instax"]);
    expect(sorteado.aplique).toBe("instax");
    expect(sorteado.luz).toBe("brilho");
    expect(sorteado.palavraAtiva).toBe(true);
    expect(sorteado.palavraEscolhida).toBe("LIVRE");
  });
  it("grão Leve ocupa 70% dos sorteios e Forte 30%", () => {
    const resultados = Array.from({ length: 100 }, (_, i) => sortearReveleSe(PRESET_INICIAL, opcoes, null, () => i / 100).grao);
    expect(resultados.filter((g) => g === "leve")).toHaveLength(70);
    expect(resultados.filter((g) => g === "forte")).toHaveLength(30);
  });
  it("nunca repete a combinação anterior mesmo com aleatório constante", () => {
    const anterior = sortearReveleSe(PRESET_INICIAL, opcoes, null, () => 0);
    const novo = sortearReveleSe(PRESET_INICIAL, opcoes, anterior, () => 0);
    expect(mesmaCombinacao(anterior, novo)).toBe(false);
  });
  it("não sorteia opções que não estão disponíveis", () => {
    const atual: EstadoEfeitos = { ...PRESET_INICIAL, palavraAtiva: false };
    const sorteado = sortearReveleSe(atual, { molduras: ["filme"], apliques: [], luzes: ["rosa"], palavras: [] }, null, () => 0);
    expect(sorteado.moldura).toBe("filme");
    expect(sorteado.aplique).toBe("nenhum");
    expect(sorteado.luz).toBe("rosa");
    expect(sorteado.palavraAtiva).toBe(false);
  });
  it("evento leva somente a combinação e contexto anônimo", () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    definirMetricasAtivas(true);
    registrarEvento({ tipo: "revele_se", loja: "loja-1", moldura: "filme", aplique: "instax", palavra: "ÚNICA", modo: "foto" });
    descarregarEventos();
    const corpo = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(JSON.parse(String(corpo?.body))).toEqual([{ tipo: "revele_se", loja: "loja-1", moldura: "filme", aplique: "instax", palavra: "ÚNICA", modo: "foto", plataforma: "outro" }]);
  });
});