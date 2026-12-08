import { describe, expect, it } from "vitest";
import { APLIQUES, PADROES_APLIQUE, PRESET_INICIAL, VERSAO_TERMO } from "@/config/filtro";
import { apliqueSeguro, bloqueiosAplique, normalizarAplique, resolverColisaoAplique, retanguloAplique } from "@/filtro/puros/apliques";
import { calcularDestinoPalavra, intersecta, obterRetanguloPalavra } from "@/filtro/puros/posicaoPalavra";
import { diaSaoPaulo, gerarCsvCadastros, mascararTelefone, prepararCadastro, schemaCadastro } from "@/lib/cadastro-schema";

const entrada = { nome: "Lula Moreira", telefone: "(11) 99999-1234", email: "LULA@EXAMPLE.COM", aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: true, empresa: "" };
describe("cadastro opcional", () => {
  it("exige nome de 2 a 80 caracteres", () => {
    expect(schemaCadastro.safeParse({ ...entrada, nome: "A" }).success).toBe(false);
    expect(schemaCadastro.safeParse({ ...entrada, nome: "AB" }).success).toBe(true);
    expect(schemaCadastro.safeParse({ ...entrada, nome: "A".repeat(80) }).success).toBe(true);
    expect(schemaCadastro.safeParse({ ...entrada, nome: "A".repeat(81) }).success).toBe(false);
  });
  it("valida telefone de 10 ou 11 dígitos e normaliza", () => {
    expect(schemaCadastro.parse(entrada).telefone).toBe("11999991234");
    expect(schemaCadastro.safeParse({ ...entrada, telefone: "1199991234" }).success).toBe(true);
    expect(schemaCadastro.safeParse({ ...entrada, telefone: "123456789" }).success).toBe(false);
    expect(schemaCadastro.safeParse({ ...entrada, telefone: "123456789012" }).success).toBe(false);
    expect(mascararTelefone("11999991234")).toBe("(11) 99999-1234");
  });
  it("exige e-mail válido e grava em minúsculas", () => {
    expect(schemaCadastro.parse(entrada).email).toBe("lula@example.com");
    expect(schemaCadastro.safeParse({ ...entrada, email: "lula@" }).success).toBe(false);
  });
  it("não aceita consentimento falso ou ausente", () => {
    expect(schemaCadastro.safeParse({ ...entrada, aceite_termos: false }).success).toBe(false);
    expect(schemaCadastro.safeParse({ nome: "Lula", telefone: "11999991234", email: "lula@example.com" }).success).toBe(false);
  });
  it("grava somente cadastro e escolhas, sem imagem ou vídeo", () => {
    const payload = prepararCadastro(entrada, { ...PRESET_INICIAL, aplique: "instax" }, "SP-01");
    expect(payload).toEqual({ nome: "Lula Moreira", telefone: "11999991234", email: "lula@example.com", aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: true,
      versao_termo: VERSAO_TERMO, loja: "SP-01", moldura: "filme", aplique: "instax", palavra: null });
  });
  it("usa o dia de São Paulo mesmo perto da meia-noite UTC", () => {
    expect(diaSaoPaulo(new Date("2026-12-02T02:59:59Z"))).toBe("2026-12-01");
    expect(diaSaoPaulo(new Date("2026-12-02T03:00:00Z"))).toBe("2026-12-02");
  });
  it("exporta CSV com BOM, ponto e vírgula e proteção de fórmulas", () => {
    const csv = gerarCsvCadastros([{ nome: '=HYPERLINK("x")', email: "a;b@example.com" }]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"\'=HYPERLINK(""x"")"');
    expect(csv).toContain('"a;b@example.com"');
  });
});
describe("adesivos", () => {
  it("oferece os três PNGs de câmera", () => { expect(APLIQUES.map((a) => a.id)).toEqual(["polaroid", "instax", "bicamera"]); });
  it("limita tamanho a 15–45% e rotação a ±25°", () => {
    expect(normalizarAplique({ x: -1, y: 2, largura: .8, rotacao: 60 })).toEqual({ x: 0, y: 1, largura: .45, rotacao: 25 });
    expect(normalizarAplique({ x: .5, y: .5, largura: .1, rotacao: -30 })).toEqual({ x: .5, y: .5, largura: .15, rotacao: -25 });
  });
  it("define largura de 28% e inclinações por moldura", () => {
    expect(Object.values(PADROES_APLIQUE).every((t) => t.largura === .28)).toBe(true);
    expect(Object.values(PADROES_APLIQUE).map((t) => t.rotacao)).toEqual([-8, 7, -6, 9, -8]);
  });
  it("projeta um arraste sobre o rosto para posição segura sem logos", () => {
    const rosto = { x: 360, y: 250, larguraPx: 280, queixoY: 850,
      limites: { x: 200, y: 400, largura: 320, altura: 450 } };
    const t = resolverColisaoAplique("instax", { x: .5, y: .5, largura: .28, rotacao: 9 }, "polaroid", rosto, 720, 1280);
    expect(t).not.toBeNull();
    if (!t) throw new Error("Sem destino seguro");
    expect(apliqueSeguro("instax", t, bloqueiosAplique("polaroid", rosto, 720, 1280))).toBe(true);
    expect(t.x !== .5 || t.y !== .5).toBe(true);
  });
  it("a palavra evita o retângulo do aplique", () => {
    const r = retanguloAplique("polaroid", { x: .5, y: .24, largura: .28, rotacao: -8 });
    const exclusao = { x: r.x * 720, y: r.y * 1280, largura: r.largura * 720, altura: r.altura * 1280 };
    const d = calcularDestinoPalavra("ÚNICA", null, 720, 1280, { x: .08, y: .075, largura: .84, altura: .825 }, [exclusao]);
    expect(d.oculta).not.toBe(true);
    expect(intersecta(obterRetanguloPalavra("ÚNICA", d, null, 720, 1280), exclusao)).toBe(false);
  });
});