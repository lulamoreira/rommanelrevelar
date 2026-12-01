import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LimiteErroApp } from "@/components/filtro/LimiteErroApp";
vi.mock("@/filtro/errosApp", () => ({ registrarErroApp: vi.fn() }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("recuperação sem reiniciar a câmera persistente", () => {
  it("Recomeçar recupera o filho e chama o retorno sem recarregar a página", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let falha = true;
    function Tela() { if (falha) throw new Error("Falha de renderização"); return <div>abertura recuperada</div>; }
    const recomecar = vi.fn(() => { falha = false; });
    render(<LimiteErroApp onRecomecar={recomecar}><Tela /></LimiteErroApp>);
    fireEvent.click(screen.getByRole("button", { name: "Recomeçar" }));
    expect(recomecar).toHaveBeenCalledTimes(1);
    expect(screen.getByText("abertura recuperada")).toBeTruthy();
  });
});