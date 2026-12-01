import { describe, expect, it } from "vitest";
import {
  extrairCodigosCupomEmLote,
  lerModoQuiosqueDaUrl,
  linkQuiosqueExpirado,
  montarCaminhoQuiosque,
  montarUrlProdutoComUtm,
  selecionarProdutosCombinaCom,
  validarParametrosQuiosque,
  type ProdutoVitrine,
} from "@/filtro/puros/recursosLoja";
import { BRINDE_PADRAO, brindeAtivoParaLoja, CONFIG_PADRAO, mesclarConfiguracoes } from "@/lib/config-dinamica";

const PRODUTOS_BASE: ProdutoVitrine[] = [
  { id: "1", nome: "Anel Única SP", preco_texto: "R$ 189,90", link: "https://rommanel.com.br/p/1", imagem_url: "https://img/1.webp", palavras: ["ÚNICA"], lojas: ["sp-morumbi"], destaque: false, ativo: true, ordem: 2 },
  { id: "2", nome: "Brinco Única Geral", preco_texto: "R$ 149,90", link: "https://rommanel.com.br/p/2", imagem_url: "https://img/2.webp", palavras: ["ÚNICA"], lojas: [], destaque: false, ativo: true, ordem: 1 },
  { id: "3", nome: "Colar Destaque", preco_texto: null, link: "https://rommanel.com.br/p/3", imagem_url: "https://img/3.webp", palavras: ["OUSADA"], lojas: [], destaque: true, ativo: true, ordem: 3 },
  { id: "4", nome: "Pulseira Inativa", preco_texto: null, link: "https://rommanel.com.br/p/4", imagem_url: "https://img/4.webp", palavras: ["ÚNICA"], lojas: [], destaque: true, ativo: false, ordem: 0 },
];

describe("Produtos — Sua versão combina com", () => {
  it("prioriza produtos da palavra e loja e completa com destaque até max_produtos", () => {
    const res = selecionarProdutosCombinaCom(PRODUTOS_BASE, "ÚNICA", "sp-morumbi", 3);
    expect(res.map((p) => p.id)).toEqual(["2", "1", "3"]);
  });

  it("respeita filtro de loja e oculta seção (vazio) quando não há compatíveis nem destaque", () => {
    const semDestaque = PRODUTOS_BASE.map((p) => ({ ...p, destaque: false }));
    expect(selecionarProdutosCombinaCom(semDestaque, "ROMÂNTICA", "rj-barra", 3)).toEqual([]);
  });

  it("anexa parâmetros UTM obrigatórios preservando query existente", () => {
    const url = montarUrlProdutoComUtm("https://rommanel.com.br/joia?cor=ouro", "SP-Morumbi");
    const parsed = new URL(url);
    expect(parsed.searchParams.get("cor")).toBe("ouro");
    expect(parsed.searchParams.get("utm_source")).toBe("filtro_revelar");
    expect(parsed.searchParams.get("utm_medium")).toBe("qrcode");
    expect(parsed.searchParams.get("utm_campaign")).toBe("colecao_revelar");
    expect(parsed.searchParams.get("utm_content")).toBe("sp-morumbi");
  });
});

describe("Brinde e cupons", () => {
  it("mantém compatibilidade com configurações antigas de brinde só com { ativo }", () => {
    const cfg = mesclarConfiguracoes(CONFIG_PADRAO, { recursos: { brinde: { ativo: true } } });
    expect(cfg.recursos.brinde.ativo).toBe(true);
    expect(cfg.recursos.brinde.tipo).toBe("sem_codigo");
  });

  it("valida elegibilidade do brinde por loja", () => {
    expect(brindeAtivoParaLoja({ ...BRINDE_PADRAO, ativo: true, lojas: [] }, null)).toBe(true);
    expect(brindeAtivoParaLoja({ ...BRINDE_PADRAO, ativo: true, lojas: ["sp-morumbi"] }, "sp-morumbi")).toBe(true);
    expect(brindeAtivoParaLoja({ ...BRINDE_PADRAO, ativo: true, lojas: ["sp-morumbi"] }, "rj-barra")).toBe(false);
  });

  it("extrai códigos em lote removendo duplicatas e linhas inválidas", () => {
    expect(extrairCodigosCupomEmLote("REV-01\n\n REV-02 \nREV-01\nx\nREV-03")).toEqual([
      "REV-01",
      "REV-02",
      "REV-03",
    ]);
  });
});

describe("Modo Quiosque", () => {
  it("detecta ?modo=quiosque na URL", () => {
    expect(lerModoQuiosqueDaUrl("?modo=quiosque&loja=sp-1")).toBe(true);
    expect(lerModoQuiosqueDaUrl("?loja=sp-1")).toBe(false);
  });

  it("gera caminho {expira_em_epoch}/{uuid}.{ext} e detecta expiração", () => {
    const agora = 1_796_000_000_000;
    const { expiraEpoch, caminho, arquivo } = montarCaminhoQuiosque(
      24,
      "jpg",
      agora,
      "11111111-2222-4333-8444-555555555555",
    );
    expect(expiraEpoch).toBe(1_796_000_000 + 24 * 3600);
    expect(caminho).toBe(`${expiraEpoch}/11111111-2222-4333-8444-555555555555.jpg`);
    expect(validarParametrosQuiosque(String(expiraEpoch), arquivo)).toBe(true);
    expect(linkQuiosqueExpirado(String(expiraEpoch), agora + 1000)).toBe(false);
    expect(linkQuiosqueExpirado(String(expiraEpoch), agora + 25 * 3600 * 1000)).toBe(true);
  });
});