import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNavegacaoFiltro } from "@/components/filtro/useNavegacaoFiltro";
import { useRetencaoCamera } from "@/components/filtro/useRetencaoCamera";
import { lerEntradaFiltro, type TelaFiltro } from "@/filtro/puros/navegacao";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("histórico das telas do filtro", () => {
  it("abertura → câmera → resultado → voltar → câmera → voltar → abertura", async () => {
    const { result } = renderHook(() => useNavegacaoFiltro("abertura"));
    act(() => result.current.navegar("camera"));
    act(() => result.current.navegar("resultado"));
    expect(lerEntradaFiltro(history.state)).toEqual({ tela: "resultado", passo: 2 });
    act(() => result.current.voltar());
    await waitFor(() => expect(result.current.tela).toBe("camera"));
    act(() => result.current.voltar());
    await waitFor(() => expect(result.current.tela).toBe("abertura"));
  });

  it("Tirar outra não acrescenta uma entrada a cada foto", async () => {
    const { result } = renderHook(() => useNavegacaoFiltro("abertura"));
    act(() => result.current.navegar("camera"));
    act(() => result.current.navegar("resultado"));
    const tamanho = history.length;
    act(() => result.current.voltar());
    await waitFor(() => expect(result.current.tela).toBe("camera"));
    act(() => result.current.navegar("resultado"));
    expect(history.length).toBe(tamanho);
  });

  it("voltar no cadastro fecha apenas a folha e mantém o resultado", async () => {
    const { result } = renderHook(() => useNavegacaoFiltro("abertura"));
    act(() => result.current.navegar("camera"));
    act(() => result.current.navegar("resultado"));
    act(() => result.current.navegar("cadastro"));
    act(() => result.current.voltar());
    await waitFor(() => expect(result.current.tela).toBe("resultado"));
  });

  it("Início retorna direto à abertura e erros substituem a câmera", async () => {
    const { result } = renderHook(() => useNavegacaoFiltro("abertura"));
    act(() => result.current.navegar("camera"));
    act(() => result.current.navegar("erro", true));
    expect(lerEntradaFiltro(history.state)).toEqual({ tela: "erro", passo: 1 });
    act(() => result.current.inicio());
    await waitFor(() => expect(result.current.tela).toBe("abertura"));
  });

  it("recarregar descarta a tela anterior e preserva o estado do roteador", () => {
    history.replaceState({ key: "router", revelar: { tela: "resultado", passo: 2 } }, "");
    const { result } = renderHook(() => useNavegacaoFiltro("abertura"));
    expect(result.current.tela).toBe("abertura");
    expect(history.state.key).toBe("router");
    expect(lerEntradaFiltro(history.state)?.passo).toBe(0);
  });
});

describe("retenção da câmera na abertura", () => {
  it("mantém a câmera até 59.999 ms e desliga exatamente em 60 s", () => {
    vi.useFakeTimers();
    const desligar = vi.fn();
    renderHook(() => useRetencaoCamera("abertura", desligar));
    act(() => vi.advanceTimersByTime(59_999));
    expect(desligar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(desligar).toHaveBeenCalledTimes(1);
  });

  it("voltar à câmera antes de 60 s cancela o desligamento", () => {
    vi.useFakeTimers();
    const desligar = vi.fn();
    const { rerender } = renderHook(({ tela }: { tela: TelaFiltro }) => useRetencaoCamera(tela, desligar),
      { initialProps: { tela: "abertura" as TelaFiltro } });
    act(() => vi.advanceTimersByTime(59_000));
    rerender({ tela: "camera" });
    act(() => vi.advanceTimersByTime(60_000));
    expect(desligar).not.toHaveBeenCalled();
  });
});