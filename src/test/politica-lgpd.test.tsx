import { describe, expect, it, vi } from "vitest";
import politicaMd from "@/content/politica-privacidade.md?raw";
import { CONFIG_PADRAO, mesclarConfiguracoes } from "@/lib/config-dinamica";
import {
  DADOS_LEGAIS_PADRAO, cnpjValido, dadosLegaisCompletos, diasRestantesPrazo, limiteRetencao, mascararCnpj,
  renderizarPolitica, type DadosLegais,
} from "@/lib/dados-legais";
import { prepararCadastro, schemaCadastro } from "@/lib/cadastro-schema";
import { PRESET_INICIAL, VERSAO_TERMO } from "@/config/filtro";
import { MENSAGEM_PEDIDO_RECEBIDO, enviarSolicitacao, schemaSolicitacao } from "@/lib/solicitacoes-lgpd-schema";

const COMPLETOS: DadosLegais = {
  ...DADOS_LEGAIS_PADRAO,
  controlador_razao_social: "Rommanel Teste S.A.", controlador_cnpj: "11.222.333/0001-81",
  controlador_endereco: "Rua Exemplo, 100, São Paulo/SP", encarregado_nome: "Ana DPO", encarregado_email: "dpo@exemplo.com",
  operador_cnpj: "", retencao_meses: 12, data_vigencia: "2026-12-08", data_fim_campanha: "2027-03-31",
};

describe("política: variáveis", () => {
  it("preenche todas as marcações e não deixa {{ }} no texto", () => {
    const md = renderizarPolitica(politicaMd, COMPLETOS, 24);
    expect(md).not.toMatch(/\{\{/);
    expect(md).toContain("politica-revelar-2026-12-08-v1");
    expect(md).toContain("08/12/2026");
    expect(md).toContain("Rommanel Teste S.A.");
    expect(md).toContain("11.222.333/0001-81");
    expect(md).toContain("dpo@exemplo.com");
    expect(md).toContain("LAM Produção e Serviços de Impressão 3D");
    expect(md).toContain("até **24 horas**");
    expect(md).toContain("**12 meses após o término da campanha**");
  });
  it("mantém o texto original fora das variáveis", () => {
    const md = renderizarPolitica(politicaMd, COMPLETOS, 24);
    expect(md.replace(/\s+/g, " ")).toContain("O Filtro REVELAR **não realiza reconhecimento facial**");
    expect(md).toContain("| Finalidade | Dados | Base legal (LGPD) |");
  });
  it("valores vazios aparecem como (a definir)", () => {
    expect(renderizarPolitica("{{CONTROLADOR_CNPJ}}", DADOS_LEGAIS_PADRAO, 24)).toBe("(a definir)");
  });
});

describe("bloqueio do cadastro sem dados legais", () => {
  it("padrão vazio bloqueia; razão social, CNPJ válido e e-mail liberam", () => {
    expect(dadosLegaisCompletos(DADOS_LEGAIS_PADRAO)).toBe(false);
    expect(dadosLegaisCompletos(COMPLETOS)).toBe(true);
    expect(dadosLegaisCompletos({ ...COMPLETOS, controlador_razao_social: " " })).toBe(false);
    expect(dadosLegaisCompletos({ ...COMPLETOS, encarregado_email: "" })).toBe(false);
    expect(dadosLegaisCompletos({ ...COMPLETOS, controlador_cnpj: "11.222.333/0001-82" })).toBe(false);
  });
  it("configuração geral libera; ajuste de loja não sobrescreve; inválido volta a bloquear", () => {
    const geral = { dados_legais: COMPLETOS };
    expect(dadosLegaisCompletos(mesclarConfiguracoes(CONFIG_PADRAO, geral).dados_legais)).toBe(true);
    expect(mesclarConfiguracoes(CONFIG_PADRAO, geral, { dados_legais: DADOS_LEGAIS_PADRAO }).dados_legais.controlador_cnpj).toBe("11.222.333/0001-81");
    expect(dadosLegaisCompletos(mesclarConfiguracoes(CONFIG_PADRAO, { dados_legais: { ...COMPLETOS, retencao_meses: 99 } }).dados_legais)).toBe(false);
  });
  it("CNPJ: máscara e dígitos verificadores", () => {
    expect(mascararCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11111111111111")).toBe(false);
  });
});

describe("cadastro: três caixas obrigatórias", () => {
  const base = { nome: "Maria", telefone: "(11) 98888-7777", email: "maria@exemplo.com", empresa: "" };
  it.each([
    ["aceite_termos", { aceite_termos: false, aceite_comunicacoes: true, declara_maioridade: true }],
    ["aceite_comunicacoes", { aceite_termos: true, aceite_comunicacoes: false, declara_maioridade: true }],
    ["declara_maioridade", { aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: false }],
  ])("sem %s não envia", (campo, caixas) => {
    const r = schemaCadastro.safeParse({ ...base, ...caixas });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual([campo]);
  });
  it("com as três envia a nova versão e os dois novos aceites", () => {
    const p = prepararCadastro({ ...base, aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: true }, PRESET_INICIAL, "sp-01");
    expect(p).toMatchObject({ aceite_termos: true, aceite_comunicacoes: true, declara_maioridade: true, versao_termo: "politica-revelar-2026-12-08-v1" });
    expect(VERSAO_TERMO).toBe("politica-revelar-2026-12-08-v1");
  });
});

describe("direitos do titular", () => {
  it("valida tipo, e-mail, celular (só dígitos) e mensagem até 1000", () => {
    const ok = schemaSolicitacao.parse({ tipo: "exclusao", email: " Maria@Exemplo.com ", telefone: "(11) 98888-7777", mensagem: "" });
    expect(ok).toEqual({ tipo: "exclusao", email: "maria@exemplo.com", telefone: "11988887777", mensagem: "" });
    expect(schemaSolicitacao.safeParse({ tipo: "outro", email: "a@b.co", telefone: "11988887777" }).success).toBe(false);
    expect(schemaSolicitacao.safeParse({ tipo: "acesso", email: "x", telefone: "11988887777" }).success).toBe(false);
    expect(schemaSolicitacao.safeParse({ tipo: "acesso", email: "a@b.co", telefone: "123" }).success).toBe(false);
    expect(schemaSolicitacao.safeParse({ tipo: "acesso", email: "a@b.co", telefone: "11988887777", mensagem: "x".repeat(1001) }).success).toBe(false);
  });
  it("envia só colunas do visitante; repetido no dia conta como recebido; outro erro falha", async () => {
    const dados = schemaSolicitacao.parse({ tipo: "acesso", email: "a@b.co", telefone: "11988887777" });
    const inserir = vi.fn().mockResolvedValue({ error: null });
    await enviarSolicitacao(dados, inserir);
    expect(inserir).toHaveBeenCalledWith({ tipo: "acesso", email: "a@b.co", telefone: "11988887777", mensagem: "" });
    await expect(enviarSolicitacao(dados, () => Promise.resolve({ error: { code: "23505" } }))).resolves.toBeUndefined();
    await expect(enviarSolicitacao(dados, () => Promise.resolve({ error: { code: "42501" } }))).rejects.toThrow();
    expect(MENSAGEM_PEDIDO_RECEBIDO).toBe("Recebemos seu pedido. Responderemos em até 15 dias no e-mail informado.");
  });
  it("prazo de 15 dias e limite de retenção", () => {
    const criado = new Date("2026-12-01T12:00:00Z");
    expect(diasRestantesPrazo(criado, new Date("2026-12-02T12:00:00Z"))).toBe(14);
    expect(diasRestantesPrazo(criado, new Date("2026-12-18T12:00:00Z"))).toBeLessThan(0);
    expect(limiteRetencao("2027-03-31", 12)?.toISOString()).toBe("2028-04-01T02:59:59.999Z");
    expect(limiteRetencao("2027-01-31", 1)?.toISOString()).toBe("2027-03-01T02:59:59.999Z");
    expect(limiteRetencao("", 12)).toBeNull();
  });
});
