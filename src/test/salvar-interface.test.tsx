import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSalvarMidia } from "@/components/filtro/useSalvarMidia";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";

const foto: MidiaCapturada = { tipo: "foto", blob: new Blob(["foto"]), url: "blob:foto", mimeType: "image/jpeg", nomeArquivo: "revelar-2026-12-01-175100.jpg" };
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe("avisos e retorno do salvamento", () => {
  it("mostra a dica do iPhone durante exatamente 4 segundos", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("navigator", { userAgent: "iPhone", maxTouchPoints: 1, canShare: () => true, share: () => Promise.resolve() });
    const { result } = renderHook(() => useSalvarMidia(foto));
    await act(async () => result.current.executar("salvar"));
    expect(result.current.dica).toBe("Toque em 'Salvar Imagem'");
    act(() => vi.advanceTimersByTime(3999));
    expect(result.current.dica).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.dica).toBeNull();
  });
  it("voltar do sistema fecha a sobreposição e mantém o Resultado", async () => {
    vi.stubGlobal("navigator", {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => { throw new Error("Falhou"); });
    history.replaceState({ revelar: { tela: "resultado", passo: 2 } }, "");
    const { result } = renderHook(() => useSalvarMidia(foto));
    await act(async () => result.current.executar("salvar"));
    expect(result.current.sobreposicao).toBe(true);
    act(() => history.back());
    await waitFor(() => expect(result.current.sobreposicao).toBe(false));
    expect(history.state.revelar.tela).toBe("resultado");
  });
});