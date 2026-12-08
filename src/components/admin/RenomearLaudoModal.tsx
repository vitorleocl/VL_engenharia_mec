import React, { useState } from 'react';
import { X, PencilLine, AlertTriangle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Laudo } from '../../types';

interface Props {
  laudo: Laudo;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

const campo = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium';

/**
 * Renomeia apenas o número/nome do laudo, sem abrir nenhuma edição de conteúdo.
 * Também atualiza o código de verificação e as menções ao número antigo dentro do documento.
 */
export const RenomearLaudoModal: React.FC<Props> = ({ laudo, onClose, onSalvo }) => {
  const { laudos, orcamentos, atualizarLaudo, atualizarOrcamento } = useData();

  const [numero, setNumero] = useState(laudo.numero || '');
  const [erro, setErro] = useState<string | null>(null);

  const salvar = () => {
    const numeroLimpo = numero.trim();
    if (!numeroLimpo) {
      setErro('Informe o novo nome/número do laudo.');
      return;
    }
    if (laudos.some((l) => l.id !== laudo.id && (l.numero || '').trim().toLowerCase() === numeroLimpo.toLowerCase())) {
      setErro(`Já existe outro laudo com o nome ${numeroLimpo}. Escolha outro.`);
      return;
    }

    if (numeroLimpo === laudo.numero) {
      onClose();
      return;
    }

    const patch: Record<string, any> = { numero: numeroLimpo };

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

    atualizarLaudo(laudo.id, patch);

    (orcamentos || [])
      .filter((o) => o.laudoGeradoId === laudo.id)
      .forEach((o) => atualizarOrcamento(o.id, { laudoGeradoNumero: numeroLimpo } as any));

    onSalvo(`Laudo renomeado para ${numeroLimpo}.`);
    onClose();
  };

  const finalizado = laudo.status === 'finalizado' || !!laudo.artNumero;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)]" role="dialog" aria-modal="true">
      <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--blue)]/10 text-[var(--blue)]">
              <PencilLine className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-bold">Renomear laudo</h2>
              <p className="text-[var(--muted)] text-[12.5px] mt-0.5">
                Altere apenas o nome/número. O conteúdo do laudo não é editado aqui.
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

          {erro && <p className="text-xs text-rose-500 font-semibold">{erro}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[var(--line)]">
          <button type="button" onClick={onClose} className="btn-tech text-[14px] px-4 py-2">
            Cancelar
          </button>
          <button type="button" onClick={salvar} className="btn-tech pri text-[14px] px-4 py-2">
            Salvar nome
          </button>
        </div>
      </div>
    </div>
  );
};
