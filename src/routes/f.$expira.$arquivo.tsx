import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Clock, Download, LoaderCircle, Share2 } from "lucide-react";
import { FRASES } from "@/config/filtro";
import { supabase } from "@/integrations/supabase/client";
import { useSalvarMidia } from "@/components/filtro/useSalvarMidia";
import { AvisosSalvar } from "@/components/filtro/AvisosSalvar";
import { BotaoRetorno } from "@/components/filtro/BotaoRetorno";
import { Button } from "@/components/ui/button";
import { gerarNomeArquivo } from "@/filtro/puros/ambiente";
import type { MidiaCapturada } from "@/filtro/captura/capturaMidia";
import { registrarErroApp } from "@/filtro/errosApp";
import {
  linkQuiosqueExpirado,
  validarParametrosQuiosque,
} from "@/filtro/puros/recursosLoja";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
} from "@/components/filtro/ElementosVisuais";

export const Route = createFileRoute("/f/$expira/$arquivo")({
  head: () => ({
    meta: [
      { title: "Sua peça — Filtro REVELAR · Rommanel" },
      {
        name: "description",
        content: "Salve e compartilhe sua foto ou vídeo da Coleção REVELAR da Rommanel.",
      },
      { property: "og:title", content: "Sua peça — Filtro REVELAR · Rommanel" },
      {
        property: "og:description",
        content: "Salve e compartilhe sua foto ou vídeo da Coleção REVELAR da Rommanel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaginaArquivoQuiosque,
});

function PaginaArquivoQuiosque() {
  const { expira, arquivo } = Route.useParams();
  const [midia, setMidia] = useState<MidiaCapturada | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [indisponivel, setIndisponivel] = useState(false);
  const salvar = useSalvarMidia(midia);

  const valido = validarParametrosQuiosque(expira, arquivo);
  const expirado = !valido || linkQuiosqueExpirado(expira);
  const ehVideo = arquivo.toLowerCase().endsWith(".mp4");
  const urlPublica = valido
    ? supabase.storage.from("quiosque").getPublicUrl(`${expira}/${arquivo}`).data.publicUrl
    : "";

  useEffect(() => {
    if (expirado || !urlPublica) {
      setCarregando(false);
      return;
    }
    let ativo = true;
    let objectUrl: string | null = null;
    setCarregando(true);
    setIndisponivel(false);

    void (async () => {
      try {
        const res = await fetch(urlPublica);
        if (!res.ok) throw new Error("Arquivo indisponível");
        const blob = await res.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!ativo) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setMidia({
          tipo: ehVideo ? "video" : "foto",
          blob,
          url: objectUrl,
          mimeType: ehVideo ? "video/mp4" : "image/jpeg",
          nomeArquivo: gerarNomeArquivo(new Date(), ehVideo ? "mp4" : "jpg"),
        });
      } catch (erro) {
        registrarErroApp("quiosque", erro);
        if (ativo) setIndisponivel(true);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();

    return () => {
      ativo = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [expirado, urlPublica, ehVideo, arquivo]);

  return (
    <main className="bg-campanha safe-pt safe-pb flex min-h-app w-full flex-col items-center justify-between px-5 text-center text-papel">
      <header className="screen-return-bar justify-between">
        <BotaoRetorno destino="Câmera" className="resultado-retorno" asChild>
          <Link to="/" onClick={() => { try { sessionStorage.setItem("revelar-abrir-camera", "1"); } catch { /* Opening remains accessible. */ } }}>
            <span aria-hidden="true">‹</span><span>Câmera</span>
          </Link>
        </BotaoRetorno>
        <BotaoRetorno className="resultado-retorno" asChild><Link to="/"><span aria-hidden="true">‹</span><span>Início</span></Link></BotaoRetorno>
      </header>
      <AvisosSalvar midia={midia} dica={salvar.dica} sobreposicao={salvar.sobreposicao} fechar={salvar.fechar} />
      <div className="mt-4">
        <BlocoColecaoRevelar />
      </div>

      <section className="my-auto flex w-full max-w-xs flex-col items-center gap-4 py-6">
        {expirado ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-papel/30 bg-papel/15 p-6 backdrop-blur-md">
            <Clock className="h-8 w-8 text-papel" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Este link expirou</h1>
            <p className="text-sm text-papel/90">
              Por privacidade, as peças do quiosque ficam disponíveis por tempo limitado.
            </p>
          </div>
        ) : carregando ? (
          <div className="flex flex-col items-center gap-3 py-12">
            <LoaderCircle className="h-8 w-8 animate-spin text-papel" />
            <p className="text-sm text-papel/90">Carregando sua peça…</p>
          </div>
        ) : indisponivel || !midia ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-papel/30 bg-papel/15 p-6 backdrop-blur-md">
            <h1 className="text-xl font-bold">Este link expirou</h1>
            <p className="text-sm text-papel/90">
              Não encontramos mais esta peça. Faça uma nova foto no quiosque da loja!
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl bg-papel/20 shadow-[0_22px_50px_rgba(78,48,77,0.42)] ring-1 ring-papel/40">
              {midia.tipo === "foto" ? (
                <img
                  src={midia.url}
                  alt="Sua foto no Filtro REVELAR"
                  className="block max-h-[calc(var(--app-altura)*0.54)] w-auto object-contain"
                />
              ) : (
                <video
                  src={midia.url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controls
                  className="block max-h-[calc(var(--app-altura)*0.54)] w-auto object-contain"
                />
              )}
            </div>

            <Button variant="camera"
              type="button"
              onClick={() => salvar.executar("compartilhar")}
              disabled={salvar.ocupado}
              className="btn-primario-campanha inline-flex w-full items-center justify-center gap-2 px-6 text-base disabled:opacity-70"
            >
              <Share2 className="h-5 w-5" aria-hidden="true" />
              <span>Compartilhar</span>
            </Button>

            <Button variant="camera"
              type="button"
              onClick={() => salvar.executar("salvar")}
              disabled={salvar.ocupado}
              className="btn-contorno-campanha inline-flex w-full items-center justify-center gap-2 px-6 text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Salvar</span>
            </Button>
          </>
        )}
      </section>

      <footer className="flex flex-col items-center gap-2 pb-2">
        <LogoRommanelRodape />
        <p className="sombra-texto-campanha text-xs text-papel/90">{FRASES.rodapeResultado}</p>
        <Link to="/privacidade" className="link-privacidade inline-flex min-h-11 items-center text-xs font-semibold text-papel/95">Privacidade</Link>
      </footer>
    </main>
  );
}