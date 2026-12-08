import { CameraOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ErroCameraTipo } from "@/filtro/camera/gerenciadorCamera";
import { BotaoRetorno } from "./BotaoRetorno";
import {
  BlocoColecaoRevelar,
  LogoRommanelRodape,
  TiraFilmeDecorativa,
} from "./ElementosVisuais";

export interface TelaErroCameraProps {
  tipo: ErroCameraTipo;
  orientarPermissao?: boolean;
  onTentarDeNovo: () => void;
  onInicio: () => void;
}

export function TelaErroCamera({ tipo, orientarPermissao = false, onTentarDeNovo, onInicio }: TelaErroCameraProps) {
  const permissaoNegada = tipo === "permissao_negada" || orientarPermissao;

  return (
    <main className="bg-campanha safe-pt safe-pb relative flex min-h-app w-full flex-col items-center justify-between overflow-hidden px-10 text-center text-papel">
      <TiraFilmeDecorativa />
      <header className="screen-return-bar"><BotaoRetorno onClick={onInicio} /></header>

      <div className="relative z-10 mt-6">
        <BlocoColecaoRevelar />
      </div>

      <section className="relative z-10 my-auto flex max-w-xs flex-col items-center gap-4 rounded-3xl bg-papel/92 p-6 text-ameixa-escura shadow-xl backdrop-blur-md">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ameixa text-papel">
          <CameraOff className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-bold">
          {permissaoNegada ? "Precisamos da sua câmera" : "Câmera indisponível"}
        </h1>

        {permissaoNegada ? (
          <div className="space-y-2 text-left text-sm leading-relaxed text-ameixa-escura/90">
            <p>
              <strong>Safari:</strong> Toque em aA › Ajustes do Site › Câmera › Permitir
            </p>
            <p>
              <strong>Chrome no iPhone:</strong> Toque no ícone de câmera ao lado do endereço › Permitir sempre
            </p>
            <p>
              <strong>Android (Chrome):</strong> toque no ícone de ajustes/cadeado na barra de
              endereço → <strong>Permissões</strong> → ative a <strong>Câmera</strong>.
            </p>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-ameixa-escura/90">
            Não encontramos uma câmera frontal ativa neste aparelho ou outro aplicativo está usando a
            câmera agora.
          </p>
        )}

        <Button
          type="button"
          onClick={onTentarDeNovo}
          className="btn-primario-campanha mt-1 inline-flex w-full items-center justify-center gap-2 px-5 text-sm"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Tentar de novo</span>
        </Button>
      </section>

      <footer className="relative z-10 pb-2">
        <LogoRommanelRodape />
      </footer>
    </main>
  );
}