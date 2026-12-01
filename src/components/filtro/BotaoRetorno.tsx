import { ChevronLeft } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface BotaoRetornoProps extends ButtonProps {
  destino?: "Início" | "Câmera";
}

export function BotaoRetorno({ destino = "Início", className, children, asChild = false, ...props }: BotaoRetornoProps) {
  return (
    <Button type="button" variant="camera" asChild={asChild} className={cn("camera-back", className)}
      aria-label={destino === "Início" ? "Voltar ao início" : "Voltar à câmera"} {...props}>
      {asChild ? children : <><ChevronLeft size={20} strokeWidth={1.5} aria-hidden="true" /><span>{destino}</span></>}
    </Button>
  );
}