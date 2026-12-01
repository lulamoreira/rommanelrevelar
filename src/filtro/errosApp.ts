import { descreverErro, LimiteErrosVisita, resumirNavegador, type EtapaErro } from "@/lib/erros-app-schema";

const limite = new LimiteErrosVisita();
let etapaAtual: EtapaErro = "abertura";
let lojaAtual: string | null = null;
export function definirContextoErros(etapa: EtapaErro, loja?: string | null): void {
  etapaAtual = etapa;
  if (loja !== undefined) lojaAtual = loja && /^[A-Za-z0-9_-]{1,32}$/.test(loja) ? loja : null;
}

/** Always on; an anonymous, bounded, fire-and-forget write, independent of metrics/auth. */
export function registrarErroApp(etapa: EtapaErro, erro: unknown): void {
  try {
    if (typeof window === "undefined") return;
    if ((etapa === "salvar" || etapa === "compartilhar") && erro && typeof erro === "object" && "name" in erro && erro.name === "AbortError") return;
    const descricao = descreverErro(erro);
    if (!limite.aceitar(`${etapa}:${descricao.mensagem}`)) return;
    const url = import.meta.env["VITE_SUPABASE_URL"];
    const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return;
    const ua = navigator.userAgent;
    const plataforma = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(ua) ? "android" : "outro";
    void fetch(`${url}/rest/v1/erros_app`, {
      method: "POST", keepalive: true,
      headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ etapa, ...descricao, plataforma, navegador: resumirNavegador(ua, navigator.maxTouchPoints),
        modelo_tela: `${window.innerWidth} x ${window.innerHeight} x ${window.devicePixelRatio || 1}`,
        loja: lojaAtual, versao_app: import.meta.env["VITE_APP_BUILD_DATE"] ?? "2026-12-01" }),
    }).catch(() => undefined);
  } catch { /* Diagnostics must never become an app failure or recursive report. */ }
}

export function iniciarRegistroGlobalErros(): () => void {
  const erro = (e: ErrorEvent) => registrarErroApp(etapaAtual, e.error ?? new Error("Falha global no navegador"));
  const rejeicao = (e: PromiseRejectionEvent) => registrarErroApp(etapaAtual, e.reason);
  window.addEventListener("error", erro);
  window.addEventListener("unhandledrejection", rejeicao);
  return () => { window.removeEventListener("error", erro); window.removeEventListener("unhandledrejection", rejeicao); };
}