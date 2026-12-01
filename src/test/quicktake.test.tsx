import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useQuickTake, type QuickTakeProps } from "@/components/filtro/useQuickTake";
import { Button } from "@/components/ui/button";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("PointerEvent", MouseEvent);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.releasePointerCapture = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function preparar(suportaVideo = true) {
  const foto = vi.fn();
  const iniciar = vi.fn(() => true);
  const parar = vi.fn();
  function Alvo(props: QuickTakeProps) {
    const { handlers } = useQuickTake(props);
    return <Button {...handlers}>Tirar foto</Button>;
  }
  render(<Alvo suportaVideo={suportaVideo} bloqueado={false} onTirarFoto={foto}
    onIniciarVideo={iniciar} onPararVideo={parar} />);
  return { botao: screen.getByRole("button", { name: "Tirar foto" }), foto, iniciar, parar };
}
describe("disparo único QuickTake", () => {
  it("mover mais de 10px cancela o segurar e não tira foto", () => {
    const { botao, foto, iniciar } = preparar();
    fireEvent.pointerDown(botao, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(document, { clientX: 111, clientY: 100 });
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(document);
    expect(foto).not.toHaveBeenCalled();
    expect(iniciar).not.toHaveBeenCalled();
  });
  it("mover exatamente 10px ainda permite o toque", () => {
    const { botao, foto } = preparar();
    fireEvent.pointerDown(botao, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(document, { clientX: 110, clientY: 100 });
    fireEvent.pointerUp(document);
    expect(foto).toHaveBeenCalledTimes(1);
  });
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
  it("captura de ponteiro falha e soltar no document ainda encerra uma vez", () => {
    HTMLElement.prototype.setPointerCapture = vi.fn(() => { throw new DOMException("Inativo", "NotFoundError"); });
    const { botao, iniciar, parar, foto } = preparar();
    expect(() => fireEvent.pointerDown(botao, { button: 0 })).not.toThrow();
    act(() => vi.advanceTimersByTime(350));
    expect(iniciar).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(document);
    expect(parar).toHaveBeenCalledTimes(1);
    expect(foto).not.toHaveBeenCalled();
  });
  it("releasePointerCapture pode falhar sem impedir o encerramento", () => {
    HTMLElement.prototype.releasePointerCapture = vi.fn(() => { throw new DOMException("Inativo", "NotFoundError"); });
    const { botao, parar } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(350));
    expect(() => fireEvent.pointerUp(botao)).not.toThrow();
    expect(HTMLElement.prototype.releasePointerCapture).toHaveBeenCalledTimes(1);
    expect(parar).toHaveBeenCalledTimes(1);
  });
  it("aba oculta encerra sem capturar foto", () => {
    const { botao, parar, foto } = preparar();
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => vi.advanceTimersByTime(350));
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(parar).toHaveBeenCalledTimes(1);
    expect(foto).not.toHaveBeenCalled();
    hidden.mockRestore();
  });
});