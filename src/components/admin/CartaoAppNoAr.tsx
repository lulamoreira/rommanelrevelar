import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CartaoAppNoArProps {
  appNoAr: boolean;
  /** Only the contract owner may switch; others see a read-only state. */
  podeTrocar: boolean;
  salvando: boolean;
  onTrocar: (appNoAr: boolean) => void;
}

const OPCOES = [
  { valor: true, rotulo: "APP Ativo" },
  { valor: false, rotulo: "APP Desativado" },
] as const;

export function CartaoAppNoAr({ appNoAr, podeTrocar, salvando, onTrocar }: CartaoAppNoArProps) {
  const escolher = (valor: boolean) => {
    if (!podeTrocar || valor === appNoAr) return;
    const pergunta = valor ? "Ligar o app para o público agora?" : "Desligar o app e mostrar a página de espera?";
    if (window.confirm(pergunta)) onTrocar(valor);
  };
  return (
    <section className="admin-settings-group" aria-labelledby="app-no-ar-titulo">
      <h3 id="app-no-ar-titulo" className="admin-settings-title">App no ar</h3>
      <div className="admin-settings-card space-y-4 p-4">
        <div role="radiogroup" aria-label="App no ar" className="inline-flex rounded-full border border-border p-1">
          {OPCOES.map((o) => (
            <button key={o.rotulo} type="button" role="radio" aria-checked={appNoAr === o.valor}
              disabled={!podeTrocar || salvando} onClick={() => escolher(o.valor)}
              className={cn("min-h-11 rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed",
                appNoAr === o.valor ? (o.valor ? "bg-primary text-primary-foreground" : "bg-destructive text-destructive-foreground") : "text-muted-foreground")}>
              {o.rotulo}
            </button>
          ))}
        </div>
        <p className="admin-secondary">
          APP Desativado: quem abre o link vê a página de espera da Coleção REVELAR com o botão para a loja Rommanel. APP Ativo: o app abre normalmente.
        </p>
        {!podeTrocar && <p className="admin-secondary">Somente o responsável pelo contrato pode ligar ou desligar o app.</p>}
        <Button type="button" variant="outline" asChild>
          <a href="/?previa=1" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Ver o app (prévia)
          </a>
        </Button>
      </div>
    </section>
  );
}
