import { Component, type ErrorInfo, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { ASSETS_MARCA } from "@/config/filtro";
import { Button } from "@/components/ui/button";
import { registrarErroApp } from "@/filtro/errosApp";
import type { EtapaErro } from "@/lib/erros-app-schema";

export interface LimiteErroAppProps { children: ReactNode; onRecomecar?: () => void; etapa?: EtapaErro }
export function TelaFalhaApp({ onRecomecar }: { onRecomecar: () => void }) {
  return <main className="bg-campanha safe-pt safe-pb flex min-h-app flex-col items-center justify-center gap-8 px-6 text-center text-papel">
    <img src={ASSETS_MARCA.wordmarkBranco} alt="Coleção REVELAR" className="w-56 max-w-full" />
    <h1 className="text-2xl font-semibold">Algo não saiu como esperado</h1>
    <Button variant="camera" className="btn-primario-campanha min-h-12" onClick={onRecomecar}><RotateCcw size={20} />Recomeçar</Button>
  </main>;
}
export class LimiteErroApp extends Component<LimiteErroAppProps, { falhou: boolean }> {
  override state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  override componentDidCatch(error: Error, _info: ErrorInfo) { registrarErroApp(this.props.etapa ?? "outro", error); }
  private recomecar = () => {
    if (this.props.onRecomecar) { this.props.onRecomecar(); this.setState({ falhou: false }); }
    else window.location.assign("/");
  };
  override render() { return this.state.falhou ? <TelaFalhaApp onRecomecar={this.recomecar} /> : this.props.children; }
}