import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { slugificar } from "@/filtro/puros/importacaoLojas";
import { cn } from "@/lib/utils";

interface LojaPublica { codigo: string; nome: string; cidade: string; uf: string }

export interface SeletorLojaCadastroProps {
  /** Código já conhecido (link antigo com ?loja=); só é usado se a loja existir e estiver ativa. */
  inicial: string | null;
  valor: string | null;
  onChange: (codigo: string | null) => void;
}

/** "Em qual loja você está?" — opcional, com busca por nome ou cidade. */
export function SeletorLojaCadastro({ inicial, valor, onChange }: SeletorLojaCadastroProps) {
  const [lojas, setLojas] = useState<LojaPublica[]>([]);
  const [busca, setBusca] = useState("");
  useEffect(() => {
    let ativo = true;
    void supabase.from("lojas").select("codigo, nome, cidade, uf").eq("ativa", true).order("nome").limit(2000)
      .then(({ data }) => {
        if (!ativo || !data) return;
        setLojas(data);
        const alvo = inicial?.toLowerCase();
        if (alvo && data.some((l) => l.codigo.toLowerCase() === alvo)) onChange(alvo);
      });
    return () => { ativo = false; };
    // Só na montagem: a escolha da cliente nunca é sobrescrita depois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const filtradas = useMemo(() => {
    const termo = slugificar(busca);
    const lista = termo ? lojas.filter((l) => slugificar(`${l.nome} ${l.cidade}`).includes(termo)) : lojas;
    return lista.slice(0, 30);
  }, [busca, lojas]);
  if (lojas.length === 0) return null;
  const escolhida = lojas.find((l) => l.codigo === valor);
  return (
    <fieldset className="cadastro-label">
      <legend>Em qual loja você está? <span className="font-normal opacity-70">(opcional)</span></legend>
      <Input type="search" value={busca} placeholder={escolhida ? `${escolhida.nome} — ${escolhida.cidade}` : "Buscar por nome ou cidade"}
        aria-label="Buscar loja por nome ou cidade" onChange={(e) => setBusca(e.target.value)} />
      <div role="listbox" aria-label="Lojas" className="mt-2 max-h-40 overflow-auto rounded-xl border border-ameixa/15">
        {[{ codigo: "", nome: "Não estou em uma loja", cidade: "", uf: "" }, ...filtradas].map((l) => {
          const sel = (valor ?? "") === l.codigo;
          return (
            <button key={l.codigo || "nenhuma"} type="button" role="option" aria-selected={sel}
              onClick={() => { onChange(l.codigo || null); setBusca(""); }}
              className={cn("flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm", sel && "font-semibold")}>
              <span className="min-w-0 truncate">{l.nome}{l.cidade ? ` — ${l.cidade}/${l.uf}` : ""}</span>
              {sel && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
