import { useState } from "react";
import { LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  UFS_BRASIL,
  schemaLojaInput,
  type AjustesLoja,
  type ConfiguracaoSistema,
} from "@/lib/config-dinamica";
import type { Tables } from "@/integrations/supabase/types";
import { CamposRecursos } from "./CamposRecursos";
import { EditorPalavras } from "./EditorPalavras";
import { CamposEfeitosIniciais } from "./CamposEfeitosIniciais";
import { QrLink } from "./QrLink";
import { gerarCodigoLoja } from "@/filtro/puros/importacaoLojas";
import { urlLoja } from "@/lib/config-dinamica";

export interface ModalLojaProps {
  lojaInicial: Tables<"lojas"> | null;
  configGeral: ConfiguracaoSistema;
  /** Códigos já usados, para gerar um código novo único. */
  codigosExistentes?: readonly string[];
  salvando: boolean;
  onFechar: () => void;
  onSalvar: (payload: {
    id?: string;
    loja: {
      codigo: string;
      nome: string;
      cidade: string;
      uf: string;
      ativa: boolean;
      ajustes: AjustesLoja;
    };
  }) => Promise<void>;
}

export function ModalLoja({
  lojaInicial,
  configGeral,
  codigosExistentes = [],
  salvando,
  onFechar,
  onSalvar,
}: ModalLojaProps) {
  const [nome, setNome] = useState(lojaInicial?.nome ?? "");
  const [cidade, setCidade] = useState(lojaInicial?.cidade ?? "");
  const [uf, setUf] = useState(lojaInicial?.uf ?? "SP");
  const [ativa, setAtiva] = useState(lojaInicial?.ativa ?? true);
  const [ajustes, setAjustes] = useState<AjustesLoja>(
    (lojaInicial?.ajustes as AjustesLoja | undefined) ?? {},
  );
  const [erro, setErro] = useState("");
  // Código gerado de nome+cidade em lojas novas; lojas existentes mantêm o código (links antigos).
  const codigo = lojaInicial?.codigo ?? gerarCodigoLoja(nome, cidade, new Set(codigosExistentes));

  const usaPalavrasGerais = ajustes.palavras === undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    const parsed = schemaLojaInput.safeParse({ codigo, nome, cidade, uf, ativa, ajustes });
    if (!parsed.success) {
      setErro(parsed.error.issues[0]?.message ?? "Confira os dados da loja.");
      return;
    }
    try {
      await onSalvar({
        ...(lojaInicial ? { id: lojaInicial.id } : {}),
        loja: parsed.data,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível salvar a loja.";
      setErro(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label={lojaInicial ? "Editar loja" : "Nova loja"}>
      <div className="admin-modal-panel">
        <div className="admin-modal-header">
          <h3 className="text-lg font-semibold">{lojaInicial ? "Editar loja" : "Nova loja"}</h3>
          <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={onFechar}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="admin-modal-body space-y-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="admin-label">
              Nome da loja
              <Input
                value={nome}
                placeholder="Ex.: Rommanel Morumbi"
                maxLength={100}
                disabled={salvando}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
            <label className="admin-label">
              Cidade
              <Input
                value={cidade}
                placeholder="Ex.: São Paulo"
                maxLength={80}
                disabled={salvando}
                onChange={(e) => setCidade(e.target.value)}
              />
            </label>
            <label className="admin-label">
              UF
              <select value={uf} disabled={salvando} onChange={(e) => setUf(e.target.value)}>
                {UFS_BRASIL.map((sigla) => (
                  <option key={sigla} value={sigla}>
                    {sigla}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} />
            Loja ativa (aparece para a cliente escolher no cadastro)
          </label>

          <details className="border-t pt-4">
            <summary className="cursor-pointer text-base font-semibold">Avançado (opcional)</summary>
            <div className="mt-4 space-y-6">
            <div>
              <h4 className="text-base font-semibold mb-1">Link e QR code desta loja</h4>
              <p className="admin-secondary mb-3">Opcional. Código: <code>{codigo || "—"}</code></p>
              {codigo && <QrLink url={urlLoja(codigo)} nomeArquivo={`qr-revelar-${codigo}`} titulo={`QR code da loja ${nome}`} />}
            </div>
          <div>
            <h4 className="text-base font-semibold mb-1">Ajustes específicos desta loja</h4>
            <p className="admin-secondary mb-4">
              Deixe “Usar geral” marcado para herdar automaticamente as configurações globais.
            </p>
            <CamposRecursos
              geral={configGeral.recursos}
              ajustes={ajustes.recursos}
              desabilitado={salvando}
              onChangeAjustes={(recursos) => setAjustes({ ...ajustes, recursos })}
              versao={configGeral.versao}
            />
          </div>

          <section className="admin-settings-group" aria-label="Palavras da loja">
            <CamposEfeitosIniciais valor={configGeral.efeitos_iniciais} ajustes={ajustes.efeitos_iniciais}
              desabilitado={salvando} onChange={() => {}}
              onChangeAjustes={(efeitos_iniciais) => setAjustes({ ...ajustes, efeitos_iniciais })} />
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="admin-settings-title !mb-0">Palavras de estilo da loja</h4>
              <label className="admin-inherit-toggle">
                <input
                  type="checkbox"
                  checked={usaPalavrasGerais}
                  onChange={(e) => {
                    if (e.target.checked) {
                      const copia = { ...ajustes };
                      delete copia.palavras;
                      setAjustes(copia);
                    } else {
                      setAjustes({ ...ajustes, palavras: [...configGeral.palavras] });
                    }
                  }}
                />
                <span>Usar geral</span>
              </label>
            </div>
            {!usaPalavrasGerais && (
              <div className="admin-settings-card p-4">
                <EditorPalavras
                  palavras={ajustes.palavras ?? configGeral.palavras}
                  onChange={(palavras) => setAjustes({ ...ajustes, palavras })}
                  desabilitado={salvando}
                />
              </div>
            )}
          </section>
            </div>
          </details>

          {erro && (
            <p role="alert" className="admin-error">
              {erro}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" disabled={salvando} onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Salvar loja
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}