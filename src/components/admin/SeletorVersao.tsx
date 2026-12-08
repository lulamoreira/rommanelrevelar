import { useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { INCLUI_VERSAO, NOMES_VERSAO, VERSOES_FILTRO, diferencasVersao, type VersaoFiltro } from "@/filtro/puros/versoes";

export interface SeletorVersaoProps {
  atual: VersaoFiltro;
  salvando: boolean;
  /** Grava somente a versão, após a confirmação. */
  onConfirmar: (versao: VersaoFiltro) => Promise<void>;
}

/** Cartões "Versão no ar" com confirmação nomeada do que liga e desliga. */
export function SeletorVersao({ atual, salvando, onConfirmar }: SeletorVersaoProps) {
  const [alvo, setAlvo] = useState<VersaoFiltro | null>(null);
  const dif = alvo ? diferencasVersao(atual, alvo) : null;
  return (
    <section className="admin-settings-group" aria-labelledby="titulo-versao-no-ar">
      <h3 id="titulo-versao-no-ar" className="admin-settings-title">Versão no ar</h3>
      <div role="radiogroup" aria-labelledby="titulo-versao-no-ar" className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {VERSOES_FILTRO.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={atual === v} disabled={salvando}
            onClick={() => { if (v !== atual) setAlvo(v); }}
            className={cn("admin-settings-card flex flex-col gap-2 p-4 text-left transition focus-visible:outline-2 focus-visible:outline-ring",
              atual === v ? "border-2 border-primary" : "hover:border-primary/50")}>
            <span className="flex items-center justify-between gap-2 text-lg font-semibold">
              {NOMES_VERSAO[v]}
              {atual === v && <Check className="h-5 w-5 text-primary" aria-label="No ar" />}
            </span>
            <ul className="admin-secondary list-disc pl-4 text-sm">
              {INCLUI_VERSAO[v].map((i) => <li key={i}>{i}</li>)}
            </ul>
          </button>
        ))}
      </div>
      <AlertDialog open={alvo !== null} onOpenChange={(aberto) => { if (!aberto) setAlvo(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Colocar no ar a versão {alvo ? NOMES_VERSAO[alvo] : ""}?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                {dif && dif.liga.length > 0 && <p><strong>Liga:</strong> {dif.liga.join(", ")}.</p>}
                {dif && dif.desliga.length > 0 && <p><strong>Desliga:</strong> {dif.desliga.join(", ")}.</p>}
                <p>Os dados e ajustes salvos não são apagados; voltar para outra versão restaura tudo.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button type="button" disabled={salvando} onClick={() => { if (alvo) void onConfirmar(alvo).then(() => setAlvo(null)); }}>
                {salvando && <LoaderCircle className="h-4 w-4 animate-spin" />}Confirmar
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
