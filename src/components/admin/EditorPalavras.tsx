import { useState } from "react";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_PALAVRAS, MAX_TAMANHO_PALAVRA, MIN_PALAVRAS } from "@/lib/config-dinamica";
import { MAX_DICA_POSE } from "@/filtro/puros/dicasPose";
import { cn } from "@/lib/utils";

export interface EditorPalavrasProps {
  palavras: string[];
  onChange: (proximas: string[]) => void;
  desabilitado?: boolean;
  dicasPose?: Readonly<Record<string, string>>;
  onChangeDicasPose?: (dicas: Record<string, string>) => void;
}

export function EditorPalavras({ palavras, onChange, desabilitado, dicasPose, onChangeDicasPose }: EditorPalavrasProps) {
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState("");
  const [arrastandoIdx, setArrastandoIdx] = useState<number | null>(null);

  const adicionar = () => {
    const limpa = nova.trim().toLocaleUpperCase("pt-BR");
    if (!limpa) return;
    if (limpa.length > MAX_TAMANHO_PALAVRA) {
      setErro(`Máximo de ${MAX_TAMANHO_PALAVRA} caracteres por palavra.`);
      return;
    }
    if (palavras.length >= MAX_PALAVRAS) {
      setErro(`Limite máximo de ${MAX_PALAVRAS} palavras.`);
      return;
    }
    if (palavras.includes(limpa)) {
      setErro("Esta palavra já está na lista.");
      return;
    }
    setErro("");
    onChange([...palavras, limpa]);
    setNova("");
  };

  const remover = (idx: number) => {
    if (palavras.length <= MIN_PALAVRAS) {
      setErro(`Mantenha pelo menos ${MIN_PALAVRAS} palavras.`);
      return;
    }
    setErro("");
    onChange(palavras.filter((_, i) => i !== idx));
  };

  const mover = (de: number, para: number) => {
    if (de === para || de < 0 || para < 0 || para >= palavras.length) return;
    const copia = [...palavras];
    const [item] = copia.splice(de, 1);
    if (!item) return;
    copia.splice(para, 0, item);
    onChange(copia);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Nova palavra de estilo"
          placeholder="Ex.: RADIANTE"
          value={nova}
          maxLength={MAX_TAMANHO_PALAVRA}
          disabled={desabilitado || palavras.length >= MAX_PALAVRAS}
          onChange={(e) => {
            setNova(e.target.value.toLocaleUpperCase("pt-BR"));
            if (erro) setErro("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              adicionar();
            }
          }}
          className="max-w-xs uppercase"
        />
        <Button
          type="button"
          variant="outline"
          disabled={desabilitado || !nova.trim() || palavras.length >= MAX_PALAVRAS}
          onClick={adicionar}
        >
          <Plus className="h-4 w-4" />
          Adicionar
        </Button>
        <span className="admin-secondary">
          {palavras.length}/{MAX_PALAVRAS} palavras (mín. {MIN_PALAVRAS}, até {MAX_TAMANHO_PALAVRA} caracteres)
        </span>
      </div>

      {erro && (
        <p role="alert" className="admin-error">
          {erro}
        </p>
      )}

      <ul className={cn("admin-words-list", onChangeDicasPose && "has-pose-tips")} aria-label="Lista de palavras de estilo">
        {palavras.map((palavra, idx) => (
          <li
            key={palavra}
            draggable={!desabilitado}
            onDragStart={() => setArrastandoIdx(idx)}
            onDragOver={(e) => {
              e.preventDefault();
              if (arrastandoIdx !== null && arrastandoIdx !== idx) {
                mover(arrastandoIdx, idx);
                setArrastandoIdx(idx);
              }
            }}
            onDragEnd={() => setArrastandoIdx(null)}
            className={cn("admin-word-item", arrastandoIdx === idx && "is-dragging")}
          >
            <div className="min-w-0 flex-1 space-y-1">
            <span className="inline-flex items-center gap-2 font-semibold tracking-wide">
              <GripVertical className="h-4 w-4 opacity-50" aria-hidden="true" />
              {palavra}
            </span>
            {onChangeDicasPose && <label className="admin-label">
              Dica de pose
              <Input aria-label={`Dica de pose para ${palavra}`} value={dicasPose?.[palavra] ?? ""}
                maxLength={MAX_DICA_POSE} disabled={desabilitado} placeholder="Opcional"
                draggable={false} onDragStart={(e) => e.stopPropagation()}
                onChange={(e) => onChangeDicasPose({ ...dicasPose, [palavra]: e.target.value })} />
            </label>}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover palavra ${palavra}`}
              disabled={desabilitado || palavras.length <= MIN_PALAVRAS}
              onClick={() => remover(idx)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}