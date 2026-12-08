import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { urlOficial } from "@/lib/config-dinamica";
import { CheckCircle2, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FolhaPolitica } from "@/components/privacidade/FolhaPolitica";
import { DADOS_LEGAIS_PADRAO, type DadosLegais } from "@/lib/dados-legais";
import type { IdAplique, IdMoldura } from "@/config/filtro";
import { supabase } from "@/integrations/supabase/client";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { registrarEvento } from "@/filtro/metricas";
import { registrarErroApp } from "@/filtro/errosApp";
import {
  montarCaminhoQuiosque,
  TAMANHO_MAX_QUIOSQUE_BYTES,
} from "@/filtro/puros/recursosLoja";

export interface ModalQuiosqueQrProps {
  aberto: boolean;
  midia: MidiaCapturada;
  validadeHoras: number;
  loja: string | null;
  moldura: IdMoldura;
  aplique: IdAplique;
  palavra: string | null;
  modo: "foto" | "cabine" | "video" | "boomerang";
  onFechar: () => void;
  onPronto: () => void;
  dadosLegais?: DadosLegais;
}

export default function ModalQuiosqueQr({
  aberto,
  midia,
  validadeHoras,
  loja,
  moldura,
  aplique,
  palavra,
  modo,
  onFechar,
  onPronto,
  dadosLegais = DADOS_LEGAIS_PADRAO,
}: ModalQuiosqueQrProps) {
  const [politicaAberta, setPoliticaAberta] = useState(false);
  const [status, setStatus] = useState<"enviando" | "pronto" | "erro">("enviando");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [erroMsg, setErroMsg] = useState<string>("");

  useEffect(() => {
    if (!aberto) return;
    let ativo = true;
    setStatus("enviando");
    setErroMsg("");
    setQrDataUrl("");

    void (async () => {
      try {
        if (midia.blob.size > TAMANHO_MAX_QUIOSQUE_BYTES) {
          throw new Error("O arquivo ultrapassa o limite de 15 MB para envio no quiosque.");
        }
        const ext = midia.tipo === "foto" ? "jpg" : "mp4";
        const contentType = midia.tipo === "foto" ? "image/jpeg" : "video/mp4";
        const uuid =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : "00000000-0000-4000-8000-000000000000";
        const { expiraEpoch, arquivo, caminho } = montarCaminhoQuiosque(
          validadeHoras,
          ext,
          Date.now(),
          uuid,
        );

        const { error } = await supabase.storage
          .from("quiosque")
          .upload(caminho, midia.blob, { contentType, upsert: false });
        if (error) throw new Error("Não foi possível gerar o QR Code agora. Tente novamente.");

        const linkPublico = urlOficial(`/f/${expiraEpoch}/${arquivo}`);
        const dataUrl = await QRCode.toDataURL(linkPublico, {
          width: 320,
          margin: 2,
          color: { dark: "#4E304D", light: "#FFFFFF" },
        });

        if (!ativo) return;
        setQrDataUrl(dataUrl);
        setStatus("pronto");
        registrarEvento({
          tipo: "quiosque_qr",
          loja,
          moldura,
          aplique,
          palavra,
          modo,
        });
      } catch (e) {
        registrarErroApp("quiosque", e);
        if (!ativo) return;
        setErroMsg(e instanceof Error ? e.message : "Erro ao enviar para o QR Code.");
        setStatus("erro");
      }
    })();

    return () => {
      ativo = false;
    };
  }, [aberto, midia, validadeHoras, loja, moldura, aplique, palavra, modo]);

  if (!aberto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Levar para o meu celular"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ameixa-escura/75 p-5 backdrop-blur-md"
    >
      <div className="relative flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-papel p-6 text-center text-ameixa-escura shadow-2xl">
        <button
          type="button"
          aria-label="Fechar QR Code"
          onClick={onFechar}
          className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-ameixa-escura/70 hover:bg-ameixa-escura/10"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-bold">Levar para o meu celular</h2>

        {status === "enviando" && (
          <div className="flex flex-col items-center gap-3 py-10">
            <LoaderCircle className="h-8 w-8 animate-spin text-ameixa" />
            <p className="text-sm text-ameixa-escura/75">Preparando seu QR Code…</p>
          </div>
        )}

        {status === "erro" && (
          <div className="space-y-4 py-4">
            <p role="alert" className="text-sm font-medium text-destructive">
              {erroMsg}
            </p>
            <Button type="button" variant="outline" onClick={onFechar}>
              Voltar
            </Button>
          </div>
        )}

        {status === "pronto" && (
          <>
            <p className="text-sm text-ameixa-escura/80">
              Aponte a câmera do seu celular para salvar e compartilhar sua peça.
            </p>
            <img
              src={qrDataUrl}
              alt="QR Code para abrir sua peça no celular"
              className="h-60 w-60 rounded-2xl border border-ameixa/15 bg-papel p-2 shadow-sm"
            />
            <p className="text-xs text-ameixa-escura/70">
              Link disponível só para você por {validadeHoras} h.
            </p>
            <p className="text-[11px] leading-snug text-ameixa-escura/70">
              Sua peça fica num link temporário, apagado em até {validadeHoras} h, sem nenhum dado seu.{" "}
              <button type="button" className="link-privacidade font-semibold text-ameixa" onClick={() => setPoliticaAberta(true)}>Política de Privacidade</button>
            </p>
            <Button
              type="button"
              onClick={onPronto}
              className="btn-primario-campanha inline-flex w-full items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Pronto</span>
            </Button>
          </>
        )}
      </div>
      {politicaAberta && (
        <FolhaPolitica dadosLegais={dadosLegais} validadeHoras={validadeHoras} onVoltar={() => setPoliticaAberta(false)} />
      )}
    </div>
  );
}