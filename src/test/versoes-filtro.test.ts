import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONFIG_PADRAO, mesclarConfiguracoes, type RecursosConfig } from "@/lib/config-dinamica";
import { configuracaoDaVersao, diferencasVersao, recursosDaVersao } from "@/filtro/puros/versoes";
import { selecionarProdutosCombinaCom, type ProdutoVitrine } from "@/filtro/puros/recursosLoja";
import { analisarImportacaoLojas, gerarCodigoLoja } from "@/filtro/puros/importacaoLojas";
import { aplicarCodigoLojaDaVersao } from "@/filtro/puros/ambiente";
import { DICA_DOWNLOADS_DESKTOP, executarAcaoMidia, salvarNoDesktop } from "@/filtro/compartilhar";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";

const consultas: string[] = [];
let versaoBanco: string | undefined;
vi.mock("@/integrations/supabase/client", () => {
  const cadeia = (tabela: string) => {
    consultas.push(tabela);
    const resultado = tabela === "configuracoes"
      ? { data: { dados: { ...CONFIG_PADRAO, versao: versaoBanco } }, error: null }
      : { data: { ajustes: { recursos: { cadastro: { ativo: false } } } }, error: null };
    const q = { select: () => q, eq: () => q, maybeSingle: () => Promise.resolve(resultado) };
    return q;
  };
  return { supabase: { from: cadeia } };
});

/** Tudo ligado, para provar que a versão vence a configuração. */
const TUDO: RecursosConfig = {
  ...CONFIG_PADRAO.recursos,
  revelacao_animada: true,
  revele_se: { ...CONFIG_PADRAO.recursos.revele_se, ativo: true },
  cabine: { ...CONFIG_PADRAO.recursos.cabine, ativo: true },
  timer: { ativo: true, padrao_segundos: 3, aviso_segundos: 3 },
  boomerang: { ativo: true },
  combina_com: { ativo: true, max_produtos: 3 },
  quiosque: { ...CONFIG_PADRAO.recursos.quiosque, ativo: true },
  brinde: { ...CONFIG_PADRAO.recursos.brinde, ativo: true },
  cadastro: { ativo: true },
  metricas: { ativo: true },
};

describe("recursosDaVersao", () => {
  it("Light desliga tudo exceto molduras e métricas", () => {
    const r = recursosDaVersao("light", TUDO);
    expect(r.revelacao_animada).toBe(false);
    for (const k of ["revele_se", "cabine", "timer", "boomerang", "combina_com", "quiosque", "brinde", "cadastro"] as const) {
      expect(r[k].ativo).toBe(false);
    }
    expect(r.metricas.ativo).toBe(true);
    const c = configuracaoDaVersao({ ...CONFIG_PADRAO, versao: "light" });
    expect(c.efeitos_iniciais).toMatchObject({ aplique: "nenhum", luz: "nenhuma", palavra: "desligada", flash: false });
  });

  it("SC desliga cadastro/brinde/quiosque e mantém os efeitos", () => {
    const r = recursosDaVersao("sc", TUDO);
    expect([r.cadastro.ativo, r.brinde.ativo, r.quiosque.ativo]).toEqual([false, false, false]);
    expect([r.revele_se.ativo, r.cabine.ativo, r.timer.ativo, r.boomerang.ativo, r.revelacao_animada, r.combina_com.ativo])
      .toEqual([true, true, true, true, true, true]);
  });

  it("SC respeita os liga/desliga atuais (a versão nunca liga)", () => {
    const r = recursosDaVersao("sc", { ...TUDO, cabine: { ...TUDO.cabine, ativo: false } });
    expect(r.cabine.ativo).toBe(false);
  });

  it("Completa respeita a configuração", () => {
    expect(recursosDaVersao("completa", TUDO)).toEqual(TUDO);
    expect(recursosDaVersao("completa", CONFIG_PADRAO.recursos)).toEqual(CONFIG_PADRAO.recursos);
  });

  it("versão vence os ajustes de loja e ausente vira completa", () => {
    const m = mesclarConfiguracoes(CONFIG_PADRAO, { versao: "sc" }, { versao: "completa", recursos: { cadastro: { ativo: true } } });
    expect(m.versao).toBe("sc");
    expect(configuracaoDaVersao(m).recursos.cadastro.ativo).toBe(false);
    expect(mesclarConfiguracoes(CONFIG_PADRAO, {}).versao).toBe("completa");
    expect(mesclarConfiguracoes(CONFIG_PADRAO, { versao: "xyz" }).versao).toBe("completa");
  });

  it("confirmação lista o que desliga", () => {
    expect(diferencasVersao("completa", "sc").desliga).toEqual(expect.arrayContaining(["lojas", "cadastro", "cupom/brinde", "quiosque", "política LGPD"]));
  });
});

describe("Combina com você na SC", () => {
  const produto = (p: Partial<ProdutoVitrine>): ProdutoVitrine => ({ id: "1", nome: "Colar", preco_texto: null, link: "https://x.com",
    imagem_url: "https://x.com/a.webp", palavras: [], lojas: ["loja-a"], destaque: true, ativo: true, ordem: 0, ...p });
  it("sem produto ativo com foto+link → vazio", () => {
    expect(selecionarProdutosCombinaCom([produto({ ativo: false }), produto({ id: "2", imagem_url: "" }), produto({ id: "3", link: "" })], null, null, 3, true)).toEqual([]);
  });
  it("com 1 produto válido → aparece, ignorando lojas", () => {
    expect(selecionarProdutosCombinaCom([produto({})], null, null, 3, true)).toHaveLength(1);
  });
});

describe("SC ignora ?loja=", () => {
  beforeEach(() => { consultas.length = 0; sessionStorage.clear(); });
  it("não lê ajustes de loja nem guarda o código", async () => {
    versaoBanco = "sc";
    window.history.replaceState(null, "", "/?loja=loja-a");
    const { carregarConfiguracaoAtiva } = await import("@/filtro/configCliente");
    const c = await carregarConfiguracaoAtiva("loja-a");
    expect(consultas).toEqual(["configuracoes"]);
    expect(c.recursos.cadastro.ativo).toBe(false);
    sessionStorage.setItem("revelar_codigo_loja", "loja-a");
    expect(aplicarCodigoLojaDaVersao(false)).toBeNull();
    expect(sessionStorage.getItem("revelar_codigo_loja")).toBeNull();
  });
  it("Completa continua lendo a loja", async () => {
    versaoBanco = undefined;
    sessionStorage.clear();
    const { carregarConfiguracaoAtiva } = await import("@/filtro/configCliente");
    await carregarConfiguracaoAtiva("loja-a");
    expect(consultas).toEqual(["configuracoes", "lojas"]);
    window.history.replaceState(null, "", "/?loja=loja-a");
    expect(aplicarCodigoLojaDaVersao(true)).toBe("loja-a");
  });
});

describe("Importação de lojas", () => {
  it("gera código único a partir de nome+cidade", () => {
    expect(gerarCodigoLoja("Rommanel Morumbi", "São Paulo", new Set())).toBe("rommanel-morumbi-sao-paulo");
    expect(gerarCodigoLoja("Rommanel Morumbi", "São Paulo", new Set(["rommanel-morumbi-sao-paulo"]))).toBe("rommanel-morumbi-sao-paulo-2");
    expect(gerarCodigoLoja("A".repeat(80), "B", new Set()).length).toBeLessThanOrEqual(32);
  });
  it("prévia separa criadas, inválidas e duplicadas", () => {
    const p = analisarImportacaoLojas(
      "Nome;Cidade;UF\nLoja Centro; Curitiba; PR\nLoja Centro; Curitiba; pr\nSó nome\nLoja X; Natal; ZZ\nLoja Velha; Recife; PE",
      [{ codigo: "loja-velha-recife", nome: "Loja Velha", cidade: "Recife", uf: "PE" }],
    );
    expect(p.criar).toEqual([{ nome: "Loja Centro", cidade: "Curitiba", uf: "PR", codigo: "loja-centro-curitiba" }]);
    expect(p.ignoradas.map((i) => i.motivo)).toEqual(["duplicada", "linha inválida", "linha inválida", "duplicada"]);
  });
  it("CSV com vírgulas", () => {
    expect(analisarImportacaoLojas("Loja Sul,Porto Alegre,RS", []).criar[0]?.codigo).toBe("loja-sul-porto-alegre");
  });
});

describe("Salvar no desktop", () => {
  const midia = { tipo: "foto", blob: new Blob(["x"], { type: "image/jpeg" }), url: "blob:x", nomeArquivo: "revelar-2026-12-08-120000.jpg" } as unknown as MidiaCapturada;
  const arquivo = new File(["x"], midia.nomeArquivo, { type: "image/jpeg" });

  it("com showSaveFilePicker usa o seletor com nome e tipo", async () => {
    const write = vi.fn(async () => {}), close = vi.fn(async () => {});
    const seletor = vi.fn(() => Promise.resolve({ createWritable: async () => ({ write, close }) }));
    await expect(salvarNoDesktop(midia, arquivo, { showSaveFilePicker: seletor })).resolves.toBe("salvo_pasta");
    expect(seletor).toHaveBeenCalledWith(expect.objectContaining({ suggestedName: "revelar-2026-12-08-120000.jpg",
      types: [expect.objectContaining({ accept: { "image/jpeg": [".jpg", ".jpeg"] } })] }));
    expect(write).toHaveBeenCalledWith(arquivo);
  });
  it("cancelar não gera erro", async () => {
    const seletor = vi.fn(() => Promise.reject(Object.assign(new Error("x"), { name: "AbortError" })));
    await expect(salvarNoDesktop(midia, arquivo, { showSaveFilePicker: seletor })).resolves.toBe("cancelado");
  });
  it("sem seletor faz download e indica Downloads", async () => {
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await expect(salvarNoDesktop(midia, arquivo, {})).resolves.toBe("baixado_desktop");
    expect(clique).toHaveBeenCalled();
    expect(DICA_DOWNLOADS_DESKTOP).toContain("Perguntar onde salvar");
    clique.mockRestore();
  });
  it("no celular segue o fluxo atual (folha de compartilhar)", async () => {
    const share = vi.fn(() => Promise.resolve());
    Object.assign(navigator, { share, canShare: () => true });
    (window as unknown as { showSaveFilePicker: unknown }).showSaveFilePicker = vi.fn();
    await expect(executarAcaoMidia(midia, arquivo, "salvar", undefined, undefined, false)).resolves.toBe("salvo_menu");
    expect(share).toHaveBeenCalled();
    expect((window as unknown as { showSaveFilePicker: ReturnType<typeof vi.fn> }).showSaveFilePicker).not.toHaveBeenCalled();
  });
});
