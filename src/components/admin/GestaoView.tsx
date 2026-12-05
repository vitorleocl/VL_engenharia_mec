import React, { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, CheckCircle2, Clock3, Pencil, Save, ShieldCheck, Sliders, UserCheck, UserX, X, XCircle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ChecklistModelosEditor } from './ChecklistModelosEditor';
import { UserRole, Usuario } from '../../types';
import { redimensionarImagemArquivo } from '../../lib/imageUtils';

interface DraftEdicaoPerfil {
  nome: string;
  cargo: string;
  fotoUrl: string;
  role: UserRole;
  clienteId: string;
}

export const GestaoView: React.FC = () => {
  const {
    auditLogs,
    usuarios,
    clientes,
    solicitacoesAcesso,
    aprovarSolicitacaoAcesso,
    recusarSolicitacaoAcesso,
    atualizarUsuario,
    removerUsuario,
  } = useData();
  const [searchParams] = useSearchParams();
  const [abaAtiva, setAbaAtiva] = useState<'auditoria' | 'configuracoes'>(
    searchParams.get('tab') === 'modelos' ? 'configuracoes' : 'auditoria'
  );
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [aprovacaoDraft, setAprovacaoDraft] = useState<Record<string, { role: UserRole; clienteId: string; cargo: string }>>({});
  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState<Usuario | null>(null);
  const [draftEdicao, setDraftEdicao] = useState<DraftEdicaoPerfil>({
    nome: '',
    cargo: '',
    fotoUrl: '',
    role: 'colaborador',
    clienteId: '',
  });
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  const pendentes = useMemo(
    () => solicitacoesAcesso.filter(s => s.status === 'pendente').sort((a, b) => b.dataSolicitacao.localeCompare(a.dataSolicitacao)),
    [solicitacoesAcesso]
  );
  const historicoSolicitacoes = useMemo(
    () => solicitacoesAcesso.filter(s => s.status !== 'pendente').sort((a, b) => b.dataSolicitacao.localeCompare(a.dataSolicitacao)).slice(0, 8),
    [solicitacoesAcesso]
  );

  const usuariosExibidos = useMemo(() => {
    const porEmail = new Map<string, typeof usuarios[number]>();
    for (const u of usuarios) {
      const key = u.email.toLowerCase().trim();
      const existente = porEmail.get(key);
      if (!existente) {
        porEmail.set(key, u);
        continue;
      }
      // Mantém o registro mais privilegiado/mais recente; vitorleonardocl@gmail.com sempre master.
      const isMasterEmail = key === 'vitorleonardocl@gmail.com';
      const preferirAtual =
        (isMasterEmail && u.role === 'master') ||
        (!isMasterEmail && existente.role === 'master' && u.role !== 'master') ||
        (u.criadoEm || '') > (existente.criadoEm || '');
      if (preferirAtual) porEmail.set(key, { ...u, role: isMasterEmail ? 'master' : u.role, ativo: isMasterEmail ? true : u.ativo });
    }
    return Array.from(porEmail.values()).sort((a, b) => {
      if (a.email.toLowerCase() === 'vitorleonardocl@gmail.com') return -1;
      if (b.email.toLowerCase() === 'vitorleonardocl@gmail.com') return 1;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [usuarios]);

  const getDraft = (id: string) => aprovacaoDraft[id] || { role: 'colaborador' as UserRole, clienteId: '', cargo: '' };
  const setDraft = (id: string, patch: Partial<{ role: UserRole; clienteId: string; cargo: string }>) => {
    setAprovacaoDraft(prev => ({ ...prev, [id]: { ...getDraft(id), ...patch } }));
  };

  const handleAprovar = async (id: string) => {
    const draft = getDraft(id);
    if (draft.role === 'cliente' && !draft.clienteId) {
      window.alert('Selecione o cliente (empresa/CNPJ) que este e-mail poderá acessar.');
      return;
    }
    setProcessandoId(id);
    try {
      await aprovarSolicitacaoAcesso(id, draft.role, draft.cargo || undefined, draft.role === 'cliente' ? draft.clienteId : undefined);
    } finally {
      setProcessandoId(null);
    }
  };

  const handleRecusar = async (id: string) => {
    if (!window.confirm('Recusar esta solicitação de acesso?')) return;
    setProcessandoId(id);
    try {
      await recusarSolicitacaoAcesso(id);
    } finally {
      setProcessandoId(null);
    }
  };

  const labelRole = (role: UserRole) => role === 'master' ? 'Master' : role === 'colaborador' ? 'Colaborador' : 'Cliente';

  const editandoMasterPrincipal = Boolean(
    usuarioEmEdicao && usuarioEmEdicao.email.toLowerCase() === 'vitorleonardocl@gmail.com'
  );

  const abrirEdicao = (usuario: Usuario) => {
    setUsuarioEmEdicao(usuario);
    setDraftEdicao({
      nome: usuario.nome || '',
      cargo: usuario.cargo || '',
      fotoUrl: usuario.fotoUrl || '',
      role: usuario.role,
      clienteId: usuario.clienteId || '',
    });
  };

  const fecharEdicao = () => {
    if (salvandoEdicao) return;
    setUsuarioEmEdicao(null);
  };

  const handleFotoEdicao = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await redimensionarImagemArquivo(file, 400, 400, 0.9);
      setDraftEdicao(prev => ({ ...prev, fotoUrl: dataUrl }));
    } catch (err) {
      console.warn('Erro ao processar foto do perfil:', err);
      window.alert('Não foi possível processar a imagem. Tente outro arquivo (JPG ou PNG).');
    } finally {
      e.target.value = '';
    }
  };

  const salvarEdicao = () => {
    if (!usuarioEmEdicao) return;
    const nome = draftEdicao.nome.trim();
    if (!nome) {
      window.alert('Informe o nome que será exibido no sistema.');
      return;
    }
    if (!editandoMasterPrincipal && draftEdicao.role === 'cliente' && !draftEdicao.clienteId) {
      window.alert('Selecione o cliente (empresa/CNPJ) vinculado a este usuário.');
      return;
    }

    setSalvandoEdicao(true);
    try {
      const dados: Partial<Usuario> = {
        nome,
        cargo: draftEdicao.cargo.trim(),
        fotoUrl: draftEdicao.fotoUrl,
      };
      if (!editandoMasterPrincipal) {
        dados.role = draftEdicao.role;
        dados.clienteId = draftEdicao.role === 'cliente' ? draftEdicao.clienteId : '';
        dados.ativo = true;
      }
      atualizarUsuario(usuarioEmEdicao.uid, dados);
      setUsuarioEmEdicao(null);
    } finally {
      setSalvandoEdicao(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1200px]">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[var(--adm-text)]">
            Auditoria, acessos & configurações
          </h1>
          <p className="text-[var(--adm-mut)] text-[14px] sm:text-[15px] mt-0.5">
            Rastreabilidade de ações, autorizações de acesso e modelos configuráveis de checklists de campo.
          </p>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-[var(--adm-card)] border border-[var(--adm-line)] self-start">
          <button
            type="button"
            onClick={() => setAbaAtiva('auditoria')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              abaAtiva === 'auditoria'
                ? 'bg-[var(--adm-blue,#2160db)] text-white'
                : 'text-[var(--adm-mut)] hover:text-[var(--adm-text)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Auditoria & Acessos</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva('configuracoes')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              abaAtiva === 'configuracoes'
                ? 'bg-[var(--adm-blue,#2160db)] text-white'
                : 'text-[var(--adm-mut)] hover:text-[var(--adm-text)]'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Configurações · Modelos de Checklist</span>
          </button>
        </div>
      </div>

      {abaAtiva === 'configuracoes' ? (
        <ChecklistModelosEditor />
      ) : (
        <div className="space-y-6">

          {/* Solicitações pendentes */}
          <div className="bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Clock3 className="w-5 h-5 text-amber-500" />
                <h2 className="text-[18px] font-bold text-[var(--adm-text)]">Solicitações de acesso pendentes</h2>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${pendentes.length > 0 ? 'bg-amber-500/15 text-amber-600' : 'bg-[var(--adm-bg)] text-[var(--adm-mut)]'}`}>
                {pendentes.length} pendente{pendentes.length !== 1 ? 's' : ''}
              </span>
            </div>

            {pendentes.length === 0 ? (
              <div className="text-sm text-[var(--adm-mut)] py-4 border border-dashed border-[var(--adm-line)] rounded-xl px-4">
                Nenhum usuário aguardando autorização. Quando alguém tentar entrar com uma conta Google não autorizada e solicitar acesso, o pedido aparecerá aqui.
              </div>
            ) : (
              <div className="space-y-3">
                {pendentes.map((s) => {
                  const draft = getDraft(s.id);
                  const busy = processandoId === s.id;
                  return (
                    <div key={s.id} className="border border-amber-500/30 bg-amber-500/5 rounded-xl p-4">
                      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[var(--adm-text)]">{s.nome || s.email}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 font-semibold">Aguardando autorização</span>
                          </div>
                          <div className="text-sm text-[var(--adm-mut)] mt-0.5 break-all">{s.email}</div>
                          <div className="text-xs text-[var(--adm-mut)] mt-1">
                            Solicitado em {new Date(s.dataSolicitacao).toLocaleString('pt-BR')}
                            {s.motivo ? ` · ${s.motivo}` : ''}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:w-[560px]">
                          <label className="text-xs text-[var(--adm-mut)]">
                            <span className="block mb-1 font-semibold">Tipo de acesso</span>
                            <select
                              value={draft.role}
                              onChange={(e) => setDraft(s.id, { role: e.target.value as UserRole, clienteId: e.target.value !== 'cliente' ? '' : draft.clienteId })}
                              className="w-full px-2.5 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                              disabled={busy}
                            >
                              <option value="colaborador">Colaborador / Equipe</option>
                              <option value="cliente">Cliente (ver seus laudos)</option>
                              <option value="master">Master</option>
                            </select>
                          </label>

                          <label className="text-xs text-[var(--adm-mut)]">
                            <span className="block mb-1 font-semibold">{draft.role === 'cliente' ? 'Cliente / CNPJ vinculado' : 'Cargo (opcional)'}</span>
                            {draft.role === 'cliente' ? (
                              <select
                                value={draft.clienteId}
                                onChange={(e) => setDraft(s.id, { clienteId: e.target.value })}
                                className="w-full px-2.5 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                                disabled={busy}
                              >
                                <option value="">Selecione o cliente...</option>
                                {clientes.map(c => (
                                  <option key={c.id} value={c.id}>
                                    {(c.nomeFantasia || c.razaoSocial)} — {c.cpfCnpj || c.cnpj || 'sem CNPJ'}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                value={draft.cargo}
                                onChange={(e) => setDraft(s.id, { cargo: e.target.value })}
                                placeholder={draft.role === 'master' ? 'Responsável técnico' : 'Cargo / função'}
                                className="w-full px-2.5 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                                disabled={busy}
                              />
                            )}
                          </label>

                          <div className="flex items-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleAprovar(s.id)}
                              disabled={busy}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                            >
                              <UserCheck className="w-4 h-4" /> Aprovar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRecusar(s.id)}
                              disabled={busy}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-sm font-bold disabled:opacity-60 cursor-pointer"
                              title="Recusar"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                      {draft.role === 'cliente' && (
                        <p className="text-[11px] text-[var(--adm-mut)] mt-2">
                          O cliente verá apenas laudos e checklists vinculados ao cliente/CNPJ selecionado.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {historicoSolicitacoes.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--adm-line)]">
                <div className="text-xs font-bold text-[var(--adm-mut)] mb-2 uppercase tracking-wide">Histórico recente</div>
                <div className="space-y-1.5">
                  {historicoSolicitacoes.map(s => (
                    <div key={s.id} className="flex items-center justify-between gap-3 text-sm py-1.5">
                      <div className="min-w-0">
                        <span className="text-[var(--adm-text)] font-medium">{s.email}</span>
                        <span className="text-[var(--adm-mut)]"> · {new Date(s.dataSolicitacao).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${s.status === 'aprovado' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-red-500/10 text-red-700'}`}>
                        {s.status === 'aprovado' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {s.status === 'aprovado' ? `Aprovado${s.roleAprovado ? ` (${labelRole(s.roleAprovado)})` : ''}` : 'Recusado'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">

            {/* Últimas ações */}
            <div className="bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl p-5 sm:p-6 min-w-0">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-bold text-[var(--adm-text)]">Últimas ações</h2>
                <span className="text-xs text-[var(--adm-mut)]">{auditLogs.length} registros</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px] min-w-[420px]">
                  <thead>
                    <tr className="border-b border-[var(--adm-line)] text-[var(--adm-mut)] text-[12.5px]">
                      <th className="py-2.5 px-3 font-semibold">Hora</th>
                      <th className="py-2.5 px-3 font-semibold">Usuário</th>
                      <th className="py-2.5 px-3 font-semibold">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-line)]">
                    {auditLogs.slice(0, 12).map((log) => {
                      const hora = new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                      return (
                        <tr key={log.id}>
                          <td className="py-2.5 px-3 font-mono text-xs text-[var(--adm-mut)] align-top">{hora}</td>
                          <td className="py-2.5 px-3 font-semibold text-[var(--adm-text)] align-top">{log.usuarioNome}</td>
                          <td className="py-2.5 px-3 text-[var(--adm-mut)] align-top">{log.detalhes || log.acao}</td>
                        </tr>
                      );
                    })}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={3} className="text-center py-8 text-[var(--adm-mut)]">Nenhum registro de auditoria recente.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Acessos */}
            <div className="bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl p-5 sm:p-6 min-w-0">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-bold text-[var(--adm-text)]">Acessos</h2>
                <span className="text-xs text-[var(--adm-mut)]">{usuariosExibidos.length} usuário{usuariosExibidos.length !== 1 ? 's' : ''}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[var(--adm-line)] text-[var(--adm-mut)] text-[12.5px]">
                      <th className="py-2.5 px-3 font-semibold">Pessoa</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Perfil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-line)]">
                    {usuariosExibidos.map((u) => {
                      const clienteVinc = u.role === 'cliente' && u.clienteId ? clientes.find(c => c.id === u.clienteId) : null;
                      const isMasterPrincipal = u.email.toLowerCase() === 'vitorleonardocl@gmail.com';
                      return (
                        <tr key={u.uid}>
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-start gap-2.5">
                              <div
                                className="w-9 h-9 rounded-full bg-[var(--adm-blue,#2160db)] bg-cover bg-center flex items-center justify-center text-white text-xs font-bold flex-none overflow-hidden"
                                style={u.fotoUrl ? { backgroundImage: `url(${u.fotoUrl})` } : undefined}
                                aria-hidden="true"
                              >
                                {!u.fotoUrl && (u.nome?.charAt(0).toUpperCase() || '?')}
                              </div>
                              <div className="min-w-0">
                                <b className="block text-[var(--adm-text)] font-semibold">{u.nome}</b>
                                <small className="text-[var(--adm-mut)] text-xs block break-all">{u.email}</small>
                                {u.cargo && (
                                  <small className="text-[11px] text-[var(--adm-mut)] block mt-0.5">{u.cargo}</small>
                                )}
                                {clienteVinc && (
                                  <small className="text-[11px] text-emerald-700 block mt-0.5">
                                    Cliente: {clienteVinc.nomeFantasia || clienteVinc.razaoSocial} ({clienteVinc.cpfCnpj || clienteVinc.cnpj || 'sem CNPJ'})
                                  </small>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right align-top">
                            <div className="flex flex-col items-end gap-1.5">
                              {u.role === 'master' ? (
                                <span className="tag-tech bl">Master</span>
                              ) : u.role === 'colaborador' ? (
                                <span className="tag-tech w">Campo</span>
                              ) : (
                                <span className="tag-tech ok">Cliente</span>
                              )}
                              <button
                                type="button"
                                onClick={() => abrirEdicao(u)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--adm-blue,#2160db)] hover:underline cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" /> Editar
                              </button>
                              {!isMasterPrincipal && u.role !== 'cliente' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Remover acesso de ${u.email}?`)) removerUsuario(u.uid);
                                  }}
                                  className="text-[11px] text-red-500 hover:text-red-700 cursor-pointer"
                                >
                                  Remover
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {usuarioEmEdicao && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Editar perfil do usuário"
          onMouseDown={(e) => { if (e.target === e.currentTarget) fecharEdicao(); }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--adm-card)] border border-[var(--adm-line)] rounded-2xl shadow-2xl">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--adm-line)]">
              <div className="min-w-0">
                <h3 className="text-[17px] font-bold text-[var(--adm-text)]">Editar perfil</h3>
                <p className="text-xs text-[var(--adm-mut)] break-all">{usuarioEmEdicao.email}</p>
              </div>
              <button
                type="button"
                onClick={fecharEdicao}
                disabled={salvandoEdicao}
                className="p-1.5 rounded-lg text-[var(--adm-mut)] hover:text-[var(--adm-text)] hover:bg-[var(--adm-bg)] cursor-pointer disabled:opacity-60"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-full bg-[var(--adm-blue,#2160db)] bg-cover bg-center flex items-center justify-center text-white text-2xl font-bold flex-none overflow-hidden"
                  style={draftEdicao.fotoUrl ? { backgroundImage: `url(${draftEdicao.fotoUrl})` } : undefined}
                  aria-hidden="true"
                >
                  {!draftEdicao.fotoUrl && (draftEdicao.nome.charAt(0).toUpperCase() || '?')}
                </div>
                <div className="flex flex-col gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => fotoInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--adm-line)] text-[var(--adm-text)] text-xs font-bold hover:bg-[var(--adm-bg)] cursor-pointer"
                  >
                    <Camera className="w-4 h-4" /> Alterar foto
                  </button>
                  {draftEdicao.fotoUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftEdicao(prev => ({ ...prev, fotoUrl: '' }))}
                      className="text-[11px] text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Remover foto
                    </button>
                  )}
                  <span className="text-[11px] text-[var(--adm-mut)]">JPG ou PNG · otimizada automaticamente</span>
                </div>
                <input
                  ref={fotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFotoEdicao}
                  className="sr-only"
                />
              </div>

              <label className="block text-xs text-[var(--adm-mut)]">
                <span className="block mb-1 font-semibold">Nome exibido no sistema</span>
                <input
                  value={draftEdicao.nome}
                  onChange={(e) => setDraftEdicao(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex.: Eduarda Soares"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                />
              </label>

              <label className="block text-xs text-[var(--adm-mut)]">
                <span className="block mb-1 font-semibold">Função / cargo</span>
                <input
                  value={draftEdicao.cargo}
                  onChange={(e) => setDraftEdicao(prev => ({ ...prev, cargo: e.target.value }))}
                  placeholder="Ex.: Técnico Homologado"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                />
              </label>

              {!editandoMasterPrincipal ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block text-xs text-[var(--adm-mut)]">
                    <span className="block mb-1 font-semibold">Tipo de acesso</span>
                    <select
                      value={draftEdicao.role}
                      onChange={(e) => {
                        const role = e.target.value as UserRole;
                        setDraftEdicao(prev => ({
                          ...prev,
                          role,
                          clienteId: role === 'cliente' ? prev.clienteId : '',
                        }));
                      }}
                      className="w-full px-2.5 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                    >
                      <option value="colaborador">Colaborador / Equipe</option>
                      <option value="cliente">Cliente (ver seus laudos)</option>
                      <option value="master">Master</option>
                    </select>
                  </label>

                  {draftEdicao.role === 'cliente' && (
                    <label className="block text-xs text-[var(--adm-mut)]">
                      <span className="block mb-1 font-semibold">Cliente / CNPJ vinculado</span>
                      <select
                        value={draftEdicao.clienteId}
                        onChange={(e) => setDraftEdicao(prev => ({ ...prev, clienteId: e.target.value }))}
                        className="w-full px-2.5 py-2 rounded-lg border border-[var(--adm-line)] bg-[var(--adm-bg)] text-[var(--adm-text)] text-sm"
                      >
                        <option value="">Selecione o cliente...</option>
                        {clientes.map(c => (
                          <option key={c.id} value={c.id}>
                            {(c.nomeFantasia || c.razaoSocial)} — {c.cpfCnpj || c.cnpj || 'sem CNPJ'}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--adm-mut)] border border-dashed border-[var(--adm-line)] rounded-lg px-3 py-2">
                  Este é o e-mail master principal. É possível alterar nome, cargo e foto, mas o acesso Master é permanente.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-[var(--adm-line)]">
              <button
                type="button"
                onClick={fecharEdicao}
                disabled={salvandoEdicao}
                className="px-3.5 py-2 rounded-lg border border-[var(--adm-line)] text-[var(--adm-text)] text-sm font-semibold hover:bg-[var(--adm-bg)] cursor-pointer disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={salvarEdicao}
                disabled={salvandoEdicao}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--adm-blue,#2160db)] hover:brightness-110 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" /> Salvar alterações
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};