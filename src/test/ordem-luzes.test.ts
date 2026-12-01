import { describe, expect, it } from "vitest";
import { LUZES, PRESET_INICIAL } from "@/config/filtro";
import { obterOpcoes, opcaoSelecionada } from "@/components/filtro/opcoesCamera";
import { opcoesReveleSeDisponiveis, sortearReveleSe } from "@/filtro/puros/reveleSe";
import { EFEITOS_INICIAIS_PADRAO } from "@/lib/efeitos-iniciais";

describe("ordem única das luzes", () => {
  it("fonte comum do admin e carrossel seguem Nenhuma, Brilho de joia, Dourada, Rosa", () => {
    const ordem = ["Nenhuma", "Brilho de joia", "Dourada", "Rosa"];
    expect(LUZES.map((luz) => luz.nome)).toEqual(ordem);
    expect(obterOpcoes("luz").map((luz) => luz.nome)).toEqual(ordem);
  });
  it("Brilho de joia continua padrão e selecionada na segunda posição, com Nenhuma antes", () => {
    const opcoes = obterOpcoes("luz");
    expect(PRESET_INICIAL.luz).toBe("brilho");
    expect(EFEITOS_INICIAIS_PADRAO.luz).toBe("brilho");
    expect(opcoes.findIndex((opcao) => opcaoSelecionada(opcao, PRESET_INICIAL))).toBe(1);
    expect(opcoes[0]?.parcial.luz).toBe("nenhuma");
  });
  it("Revele-se sorteia apenas Brilho de joia, Dourada e Rosa", () => {
    const opcoes = opcoesReveleSeDisponiveis([], ["ÚNICA"]);
    expect(opcoes.luzes).toEqual(["brilho", "dourada", "rosa"]);
    const resultados = [0, 0.5, 0.99].map((valor) => sortearReveleSe(PRESET_INICIAL, opcoes, null, () => valor).luz);
    expect(resultados).toEqual(["brilho", "dourada", "rosa"]);
  });
});