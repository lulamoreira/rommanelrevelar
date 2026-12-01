import { APLIQUES, LUZES, MOLDURAS } from "@/config/filtro";
import { schemaEfeitosIniciais, type EfeitosIniciais } from "@/lib/efeitos-iniciais";
type AjustesEfeitos = { [K in keyof EfeitosIniciais]?: EfeitosIniciais[K] | undefined };

export interface CamposEfeitosIniciaisProps {
  valor: EfeitosIniciais;
  onChange: (valor: EfeitosIniciais) => void;
  desabilitado?: boolean;
  ajustes?: AjustesEfeitos | undefined;
  onChangeAjustes?: (ajustes: AjustesEfeitos) => void;
}

interface CampoInicial {
  chave: keyof EfeitosIniciais;
  nome: string;
  opcoes: readonly { id: string; nome: string }[];
}
const CAMPOS: readonly CampoInicial[] = [
  { chave: "moldura", nome: "Moldura", opcoes: MOLDURAS },
  { chave: "aplique", nome: "Aplique", opcoes: [{ id: "nenhum", nome: "Nenhum" }, ...APLIQUES] },
  { chave: "luz", nome: "Luz", opcoes: LUZES },
  { chave: "grao", nome: "Grão", opcoes: [{ id: "desligado", nome: "Nenhum" }, { id: "leve", nome: "Leve" }, { id: "forte", nome: "Forte" }] },
  { chave: "palavra", nome: "Palavra", opcoes: [{ id: "desligada", nome: "Sem palavra" }, { id: "sortear", nome: "Sortear" }] },
  { chave: "flash", nome: "Flash", opcoes: [{ id: "false", nome: "Desligado" }, { id: "true", nome: "Flashes" }] },
];

export function CamposEfeitosIniciais({ valor, onChange, desabilitado = false, ajustes, onChangeAjustes }: CamposEfeitosIniciaisProps) {
  return <section className="admin-settings-group" aria-label="Efeitos ao abrir a câmera">
    <h3 className="admin-settings-title">Efeitos ao abrir a câmera</h3>
    <div className="admin-settings-card divide-y">
      {CAMPOS.map(({ chave, nome, opcoes }) => {
        const herdado = onChangeAjustes && ajustes?.[chave] === undefined;
        const atual = ajustes?.[chave] ?? valor[chave];
        return <div key={chave} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <label className="admin-label flex min-w-0 flex-1 flex-col gap-2">
            <span>{nome}</span>
            <select aria-label={nome} value={String(atual)} disabled={desabilitado || Boolean(herdado)} onChange={(e) => {
              const novo = chave === "flash" ? e.target.value === "true" : e.target.value;
              const validado = schemaEfeitosIniciais.parse({ ...valor, [chave]: novo });
              if (onChangeAjustes) onChangeAjustes({ ...ajustes, [chave]: validado[chave] });
              else onChange(validado);
            }}>
              {opcoes.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.nome}</option>)}
            </select>
          </label>
          {onChangeAjustes && <label className="admin-inherit-toggle">
            <input type="checkbox" checked={Boolean(herdado)} disabled={desabilitado} onChange={(e) => {
              const copia = { ...ajustes };
              if (e.target.checked) delete copia[chave];
              else Object.assign(copia, { [chave]: valor[chave] });
              onChangeAjustes(copia);
            }} /><span>Usar geral</span>
          </label>}
        </div>;
      })}
    </div>
  </section>;
}