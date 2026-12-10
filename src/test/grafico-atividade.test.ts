import { describe, expect, it } from "vitest";
import { seriesAtividade } from "@/components/admin/AbaResultados";

describe("gráfico Atividade por dia", () => {
  it("sem cadastro (SC/Light) não tem a série Cadastros", () => {
    expect(seriesAtividade(false).map((l) => l.name)).toEqual(["Aberturas", "Fotos", "Vídeos"]);
  });
  it("Completa mantém Cadastros", () => {
    expect(seriesAtividade(true).map((l) => l.name)).toContain("Cadastros");
  });
});
