import { afterEach, describe, expect, it, vi } from "vitest";
import { criarArquivoMidia, executarAcaoMidia } from "@/filtro/compartilhar";
import { FRASES } from "@/config/filtro";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";

const foto: MidiaCapturada = { tipo: "foto", blob: new Blob(["foto"], { type: "image/jpeg" }),
  url: "blob:foto", nomeArquivo: "revelar-2026-12-01-175100.jpg", mimeType: "image/jpeg" };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("salvar mídia sem sair do app", () => {
  it("chama share no mesmo toque, sem esperar uma promessa", async () => {
    const arquivo = criarArquivoMidia(foto);
    const share = vi.fn(() => Promise.resolve());
    const canShare = vi.fn(() => true);
    vi.stubGlobal("navigator", { share, canShare });
    const promessa = executarAcaoMidia(foto, arquivo, "salvar");
    expect(share).toHaveBeenCalledWith({ files: [arquivo] });
    expect(canShare).toHaveBeenCalledWith({ files: [arquivo] });
    expect(arquivo.type).toBe("image/jpeg");
    expect(arquivo.name).toBe("revelar-2026-12-01-175100.jpg");
    expect(await promessa).toBe("salvo_menu");
  });
  it("envia vídeo MP4 com nome e texto da campanha ao compartilhar", async () => {
    const video = { ...foto, tipo: "video" as const, mimeType: "video/mp4", nomeArquivo: "revelar-2026-12-01-175100.mp4" };
    const arquivo = criarArquivoMidia(video);
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { share, canShare: () => true });
    expect(await executarAcaoMidia(video, arquivo, "compartilhar")).toBe("compartilhado");
    expect(share).toHaveBeenCalledWith({ files: [arquivo], text: FRASES.textoCompartilhar });
    expect(arquivo.type).toBe("video/mp4");
    expect(arquivo.name).toBe("revelar-2026-12-01-175100.mp4");
  });
  it("AbortError não baixa nem abre sobreposição", async () => {
    vi.stubGlobal("navigator", { canShare: () => true, share: () => Promise.reject(new DOMException("Cancelado", "AbortError")) });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), "salvar")).toBe("cancelado");
    expect(click).not.toHaveBeenCalled();
  });
  it("sem compartilhamento baixa na mesma aba, sem window.open", async () => {
    vi.stubGlobal("navigator", {});
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe(foto.nomeArquivo);
      expect(this.href).toBe(foto.url);
      expect(this.target).toBe("_self");
    });
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), "compartilhar")).toBe("baixado");
    expect(click).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });
  it("se o menu e o download falharem solicita sobreposição", async () => {
    vi.stubGlobal("navigator", { canShare: () => true, share: () => Promise.reject(new Error("Indisponível")) });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => { throw new Error("Download bloqueado"); });
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), "salvar")).toBe("sobreposicao");
    expect(document.querySelector('a[download]')).toBeNull();
  });
  it.each(["salvar", "compartilhar"] as const)("%s no WhatsApp sem share usa sobreposição, nunca download", async (acao) => {
    vi.stubGlobal("navigator", { userAgent: "iPhone AppleWebKit/605.1 WhatsApp/2", maxTouchPoints: 1 });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), acao)).toBe("sobreposicao");
    expect(click).not.toHaveBeenCalled();
  });
  it("WebView iOS com canShare false não tenta download", async () => {
    vi.stubGlobal("navigator", { userAgent: "iPhone AppleWebKit/605.1 Mobile/15", canShare: () => false, share: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), "salvar")).toBe("sobreposicao");
    expect(click).not.toHaveBeenCalled();
  });
  it("falha do share em navegador embutido também nunca baixa o blob", async () => {
    vi.stubGlobal("navigator", { userAgent: "Instagram iPhone", canShare: () => true, share: () => Promise.reject(new Error("Falhou")) });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    expect(await executarAcaoMidia(foto, criarArquivoMidia(foto), "compartilhar")).toBe("sobreposicao");
    expect(click).not.toHaveBeenCalled();
  });
});