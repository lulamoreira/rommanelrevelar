import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { baixarQrPng, baixarQrSvg, copiarLinkQr } from "./qrDownloads";

export interface QrLinkProps { url: string; nomeArquivo: string; titulo: string }

/** Prévia do QR com Baixar PNG (1024 px), Baixar SVG e Copiar link. */
export function QrLink({ url, nomeArquivo, titulo }: QrLinkProps) {
  const [previa, setPrevia] = useState("");
  useEffect(() => {
    let ativo = true;
    void QRCode.toDataURL(url, { width: 320, margin: 2 }).then((d) => { if (ativo) setPrevia(d); });
    return () => { ativo = false; };
  }, [url]);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      {previa && <img src={previa} alt={titulo} width={160} height={160} className="h-40 w-40 shrink-0 rounded-lg border bg-white p-2" />}
      <div className="flex w-full min-w-0 flex-col gap-2">
        <p className="admin-secondary break-all text-xs">{url}</p>
        <Button type="button" onClick={() => void baixarQrPng(url, nomeArquivo)}><Download className="h-4 w-4" />Baixar PNG (1024 px)</Button>
        <Button type="button" variant="outline" onClick={() => void baixarQrSvg(url, nomeArquivo)}><Download className="h-4 w-4" />Baixar SVG (para gráfica)</Button>
        <Button type="button" variant="outline" onClick={() => void copiarLinkQr(url)}><Copy className="h-4 w-4" />Copiar link</Button>
      </div>
    </div>
  );
}
