import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ControlesDisparo } from "@/components/filtro/ControlesDisparo";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("PointerEvent", MouseEvent);
  HTMLElement.prototype.setPointerCapture = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function preparar(suportaVideo = true) {
  const foto = vi.fn();
  const iniciar = vi.fn(() => true);
  const parar = vi.fn();
  render(<ControlesDisparo suportaVideo={suportaVideo} gravando={false} progressoVideo={0}
    capturandoFoto={false} palavraAtiva={true} onSortear={vi.fn()} onTirarFoto={foto}
    onIniciarVideo={iniciar} onPararVideo={parar} />);
  return { botao: screen.getByRole("button", { name: "Tirar foto" }), foto, iniciar, parar };
}
describe("disparo único QuickTake", () => {
  it("toque de 349ms tira foto e não inicia vídeo", () => {
    const { botao, foto, iniciar } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(349));
    fireEvent.pointerUp(botao);
    expect(foto).toHaveBeenCalledTimes(1);
    expect(iniciar).not.toHaveBeenCalled();
  });
  it("350ms inicia vídeo e soltar encerra imediatamente, mesmo antes de 400ms", () => {
    const { botao, foto, iniciar, parar } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(350));
    expect(iniciar).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(botao);
    expect(parar).toHaveBeenCalledTimes(1);
    expect(foto).not.toHaveBeenCalled();
  });
  it("pointercancel encerra o vídeo uma única vez sem tirar foto", () => {
    const { botao, foto, parar } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(600));
    fireEvent.pointerCancel(botao);
    fireEvent.lostPointerCapture(botao);
    expect(parar).toHaveBeenCalledTimes(1);
    expect(foto).not.toHaveBeenCalled();
  });
  it("sem MP4, segurar apenas tira foto ao soltar", () => {
    const { botao, foto, iniciar } = preparar(false);
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.pointerUp(botao);
    expect(foto).toHaveBeenCalledTimes(1);
    expect(iniciar).not.toHaveBeenCalled();
  });
  it("cancelar antes de 350ms não captura nada", () => {
    const { botao, foto, iniciar } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    fireEvent.pointerCancel(botao);
    act(() => vi.advanceTimersByTime(1000));
    expect(foto).not.toHaveBeenCalled();
    expect(iniciar).not.toHaveBeenCalled();
  });
});