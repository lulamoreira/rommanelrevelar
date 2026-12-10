import { ArrowUpRight } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { LOJA_ROMMANEL, linkComUtm, registrarCliqueLoja } from "./conteudoEspera";

export function BotaoLoja({ className, ...props }: Omit<ComponentProps<"a">, "href">) {
  return (
    <a {...props} href={linkComUtm(LOJA_ROMMANEL)} onClick={registrarCliqueLoja}
      className={cn("espera-botao", className)}>
      Conheça a loja Rommanel
      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}
