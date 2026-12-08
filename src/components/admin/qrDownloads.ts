import QRCode from "qrcode";
import { toast } from "sonner";

/** Downloads de QR code reutilizados pelo cartão da campanha e pelo link avançado da loja. */
export async function baixarQrPng(url: string, nome: string): Promise<void> {
  const dataUrl = await QRCode.toDataURL(url, { width: 1024, margin: 2 });
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `${nome}.png`;
  a.click();
}

export async function baixarQrSvg(url: string, nome: string): Promise<void> {
  const svg = await QRCode.toString(url, { type: "svg", margin: 2 });
  const objeto = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = objeto;
  a.download = `${nome}.svg`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(objeto), 1000);
}

export async function copiarLinkQr(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copiado!");
  } catch {
    toast.error("Não foi possível copiar o link.");
  }
}
