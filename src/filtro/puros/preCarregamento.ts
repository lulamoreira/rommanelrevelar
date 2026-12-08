/** Minimal shape of navigator.connection (Network Information API, not in every browser). */
export interface ConexaoLike {
  saveData?: boolean;
  effectiveType?: string;
}

/** Background face-model preload is skipped on data-saver and 2g connections. */
export function podePreCarregarModelo(conexao: ConexaoLike | undefined | null): boolean {
  if (!conexao) return true;
  if (conexao.saveData === true) return false;
  return conexao.effectiveType !== "2g" && conexao.effectiveType !== "slow-2g";
}

/** Schedules work for idle time, falling back to a 1.5 s timeout; returns a canceller. */
export function agendarOcioso(tarefa: () => void, alvo: typeof globalThis = globalThis): () => void {
  const ric = (alvo as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof ric === "function") {
    const id = ric.call(alvo, tarefa, { timeout: 5000 });
    return () => (alvo as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
  }
  const id = setTimeout(tarefa, 1500);
  return () => clearTimeout(id);
}
