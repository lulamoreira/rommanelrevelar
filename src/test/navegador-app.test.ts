import { describe, expect, it } from "vitest";
import { ehNavegadorDeApp } from "@/filtro/puros/ambiente";
import { resumirNavegador } from "@/lib/erros-app-schema";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko)";
describe("detecção pura de navegadores dentro de apps", () => {
  it.each([
    ["Safari iOS", `${IOS} Version/18.1 Mobile/15E148 Safari/604.1`, false],
    ["Chrome iOS", `${IOS} CriOS/131.0 Mobile/15E148 Safari/604.1`, false],
    ["Firefox iOS", `${IOS} FxiOS/131.0 Mobile/15E148 Safari/605.1.15`, false],
    ["Edge iOS", `${IOS} EdgiOS/131.0 Mobile/15E148 Safari/605.1.15`, false],
    ["WebView iOS", `${IOS} Mobile/15E148`, true],
    ["WhatsApp", `${IOS} Mobile/15E148 WhatsApp/2.24`, true],
    ["Instagram", `${IOS} Mobile/15E148 Instagram 300`, true],
    ["Chrome Android", `${ANDROID} Chrome/131.0 Mobile Safari/537.36`, false],
    ["WebView Android", `${ANDROID.replace("Pixel 8)", "Pixel 8; wv)")} Version/4.0 Chrome/131.0 Mobile Safari/537.36`, true],
    ["Facebook", `${IOS} Safari/604.1 FBAN/FBIOS FBAV/300`, true],
    ["Line", `${IOS} Safari/604.1 Line/14`, true],
    ["Snapchat", `${IOS} Safari/604.1 Snapchat/12`, true],
    ["TikTok", `${IOS} Safari/604.1 TikTok/30`, true],
    ["musical_ly", `${ANDROID} Safari/537.36 musical_ly`, true],
  ])("%s: in-app = %s", (_nome, ua, esperado) => {
    expect(ehNavegadorDeApp(String(ua))).toBe(esperado);
  });
  it("iPadOS Macintosh com toque e sem Safari é embutido", () => {
    const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Mobile/15E148";
    expect(ehNavegadorDeApp(ua, 5)).toBe(true);
    expect(ehNavegadorDeApp(ua, 0)).toBe(false);
    expect(ehNavegadorDeApp(`${ua} Safari/605.1.15`, 5)).toBe(false);
  });
  it("registro de erros identifica apps e WebViews claramente", () => {
    expect(resumirNavegador(`${IOS} WhatsApp/2`)).toBe("WhatsApp in-app iOS");
    expect(resumirNavegador(`${IOS} Mobile/15E148`)).toBe("WebView iOS");
    expect(resumirNavegador(`${IOS} Instagram 300`)).toBe("Instagram in-app");
    expect(resumirNavegador("Android; wv) AppleWebKit/537.36 Chrome/131.0 Safari/537.36")).toBe("WebView Android");
  });
});