import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { DESCRICOES_RECURSOS, type AjustesLoja, type RecursosConfig } from "@/lib/config-dinamica";

export interface CamposRecursosProps {
  /** Configuração geral (base para exibição e herança). */
  geral: RecursosConfig;
  /** No modo loja, informa apenas os campos sobrescritos; no modo geral, omita. */
  ajustes?: AjustesLoja["recursos"];
  onChangeGeral?: (proximo: RecursosConfig) => void;
  onChangeAjustes?: (proximo: NonNullable<AjustesLoja["recursos"]>) => void;
  desabilitado?: boolean;
}

type ChaveRecurso = keyof RecursosConfig;

interface LinhaAjusteProps {
  titulo: string;
  descricao: string;
  modoLoja: boolean;
  usaGeral: boolean;
  onAlternarGeral: (usarGeral: boolean) => void;
  controle: ReactNode;
  extras?: ReactNode;
}

function LinhaAjuste({
  titulo,
  descricao,
  modoLoja,
  usaGeral,
  onAlternarGeral,
  controle,
  extras,
}: LinhaAjusteProps) {
  return (
    <div className="admin-setting-row">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-sm">{titulo}</span>
          {modoLoja && (
            <label className="admin-inherit-toggle">
              <input
                type="checkbox"
                checked={usaGeral}
                onChange={(e) => onAlternarGeral(e.target.checked)}
              />
              <span>Usar geral</span>
            </label>
          )}
        </div>
        <p className="admin-secondary">{descricao}</p>
        {!usaGeral && extras && <div className="mt-3 flex flex-wrap gap-3">{extras}</div>}
      </div>
      <div className="shrink-0">{usaGeral ? <span className="admin-secondary">Geral</span> : controle}</div>
    </div>
  );
}

export function CamposRecursos({
  geral,
  ajustes,
  onChangeGeral,
  onChangeAjustes,
  desabilitado,
}: CamposRecursosProps) {
  const modoLoja = Boolean(onChangeAjustes);
  const recAjustes = ajustes ?? {};

  const valor = <K extends ChaveRecurso>(chave: K): RecursosConfig[K] =>
    (modoLoja && recAjustes[chave] !== undefined ? recAjustes[chave] : geral[chave]) as RecursosConfig[K];

  const usaGeral = (chave: ChaveRecurso) => modoLoja && recAjustes[chave] === undefined;

  const atualizar = <K extends ChaveRecurso>(chave: K, novoValor: RecursosConfig[K]) => {
    if (modoLoja && onChangeAjustes) {
      onChangeAjustes({ ...recAjustes, [chave]: novoValor });
    } else if (onChangeGeral) {
      onChangeGeral({ ...geral, [chave]: novoValor });
    }
  };

  const alternarGeral = <K extends ChaveRecurso>(chave: K, usar: boolean) => {
    if (!onChangeAjustes) return;
    const copia = { ...recAjustes };
    if (usar) {
      delete copia[chave];
    } else {
      copia[chave] = geral[chave] as never;
    }
    onChangeAjustes(copia);
  };

  const cabine = valor("cabine");
  const timer = valor("timer");
  const boomerang = valor("boomerang");
  const combina = valor("combina_com");
  const quiosque = valor("quiosque");
  const brinde = valor("brinde");
  const cadastro = valor("cadastro");
  const metricas = valor("metricas");
  const revelacao = valor("revelacao_animada");
  const reveleSe = valor("revele_se");

  return (
    <div className="space-y-6">
      <section className="admin-settings-group" aria-label="Experiência de câmera">
        <h3 className="admin-settings-title">Experiência de câmera</h3>
        <div className="admin-settings-card">
          <LinhaAjuste
            titulo="Revele-se"
            descricao={DESCRICOES_RECURSOS.revele_se}
            modoLoja={modoLoja}
            usaGeral={usaGeral("revele_se")}
            onAlternarGeral={(u) => alternarGeral("revele_se", u)}
            controle={<Switch aria-label="Revele-se" checked={reveleSe.ativo} disabled={desabilitado}
              onCheckedChange={(ativo) => atualizar("revele_se", { ...reveleSe, ativo })} />}
            extras={reveleSe.ativo && <>
              <label className="admin-label">Contagem Revele-se (segundos)
                <Input aria-label="Contagem Revele-se (segundos)" type="number" min={1} max={10}
                  value={reveleSe.contagem_segundos} disabled={desabilitado}
                  onChange={(e) => atualizar("revele_se", { ...reveleSe,
                    contagem_segundos: Math.max(1, Math.min(10, Number(e.target.value) || 3)) })} />
              </label>
              <label className="admin-label">Aviso de pose (segundos)
                <Input aria-label="Aviso Revele-se (segundos)" type="number" min={2} max={6} step={1}
                  value={reveleSe.aviso_segundos} disabled={desabilitado}
                  onChange={(e) => atualizar("revele_se", { ...reveleSe,
                    aviso_segundos: Math.max(2, Math.min(6, Math.round(Number(e.target.value) || 3))) })} />
                <span className="admin-secondary">Tempo para ler o aviso de pose antes da contagem</span>
              </label>
            </>}
          />
          <LinhaAjuste
            titulo="Revelação animada"
            descricao={DESCRICOES_RECURSOS.revelacao_animada}
            modoLoja={modoLoja}
            usaGeral={usaGeral("revelacao_animada")}
            onAlternarGeral={(u) => alternarGeral("revelacao_animada", u)}
            controle={
              <Switch
                aria-label="Revelação animada"
                checked={revelacao}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("revelacao_animada", v)}
              />
            }
          />
          <LinhaAjuste
            titulo="Cabine de fotos"
            descricao={DESCRICOES_RECURSOS.cabine}
            modoLoja={modoLoja}
            usaGeral={usaGeral("cabine")}
            onAlternarGeral={(u) => alternarGeral("cabine", u)}
            controle={
              <Switch
                aria-label="Cabine de fotos"
                checked={cabine.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("cabine", { ...cabine, ativo: v })}
              />
            }
            extras={
              cabine.ativo && (
                <>
                  <label className="admin-label">
                    Contagem (segundos)
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={cabine.contagem_segundos}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("cabine", {
                          ...cabine,
                          contagem_segundos: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                        })
                      }
                    />
                  </label>
                  <label className="admin-label">
                    Aviso de pose (segundos)
                    <Input
                      aria-label="Aviso Cabine (segundos)"
                      type="number"
                      min={2}
                      max={6}
                      step={1}
                      value={cabine.aviso_segundos}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("cabine", {
                          ...cabine,
                          aviso_segundos: Math.max(2, Math.min(6, Math.round(Number(e.target.value) || 3))),
                        })
                      }
                    />
                    <span className="admin-secondary">Tempo para ler o aviso de pose antes da contagem</span>
                  </label>
                </>
              )
            }
          />
          <LinhaAjuste
            titulo="Temporizador (Timer)"
            descricao={DESCRICOES_RECURSOS.timer}
            modoLoja={modoLoja}
            usaGeral={usaGeral("timer")}
            onAlternarGeral={(u) => alternarGeral("timer", u)}
            controle={
              <Switch
                aria-label="Temporizador"
                checked={timer.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("timer", { ...timer, ativo: v })}
              />
            }
            extras={
              timer.ativo && (
                <>
                  <label className="admin-label">
                    Padrão inicial
                    <select
                      value={timer.padrao_segundos}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("timer", {
                          ...timer,
                          padrao_segundos: (Number(e.target.value) as 0 | 3 | 10) || 0,
                        })
                      }
                    >
                      <option value={0}>Desligado (0s)</option>
                      <option value={3}>3 segundos</option>
                      <option value={10}>10 segundos</option>
                    </select>
                  </label>
                  <label className="admin-label">
                    Aviso de pose (segundos)
                    <Input
                      aria-label="Aviso Timer (segundos)"
                      type="number"
                      min={2}
                      max={6}
                      step={1}
                      value={timer.aviso_segundos}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("timer", {
                          ...timer,
                          aviso_segundos: Math.max(2, Math.min(6, Math.round(Number(e.target.value) || 3))),
                        })
                      }
                    />
                    <span className="admin-secondary">Tempo para ler o aviso de pose antes da contagem</span>
                  </label>
                </>
              )
            }
          />
          <LinhaAjuste
            titulo="Boomerang"
            descricao={DESCRICOES_RECURSOS.boomerang}
            modoLoja={modoLoja}
            usaGeral={usaGeral("boomerang")}
            onAlternarGeral={(u) => alternarGeral("boomerang", u)}
            controle={
              <Switch
                aria-label="Boomerang"
                checked={boomerang.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("boomerang", { ativo: v })}
              />
            }
          />
        </div>
      </section>

      <section className="admin-settings-group" aria-label="Ativação em loja">
        <h3 className="admin-settings-title">Ativação em loja</h3>
        <div className="admin-settings-card">
          <LinhaAjuste
            titulo="Combina com"
            descricao={DESCRICOES_RECURSOS.combina_com}
            modoLoja={modoLoja}
            usaGeral={usaGeral("combina_com")}
            onAlternarGeral={(u) => alternarGeral("combina_com", u)}
            controle={
              <Switch
                aria-label="Combina com"
                checked={combina.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("combina_com", { ...combina, ativo: v })}
              />
            }
            extras={
              combina.ativo && (
                <label className="admin-label">
                  Máximo de produtos
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={combina.max_produtos}
                    disabled={desabilitado}
                    onChange={(e) =>
                      atualizar("combina_com", {
                        ...combina,
                        max_produtos: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                      })
                    }
                  />
                </label>
              )
            }
          />
          <LinhaAjuste
            titulo="Modo Quiosque"
            descricao={DESCRICOES_RECURSOS.quiosque}
            modoLoja={modoLoja}
            usaGeral={usaGeral("quiosque")}
            onAlternarGeral={(u) => alternarGeral("quiosque", u)}
            controle={
              <Switch
                aria-label="Modo Quiosque"
                checked={quiosque.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("quiosque", { ...quiosque, ativo: v })}
              />
            }
            extras={
              quiosque.ativo && (
                <>
                  <label className="admin-label">
                    Descanso (segundos)
                    <Input
                      type="number"
                      min={10}
                      max={600}
                      value={quiosque.descanso_segundos}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("quiosque", {
                          ...quiosque,
                          descanso_segundos: Math.max(10, Math.min(600, Number(e.target.value) || 60)),
                        })
                      }
                    />
                  </label>
                  <label className="admin-label">
                    Validade do QR (horas)
                    <Input
                      type="number"
                      min={1}
                      max={48}
                      value={quiosque.validade_horas}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("quiosque", {
                          ...quiosque,
                          validade_horas: Math.max(1, Math.min(48, Number(e.target.value) || 24)),
                        })
                      }
                    />
                  </label>
                </>
              )
            }
          />
          <LinhaAjuste
            titulo="Brinde"
            descricao={DESCRICOES_RECURSOS.brinde}
            modoLoja={modoLoja}
            usaGeral={usaGeral("brinde")}
            onAlternarGeral={(u) => alternarGeral("brinde", u)}
            controle={
              <Switch
                aria-label="Brinde"
                checked={brinde.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("brinde", { ...brinde, ativo: v })}
              />
            }
            extras={
              brinde.ativo && (
                <div className="grid w-full gap-3 sm:grid-cols-2">
                  <label className="admin-label sm:col-span-2">
                    Título do brinde
                    <Input
                      maxLength={120}
                      value={brinde.titulo}
                      disabled={desabilitado}
                      placeholder="Ganhe 10% na sua próxima compra"
                      onChange={(e) => atualizar("brinde", { ...brinde, titulo: e.target.value })}
                    />
                  </label>
                  <label className="admin-label sm:col-span-2">
                    Descrição (opcional)
                    <Input
                      maxLength={240}
                      value={brinde.descricao}
                      disabled={desabilitado}
                      placeholder="Apresente o código no caixa ou use no site."
                      onChange={(e) => atualizar("brinde", { ...brinde, descricao: e.target.value })}
                    />
                  </label>
                  <label className="admin-label">
                    Tipo de brinde
                    <select
                      value={brinde.tipo}
                      disabled={desabilitado}
                      onChange={(e) =>
                        atualizar("brinde", {
                          ...brinde,
                          tipo: e.target.value as "sem_codigo" | "codigo_unico" | "codigos_individuais",
                        })
                      }
                    >
                      <option value="sem_codigo">Sem código</option>
                      <option value="codigo_unico">Código único</option>
                      <option value="codigos_individuais">Códigos individuais (estoque)</option>
                    </select>
                  </label>
                  {brinde.tipo === "codigo_unico" && (
                    <label className="admin-label">
                      Código único
                      <Input
                        maxLength={64}
                        value={brinde.codigo}
                        disabled={desabilitado}
                        placeholder="REVELAR10"
                        onChange={(e) => atualizar("brinde", { ...brinde, codigo: e.target.value })}
                      />
                    </label>
                  )}
                  <label className="admin-label">
                    Validade (opcional)
                    <Input
                      type="date"
                      value={brinde.validade}
                      disabled={desabilitado}
                      onChange={(e) => atualizar("brinde", { ...brinde, validade: e.target.value })}
                    />
                  </label>
                  <label className="admin-label">
                    Link do regulamento (opcional)
                    <Input
                      type="url"
                      maxLength={300}
                      value={brinde.regulamento_url}
                      disabled={desabilitado}
                      placeholder="https://www.rommanel.com.br/regulamento"
                      onChange={(e) => atualizar("brinde", { ...brinde, regulamento_url: e.target.value })}
                    />
                  </label>
                  <label className="admin-label sm:col-span-2">
                    Lojas participantes (códigos separados por vírgula; vazio = todas)
                    <Input
                      value={brinde.lojas.join(", ")}
                      disabled={desabilitado}
                      placeholder="sp-morumbi, rj-barra"
                      onChange={(e) =>
                        atualizar("brinde", {
                          ...brinde,
                          lojas: e.target.value
                            .split(",")
                            .map((s) => s.trim().toLowerCase())
                            .filter(Boolean),
                        })
                      }
                    />
                  </label>
                </div>
              )
            }
          />
        </div>
      </section>

      <section className="admin-settings-group" aria-label="Dados e relacionamento">
        <h3 className="admin-settings-title">Dados e relacionamento</h3>
        <div className="admin-settings-card">
          <LinhaAjuste
            titulo="Cadastro opcional"
            descricao={DESCRICOES_RECURSOS.cadastro}
            modoLoja={modoLoja}
            usaGeral={usaGeral("cadastro")}
            onAlternarGeral={(u) => alternarGeral("cadastro", u)}
            controle={
              <Switch
                aria-label="Cadastro opcional"
                checked={cadastro.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("cadastro", { ativo: v })}
              />
            }
          />
          <LinhaAjuste
            titulo="Métricas anônimas"
            descricao={DESCRICOES_RECURSOS.metricas}
            modoLoja={modoLoja}
            usaGeral={usaGeral("metricas")}
            onAlternarGeral={(u) => alternarGeral("metricas", u)}
            controle={
              <Switch
                aria-label="Métricas anônimas"
                checked={metricas.ativo}
                disabled={desabilitado}
                onCheckedChange={(v) => atualizar("metricas", { ativo: v })}
              />
            }
          />
        </div>
      </section>
    </div>
  );
}