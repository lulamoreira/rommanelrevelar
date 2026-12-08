import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LINK_CAMPANHA, urlLoja, urlOficial } from "@/lib/config-dinamica";

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

describe("nome APP REVELAR", () => {
  it("não exibe mais o nome antigo", () => {
    const lista = [...["src/routes", "src/components", "src/config", "src/content"].flatMap(arquivos), "public/manifest.webmanifest"];
    const comNomeAntigo = lista.filter((p) => readFileSync(p, "utf8").includes("Filtro REVELAR"));
    expect(comNomeAntigo).toEqual([]);
  });
});

describe("domínio oficial", () => {
  it("links de loja, campanha e quiosque usam rommanelrevelar.app", () => {
    expect(urlLoja("Loja-1")).toBe("https://rommanelrevelar.app/?loja=loja-1");
    expect(LINK_CAMPANHA.startsWith("https://rommanelrevelar.app")).toBe(true);
    expect(urlOficial("/f/1999999999/a.jpg")).toBe("https://rommanelrevelar.app/f/1999999999/a.jpg");
    expect(urlOficial("https://x.lovable.app/?loja=centro")).toBe("https://rommanelrevelar.app/?loja=centro");
  });
});
