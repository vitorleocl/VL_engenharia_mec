import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Laudo } from '../../types';

interface Props {
  laudo: Laudo;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

const campo = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium';

/** Edita os dados iniciais do laudo (número, cliente, ativo, tipo, data, local), sem abrir o editor. */
export const EditarDadosLaudoModal: React.FC<Props> = ({ laudo, onClose, onSalvo }) => {
  const { laudos, clientes, ativos, orcamentos, servicosCatalogo, atualizarLaudo, atualizarOrcamento } = useData();

  const [numero, setNumero] = useState(laudo.numero || '');
  const [clienteId, setClienteId] = useState(laudo.clienteId || '');
  const [ativoId, setAtivoId] = useState(laudo.ativoId || '');
  const [tipoChave, setTipoChave] = useState('manter');
  const [data, setData] = useState((laudo.dataInspecao || '').slice(0, 10));
  const [local, setLocal] = useState(laudo.localVistoria || '');
  const [acompanhante, setAcompanhante] = useState(laudo.acompanhanteVistoria || '');
  const [erro, setErro] = useState<string | null>(null);

  const ativosDoCliente = useMemo(() => ativos.filter((a) => a.clienteId === clienteId), [ativos, clienteId]);

  const subtipos = useMemo(
    () => servicosCatalogo.flatMap((s, ci) => (s.subtipos || []).map((t, ti) => ({ chave: `${ci}:${ti}`, rotulo: `${s.nome} · ${t.nome}`, nome: t.nome, norma: t.normaRef }))),
    [servicosCatalogo]
  );

  const salvar = () => {
    const numeroLimpo = numero.trim();
    if (!numeroLimpo) { setErro('Informe o número do laudo.'); return; }
    if (laudos.some((l) => l.id !== laudo.id && (l.numero || '').trim().toLowerCase() === numeroLimpo.toLowerCase())) {
      setErro(`Já existe outro laudo com o número ${numeroLimpo}. Escolha um número diferente.`);
      return;
    }
    const cliente = clientes.find((c) => c.id === clienteId);
    if (!cliente) { setErro('Selecione o cliente.'); return; }
    const ativo = ativos.find((a) => a.id === ativoId);
    if (!ativo) { setErro('Selecione o ativo periciado.'); return; }

    const contato = cliente.contatos?.[0];
    const end = cliente.endereco;
    const endereco = end?.cidade
      ? `${end.logradouro ? end.logradouro + ', ' : ''}${end.numero ? end.numero + ' - ' : ''}${end.bairro ? end.bairro + ' - ' : ''}${end.cidade}/${end.estado || 'PE'}`.trim()
      : '';
    const mudouCliente = cliente.id !== laudo.clienteId;

    const patch: Record<string, any> = {
      numero: numeroLimpo,
      dataInspecao: data || laudo.dataInspecao,
      localVistoria: local.trim(),
      acompanhanteVistoria: acompanhante.trim(),
      clienteId: cliente.id,
      clienteNome: cliente.razaoSocial || cliente.nomeFantasia,
      clienteCnpj: cliente.cpfCnpj || cliente.cnpj || '',
      ativoId: ativo.id,
      ativoIdentificacao: ativo.identificacao,
      ativoFabricante: ativo.fabricante || '',
      ativoModelo: ativo.modelo || '',
      ativoNumeroSerie: ativo.numeroSerie || '',
      ativoCapacidade: ativo.capacidade || '',
      ativoAno: typeof ativo.ano === 'number' ? ativo.ano : null,
    };
    if (mudouCliente) {
      patch.clienteContato = contato?.nome || '';
      patch.clienteContatoCargo = contato?.cargo || '';
      patch.clienteContatoTelefone = contato?.telefone || '';
      patch.clienteContatoEmail = contato?.email || '';
      patch.clienteEndereco = endereco;
    }
    if (tipoChave !== 'manter') {
      const t = subtipos.find((s) => s.chave === tipoChave);
      if (t) { patch.tipo = t.nome; patch.normasReferencia = t.norma; }
    }
    atualizarLaudo(laudo.id, patch);

    if (numeroLimpo !== laudo.numero) {
      (orcamentos || []).filter((o) => o.laudoGeradoId === laudo.id).forEach((o) => atualizarOrcamento(o.id, { laudoGeradoNumero: numeroLimpo } as any));
    }
    onSalvo(`Dados do laudo ${numeroLimpo} atualizados.`);
    onClose();
  };

  const finalizado = laudo.status === 'finalizado' || !!laudo.artNumero;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)]" role="dialog" aria-modal="true">
      <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
          <div>
            <h2 className="text-[18px] font-bold">Editar dados do laudo</h2>
            <p className="text-[var(--muted)] text-[12.5px] mt-0.5">Número, cliente, ativo, tipo e dados da vistoria.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto">
          {finalizado && (
            <p className="text-[12.5px] p-3 rounded-lg border border-amber-500/40 bg-amber-500/10">
              Este laudo já tem ART emitida. Mudar número, cliente ou ativo exige a mesma alteração no documento já assinado.
            </p>
          )}

          <label className="block text-[12px] font-semibold">
            <span className="mb-1 block">Número do laudo</span>
            <input value={numero} onChange={(e) => { setNumero(e.target.value); setErro(null); }} className={campo} placeholder="Ex.: LAR-2026-004" />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">Cliente contratante</span>
              <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setAtivoId(''); setErro(null); }} className={campo}>
                <option value="">Selecione um cliente cadastrado...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nomeFantasia || c.razaoSocial}</option>)}
              </select>
            </label>
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">Data da vistoria</span>
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
            </label>
          </div>

          <label className="block text-[12px] font-semibold">
            <span className="mb-1 block">Ativo periciado</span>
            <select value={ativoId} onChange={(e) => { setAtivoId(e.target.value); setErro(null); }} className={campo}>
              <option value="">{ativosDoCliente.length ? 'Selecione um ativo cadastrado...' : 'Este cliente não tem ativos cadastrados'}</option>
              {ativosDoCliente.map((a) => <option key={a.id} value={a.id}>{a.identificacao}{a.modelo ? ` · ${a.modelo}` : ''}</option>)}
            </select>
          </label>

          <label className="block text-[12px] font-semibold">
            <span className="mb-1 block">Tipo do laudo</span>
            <select value={tipoChave} onChange={(e) => setTipoChave(e.target.value)} className={campo}>
              <option value="manter">Manter: {laudo.tipo}</option>
              {subtipos.map((s) => <option key={s.chave} value={s.chave}>{s.rotulo}</option>)}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">Local da vistoria</span>
              <input value={local} onChange={(e) => setLocal(e.target.value)} className={campo} />
            </label>
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">Acompanhante</span>
              <input value={acompanhante} onChange={(e) => setAcompanhante(e.target.value)} className={campo} />
            </label>
          </div>

          {erro && <p className="text-xs text-rose-500 font-semibold">{erro}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[var(--line)]">
          <button type="button" onClick={onClose} className="btn-tech text-[14px] px-4 py-2">Cancelar</button>
          <button type="button" onClick={salvar} className="btn-tech pri text-[14px] px-4 py-2">Salvar dados</button>
        </div>
      </div>
    </div>
  );
};
