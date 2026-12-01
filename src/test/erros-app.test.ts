import { describe, expect, it } from "vitest";
import { descreverErro, LimiteErrosVisita, resumirNavegador, sanitizarErro } from "@/lib/erros-app-schema";
describe("privacidade e limite de erros", () => {
  it("aceita exatamente 10 erros únicos por visita", () => {
    const limite = new LimiteErrosVisita();
    for (let i = 0; i < 10; i++) expect(limite.aceitar(`erro-${i}`)).toBe(true);
    expect(limite.aceitar("erro-10")).toBe(false);
  });
  it("repetidos iguais contam uma vez", () => {
    const limite = new LimiteErrosVisita();
    expect(limite.aceitar("falha")).toBe(true);
    expect(limite.aceitar("falha")).toBe(false);
    for (let i = 0; i < 9; i++) expect(limite.aceitar(`outra-${i}`)).toBe(true);
  });
  it("remove e-mail, telefone, nome, URLs e mídia", () => {
    const valor = sanitizarErro('email=cliente@exemplo.com; telefone=(11) 99999-1111; nome=Lula Moreira; https://site.test/?token=abc data:image/jpeg;base64,IMAGEM', 500);
    for (const privado of ["cliente@", "99999", "Lula", "token=abc", "IMAGEM"]) expect(valor).not.toContain(privado);
  });
  it("mensagem até 500 e detalhe até 1000, nome e só 3 linhas da pilha", () => {
    const erro = new Error("x".repeat(600));
    erro.stack = "Error\nlinha1\nlinha2\nlinha3\nlinha4";
    expect(descreverErro(erro)).toEqual({ mensagem: "x".repeat(500), detalhe: "Error\nlinha1\nlinha2\nlinha3" });
    erro.stack = `Error\n${"s".repeat(1500)}`;
    expect(descreverErro(erro).detalhe).toHaveLength(1000);
  });
  it("não serializa objetos de cadastro ou fotos", () => {
    expect(descreverErro({ nome: "Pessoa", email: "a@b.com", imagem: "pixels" })).toEqual({ mensagem: "Falha inesperada sem descrição técnica", detalhe: "Erro desconhecido" });
  });
  it("identifica os navegadores móveis sem armazenar o agente bruto", () => {
    expect(resumirNavegador("iPhone OS 18_1 Version/18.1 Mobile Safari/604.1")).toBe("Safari iOS 18.1");
    expect(resumirNavegador("Android 14 Chrome/131.0 Safari")).toBe("Chrome Android 131");
    expect(resumirNavegador("Instagram 300 iPhone OS 18_1")).toBe("Instagram in-app");
  });
});