import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, RotateCcw, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { obterConfiguracaoAdmin, salvarConfiguracaoAdmin } from "@/lib/admin-painel.functions";
import { CONFIG_PADRAO, type ConfiguracaoSistema } from "@/lib/config-dinamica";
import { CamposRecursos } from "./CamposRecursos";
import { EditorPalavras } from "./EditorPalavras";
import { GestaoCupons } from "./GestaoCupons";
import { CamposEfeitosIniciais } from "./CamposEfeitosIniciais";
import { CamposDadosLegais, dadosLegaisComErro } from "./CamposDadosLegais";
import { SeletorVersao } from "./SeletorVersao";
import { CartaoAppNoAr } from "./CartaoAppNoAr";
import { ZerarDadosTeste } from "./ZerarDadosTeste";
import type { VersaoFiltro } from "@/filtro/puros/versoes";

function formatarDataHora(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

export function AbaConfiguracoes() {
  const qc = useQueryClient();
  const obter = useServerFn(obterConfiguracaoAdmin);
  const salvar = useServerFn(salvarConfiguracaoAdmin);

  const query = useQuery({
    queryKey: ["admin-configuracoes"],
    queryFn: () => obter(),
    staleTime: 30_000,
  });

  const [rascunho, setRascunho] = useState<ConfiguracaoSistema>(CONFIG_PADRAO);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (query.data?.dados) {
      setRascunho(query.data.dados);
    }
  }, [query.data]);

  const modificado =
    query.data !== undefined && JSON.stringify(rascunho) !== JSON.stringify(query.data.dados);

  const handleSalvar = async () => {
    if (dadosLegaisComErro(rascunho.dados_legais)) { toast.error("Corrija os dados legais destacados antes de salvar."); return; }
    setSalvando(true);
    try {
      const atualizado = await salvar({ data: rascunho });
      qc.setQueryData(["admin-configuracoes"], atualizado);
      toast.success("Configurações salvas e versão registrada no histórico.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar as configurações.");
    } finally {
      setSalvando(false);
    }
  };

  // Troca de versão grava só a versão sobre o que já está salvo (o rascunho não é publicado junto).
  const handleVersao = async (versao: VersaoFiltro) => {
    if (!query.data?.pode_trocar_versao) return;
    setSalvando(true);
    try {
      const atualizado = await salvar({ data: { ...query.data.dados, versao } });
      qc.setQueryData(["admin-configuracoes"], atualizado);
      setRascunho((r) => ({ ...r, versao }));
      toast.success("Versão no ar atualizada.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível trocar a versão.");
    } finally {
      setSalvando(false);
    }
  };

  // Like the version, the switch saves only app_no_ar over the stored configuration.
  const handleAppNoAr = async (app_no_ar: boolean) => {
    if (!query.data?.pode_trocar_versao) return;
    setSalvando(true);
    try {
      const atualizado = await salvar({ data: { ...query.data.dados, app_no_ar } });
      qc.setQueryData(["admin-configuracoes"], atualizado);
      setRascunho((r) => ({ ...r, app_no_ar }));
      toast.success(app_no_ar ? "App ligado para o público." : "App desligado: o público vê a página de espera.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível ligar ou desligar o app.");
    } finally {
      setSalvando(false);
    }
  };

  const handleDesfazer = () => {
    if (query.data?.dados) {
      setRascunho(query.data.dados);
      toast.info("Alterações desfeitas.");
    }
  };

  const handleRestaurarPadrao = () => {
    if (!window.confirm("Restaurar todos os recursos, efeitos e palavras para o padrão inicial?")) return;
    // Company legal data is not an effect preset; keep it when restoring defaults.
    setRascunho({ ...CONFIG_PADRAO, dados_legais: rascunho.dados_legais, versao: rascunho.versao, app_no_ar: rascunho.app_no_ar });
    toast.info("Padrão restaurado no rascunho. Clique em Salvar para publicar.");
  };

  if (query.isPending) {
    return (
      <div className="py-12 flex justify-center">
        <LoaderCircle className="animate-spin" aria-label="Carregando configurações" />
      </div>
    );
  }

  if (query.error) {
    return (
      <p role="alert" className="admin-error">
        Não foi possível carregar as configurações. Tente novamente.
      </p>
    );
  }

  return (
    <div className="space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Configurações gerais</h2>
          <p className="admin-secondary">
            Última alteração por {query.data?.atualizado_por_email ?? "padrão inicial"} em{" "}
            {formatarDataHora(query.data?.atualizado_em ?? null)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={salvando || !modificado} onClick={handleDesfazer}>
            <Undo2 className="h-4 w-4" />
            Desfazer alterações
          </Button>
          <Button type="button" variant="outline" disabled={salvando} onClick={handleRestaurarPadrao}>
            <RotateCcw className="h-4 w-4" />
            Restaurar padrão
          </Button>
          <Button type="button" disabled={salvando || !modificado} onClick={() => void handleSalvar()}>
            {salvando ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar
          </Button>
        </div>
      </div>

      {query.data && (
        <CartaoAppNoAr appNoAr={query.data.dados.app_no_ar} podeTrocar={query.data.pode_trocar_versao}
          salvando={salvando} onTrocar={(v) => void handleAppNoAr(v)} />
      )}

      {query.data?.pode_trocar_versao === true && (
        <SeletorVersao atual={query.data.dados.versao} salvando={salvando} onConfirmar={handleVersao} />
      )}

      <CamposDadosLegais valor={rascunho.dados_legais} desabilitado={salvando}
        onChange={(dados_legais) => setRascunho({ ...rascunho, dados_legais })} />

      <CamposRecursos
        geral={rascunho.recursos}
        onChangeGeral={(recursos) => setRascunho({ ...rascunho, recursos })}
        versao={query.data?.dados.versao ?? "completa"}
        desabilitado={salvando}
      />
      <CamposEfeitosIniciais valor={rascunho.efeitos_iniciais} desabilitado={salvando}
        onChange={(efeitos_iniciais) => setRascunho({ ...rascunho, efeitos_iniciais })} />

      {(query.data?.dados.versao ?? "completa") === "completa" && rascunho.recursos.brinde.ativo && rascunho.recursos.brinde.tipo === "codigos_individuais" && (
        <GestaoCupons />
      )}

      <section className="admin-settings-group" aria-label="Palavras de estilo">
        <h3 className="admin-settings-title">Palavras de estilo</h3>
        <div className="admin-settings-card p-4">
          <p className="admin-secondary mb-4">
            Arraste para reordenar as palavras que aparecem na roleta da cliente.
          </p>
          <EditorPalavras
            palavras={rascunho.palavras}
            dicasPose={rascunho.dicas_pose}
            onChangeDicasPose={(dicas_pose) => setRascunho({ ...rascunho, dicas_pose })}
            onChange={(palavras) => setRascunho({ ...rascunho, palavras })}
            desabilitado={salvando}
          />
        </div>
      </section>

      {query.data?.pode_trocar_versao === true && <ZerarDadosTeste />}
    </div>
  );
}