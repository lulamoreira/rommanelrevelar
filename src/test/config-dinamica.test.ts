import { describe, expect, it } from "vitest";
import {
  CONFIG_PADRAO,
  mesclarConfiguracoes,
  schemaListaPalavras,
  schemaLojaInput,
  urlLoja,
} from "@/lib/config-dinamica";
import { detectarPlataforma } from "@/filtro/metricas";

describe("Configuração dinâmica e prioridade (loja > geral > padrão)", () => {
  it("aplica prioridade ajustes da loja > configuração geral > padrão", () => {
    const geral = {
      recursos: {
        cadastro: { ativo: false },
        cabine: { ativo: true, contagem_segundos: 5 },
      },
      palavras: ["SOLAR", "LIVRE", "ÚNICA", "FORTE"],
    };
    const loja = {
      recursos: {
        cadastro: { ativo: true },
      },
    };

    const resultado = mesclarConfiguracoes(CONFIG_PADRAO, geral, loja);
    expect(resultado.recursos.cadastro.ativo).toBe(true);
    expect(resultado.recursos.cabine.contagem_segundos).toBe(5);
    expect(resultado.recursos.boomerang.ativo).toBe(true);
    expect(resultado.palavras).toEqual(["SOLAR", "LIVRE", "ÚNICA", "FORTE"]);
  });

  it("configurações antigas sem aviso_segundos usam 3s e aceitam ajustes de 2 a 6", () => {
    const antiga = mesclarConfiguracoes(CONFIG_PADRAO, { recursos: {
      revele_se: { ativo: true, contagem_segundos: 3 },
      cabine: { ativo: true, contagem_segundos: 3 },
      timer: { ativo: true, padrao_segundos: 0 },
    } });
    expect(antiga.recursos.revele_se.aviso_segundos).toBe(3);
    expect(antiga.recursos.cabine.aviso_segundos).toBe(3);
    expect(antiga.recursos.timer.aviso_segundos).toBe(3);
    const ajustada = mesclarConfiguracoes(CONFIG_PADRAO, null, { recursos: {
      revele_se: { ativo: true, contagem_segundos: 3, aviso_segundos: 6 },
      timer: { ativo: true, padrao_segundos: 0, aviso_segundos: 2 },
    } });
    expect(ajustada.recursos.revele_se.aviso_segundos).toBe(6);
    expect(ajustada.recursos.timer.aviso_segundos).toBe(2);
  });

  it("aviso fora de 2 a 6 segundos mantém a camada válida anterior", () => {
    const resultado = mesclarConfiguracoes(CONFIG_PADRAO, null, { recursos: {
      cabine: { ativo: true, contagem_segundos: 3, aviso_segundos: 1 },
    } });
    expect(resultado.recursos.cabine).toEqual(CONFIG_PADRAO.recursos.cabine);
  });

  it("ignora dados malformados e mantém o padrão sem quebrar", () => {
    const resultado = mesclarConfiguracoes(CONFIG_PADRAO, { recursos: { timer: "invalido" }, palavras: ["SÓ1"] }, null);
    expect(resultado.recursos.timer).toEqual(CONFIG_PADRAO.recursos.timer);
    expect(resultado.palavras).toEqual(CONFIG_PADRAO.palavras);
  });

  it("valida regras das palavras (4 a 16, até 12 caracteres, maiúsculas, sem repetição)", () => {
    expect(schemaListaPalavras.safeParse(["a", "b", "c"]).success).toBe(false);
    expect(schemaListaPalavras.safeParse(["a", "b", "c", "d", "a"]).success).toBe(false);
    expect(schemaListaPalavras.safeParse(["EXTRAORDINARIA", "LIVRE", "ÚNICA", "SOLAR"]).success).toBe(false);
    const ok = schemaListaPalavras.parse([" única ", "livre", "solar", "forte"]);
    expect(ok).toEqual(["ÚNICA", "LIVRE", "SOLAR", "FORTE"]);
  });

  it("valida slug da loja e gera link oficial do QR Code", () => {
    expect(schemaLojaInput.safeParse({ codigo: "morumbi-sp1", nome: "Rommanel Morumbi", cidade: "São Paulo", uf: "sp" }).success).toBe(true);
    expect(schemaLojaInput.safeParse({ codigo: "loja_invalida!", nome: "Rommanel", cidade: "SP", uf: "SP" }).success).toBe(false);
    expect(urlLoja("shopping-morumbi")).toBe("https://rommanelrevelar.lovable.app/?loja=shopping-morumbi");
  });

  it("detecta plataforma corretamente para métricas", () => {
    expect(detectarPlataforma("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectarPlataforma("Mozilla/5.0 (Linux; Android 14; SM-S918B)")).toBe("android");
    expect(detectarPlataforma("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("outro");
  });
});