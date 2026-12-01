import { z } from "zod";
import { ehIOS, ehNavegadorDeApp } from "@/filtro/puros/ambiente";

export const ETAPAS_ERRO = ["abertura", "camera", "modelo_rosto", "captura", "video", "boomerang", "cabine", "resultado", "salvar", "compartilhar", "cadastro", "quiosque", "outro"] as const;
export type EtapaErro = typeof ETAPAS_ERRO[number];
export const schemaFiltrosErros = z.object({
  inicio: z.iso.date().or(z.literal("")).default(""),
  fim: z.iso.date().or(z.literal("")).default(""),
  etapa: z.enum(ETAPAS_ERRO).or(z.literal("")).default(""),
  plataforma: z.enum(["ios", "android", "outro", ""]).default(""),
  loja: z.string().regex(/^[A-Za-z0-9_-]{0,32}$/).default(""),
  pagina: z.number().int().min(0).max(1_000_000).default(0),
}).refine((v) => !v.inicio || !v.fim || v.inicio <= v.fim, "Confira o período informado.");
export type FiltrosErros = z.infer<typeof schemaFiltrosErros>;

/** Strip identifiers, credentials and data URLs before any diagnostic leaves the device. */
export function sanitizarErro(texto: string, limite: number): string {
  return texto
    .replace(/data:[^\s]+/gi, "[mídia]")
    .replace(/(?:https?:\/\/|blob:|file:\/\/)[^\s)]+/gi, "[origem]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[e-mail]")
    .replace(/\b(?:Bearer\s+)?eyJ[A-Za-z0-9_.-]+|\b(?:sb_secret_|sb_publishable_)[A-Za-z0-9_-]+/g, "[credencial]")
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "[identificador]")
    .replace(/(?:\+?\d[\s().-]*){8,}/g, "[número]")
    .replace(/(['"`])[^\n]*?\1/g, "[valor]")
    .replace(/\b(nome|name|email|telefone|phone|token|password)\s*[:=]\s*[^,;\n]+/gi, "$1=[privado]")
    .slice(0, limite);
}

export function descreverErro(erro: unknown): { mensagem: string; detalhe: string } {
  // Never stringify unknown objects: they may contain a registration or a photo.
  if (!erro || typeof erro !== "object" || !("message" in erro) || typeof erro.message !== "string") {
    return { mensagem: "Falha inesperada sem descrição técnica", detalhe: "Erro desconhecido" };
  }
  const nome = "name" in erro && typeof erro.name === "string" ? erro.name : "Error";
  const stack = "stack" in erro && typeof erro.stack === "string" ? erro.stack.split("\n").slice(1, 4).join("\n") : "";
  return { mensagem: sanitizarErro(erro.message, 500) || "Falha inesperada", detalhe: sanitizarErro(`${nome}\n${stack}`.trim(), 1000) };
}

export function resumirNavegador(ua: string, maxTouchPoints = 0): string {
  const ios = ehIOS(ua, maxTouchPoints);
  if (/WhatsApp/i.test(ua)) return `WhatsApp in-app ${ios ? "iOS" : /Android/i.test(ua) ? "Android" : ""}`.trim();
  if (/Instagram/i.test(ua)) return "Instagram in-app";
  if (/FBAN|FBAV/i.test(ua)) return "Facebook in-app";
  if (/Line\//i.test(ua)) return "Line in-app";
  if (/Snapchat/i.test(ua)) return "Snapchat in-app";
  if (/TikTok|musical_ly/i.test(ua)) return "TikTok in-app";
  if (ehNavegadorDeApp(ua, maxTouchPoints)) return ios ? "WebView iOS" : "WebView Android";
  const sistema = ios ? `iOS ${ua.match(/OS (\d+[\d_]*)/)?.[1]?.replaceAll("_", ".") ?? ""}` : /Android/i.test(ua) ? "Android" : "desktop";
  const chrome = ua.match(/(?:CriOS|Chrome)\/(\d+)/)?.[1];
  if (/EdgiOS/i.test(ua)) return `Edge ${sistema}`;
  if (/Firefox|FxiOS/i.test(ua)) return `Firefox ${sistema}`;
  if (chrome) return `Chrome ${sistema} ${chrome}`.trim();
  if (/Safari/i.test(ua)) return `Safari ${sistema}`.trim();
  return `Outro navegador ${sistema}`;
}

export class LimiteErrosVisita {
  private readonly enviados = new Set<string>();
  aceitar(chave: string): boolean {
    if (this.enviados.has(chave) || this.enviados.size >= 10) return false;
    this.enviados.add(chave);
    return true;
  }
}