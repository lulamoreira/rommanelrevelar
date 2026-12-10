import type { IdAplique, IdMoldura } from "@/config/filtro";
import { ehIOS } from "@/filtro/puros/ambiente";

export type TipoEvento =
  | "abriu"
  | "camera_ok"
  | "camera_negada"
  | "foto"
  | "video"
  | "cabine"
  | "boomerang"
  | "compartilhou"
  | "baixou"
  | "cadastro"
  | "clicou_produto"
  | "quiosque_qr"
  | "diagnostico"
  | "navegador_app"
  | "revele_se"
  | "espera_abriu"
  | "espera_loja";

export type ModoEvento = "foto" | "cabine" | "video" | "boomerang";
export type PlataformaEvento = "ios" | "android" | "outro";

export interface EventoMetrica {
  tipo: TipoEvento;
  loja: string | null;
  moldura: IdMoldura | null;
  aplique: IdAplique | null;
  palavra: string | null;
  modo: ModoEvento | null;
  plataforma: PlataformaEvento;
}

export interface DadosEventoEntrada {
  tipo: TipoEvento;
  loja?: string | null;
  moldura?: IdMoldura | null;
  aplique?: IdAplique | null;
  palavra?: string | null;
  modo?: ModoEvento | null;
}

const INTERVALO_LOTE_MS = 10_000;
export const LIMITE_FILA = 50;

export function detectarPlataforma(userAgent: string, maxTouchPoints = 0): PlataformaEvento {
  if (ehIOS(userAgent, maxTouchPoints)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "outro";
}

let fila: EventoMetrica[] = [];
let metricasAtivas = true;
let timerLote: number | null = null;
let listenersAtivos = false;

function enviarLote(lote: EventoMetrica[], keepalive: boolean): void {
  if (lote.length === 0) return;
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return;

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: key,
      Prefer: "return=minimal",
    };
    if (!key.startsWith("sb_")) {
      headers["Authorization"] = `Bearer ${key}`;
    }
    void fetch(`${url}/rest/v1/eventos`, {
      method: "POST",
      headers,
      body: JSON.stringify(lote),
      keepalive,
    }).catch(() => {
      // Erro de envio de métrica é ignorado em silêncio
    });
  } catch {
    // Ignora erros silenciosamente
  }
}

export function descarregarEventos(keepalive = false): void {
  if (!metricasAtivas || fila.length === 0) {
    fila = [];
    return;
  }
  const lote = fila;
  fila = [];
  enviarLote(lote, keepalive);
}

export function iniciarColetorMetricas(): () => void {
  if (typeof window === "undefined" || listenersAtivos) {
    return () => {};
  }
  listenersAtivos = true;
  timerLote = window.setInterval(() => {
    descarregarEventos(false);
  }, INTERVALO_LOTE_MS);

  const onPageHide = () => descarregarEventos(true);
  const onVisibilityChange = () => {
    if (document.hidden) descarregarEventos(true);
  };

  window.addEventListener("pagehide", onPageHide);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    listenersAtivos = false;
    if (timerLote !== null) {
      window.clearInterval(timerLote);
      timerLote = null;
    }
    window.removeEventListener("pagehide", onPageHide);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    descarregarEventos(true);
  };
}

export function definirMetricasAtivas(ativo: boolean): void {
  metricasAtivas = ativo;
  if (!ativo) fila = [];
}

export function registrarEvento(dados: DadosEventoEntrada): void {
  if (!metricasAtivas) return;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const touch = typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0;
  let lojaAtual = dados.loja ?? null;
  if (lojaAtual === null && typeof sessionStorage !== "undefined") {
    try {
      lojaAtual = sessionStorage.getItem("revelar_codigo_loja");
    } catch {
      lojaAtual = null;
    }
  }

  fila.push({
    tipo: dados.tipo,
    loja: lojaAtual,
    moldura: dados.moldura ?? null,
    aplique: dados.aplique ?? null,
    palavra: dados.palavra ?? null,
    modo: dados.modo ?? null,
    plataforma: detectarPlataforma(ua, touch),
  });
  // Large queue: send early instead of waiting for the 10 s batch.
  if (fila.length > LIMITE_FILA) descarregarEventos(false);
}