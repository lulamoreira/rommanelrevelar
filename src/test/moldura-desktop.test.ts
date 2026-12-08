import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ehDesktopMoldura, rotaUsaMoldura } from "@/lib/moldura-desktop";

describe("detecção do desktop", () => {
  it("só com a consulta atendida e nenhum ponto de toque", () => {
    expect(ehDesktopMoldura(true, 0)).toBe(true);
    expect(ehDesktopMoldura(false, 0)).toBe(false);
  });
  it("iPad (tela larga, teclado/trackpad, mas com toque) continua sem moldura", () => {
    expect(ehDesktopMoldura(true, 5)).toBe(false);
  });
  it("celular nunca", () => { expect(ehDesktopMoldura(false, 5)).toBe(false); });
  it("/admin fica fora da moldura", () => {
    expect(rotaUsaMoldura("/admin")).toBe(false);
    expect(rotaUsaMoldura("/admin/x")).toBe(false);
    expect(rotaUsaMoldura("/")).toBe(true);
    expect(rotaUsaMoldura("/privacidade")).toBe(true);
    expect(rotaUsaMoldura("/administracao")).toBe(true);
  });
});

describe("manifesto", () => {
  const m = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as Record<string, unknown> & { icons: { src: string; sizes: string; purpose: string }[] };
  it("campos do app", () => {
    expect(m).toMatchObject({ name: "Filtro REVELAR", short_name: "REVELAR", start_url: "/", scope: "/", display: "standalone", orientation: "portrait", theme_color: "#AC90B5", background_color: "#140D14" });
  });
  it("ícones 192, 512 e maskable existem", () => {
    expect(m.icons.map((i) => `${i.sizes}:${i.purpose}`)).toEqual(["192x192:any", "512x512:any", "512x512:maskable"]);
    for (const i of m.icons) expect(existsSync(`public${i.src}`)).toBe(true);
    expect(existsSync("public/icones/apple-touch-icon-180.png")).toBe(true);
  });
  it("sem service worker", () => { expect(existsSync("public/sw.js")).toBe(false); });
});
