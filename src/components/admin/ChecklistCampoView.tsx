import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Sliders,
  RefreshCw,
  AlertTriangle,
  FileText,
  Edit3,
  X,
  ClipboardCheck,
  MessageCircle,
  HardDriveDownload,
  Trash2,
} from 'lucide-react';
import { useData, type ResumoRecuperacaoChecklists } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { ChecklistCampoFormModal } from './ChecklistCampoFormModal';
import { ChecklistCampoPdfModal } from './ChecklistCampoPdfModal';
import { ChecklistModelosEditor } from './ChecklistModelosEditor';
import { ChecklistCampo } from '../../types';
import { abrirWhatsApp } from '../../lib/whatsapp';

function extrairTagCurta(identificacao?: string): string {
  if (!identificacao) return 'Ativo';
  const match = identificacao.match(/^([^(]+)/);
  return (match ? match[1] : identificacao).trim();
}

export const ChecklistCampoView: React.FC = () => {
  const {
    checklistsCampo,
    clientes,
    ativos,
    orcamentos,
    laudos,
    pendingSyncCount,
    syncConflicts,
    sincronizandoOffline,
    sincronizarChecklistsOffline,
    forcarSincronizacaoChecklists,
    publicarChecklistsNaNuvem,
    recuperarChecklistsDoAparelho,
    restaurarChecklistOculto,
    resolverConflitoChecklist,
    removerChecklistCampo,
    atualizarChecklistCampo,
  } = useData();
  const { isOnline, firebaseUser, loginWithGoogle, currentUser } = useAuth();
  const isCliente = currentUser?.role === 'cliente';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [modalFormAberto, setModalFormAberto] = useState(searchParams.get('novo') === '1');

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setChecklistParaEditar(null);
      setModalFormAberto(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [checklistParaEditar, setChecklistParaEditar] = useState<ChecklistCampo | null>(null);
  const [checklistVisualizandoPdf, setChecklistVisualizandoPdf] = useState<ChecklistCampo | null>(null);
  const [modalModelosAberto, setModalModelosAberto] = useState(false);
  const [buscaTexto, setBuscaTexto] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'rascunho' | 'finalizado'>('todos');
  const [recuperandoLocal, setRecuperandoLocal] = useState(false);
  const [sincronizandoNuvem, setSincronizandoNuvem] = useState(false);
  const [publicandoNuvem, setPublicandoNuvem] = useState(false);
  const [logandoGoogle, setLogandoGoogle] = useState(false);
  const [resultadoRecuperacao, setResultadoRecuperacao] = useState<ResumoRecuperacaoChecklists | null>(null);

  const handleSincronizarDaNuvem = async () => {
    if (!isOnline) {
      window.alert('É preciso estar online para baixar a lista de checklists da nuvem.');
      return;
    }
    const confirmar = window.confirm(
      'A lista deste aparelho será substituída pela lista que está na nuvem.\n\n' +
      'Checklists salvos apenas aqui (pendentes de envio) serão descartados. Continuar?'
    );
    if (!confirmar) return;
    setSincronizandoNuvem(true);
    try {
      const total = await forcarSincronizacaoChecklists();
      window.alert(`Lista sincronizada com a nuvem. ${total} checklist(s) encontrado(s).`);
    } catch (erro: any) {
      console.error('[Checklists] Falha ao sincronizar com a nuvem:', erro);
      if (erro?.message === 'SEM_LOGIN_FIREBASE') {
        window.alert(
          'Este aparelho está em MODO LOCAL: não há sessão do Firebase ativa.\n\n' +
          'Saia e entre novamente usando a Conta Google Master (não use "Acesso direto"). ' +
          'Sem isso a sincronização entre aparelhos fica desativada.'
        );
      } else {
        window.alert('Não foi possível baixar a lista da nuvem. Verifique o login e a conexão.');
      }
    } finally {
      setSincronizandoNuvem(false);
    }
  };

  const handlePublicarNaNuvem = async () => {
    if (!isOnline) {
      window.alert('É preciso estar online para publicar a lista na nuvem.');
      return;
    }
    const confirmar = window.confirm(
      'Esta lista será publicada como a versão OFICIAL na nuvem.\n\n' +
      'Checklists que existem apenas na nuvem serão excluídos de todos os aparelhos. Continuar?'
    );
    if (!confirmar) return;
    setPublicandoNuvem(true);
    try {
      const resumo = await publicarChecklistsNaNuvem();
      const d = resumo.diagnostico;
      const detalhes =
        `\n\nDiagnóstico deste aparelho:` +
        `\nlocalStorage: ${d.localStorage} · cópia IndexedDB: ${d.copiaIndexedDB} · ` +
        `rascunhos: ${d.rascunhos} · fila: ${d.fila} · em memória: ${d.emMemoria}` +
        `\ncandidatos: ${d.candidatos}` +
        (d.ocultos.length ? `\nOcultos por exclusão anterior: ${d.ocultos.join(', ')}` : '') +
        (d.errosEnvio.length ? `\nErros ao enviar: ${d.errosEnvio.join(' | ')}` : '');
      window.alert(
        `Lista publicada. ${resumo.enviados} checklist(s) enviado(s) e ` +
        `${resumo.removidos} obsoleto(s) removido(s) da nuvem.` + detalhes
      );
    } catch (erro: any) {
      console.error('[Checklists] Falha ao publicar na nuvem:', erro);
      window.alert(erro?.message === 'SEM_LOGIN_FIREBASE'
        ? 'Entre com a Conta Google Master para publicar na nuvem.'
        : 'Não foi possível publicar na nuvem. Verifique a conexão.');
    } finally {
      setPublicandoNuvem(false);
    }
  };

  const handleRecuperarDoAparelho = async () => {
    setRecuperandoLocal(true);
    try {
      const resumo = await recuperarChecklistsDoAparelho();
      setResultadoRecuperacao(resumo);
      await sincronizarChecklistsOffline();
    } catch (erro) {
      console.error('[Checklists] Falha na recuperação local:', erro);
      window.alert('Não foi possível ler o armazenamento deste aparelho.');
    } finally {
      setRecuperandoLocal(false);
    }
  };

  const handleRestaurarOculto = async (id: string) => {
    const confirmar = window.confirm(
      'Restaurar este checklist mesmo ele tendo sido excluído antes?\n\nEle voltará para a lista neste aparelho e será reenviado para a nuvem.'
    );
    if (!confirmar) return;
    setRecuperandoLocal(true);
    try {
      const resumo = await restaurarChecklistOculto(id);
      setResultadoRecuperacao(resumo);
      await sincronizarChecklistsOffline();
    } finally {
      setRecuperandoLocal(false);
    }
  };

  // Ordenar mais recentes primeiro e filtrar
  const checklistsFiltrados = useMemo(() => {
    const base = isCliente
      ? (currentUser?.clienteId ? checklistsCampo.filter((c) => c.clienteId === currentUser.clienteId) : [])
      : checklistsCampo;
    return [...base]
      .sort((a, b) => {
        const ta = new Date(a.dataPreenchimento || a.criadoEm || 0).getTime();
        const tb = new Date(b.dataPreenchimento || b.criadoEm || 0).getTime();
        return tb - ta;
      })
      .filter((chk) => {
        if (filtroStatus !== 'todos' && chk.status !== filtroStatus) return false;
        if (buscaTexto.trim()) {
          const termo = buscaTexto.toLowerCase();
          const cli = clientes.find((c) => c.id === chk.clienteId);
          const atv = ativos.find((a) => a.id === chk.ativoId);
          const orc = orcamentos.find((o) => o.id === chk.vinculadoAOrcamentoId);
          return (
            (chk.numero || '').toLowerCase().includes(termo) ||
            (chk.tipoLaudoNome || chk.categoriaLaudo || '').toLowerCase().includes(termo) ||
            (cli?.razaoSocial || cli?.nomeFantasia || chk.clienteNome || '').toLowerCase().includes(termo) ||
            (atv?.identificacao || chk.ativoIdentificacao || '').toLowerCase().includes(termo) ||
            (orc?.codigoProposta || '').toLowerCase().includes(termo)
          );
        }
        return true;
      });
  }, [checklistsCampo, filtroStatus, buscaTexto, clientes, ativos, orcamentos, isCliente, currentUser?.clienteId]);

  const abrirNovoChecklist = () => {
    setChecklistParaEditar(null);
    setModalFormAberto(true);
  };

  const abrirEditarChecklist = (chk: ChecklistCampo) => {
    setChecklistParaEditar(chk);
    setModalFormAberto(true);
  };

  const handleExcluirChecklist = (chk: ChecklistCampo) => {
    const tag = extrairTagCurta(chk.ativoIdentificacao) || 'este ativo';
    const possuiLaudo = Boolean(
      chk.vinculadoALaudoId || laudos.some((l) => l.checklistCampoOrigemId === chk.id)
    );
    const confirmar = window.confirm(
      `Excluir o checklist ${chk.numero || chk.id} do ativo ${tag}?\n\n` +
      'O registro será removido deste aparelho e da nuvem. Essa ação não pode ser desfeita.' +
      (possuiLaudo ? '\n\nO laudo já gerado a partir desta vistoria NÃO será excluído.' : '')
    );
    if (!confirmar) return;

    if (checklistParaEditar?.id === chk.id) setChecklistParaEditar(null);
    if (checklistVisualizandoPdf?.id === chk.id) setChecklistVisualizandoPdf(null);
    removerChecklistCampo(chk.id);
  };

  // Laudos da Central para referenciar no checklist: do mesmo cliente primeiro.
  const laudosParaVincular = (chk: ChecklistCampo) =>
    [...laudos].sort((x, y) => {
      const mx = x.clienteId === chk.clienteId ? 0 : 1;
      const my = y.clienteId === chk.clienteId ? 0 : 1;
      if (mx !== my) return mx - my;
      return String(y.dataInspecao || y.numero || '').localeCompare(String(x.dataInspecao || x.numero || ''));
    });

  return (
    <div className="space-y-4 max-w-[920px] mx-auto">
      {/* Cabeçalho estilo mobile/painel VL Engenharia */}
        <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--adm-text)] leading-tight">
            Checklists
          </h1>
          <p className="text-[13.5px] sm:text-[14.5px] text-[var(--adm-mut)] mt-0.5">
            Vistorias de campo ligadas ao orçamento e ao laudo.
          </p>
        </div>

        {!isCliente && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {/* Indicador de Sincronização B6 */}
          <button
            type="button"
            onClick={() => sincronizarChecklistsOffline()}
            disabled={sincronizandoOffline}
            title={
              isOnline
                ? pendingSyncCount > 0
                  ? 'Clique para sincronizar itens pendentes'
                  : 'Todos os checklists estão sincronizados'
                : 'Sem conexão — alterações salvas localmente no IndexedDB'
            }
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              !isOnline
                ? 'bg-[var(--adm-card)] border-amber-500/45 text-amber-500'
                : pendingSyncCount > 0
                ? 'bg-[var(--adm-card)] border-[var(--adm-blue-soft,#6ea1ff)]/50 text-[var(--adm-blue-soft,#6ea1ff)]'
                : 'bg-[var(--adm-card)] border-[var(--adm-line)] text-[var(--adm-text)]'
            }`}
          >
            {sincronizandoOffline ? (
              <RefreshCw className="w-3 h-3 animate-spin text-[var(--adm-blue-soft)]" />
            ) : (
              <span
                className={`w-2 h-2 rounded-full ${
                  !isOnline
                    ? 'bg-amber-400'
                    : pendingSyncCount > 0
                    ? 'bg-[var(--adm-blue-soft,#6ea1ff)]'
                    : 'bg-emerald-500'
                }`}
              />
            )}
            <span>
              {!isOnline
                ? pendingSyncCount > 0
                  ? `Offline · ${pendingSyncCount} pendente${pendingSyncCount > 1 ? 's' : ''}`
                  : 'Offline'
                : sincronizandoOffline
                ? 'Sincronizando...'
                : pendingSyncCount > 0
                ? `${pendingSyncCount} ite${pendingSyncCount > 1 ? 'ns' : 'm'} pendente${pendingSyncCount > 1 ? 's' : ''}`
                : 'Sincronizado'}
            </span>
          </button>

          {/* Publica a lista deste aparelho como oficial na nuvem */}
          <button
            type="button"
            onClick={handlePublicarNaNuvem}
            disabled={publicandoNuvem}
            title="Enviar esta lista para a nuvem e remover os checklists obsoletos de todos os aparelhos"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--adm-card)] border border-[var(--adm-blue-soft)] text-[var(--adm-blue-soft)] hover:text-[var(--adm-text)] transition cursor-pointer disabled:opacity-60"
          >
            {publicandoNuvem
              ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              : <HardDriveDownload className="w-3.5 h-3.5 rotate-180" />}
            <span className="hidden sm:inline">Publicar lista</span>
            <span className="sm:hidden">Publicar</span>
          </button>

          {/* Força a lista local a refletir exatamente a nuvem */}
          <button
            type="button"
            onClick={handleSincronizarDaNuvem}
            disabled={sincronizandoNuvem}
            title="Baixar a lista de checklists da nuvem e remover cópias excluídas em outro aparelho"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--adm-card)] border border-[var(--adm-line)] text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:border-[var(--adm-blue-soft)] transition cursor-pointer disabled:opacity-60"
          >
            {sincronizandoNuvem
              ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              : <RefreshCw className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Sincronizar da nuvem</span>
            <span className="sm:hidden">Sincronizar</span>
          </button>

          {/* Recuperação de checklists salvos apenas neste aparelho */}
          <button
            type="button"
            onClick={handleRecuperarDoAparelho}
            disabled={recuperandoLocal}
            title="Procurar checklists salvos neste aparelho (IndexedDB) e reenviar para a nuvem"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--adm-card)] border border-[var(--adm-line)] text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:border-[var(--adm-blue-soft)] transition cursor-pointer disabled:opacity-60"
          >
            {recuperandoLocal
              ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              : <HardDriveDownload className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Recuperar do aparelho</span>
            <span className="sm:hidden">Recuperar</span>
          </button>

          {/* Atalho Configurações de Modelos B4 */}
          <button
            type="button"
            onClick={() => setModalModelosAberto(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--adm-card)] border border-[var(--adm-line)] text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:border-[var(--adm-blue-soft)] transition cursor-pointer"
            title="Configurar modelos de checklist por tipo de serviço"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Modelos</span>
          </button>
        </div>
        )}
      </div>

      <nav aria-label="Seções de Serviços" className="flex w-full gap-2 overflow-x-auto border-b border-[var(--adm-line)]">
        {!isCliente && (
          <button
            type="button"
            onClick={() => navigate('/admin/servicos')}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-4 text-sm font-bold text-[var(--adm-mut)] transition hover:border-[var(--adm-blue,#2160db)] hover:text-[var(--adm-text)]"
          >
            Serviços
          </button>
        )}
        <button
          type="button"
          aria-current="page"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 border-[var(--adm-blue,#2160db)] px-4 text-sm font-bold uppercase text-[var(--adm-blue-soft,#6ea1ff)]"
        >
          {isCliente ? 'MEUS CHECKLISTS' : 'CHECKLIST'}
          <span className="rounded-full bg-[var(--adm-card)] px-2 py-0.5 text-xs">{checklistsFiltrados.length}</span>
        </button>
      </nav>

      {/* Sem sessão do Firebase o aparelho fica isolado: mostra apenas dados locais */}
      {!isCliente && !firebaseUser && (
        <div className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-400 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">Modo local — sincronização desativada neste aparelho</p>
            <p className="opacity-90">
              Para ver os checklists da nuvem, entre com a <strong>Conta Google Master</strong>.
              O botão &ldquo;Acesso direto&rdquo; não habilita a sincronização entre aparelhos.
            </p>
            <button
              type="button"
              disabled={logandoGoogle}
              onClick={async () => {
                setLogandoGoogle(true);
                try {
                  await loginWithGoogle();
                } catch (err) {
                  console.error('[Checklists] Falha ao entrar com Google:', err);
                  window.alert('Não foi possível entrar com Google. Verifique se pop-ups estão permitidos.');
                } finally {
                  setLogandoGoogle(false);
                }
              }}
              className="mt-2 rounded-lg border border-red-500/60 bg-red-500/20 px-3 py-1.5 font-bold text-red-700 dark:text-red-300 hover:bg-red-500/30 disabled:opacity-60"
            >
              {logandoGoogle ? 'Conectando…' : 'Entrar com Google Master'}
            </button>
          </div>
        </div>
      )}

      {/* Checklists que existem só neste aparelho (localStorage estourado / sem rede) */}
      {!isCliente && pendingSyncCount > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-600 dark:text-amber-400 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">
              {pendingSyncCount} checklist(s) salvo(s) apenas neste aparelho
            </p>
            <p className="opacity-90">
              Toque em <strong>Recuperar do aparelho</strong> para trazer o registro de volta à lista
              e reenviá-lo para a nuvem. Não feche o navegador antes de concluir.
            </p>
          </div>
        </div>
      )}

      {/* Resultado da busca no armazenamento local */}
      {!isCliente && resultadoRecuperacao && (
        <div className="rounded-xl border border-[var(--adm-blue-soft,#6ea1ff)]/40 bg-[var(--adm-card)] px-4 py-3 text-xs text-[var(--adm-text)] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-bold">Busca no armazenamento deste aparelho</p>
            <p className="text-[var(--adm-mut)]">
              {resultadoRecuperacao.recuperados > 0
                ? `${resultadoRecuperacao.recuperados} checklist(s) encontrado(s)${
                    resultadoRecuperacao.ativos.length
                      ? ` — ativos: ${resultadoRecuperacao.ativos.join(', ')}`
                      : ''
                  }.`
                : 'Nenhum checklist adicional foi encontrado neste aparelho.'}
            </p>
            <p className="text-[var(--adm-mut)]">
              Cópia local: {resultadoRecuperacao.copiaIndexedDB} · rascunhos: {resultadoRecuperacao.rascunhos} · fila de envio: {resultadoRecuperacao.fila}
            </p>

            {resultadoRecuperacao.ocultos.length > 0 && (
              <div className="mt-2 space-y-1 border-t border-[var(--adm-line)] pt-2">
                <p className="font-semibold text-amber-500">
                  Encontrado(s) no aparelho, mas oculto(s) por uma exclusão anterior:
                </p>
                {resultadoRecuperacao.ocultos.map((oculto) => (
                  <div key={oculto.id} className="flex items-center justify-between gap-2">
                    <span>{oculto.ativo} · {oculto.numero}</span>
                    <button
                      type="button"
                      onClick={() => handleRestaurarOculto(oculto.id)}
                      disabled={recuperandoLocal}
                      className="px-2.5 py-1 rounded-lg bg-[var(--adm-blue,#2160db)] text-white font-semibold cursor-pointer disabled:opacity-60"
                    >
                      Restaurar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setResultadoRecuperacao(null)}
            className="p-1 rounded-lg text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-bg)] cursor-pointer"
            title="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Botão Primário + Nova vistoria */}
      {!isCliente && (
        <button
          type="button"
          onClick={abrirNovoChecklist}
          className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-[var(--adm-blue,#2160db)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Nova vistoria</span>
        </button>
      )}

      {/* Avisos de Conflito Offline B6 */}
      {!isCliente && syncConflicts.length > 0 && (
        <div className="space-y-2.5">
          {syncConflicts.map((conf, cIdx) => (
            <div
              key={conf.id ? `${conf.id}-${cIdx}` : `conf-${cIdx}`}
              className="p-4 rounded-2xl border border-amber-500/50 bg-amber-500/10 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <strong className="text-[var(--adm-text)] block text-sm">
                    Conflito de sincronização detectado em {conf.numero}
                  </strong>
                  <span className="text-[var(--adm-mut)]">
                    Este checklist foi alterado offline no aparelho e também no servidor. Ambas as versões foram preservadas. Escolha como resolver:
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => resolverConflitoChecklist(conf.id, 'ambos')}
                  className="px-3 py-1.5 rounded-lg bg-[var(--adm-blue,#2160db)] text-white text-xs font-semibold cursor-pointer"
                >
                  Manter ambas (criar cópia)
                </button>
                <button
                  type="button"
                  onClick={() => resolverConflitoChecklist(conf.id, 'local')}
                  className="px-3 py-1.5 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-card)] text-[var(--adm-text)] text-xs font-semibold cursor-pointer"
                >
                  Usar versão deste aparelho
                </button>
                <button
                  type="button"
                  onClick={() => resolverConflitoChecklist(conf.id, 'remoto')}
                  className="px-3 py-1.5 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-card)] text-[var(--adm-mut)] text-xs font-semibold cursor-pointer"
                >
                  Usar versão da nuvem
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filtros (Todas | Em andamento | Concluídas) e Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <div className="inline-flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'todos', label: 'Todas' },
              { id: 'rascunho', label: 'Em andamento' },
              { id: 'finalizado', label: 'Concluídas' },
            ] as const
          ).map((tab) => {
            const ativo = filtroStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltroStatus(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  ativo
                    ? 'bg-[var(--adm-blue,#2160db)] text-white border-[var(--adm-blue,#2160db)]'
                    : 'bg-[var(--adm-card)] text-[var(--adm-mut)] border-[var(--adm-line)] hover:text-[var(--adm-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--adm-mut)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={buscaTexto}
            onChange={(e) => setBuscaTexto(e.target.value)}
            placeholder="Buscar TAG, cliente, número..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-[var(--adm-card)] border border-[var(--adm-line)] text-[var(--adm-text)] placeholder:text-[var(--adm-mut)] focus:outline-none focus:border-[var(--adm-blue-soft)]"
          />
        </div>
      </div>

      {/* Lista de Cartões de Vistoria (B8 + Screenshots Dark/Light) */}
      {checklistsFiltrados.length === 0 ? (
        <div className="bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl p-10 text-center space-y-3">
          <ClipboardCheck className="w-10 h-10 text-[var(--adm-mut)] mx-auto opacity-50" />
          <h3 className="text-sm font-bold text-[var(--adm-text)]">
            Nenhuma vistoria encontrada
          </h3>
          <p className="text-xs text-[var(--adm-mut)] max-w-sm mx-auto">
            {isCliente
              ? 'Quando houver checklists vinculados ao seu cadastro, eles aparecerão aqui.'
              : 'Se você já salvou uma vistoria neste aparelho, toque em Recuperar do aparelho. Caso contrário, inicie uma nova vistoria técnica ligada a um orçamento aprovado e ativo.'}
          </p>
          {!isCliente && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={abrirNovoChecklist}
                className="px-4 py-2 rounded-xl bg-[var(--adm-blue,#2160db)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova vistoria</span>
              </button>
              <button
                type="button"
                onClick={handleRecuperarDoAparelho}
                disabled={recuperandoLocal}
                className="px-4 py-2 rounded-xl border border-[var(--adm-line)] text-[var(--adm-text)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {recuperandoLocal
                  ? <RefreshCw className="w-4 h-4 animate-spin" />
                  : <HardDriveDownload className="w-4 h-4" />}
                <span>Recuperar do aparelho</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {checklistsFiltrados.map((chk, chkIdx) => {
            const cliente = clientes.find((c) => c.id === chk.clienteId);
            const ativo = ativos.find((a) => a.id === chk.ativoId);
            const orcamento = orcamentos.find((o) => o.id === chk.vinculadoAOrcamentoId);
            const laudoVinculado =
              (chk.vinculadoALaudoId && laudos.find((l) => l.id === chk.vinculadoALaudoId)) ||
              laudos.find((l) => l.checklistCampoOrigemId === chk.id);

            const todosItens = [...(chk.itens || []), ...(chk.itensExtras || [])];
            const total = todosItens.length;
            const conformes = todosItens.filter((i) => i.status === 'conforme').length;
            const naoConformes = todosItens.filter((i) => i.status === 'nao_conforme').length;
            const respondidos = todosItens.filter((i) => i.status && i.status !== 'pendente').length;

            const emAndamento = chk.status !== 'finalizado';
            const tagAtivo = extrairTagCurta(ativo?.identificacao || chk.ativoIdentificacao);
            const nomeCliente =
              cliente?.razaoSocial || cliente?.nomeFantasia || chk.clienteNome || 'Cliente';
            const dataBr = new Date(
              chk.dataPreenchimento || chk.criadoEm || Date.now()
            ).toLocaleDateString('pt-BR');
            const telefoneCliente = cliente?.contatos?.find((contato) => contato.telefone?.trim())?.telefone;

            const enviarResumoWhatsApp = () => {
              const itensNC = todosItens.filter((item) => item.status === 'nao_conforme');
              const detalhesNC = itensNC.slice(0, 5).map((item) =>
                `- ${item.numero ? `${item.numero} - ` : ''}${item.descricao}${item.observacao ? `: ${item.observacao}` : ''}`
              );
              const mensagem = `Olá, ${nomeCliente}!

*VL ENGENHARIA*
*RESUMO DA VISTORIA TÉCNICA*
------------------------------
*Checklist:* ${chk.numero || chk.id}
*Serviço:* ${chk.tipoLaudoNome || chk.categoriaLaudo}
*Ativo inspecionado:* ${chk.ativoIdentificacao || ativo?.identificacao || 'Não informado'}
*Data da vistoria:* ${dataBr}
*Responsável técnico:* ${chk.responsavelNome || 'Não informado'}${chk.responsavelCrea ? ` (${chk.responsavelCrea})` : ''}

*RESULTADO*
*Conformes:* ${conformes}
*Não conformes:* ${naoConformes}
*Não aplicáveis:* ${todosItens.filter((item) => item.status === 'nao_aplicavel').length}${detalhesNC.length ? `\n\n*PRINCIPAIS NÃO CONFORMIDADES*\n${detalhesNC.join('\n')}${itensNC.length > detalhesNC.length ? `\n- E mais ${itensNC.length - detalhesNC.length} item(ns)` : ''}` : ''}

Este é um resumo do checklist de campo. Para esclarecimentos, responda a esta mensagem.`;
              if (!abrirWhatsApp(telefoneCliente, mensagem)) {
                window.alert('Cadastre um telefone/WhatsApp válido no contato do cliente para enviar o resumo diretamente.');
              }
            };

            return (
              <article
                key={chk.id ? `${chk.id}-${chkIdx}` : `chk-${chkIdx}`}
                className="bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl p-4 sm:p-5 space-y-3 transition-colors"
              >
                {/* Linha superior: Código · ● Status */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-xs text-[var(--adm-mut)] flex-wrap">
                    <span className="font-mono font-semibold text-[var(--adm-text)]">
                      {chk.numero || chk.id}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          emAndamento ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                      />
                      <span className={emAndamento ? 'text-amber-500' : 'text-emerald-500'}>
                        {emAndamento ? 'Em andamento' : 'Concluída'}
                      </span>
                    </span>
                  </div>

                  {/* Vínculos compactos (Orçamento / Laudo) */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {orcamento && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--adm-bg)] border border-[var(--adm-line)] text-[var(--adm-mut)]">
                        {orcamento.codigoProposta || orcamento.id}
                      </span>
                    )}
                    {!isCliente && laudoVinculado && (
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/laudos/${laudoVinculado.id}/imprimir`)}
                        className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/35 text-emerald-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        title="Abrir laudo vinculado"
                      >
                        <FileText className="w-3 h-3" />
                        <span>{laudoVinculado.numero}</span>
                      </button>
                    )}
                    {!isCliente && (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditarChecklist(chk)}
                          className="p-2 rounded-lg text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-bg)] transition cursor-pointer"
                          title="Editar itens (mesmo concluído)"
                          aria-label="Editar itens"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExcluirChecklist(chk)}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                          title="Excluir checklist"
                          aria-label="Excluir checklist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Título e Subtítulo */}
                <div className="space-y-1">
                  <h2 className="text-[15.5px] sm:text-[17px] font-bold text-[var(--adm-text)] leading-snug">
                    {chk.tipoLaudoNome || chk.categoriaLaudo}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[var(--adm-mut)]">
                    {tagAtivo} · {nomeCliente}
                  </p>
                </div>

                {/* Barra de Progresso Segmentada por Item */}
                {total > 0 && (
                  <div
                    className="flex items-center gap-1.5 pt-0.5"
                    aria-label={`${respondidos} de ${total} itens verificados`}
                  >
                    {todosItens.map((it, itIdx) => {
                      const corSegmento =
                        it.status === 'conforme'
                          ? 'bg-emerald-500'
                          : it.status === 'nao_conforme'
                          ? 'bg-rose-500'
                          : it.status === 'nao_aplicavel'
                          ? 'bg-slate-400/55'
                          : 'bg-slate-500/25';
                      return (
                        <span
                          key={`${it.id || 'item'}-${itIdx}`}
                          className={`h-[5px] flex-1 rounded-full ${corSegmento}`}
                          title={`${it.numero ? `${it.numero} ` : ''}${it.descricao}: ${it.status}`}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Resumo numérico + Data */}
                <p className="text-xs text-[var(--adm-mut)]">
                  {emAndamento ? (
                    <>
                      {respondidos} de {total} itens · {naoConformes}{' '}
                      {naoConformes === 1 ? 'não conforme' : 'não conformes'} · {dataBr}
                    </>
                  ) : (
                    <>
                      {total} itens · {conformes} {conformes === 1 ? 'conforme' : 'conformes'} ·{' '}
                      {naoConformes} {naoConformes === 1 ? 'não conforme' : 'não conformes'} ·{' '}
                      {dataBr}
                    </>
                  )}
                </p>

                {/* Botões de Ação */}
                {emAndamento ? (
                  !isCliente ? (
                    <button
                      type="button"
                      onClick={() => abrirEditarChecklist(chk)}
                      className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[var(--adm-blue,#2160db)] hover:brightness-110 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                    >
                      Continuar
                    </button>
                  ) : null
                ) : (
                  <div className={`grid gap-2.5 ${isCliente ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <button
                      type="button"
                      onClick={() => setChecklistVisualizandoPdf(chk)}
                      className="min-h-[44px] py-2.5 px-4 rounded-xl border border-[var(--adm-line)] bg-transparent hover:border-[var(--adm-blue-soft)] text-[var(--adm-text)] text-xs sm:text-sm font-semibold transition cursor-pointer"
                    >
                      Ver PDF
                    </button>

                    {!isCliente && (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditarChecklist(chk)}
                          className="min-h-[44px] py-2.5 px-4 rounded-xl border border-[var(--adm-blue-soft)] bg-[var(--adm-blue,#2160db)]/10 text-[var(--adm-blue,#2160db)] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:brightness-110 transition cursor-pointer"
                          title="Editar itens mesmo com a vistoria concluída"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar itens
                        </button>

                        <button
                          type="button"
                          onClick={enviarResumoWhatsApp}
                          className="min-h-[42px] py-2.5 px-2 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-sm font-semibold transition cursor-pointer inline-flex items-center justify-center gap-1"
                          title="Enviar resumo deste checklist ao cliente pelo WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </button>

                        <label className="min-h-[42px] rounded-xl border border-[var(--adm-line)] bg-transparent hover:border-[var(--adm-blue-soft)] text-[var(--adm-text)] text-xs sm:text-sm font-semibold transition inline-flex items-center gap-1.5 px-3 cursor-pointer">
                          <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--adm-mut)]" aria-hidden="true" />
                          <span className="sr-only">Laudo da Central de Laudos vinculado a este checklist</span>
                          <select
                            value={laudoVinculado?.id || ''}
                            onChange={(e) => atualizarChecklistCampo(chk.id, { vinculadoALaudoId: e.target.value || null })}
                            className="bg-transparent outline-none cursor-pointer max-w-[190px] truncate"
                            title="Referenciar um laudo da Central de Laudos"
                          >
                            <option value="">Referenciar laudo…</option>
                            {laudosParaVincular(chk).map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.numero} · {l.clienteNome || 'Cliente'}
                              </option>
                            ))}
                          </select>
                        </label>
                      </>
                    )}
                  </div>
                )}
                {!isCliente && (
                  <button
                    type="button"
                    onClick={() => handleExcluirChecklist(chk)}
                    className="w-full min-h-[44px] mt-2 rounded-xl border border-rose-500/45 bg-rose-500/5 text-rose-500 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-rose-500/15 transition cursor-pointer"
                    title="Excluir este checklist definitivamente"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir checklist
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de Formulário da Vistoria */}
      {modalFormAberto && !isCliente && (
        <ChecklistCampoFormModal
          checklistParaEditar={checklistParaEditar}
          onSaved={() => {
            setModalFormAberto(false);
            setChecklistParaEditar(null);
          }}
          onClose={() => {
            setModalFormAberto(false);
            setChecklistParaEditar(null);
          }}
        />
      )}

      {/* Modal de Visualização Preliminar */}
      {checklistVisualizandoPdf && (
        <ChecklistCampoPdfModal
          checklist={checklistVisualizandoPdf}
          onClose={() => setChecklistVisualizandoPdf(null)}
        />
      )}

      {/* Modal de Configuração de Modelos de Checklist (B4) */}
      {modalModelosAberto && !isCliente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto">
          <div className="bg-[var(--adm-bg)] text-[var(--adm-text)] border border-[var(--adm-line)] rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
            <div className="px-5 py-3.5 border-b border-[var(--adm-line)] bg-[var(--adm-card)] flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--adm-mut)]">
                Configurações · Modelos de Checklist
              </span>
              <button
                type="button"
                onClick={() => setModalModelosAberto(false)}
                className="p-1.5 rounded-lg text-[var(--adm-mut)] hover:text-[var(--adm-text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <ChecklistModelosEditor />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
