import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, ClipboardCheck, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import type { Laudo } from '../../types';

type GrupoStatus = 'em_elaboracao' | 'aguardando_art' | 'art_emitida';
type FiltroStatusDashboard = 'todos' | GrupoStatus;

// Um único lugar decide em qual grupo cada laudo cai. Barra, filtros,
// pendências e tabela leem daqui, então os totais sempre batem.
const grupoDoLaudo = (status?: Laudo['status']): GrupoStatus => {
  if (status === 'finalizado') return 'art_emitida';
  if (status === 'em_andamento') return 'em_elaboracao';
  return 'aguardando_art';
};

const GRUPOS: { id: GrupoStatus; label: string; cor: string }[] = [
  { id: 'em_elaboracao', label: 'Em elaboração', cor: 'var(--adm-blue-soft,#6ea1ff)' },
  { id: 'aguardando_art', label: 'Aguardando ART', cor: 'var(--adm-warn,#fbbf24)' },
  { id: 'art_emitida', label: 'ART emitida', cor: 'var(--adm-ok,#34d399)' },
];

const corDoGrupo = (g: GrupoStatus) => GRUPOS.find((x) => x.id === g)!.cor;
const rotuloDoGrupo = (g: GrupoStatus) => GRUPOS.find((x) => x.id === g)!.label;

const foco =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#6ea1ff] focus-visible:outline-offset-2';

const cartao =
  'bg-[var(--adm-card,#0f2038)] border border-[var(--adm-line,rgba(159,176,200,0.16))] rounded-[14px]';

export const DashboardView: React.FC = () => {
  const { laudos, clientes, ativos, orcamentos } = useData();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [filtroStatus, setFiltroStatus] = useState<FiltroStatusDashboard>('todos');

  const contagem = useMemo(() => {
    const c: Record<GrupoStatus, number> = { em_elaboracao: 0, aguardando_art: 0, art_emitida: 0 };
    laudos.forEach((l) => {
      c[grupoDoLaudo(l.status)] += 1;
    });
    return c;
  }, [laudos]);

  const totalLaudos = laudos.length;
  const laudosPendentes = contagem.em_elaboracao + contagem.aguardando_art;

  const orcRascunho = orcamentos.filter((o) => o.status === 'rascunho');
  const orcEnviados = orcamentos.filter((o) => o.status === 'enviado');
  const orcAprovados = orcamentos.filter((o) => o.status === 'aprovado');
  const orcamentosAbertos = orcRascunho.length + orcEnviados.length;

  const nomeCliente = (clienteId?: string, nomeSalvo?: string) => {
    const cliente = clientes.find((c) => c.id === clienteId);
    return (
      cliente?.nomeFantasia ||
      cliente?.razaoSocial ||
      (nomeSalvo && !/^cliente$/i.test(nomeSalvo.trim()) ? nomeSalvo : 'Cliente não vinculado')
    );
  };

  // Saudação dinâmica por hora local e primeiro nome
  const hora = new Date().getHours();
  const saudacaoPeriodo = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const primeiroNome = currentUser?.nome ? currentUser.nome.trim().split(' ')[0] : 'Vitor';

  // O que pede uma ação agora, na ordem em que o trabalho anda.
  const pendencias = useMemo(() => {
    const itens: { id: string; titulo: string; detalhe: string; acao: string; cor: string; to: string }[] = [];
    laudos
      .filter((l) => grupoDoLaudo(l.status) !== 'art_emitida')
      .forEach((l) => {
        const g = grupoDoLaudo(l.status);
        itens.push({
          id: `l-${l.id}`,
          titulo: l.numero,
          detalhe: nomeCliente(l.clienteId, l.clienteNome),
          acao: g === 'em_elaboracao' ? 'Concluir o laudo' : 'Anexar a ART',
          cor: corDoGrupo(g),
          to: `/admin/laudos/${l.id}`,
        });
      });
    orcAprovados.forEach((o) =>
      itens.push({
        id: `oa-${o.id}`,
        titulo: o.codigoProposta || o.servico,
        detalhe: nomeCliente(o.clienteId, o.clienteNome),
        acao: 'Aprovado, falta faturar',
        cor: 'var(--adm-ok,#34d399)',
        to: '/admin/faturamento',
      })
    );
    orcRascunho.forEach((o) =>
      itens.push({
        id: `or-${o.id}`,
        titulo: o.codigoProposta || o.servico,
        detalhe: nomeCliente(o.clienteId, o.clienteNome),
        acao: 'Terminar a proposta',
        cor: 'var(--adm-mut,#a9b8cf)',
        to: `/admin/orcamentos/${o.id}/editar`,
      })
    );
    orcEnviados.forEach((o) =>
      itens.push({
        id: `oe-${o.id}`,
        titulo: o.codigoProposta || o.servico,
        detalhe: nomeCliente(o.clienteId, o.clienteNome),
        acao: 'Aguardando o cliente',
        cor: 'var(--adm-blue-soft,#6ea1ff)',
        to: `/admin/orcamentos/${o.id}`,
      })
    );
    return itens;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laudos, orcamentos, clientes]);

  // A situação fica no quadro "Pede sua atenção"; aqui só a data, sem repetir.
  const hojeExtenso = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hoje = hojeExtenso.charAt(0).toUpperCase() + hojeExtenso.slice(1);

  // Laudos ordenados e filtrados pelo status escolhido na barra
  const laudosRecentes = useMemo(() => {
    return [...laudos]
      .sort(
        (a, b) =>
          new Date(b.atualizadoEm || b.criadoEm).getTime() - new Date(a.atualizadoEm || a.criadoEm).getTime()
      )
      .filter((l) => filtroStatus === 'todos' || grupoDoLaudo(l.status) === filtroStatus)
      .slice(0, 6);
  }, [laudos, filtroStatus]);

  const alternarFiltro = (g: GrupoStatus) => setFiltroStatus((atual) => (atual === g ? 'todos' : g));

  const cadastros = [
    { label: 'Clientes', valor: clientes.length, nota: '', to: '/admin/clientes' },
    { label: 'Ativos', valor: ativos.length, nota: '', to: '/admin/clientes?aba=ativos' },
    {
      label: 'Orçamentos',
      valor: orcamentos.length,
      nota: orcamentosAbertos > 0 ? `${orcamentosAbertos} em aberto` : 'nenhum em aberto',
      to: '/admin/orcamentos',
    },
  ];

  return (
    <div className="max-w-[1400px] space-y-8">
      {/* 1. Saudação, situação do dia e ações */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-[1.85rem] sm:text-[2.1rem] font-semibold tracking-[-0.02em] text-[var(--adm-text,#f4f7fc)] leading-tight">
            {saudacaoPeriodo}, {primeiroNome}
          </h1>
          <p className="text-[var(--adm-mut,#a9b8cf)] text-[0.98rem] mt-1.5 leading-relaxed">
            {hoje}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/servicos/checklists?novo=1"
            className={`h-11 px-4 rounded-lg border border-[var(--adm-line,rgba(159,176,200,0.16))] hover:border-[var(--adm-blue-soft,#6ea1ff)] text-[var(--adm-text,#f4f7fc)] text-[0.86rem] font-medium inline-flex items-center gap-2 transition-colors ${foco}`}
          >
            <ClipboardCheck className="w-4 h-4 text-[var(--adm-mut,#a9b8cf)]" aria-hidden="true" />
            <span>Novo checklist</span>
          </Link>
          <Link
            to="/admin/orcamentos?novo=1"
            className={`h-11 px-4 rounded-lg border border-[var(--adm-line,rgba(159,176,200,0.16))] hover:border-[var(--adm-blue-soft,#6ea1ff)] text-[var(--adm-text,#f4f7fc)] text-[0.86rem] font-medium inline-flex items-center gap-2 transition-colors ${foco}`}
          >
            <FileSpreadsheet className="w-4 h-4 text-[var(--adm-mut,#a9b8cf)]" aria-hidden="true" />
            <span>Novo orçamento</span>
          </Link>
          <Link
            to="/admin/laudos?novo=1"
            className={`h-11 px-5 rounded-lg bg-[var(--adm-blue,#2160db)] hover:brightness-110 text-white text-[0.88rem] font-medium inline-flex items-center gap-2 transition-all ${foco}`}
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Novo laudo</span>
          </Link>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr] items-start">
        {/* 2. Laudos: distribuição por status + lista filtrada pela mesma escolha */}
        <section className={`${cartao} min-w-0 @container xl:col-start-1 xl:row-start-1 xl:row-span-2`} aria-labelledby="dash-laudos">
          <div className="p-6 sm:p-7 pb-5 sm:pb-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="dash-laudos" className="text-[1.15rem] font-semibold text-[var(--adm-text,#f4f7fc)]">
                Laudos
              </h2>
              <Link
                to="/admin/laudos"
                className={`text-[0.86rem] font-medium text-[var(--adm-blue-soft,#6ea1ff)] hover:underline rounded-sm ${foco}`}
              >
                Abrir a Central de Laudos
              </Link>
            </div>

            <p className="mt-4 flex items-baseline gap-2 text-[var(--adm-mut,#a9b8cf)] text-[0.92rem]">
              <b className="text-[2.6rem] leading-none font-semibold tracking-[-0.03em] text-[var(--adm-text,#f4f7fc)] tabular-nums">
                {totalLaudos}
              </b>
              <span>{totalLaudos === 1 ? 'laudo emitido ou em andamento' : 'laudos emitidos ou em andamento'}</span>
            </p>

            {/* Barra proporcional */}
            <div
              className="mt-5 h-2.5 w-full rounded-full bg-[rgba(159,176,200,0.14)] overflow-hidden flex gap-[3px]"
              role="img"
              aria-label={`De ${totalLaudos} laudos: ${contagem.em_elaboracao} em elaboração, ${contagem.aguardando_art} aguardando ART, ${contagem.art_emitida} com ART emitida`}
            >
              {totalLaudos > 0 &&
                GRUPOS.filter((g) => contagem[g.id] > 0).map((g) => (
                  <div
                    key={g.id}
                    style={{ flexGrow: contagem[g.id], background: g.cor }}
                    className={`h-full basis-0 transition-opacity ${
                      filtroStatus !== 'todos' && filtroStatus !== g.id ? 'opacity-30' : ''
                    }`}
                  />
                ))}
            </div>

            {/* Status: cada um é também o filtro da lista abaixo */}
            <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Filtrar laudos por status">
              {GRUPOS.map((g) => {
                const ativo = filtroStatus === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => alternarFiltro(g.id)}
                    className={`text-left rounded-lg px-3 py-2.5 border transition-colors cursor-pointer ${foco} ${
                      ativo
                        ? 'border-[var(--adm-blue-soft,#6ea1ff)] bg-[rgba(110,161,255,0.08)]'
                        : 'border-transparent hover:bg-[rgba(110,161,255,0.06)]'
                    }`}
                  >
                    <span className="flex items-start gap-2 text-[0.8rem] sm:text-[0.84rem] text-[var(--adm-mut,#a9b8cf)]">
                      <span className="w-2 h-2 rounded-full shrink-0 mt-[5px]" style={{ background: g.cor }} aria-hidden="true" />
                      <span className="leading-tight">{g.label}</span>
                    </span>
                    <span className="block mt-1 text-[1.35rem] font-semibold leading-none text-[var(--adm-text,#f4f7fc)] tabular-nums">
                      {contagem[g.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[var(--adm-line,rgba(159,176,200,0.16))]">
            <div className="px-6 sm:px-7 pt-5 flex items-center justify-between gap-3">
              <h3 className="text-[0.95rem] font-semibold text-[var(--adm-text,#f4f7fc)]">
                {filtroStatus === 'todos' ? 'Mais recentes' : `Mais recentes · ${rotuloDoGrupo(filtroStatus)}`}
              </h3>
              {filtroStatus !== 'todos' && (
                <button
                  type="button"
                  onClick={() => setFiltroStatus('todos')}
                  className={`text-[0.82rem] font-medium text-[var(--adm-blue-soft,#6ea1ff)] hover:underline cursor-pointer rounded-sm ${foco}`}
                >
                  Mostrar todos
                </button>
              )}
            </div>

            {totalLaudos === 0 ? (
              <div className="px-6 sm:px-7 py-10 space-y-3">
                <p className="text-[var(--adm-mut,#a9b8cf)] text-[0.92rem]">
                  Nenhum laudo ainda. O primeiro sai de um checklist de campo concluído.
                </p>
                <Link
                  to="/admin/laudos?novo=1"
                  className={`h-10 px-4 rounded-lg bg-[var(--adm-blue,#2160db)] text-white text-[0.85rem] font-medium inline-flex items-center gap-1.5 hover:brightness-110 transition-all ${foco}`}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Criar o primeiro laudo</span>
                </Link>
              </div>
            ) : laudosRecentes.length === 0 ? (
              <p className="px-6 sm:px-7 py-8 text-[var(--adm-mut,#a9b8cf)] text-[0.9rem]">
                Nenhum laudo neste status.
              </p>
            ) : (
              <ul className="mt-2 pb-2">
                {laudosRecentes.map((laudo) => {
                  const g = grupoDoLaudo(laudo.status);
                  const data = new Date(laudo.criadoEm || Date.now()).toLocaleDateString('pt-BR');
                  return (
                    <li key={laudo.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/laudos/${laudo.id}/imprimir`)}
                        className={`group w-full text-left px-6 sm:px-7 py-4 grid gap-x-6 gap-y-1 grid-cols-[minmax(0,1fr)_auto] @3xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_96px_150px_16px] items-start hover:bg-[rgba(110,161,255,0.06)] transition-colors cursor-pointer ${foco} focus-visible:outline-offset-[-3px]`}
                      >
                        <span className="min-w-0">
                          <b className="block font-semibold text-[0.94rem] text-[var(--adm-text,#f4f7fc)] group-hover:text-[var(--adm-blue-soft,#6ea1ff)] transition-colors">
                            {laudo.numero}
                          </b>
                          <span className="block text-[var(--adm-mut,#a9b8cf)] text-[0.82rem] mt-0.5 leading-snug line-clamp-2" title={laudo.tipo}>
                            {laudo.tipo}
                          </span>
                          <span className="@3xl:hidden block text-[var(--adm-text,#f4f7fc)] text-[0.84rem] mt-1.5">
                            {nomeCliente(laudo.clienteId, laudo.clienteNome)}
                            <span className="text-[var(--adm-mut,#a9b8cf)]"> · {data}</span>
                          </span>
                        </span>
                        <span className="hidden @3xl:block text-[0.9rem] text-[var(--adm-text,#f4f7fc)] leading-snug">
                          {nomeCliente(laudo.clienteId, laudo.clienteNome)}
                        </span>
                        <span className="hidden @3xl:block text-[0.88rem] text-[var(--adm-mut,#a9b8cf)] tabular-nums">
                          {data}
                        </span>
                        <span className="inline-flex items-center gap-2 text-[0.84rem] font-medium whitespace-nowrap text-[var(--adm-text,#f4f7fc)]">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: corDoGrupo(g) }} aria-hidden="true" />
                          {rotuloDoGrupo(g)}
                        </span>
                        <ArrowRight
                          className="hidden @3xl:block w-4 h-4 mt-0.5 text-[var(--adm-mut,#a9b8cf)] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

          {/* 3. Pendências: o que pede uma ação agora */}
          <section className={`${cartao} p-6 min-w-0 order-first xl:order-none xl:col-start-2 xl:row-start-1`} aria-labelledby="dash-pendencias">
            <h2 id="dash-pendencias" className="text-[1.05rem] font-semibold text-[var(--adm-text,#f4f7fc)]">
              Pede sua atenção
            </h2>

            {pendencias.length === 0 ? (
              <div className="mt-4 flex gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[var(--adm-ok,#34d399)]" aria-hidden="true" />
                <p className="text-[0.9rem] text-[var(--adm-mut,#a9b8cf)] leading-relaxed">
                  Tudo em dia.{' '}
                  {totalLaudos > 0 && `${contagem.art_emitida} de ${totalLaudos} laudos com ART emitida`}
                  {totalLaudos > 0 && orcamentos.length > 0 && ' e '}
                  {orcamentos.length > 0 && 'nenhum orçamento aguardando.'}
                </p>
              </div>
            ) : (
              <ul className="mt-3 -mx-2">
                {pendencias.slice(0, 6).map((p) => (
                  <li key={p.id}>
                    <Link
                      to={p.to}
                      className={`group flex gap-3 px-2 py-2.5 rounded-lg hover:bg-[rgba(110,161,255,0.06)] transition-colors ${foco}`}
                    >
                      <span className="w-2 h-2 rounded-full shrink-0 mt-[7px]" style={{ background: p.cor }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.9rem] font-medium text-[var(--adm-text,#f4f7fc)] group-hover:text-[var(--adm-blue-soft,#6ea1ff)] transition-colors">
                          {p.acao}
                        </span>
                        <span className="block text-[0.8rem] text-[var(--adm-mut,#a9b8cf)] truncate">
                          {p.titulo} · {p.detalhe}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
                {pendencias.length > 6 && (
                  <li className="px-2 pt-2 text-[0.82rem] text-[var(--adm-mut,#a9b8cf)]">
                    e mais {pendencias.length - 6}
                  </li>
                )}
              </ul>
            )}
          </section>

          {/* 4. Cadastros */}
          <section className={`${cartao} p-6 min-w-0 xl:col-start-2 xl:row-start-2`} aria-labelledby="dash-cadastros">
            <h2 id="dash-cadastros" className="text-[1.05rem] font-semibold text-[var(--adm-text,#f4f7fc)]">
              Cadastros
            </h2>
            <ul className="mt-2 -mx-2">
              {cadastros.map((c) => (
                <li key={c.label}>
                  <Link
                    to={c.to}
                    className={`group flex items-baseline justify-between gap-3 px-2 py-3 rounded-lg hover:bg-[rgba(110,161,255,0.06)] transition-colors ${foco}`}
                  >
                    <span className="text-[0.92rem] text-[var(--adm-text,#f4f7fc)] group-hover:text-[var(--adm-blue-soft,#6ea1ff)] transition-colors">
                      {c.label}
                      {c.nota && <span className="text-[0.8rem] text-[var(--adm-mut,#a9b8cf)]"> · {c.nota}</span>}
                    </span>
                    <b className="text-[1.25rem] font-semibold text-[var(--adm-text,#f4f7fc)] tabular-nums">{c.valor}</b>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
      </div>
    </div>
  );
};
