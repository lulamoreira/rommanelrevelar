import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ehIOS } from "@/filtro/puros/ambiente";
import { registrarErroApp } from "@/filtro/errosApp";

export function CopiarLinkAtual() {
  const [copiado, setCopiado] = useState(false);
  const [selecionar, setSelecionar] = useState(false);
  const copiar = async () => {
    try {
      // Keep the exact current link, including the store and any kiosk file path.
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
    } catch (erro) {
      registrarErroApp("outro", erro);
      setSelecionar(true);
    }
  };
  const navegador = ehIOS(navigator.userAgent, navigator.maxTouchPoints) ? "Safari" : "Chrome";
  return <div className="flex w-full flex-col items-center gap-3">
    <Button variant="camera" className="btn-primario-campanha min-h-12 w-full" onClick={() => void copiar()}>
      {copiado ? <Check size={20} /> : <Copy size={20} />}<span>{copiado ? "Link copiado!" : "Copiar link"}</span>
    </Button>
    {copiado && <p role="status" className="text-sm">Link copiado! Cole no {navegador}</p>}
    {selecionar && <label className="w-full text-sm">Copie o link e cole no {navegador}
      <Input aria-label="Link para copiar" readOnly value={window.location.href} onFocus={(e) => e.currentTarget.select()} className="mt-2 bg-background text-foreground" />
    </label>}
  </div>;
}