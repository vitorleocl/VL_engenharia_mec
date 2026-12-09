import React, { useMemo, useState } from 'react';
import { X, PencilLine, AlertTriangle, Sparkles, Search, ChevronRight, ChevronDown, Check } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Laudo } from '../../types';

interface Props {
  laudo: Laudo;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

const campo = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium';

/**
 * Permite corrigir apenas o nome/número e o tipo do laudo, sem abrir edição de conteúdo.
 * Também mantém coerentes o código de verificação, o orçamento vinculado e as menções
 * ao número antigo dentro do documento.
 */
export const RenomearLaudoModal: React.FC<Props> = ({ laudo, onClose, onSalvo }) => {
  const { laudos, orcamentos, servicosCatalogo, atualizarLaudo, atualizarOrcamento } = useData();

  const [numero, setNumero] = useState(laudo.numero || '');
  const [tipo, setTipo] = useState(laudo.tipo || '');
  const [busca, setBusca] = useState('');
  const [servicoAberto, setServicoAberto] = useState<string | null>(() => {
    const atual = (laudo.tipo || '').trim();
    const dono = (servicosCatalogo || []).find((sv) =>
      (sv.subtipos || []).some((sb) => sb.id === laudo.tipoLaudoId || sb.nome.trim() === atual)
    );
    return dono ? dono.id || dono.nome : null;
  });
  const [tipoLivre, setTipoLivre] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Orçamento que deu origem (ou está vinculado) a este laudo.
  const orcamentoVinculado = useMemo(
    () =>
      (orcamentos || []).find(
        (o) => o.laudoGeradoId === laudo.id || (!!laudo.orcamentoOrigemId && o.id === laudo.orcamentoOrigemId)
      ),
    [orcamentos, laudo.id, laudo.orcamentoOrigemId]
  );

  // Subtipos do catálogo de serviços, indexados pelo nome, para sugerir o tipo
  // e manter norma de referência / tipoLaudoId coerentes quando houver correspondência.
  const subtiposPorNome = useMemo(() => {
    const mapa = new Map<string, { id?: string; normaRef?: string }>();
    (servicosCatalogo || []).forEach((servico) => {
      (servico.subtipos || []).forEach((sub) => {
        if (sub.nome) mapa.set(sub.nome.trim(), { id: sub.id, normaRef: sub.normaRef });
      });
    });
    return mapa;
  }, [servicosCatalogo]);

  const sugestoesTipo = useMemo(() => {
    const nomes = new Set<string>();
    subtiposPorNome.forEach((_valor, nome) => nomes.add(nome));
    (laudos || []).forEach((l) => {
      if (l.tipo) nomes.add(l.tipo.trim());
    });
    if (orcamentoVinculado?.servico) nomes.add(orcamentoVinculado.servico.trim());
    return Array.from(nomes).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [subtiposPorNome, laudos, orcamentoVinculado?.servico]);

  // Árvore serviço (macro) → subtipo (micro), filtrada pela busca em nome, subtipo e norma.
  const normalizar = (v?: string) =>
    (v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const arvore = useMemo(() => {
    const termos = normalizar(busca).split(/\s+/).filter(Boolean);
    const casa = (...campos: (string | undefined)[]) => {
      const alvo = normalizar(campos.join(' '));
      return termos.every((t) => alvo.includes(t));
    };
    return (servicosCatalogo || [])
      .map((servico) => {
        const servicoCasa = termos.length === 0 || casa(servico.nome, servico.norma);
        const subtipos = (servico.subtipos || []).filter(
          (sub) => servicoCasa || casa(servico.nome, sub.nome, sub.normaRef)
        );
        return { servico, subtipos };
      })
      .filter((g) => g.subtipos.length > 0);
  }, [servicosCatalogo, busca]);

  const selecionado = useMemo(() => {
    for (const servico of servicosCatalogo || []) {
      const sub = (servico.subtipos || []).find(
        (s) => (laudo.tipoLaudoId && s.id === laudo.tipoLaudoId && s.nome.trim() === tipo.trim()) || s.nome.trim() === tipo.trim()
      );
      if (sub) return { servico, sub };
    }
    return null;
  }, [servicosCatalogo, tipo, laudo.tipoLaudoId]);

  const escolherSubtipo = (nome: string) => {
    setTipo(nome);
    setErro(null);
    setBusca('');
  };

  const salvar = () => {
    const numeroLimpo = numero.trim();
    const tipoLimpo = tipo.trim();
    const numeroAtual = (laudo.numero || '').trim();
    const tipoAtual = (laudo.tipo || '').trim();

    if (!numeroLimpo) {
      setErro('Informe o novo nome/número do laudo.');
      return;
    }
    if (!tipoLimpo) {
      setErro('Informe o tipo do laudo.');
      return;
    }
    if (laudos.some((l) => l.id !== laudo.id && (l.numero || '').trim().toLowerCase() === numeroLimpo.toLowerCase())) {
      setErro(`Já existe outro laudo com o nome ${numeroLimpo}. Escolha outro.`);
      return;
    }

    const numeroMudou = numeroLimpo !== numeroAtual;
    const tipoMudou = tipoLimpo !== tipoAtual;

    if (!numeroMudou && !tipoMudou) {
      onClose();
      return;
    }

    const patch: Record<string, any> = {};

    if (numeroMudou) {
      patch.numero = numeroLimpo;

      // Mantém o código de verificação coerente quando ele foi gerado a partir do número.
      if (laudo.numero && laudo.codigoVerificacao?.startsWith(laudo.numero)) {
        patch.codigoVerificacao = `${numeroLimpo}${laudo.codigoVerificacao.slice(laudo.numero.length)}`;
      }

      // Atualiza menções ao número antigo dentro do conteúdo técnico já gerado.
      if (laudo.numero && Array.isArray(laudo.secoes) && laudo.secoes.length > 0) {
        patch.secoes = laudo.secoes.map((sec) => {
          const html = sec.conteudoHtml || '';
          return html.includes(laudo.numero)
            ? { ...sec, conteudoHtml: html.split(laudo.numero).join(numeroLimpo) }
            : sec;
        });
      }
    }

    if (tipoMudou) {
      patch.tipo = tipoLimpo;

      const subtipo = subtiposPorNome.get(tipoLimpo);
      if (subtipo) {
        if (subtipo.id) patch.tipoLaudoId = subtipo.id;
        if (subtipo.normaRef) patch.normasReferencia = subtipo.normaRef;
      } else if (laudo.tipoLaudoId) {
        // Tipo livre digitado pelo usuário: remove o vínculo antigo com o catálogo.
        patch.tipoLaudoId = null;
      }
    }

    atualizarLaudo(laudo.id, patch);

    if (numeroMudou) {
      (orcamentos || [])
        .filter((o) => o.laudoGeradoId === laudo.id)
        .forEach((o) => atualizarOrcamento(o.id, { laudoGeradoNumero: numeroLimpo } as any));
    }

    const alteracoes = [numeroMudou ? 'nome/número' : null, tipoMudou ? 'tipo' : null]
      .filter(Boolean)
      .join(' e ');
    onSalvo(`Laudo atualizado (${alteracoes}).`);
    onClose();
  };

  const finalizado = laudo.status === 'finalizado' || !!laudo.artNumero;
  const tipoDiferenteDoOrcamento =
    !!orcamentoVinculado?.servico &&
    orcamentoVinculado.servico.trim().toLowerCase() !== tipo.trim().toLowerCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)]" role="dialog" aria-modal="true">
      <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--blue)]/10 text-[var(--blue)]">
              <PencilLine className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-bold">Editar laudo</h2>
              <p className="text-[var(--muted)] text-[12.5px] mt-0.5">
                Altere apenas o nome/número e o tipo. O conteúdo do laudo não é editado aqui.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto">
          {finalizado && (
            <p className="flex items-start gap-2 text-[12.5px] p-3 rounded-lg border border-amber-500/40 bg-amber-500/10">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Este laudo já tem ART emitida. Se ele já foi assinado ou enviado ao cliente, a mudança do número precisa ser
                acompanhada da atualização do documento assinado.
              </span>
            </p>
          )}

          <label className="block text-[12px] font-semibold">
            <span className="mb-1 block">Nome / número do laudo</span>
            <input
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value);
                setErro(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') salvar();
              }}
              autoFocus
              className={campo}
              placeholder="Ex.: LAR-2026-004, VL-LTP-2026-0004, NR12-2026-004"
            />
            <span className="block text-[11.5px] text-[var(--muted)] mt-1.5 font-normal">
              Nome atual: <strong className="text-[var(--ink)] font-semibold">{laudo.numero}</strong>
            </span>
          </label>

          <div className="text-[12px] font-semibold">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span>Tipo do laudo</span>
              <button
                type="button"
                onClick={() => setTipoLivre((v) => !v)}
                className="text-[11.5px] font-medium text-[var(--blue)] hover:underline cursor-pointer"
              >
                {tipoLivre ? 'Escolher do catálogo' : 'Digitar tipo livre'}
              </button>
            </div>

            {selecionado ? (
              <div className="rounded-lg border border-[var(--blue)]/40 bg-[var(--blue)]/5 px-3 py-2.5 mb-2">
                <span className="block text-[11px] font-medium text-[var(--muted)]">{selecionado.servico.nome}</span>
                <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--ink)]">
                  <Check className="w-4 h-4 text-[var(--blue)] shrink-0" />
                  {selecionado.sub.nome}
                </span>
                {selecionado.sub.normaRef && (
                  <span className="block text-[11px] font-normal text-[var(--muted)] mt-0.5">{selecionado.sub.normaRef}</span>
                )}
              </div>
            ) : tipo.trim() ? (
              <p className="text-[11.5px] font-normal text-[var(--muted)] mb-2">
                Atual (tipo livre): <strong className="text-[var(--ink)] font-semibold">{tipo}</strong>
              </p>
            ) : null}

            {tipoLivre ? (
              <>
                <input
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value);
                    setErro(null);
                  }}
                  list="sugestoes-tipo-laudo"
                  className={campo}
                  placeholder="Ex.: Laudo de Conformidade NR-12"
                />
                <datalist id="sugestoes-tipo-laudo">
                  {sugestoesTipo.map((nome) => (
                    <option key={nome} value={nome} />
                  ))}
                </datalist>
              </>
            ) : (
              <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] overflow-hidden">
                <div className="relative border-b border-[var(--line)]">
                  <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-transparent text-[var(--ink)] font-medium outline-none"
                    placeholder="Pesquisar serviço, subtipo ou norma"
                    aria-label="Pesquisar tipo de laudo"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto" role="listbox" aria-label="Serviços e subtipos">
                  {arvore.length === 0 && (
                    <p className="px-3 py-4 text-center text-[12px] font-normal text-[var(--muted)]">
                      Nada encontrado. Tente outra palavra ou use "Digitar tipo livre".
                    </p>
                  )}
                  {arvore.map(({ servico, subtipos }) => {
                    const chave = servico.id || servico.nome;
                    const aberto = !!busca.trim() || servicoAberto === chave;
                    return (
                      <div key={chave} className="border-b border-[var(--line)] last:border-0">
                        <button
                          type="button"
                          onClick={() => setServicoAberto(aberto && !busca.trim() ? null : chave)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--blue)]/5 cursor-pointer"
                          aria-expanded={aberto}
                        >
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-semibold text-[var(--ink)] truncate">{servico.nome}</span>
                            <span className="block text-[11px] font-normal text-[var(--muted)]">
                              {subtipos.length} {subtipos.length === 1 ? 'subtipo' : 'subtipos'}
                            </span>
                          </span>
                          {aberto ? (
                            <ChevronDown className="w-4 h-4 text-[var(--muted)] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
                          )}
                        </button>
                        {aberto && (
                          <ul className="pb-1.5">
                            {subtipos.map((sub) => {
                              const ativo = sub.nome.trim() === tipo.trim();
                              return (
                                <li key={sub.id || sub.nome}>
                                  <button
                                    type="button"
                                    role="option"
                                    aria-selected={ativo}
                                    onClick={() => escolherSubtipo(sub.nome)}
                                    className={`w-full text-left pl-6 pr-3 py-1.5 cursor-pointer flex items-start gap-2 ${
                                      ativo ? 'bg-[var(--blue)]/10' : 'hover:bg-[var(--blue)]/5'
                                    }`}
                                  >
                                    <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${ativo ? 'bg-[var(--blue)]' : 'bg-[var(--line)]'}`} />
                                    <span className="min-w-0">
                                      <span className="block text-[12.5px] font-medium text-[var(--ink)]">{sub.nome}</span>
                                      {sub.normaRef && (
                                        <span className="block text-[11px] font-normal text-[var(--muted)] truncate">{sub.normaRef}</span>
                                      )}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {orcamentoVinculado && (
            <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-2 text-[12px]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                    Orçamento vinculado
                  </span>
                  <strong className="block text-[var(--ink)]">
                    Proposta · {orcamentoVinculado.codigoProposta || orcamentoVinculado.id}
                  </strong>
                  <span className="block text-[var(--muted)] truncate" title={orcamentoVinculado.servico}>
                    Serviço: {orcamentoVinculado.servico}
                  </span>
                </div>
                {tipoDiferenteDoOrcamento && (
                  <button
                    type="button"
                    onClick={() => {
                      setTipo(orcamentoVinculado.servico);
                      setErro(null);
                    }}
                    className="btn-tech sm text-[11px] py-1 px-2 inline-flex items-center gap-1 shrink-0"
                    title="Copiar o serviço do orçamento para o tipo do laudo"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Usar este tipo</span>
                  </button>
                )}
              </div>
              {tipoDiferenteDoOrcamento && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                  O tipo do laudo está diferente do serviço da proposta. Use o botão acima para alinhar.
                </p>
              )}
            </div>
          )}

          {erro && <p className="text-xs text-rose-500 font-semibold">{erro}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[var(--line)]">
          <button type="button" onClick={onClose} className="btn-tech text-[14px] px-4 py-2">
            Cancelar
          </button>
          <button type="button" onClick={salvar} className="btn-tech pri text-[14px] px-4 py-2">
            Salvar alterações
          </button>
        </div>
      </div>
    </div>
  );
};
