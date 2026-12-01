import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopiarLinkAtual } from "@/components/filtro/CopiarLinkAtual";
vi.mock("@/filtro/errosApp", () => ({ registrarErroApp: vi.fn() }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("cópia do link com a loja", () => {
  it("copia exatamente a URL atual incluindo loja e demais parâmetros", async () => {
    history.replaceState({}, "", "/?loja=loja-1&modo=quiosque");
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { userAgent: "iPhone", maxTouchPoints: 1, clipboard: { writeText } });
    render(<CopiarLinkAtual />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(window.location.href));
  });
  it("sem permissão para copiar oferece link selecionável, sem sair do app", async () => {
    vi.stubGlobal("navigator", { userAgent: "iPhone", clipboard: { writeText: () => Promise.reject(new Error("Bloqueado")) } });
    render(<CopiarLinkAtual />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar link" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Link para copiar" })).toHaveValue(window.location.href));
  });
});