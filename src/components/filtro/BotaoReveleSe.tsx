import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ComponentProps } from "react";

export interface BotaoReveleSeProps extends ComponentProps<typeof Button> { emSorteio: boolean }
export function BotaoReveleSe({ emSorteio, ...props }: BotaoReveleSeProps) {
  return <Button variant="camera" className="camera-revele-se" aria-label="Revele-se: sortear efeitos e tirar a foto"
    aria-pressed={emSorteio} title={emSorteio ? "Cancelar Revele-se" : "Revele-se"} {...props}>
    <span className="camera-revele-se-circle"><Sparkles size={24} strokeWidth={1.5} aria-hidden="true" /></span>
    <span className="camera-revele-se-label">REVELE-SE</span>
  </Button>;
}