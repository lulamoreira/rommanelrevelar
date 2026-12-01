import { describe, expect, it } from "vitest";
import { MOLDURAS, PALAVRAS_ESTILO } from "@/config/filtro";
import {
  ehNavegadorDeApp,
  escolherMimeVideo,
  extrairCodigoLoja,
  gerarNomeArquivo,
} from "@/filtro/puros/ambiente";
import {
  calcularRecorteCover,
  converterRostoParaEspelhado,
} from "@/filtro/puros/cover";
import { calcularQuadroRoleta, iniciarRoleta } from "@/filtro/puros/roleta";
import {
  calcularDestinoPalavra,
  SuavizadorDestinoPalavra,
} from "@/filtro/puros/posicaoPalavra";
import {
  obterDetectorRostoCompartilhado,
} from "@/filtro/rosto/detectorRosto";

describe("calcularRecorteCover (9:16)", () => {
  it("corta as laterais igualmente quando o vídeo é 16:9 (1280x720) para canvas 9:16", () => {
    const recorte = calcularRecorteCover(1280, 720, 720, 1280);
    expect(recorte.sy).toBe(0);
    expect(recorte.sh).toBe(720);
    expect(recorte.sw).toBeCloseTo(405, 5);
    expect(recorte.sx).toBeCloseTo((1280 - 405) / 2, 5);
  });

  it("corta topo e base quando o vídeo é mais alto que 9:16", () => {
    const recorte = calcularRecorteCover(720, 1600, 720, 1280);
    expect(recorte.sx).toBe(0);
    expect(recorte.sw).toBe(720);
    expect(recorte.sh).toBeCloseTo(1280, 5);
    expect(recorte.sy).toBeCloseTo(160, 5);
  });
});

describe("converterRostoParaEspelhado", () => {
  it("mantém o centro horizontal no centro do canvas após espelhar", () => {
    const pos = converterRostoParaEspelhado(
      { x: 0.5, y: 0.25, largura: 0.2 },
      1280,
      720,
      1080,
      1920,
    );
    expect(pos.x).toBeCloseTo(540, 3);
    expect(pos.y).toBeCloseTo(480, 3);
    expect(pos.larguraPx).toBeGreaterThan(0);
  });

  it("inverte horizontalmente um rosto deslocado para a esquerda do vídeo", () => {
    // Em 1280x720 recortado para 9:16 (sw=405, sx=437.5), x=0.45 está à esquerda do centro
    const pos = converterRostoParaEspelhado(
      { x: 0.45, y: 0.3, largura: 0.18 },
      1280,
      720,
      720,
      1280,
    );
    expect(pos.x).toBeGreaterThan(360);
  });
});

describe("roleta de palavras", () => {
  it("termina exatamente na palavra sorteada ao completar a duração", () => {
    const roleta = iniciarRoleta(PALAVRAS_ESTILO, 1000, 2500, "ÚNICA", () => 0.35);
    const durante = calcularQuadroRoleta(roleta, PALAVRAS_ESTILO, 1500);
    expect(durante.parada).toBe(false);

    const fim = calcularQuadroRoleta(roleta, PALAVRAS_ESTILO, 3500);
    expect(fim.parada).toBe(true);
    expect(fim.palavraAtual).toBe(roleta.palavraAlvo);
    expect(PALAVRAS_ESTILO).toContain(fim.palavraAtual);
  });
});

describe("escolherMimeVideo", () => {
  it("prioriza video/mp4;codecs=avc1 quando suportado e habilita MP4", () => {
    const res = escolherMimeVideo((m) => m === "video/mp4;codecs=avc1" || m === "video/webm");
    expect(res).toEqual({
      mime: "video/mp4;codecs=avc1",
      extensao: "mp4",
      suportaMp4: true,
    });
  });

  it("retorna webm com suportaMp4=false quando o aparelho só suporta WebM (regra Android)", () => {
    const res = escolherMimeVideo((m) => m === "video/webm;codecs=vp9" || m === "video/webm");
    expect(res).toEqual({
      mime: "video/webm;codecs=vp9",
      extensao: "webm",
      suportaMp4: false,
    });
  });

  it("retorna null quando nenhum formato é suportado", () => {
    expect(escolherMimeVideo(() => false)).toEqual({
      mime: null,
      extensao: null,
      suportaMp4: false,
    });
  });
});

describe("ehNavegadorDeApp", () => {
  it("detecta Instagram, Facebook (FBAN/FBAV), Line e WebView Android", () => {
    expect(ehNavegadorDeApp("Mozilla/5.0 (iPhone) Mobile Instagram 310.0")).toBe(true);
    expect(ehNavegadorDeApp("Mozilla/5.0 [FBAN/FBIOS;FBAV/440.0]")).toBe(true);
    expect(ehNavegadorDeApp("Mozilla/5.0 Line/14.2.0")).toBe(true);
    expect(ehNavegadorDeApp("Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) Chrome/124")).toBe(true);
  });

  it("não marca Safari iOS ou Chrome Android normais como navegador de app", () => {
    expect(
      ehNavegadorDeApp(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
    expect(
      ehNavegadorDeApp(
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe(false);
  });
});

describe("extrairCodigoLoja", () => {
  it("aceita letras, números, hífen e underline até 32 caracteres", () => {
    expect(extrairCodigoLoja("?loja=SP_Shopping-01")).toBe("SP_Shopping-01");
    expect(extrairCodigoLoja("?utm=qr&loja=LJ0042")).toBe("LJ0042");
  });

  it("rejeita códigos inválidos ou maiores que 32 caracteres", () => {
    expect(extrairCodigoLoja("?loja=loja com espaco")).toBeNull();
    expect(extrairCodigoLoja("?loja=<script>")).toBeNull();
    expect(extrairCodigoLoja(`?loja=${"A".repeat(33)}`)).toBeNull();
    expect(extrairCodigoLoja("")).toBeNull();
  });
});

describe("gerarNomeArquivo", () => {
  it("formata como revelar-AAAA-MM-DD-HHMMSS.ext", () => {
    const data = new Date(2026, 11, 1, 9, 5, 42); // 01/12/2026 09:05:42
    expect(gerarNomeArquivo(data, "jpg")).toBe("revelar-2026-12-01-090542.jpg");
    expect(gerarNomeArquivo(data, "mp4")).toBe("revelar-2026-12-01-090542.mp4");
    expect(gerarNomeArquivo(data, "webm")).toBe("revelar-2026-12-01-090542.webm");
  });
});

describe("área segura da palavra", () => {
  it("define uma área normalizada válida para cada uma das 5 molduras", () => {
    expect(MOLDURAS).toHaveLength(5);
    for (const moldura of MOLDURAS) {
      const area = moldura.areaSeguraPalavra;
      expect(area.x).toBeGreaterThanOrEqual(0);
      expect(area.y).toBeGreaterThanOrEqual(0);
      expect(area.x + area.largura).toBeLessThanOrEqual(1);
      expect(area.y + area.altura).toBeLessThanOrEqual(1);
    }
  });

  it("reduz a palavra a 70% quando só assim ela cabe acima da cabeça", () => {
    const destino = calcularDestinoPalavra(
      "ÚNICA",
      { x: 360, y: 371.2, queixoY: 650, larguraPx: 400 },
      720,
      1280,
      { x: 0.05, y: 0.2, largura: 0.9, altura: 0.6 },
    );
    expect(destino.posicao).toBe("acima");
    expect(destino.escala).toBe(0.7);
  });

  it("move a palavra para abaixo do queixo quando nem a 70% ela cabe acima", () => {
    const polaroid = MOLDURAS.find((m) => m.id === "polaroid");
    expect(polaroid).toBeDefined();
    if (!polaroid) return;
    const destino = calcularDestinoPalavra(
      "ÚNICA",
      { x: 360, y: 204.8, queixoY: 537.6, larguraPx: 400 },
      720,
      1280,
      polaroid.areaSeguraPalavra,
    );
    expect(destino.posicao).toBe("abaixo");
    expect(destino.escala).toBe(0.7);
    expect(destino.yNorm * 1280).toBeGreaterThan(537.6);
  });

  it("suaviza a transição de posição em vez de saltar diretamente ao novo destino", () => {
    const suavizador = new SuavizadorDestinoPalavra();
    suavizador.suavizar({ xNorm: 0.5, yNorm: 0.2, escala: 1, posicao: "acima" }, 0);
    const transicao = suavizador.suavizar(
      { xNorm: 0.5, yNorm: 0.7, escala: 0.7, posicao: "abaixo" },
      16.7,
    );
    expect(transicao.yNorm).toBeGreaterThan(0.2);
    expect(transicao.yNorm).toBeLessThan(0.7);
    expect(transicao.escala).toBeGreaterThan(0.7);
    expect(transicao.escala).toBeLessThan(1);
  });
});

describe("detector de rosto compartilhado", () => {
  it("retorna a mesma instância até o pagehide e só então permite outra", () => {
    const primeiro = obterDetectorRostoCompartilhado();
    expect(obterDetectorRostoCompartilhado()).toBe(primeiro);
    window.dispatchEvent(new Event("pagehide"));
    expect(obterDetectorRostoCompartilhado()).not.toBe(primeiro);
    window.dispatchEvent(new Event("pagehide"));
  });
});