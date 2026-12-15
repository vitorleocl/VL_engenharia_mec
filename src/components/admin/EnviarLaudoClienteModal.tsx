import React, { useMemo, useState } from 'react';
import { X, Send, MessageCircle, Mail, Copy, Check, Download, Share2, AlertTriangle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Laudo } from '../../types';
import { resolverUrlPdfVisualizacao } from '../../lib/pdfStorage';

interface Props {
  laudo: Laudo;
  onClose: () => void;
}

const SITE = 'www.vlengenhariamecanica.com.br';

const PARECER_TXT: Record<string, string> = {
  liberado: 'liberado para operação',
  liberado_restricoes: 'liberado com restrições',
  nao_liberado: 'inapto para operação',
};

/* Primeiro nome para a saudação ("Luis Vinicius Andrade" → "Luis"). */
const primeiroNome = (nome?: string) => (nome || '').trim().split(/\s+/)[0] || '';

/* Telefone no formato do wa.me: só dígitos, com 55 na frente quando faltar. */
const telefoneWa = (tel?: string) => {
  const d = (tel || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length <= 11 ? `55${d}` : d;
};

const ehLinkPublico = (url?: string) => !!url && /^https:\/\//i.test(url);

/**
 * Envio do laudo assinado ao cliente: mensagem pronta para WhatsApp e e-mail,
 * com o link do PDF (quando ele está na nuvem) e o link de verificação do QR code.
 * No celular, "Compartilhar PDF" abre a folha de compartilhamento com o arquivo anexado.
 */
export const EnviarLaudoClienteModal: React.FC<Props> = ({ laudo, onClose }) => {
  const { clientes } = useData();
  const cliente = clientes.find((c) => c.id === laudo.clienteId);
  const contato = cliente?.contatos?.[0];

  const nomeContato = laudo.clienteContato || contato?.nome || '';
  const [telefone, setTelefone] = useState(laudo.clienteContatoTelefone || contato?.telefone || '');
  const [email, setEmail] = useState(laudo.clienteContatoEmail || contato?.email || '');
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const linkPdf = ehLinkPublico(laudo.laudoAssinadoPdfUrl) ? laudo.laudoAssinadoPdfUrl! : '';
  const codigo = laudo.codigoVerificacao || laudo.numero;
  const linkVerificacao = `https://${SITE}/verificar/${encodeURIComponent(codigo)}`;
  const nomeArquivo = laudo.laudoAssinadoPdfNome || `${laudo.numero}.pdf`;

  const textoBase = useMemo(() => {
    const saudacao = primeiroNome(nomeContato) ? `Olá, ${primeiroNome(nomeContato)}, tudo bem?` : 'Olá, tudo bem?';
    const ativo = laudo.ativoIdentificacao ? ` do ativo ${laudo.ativoIdentificacao}` : '';
    const parecer = laudo.parecer && PARECER_TXT[laudo.parecer] ? `\nParecer técnico: ${PARECER_TXT[laudo.parecer]}.` : '';
    const art = laudo.artNumero ? `\nART CREA-PE nº ${laudo.artNumero}.` : '';
    return [
      saudacao,
      '',
      `Segue o laudo ${laudo.numero} (${laudo.tipo})${ativo}, emitido e assinado pela VL Engenharia Mecânica.${parecer}${art}`,
      '',
      linkPdf ? `Laudo em PDF: ${linkPdf}` : 'O laudo em PDF segue em anexo.',
      `Autenticidade: ${linkVerificacao}`,
      '',
      'Fico à disposição para qualquer dúvida.',
      '',
      'Eng. Vitor Leonardo Cordeiro Linhares',
      'VL Engenharia Mecânica',
      SITE,
    ].join('\n');
  }, [laudo, nomeContato, linkPdf, linkVerificacao]);

  const [mensagem, setMensagem] = useState(textoBase);
  const assunto = `Laudo ${laudo.numero} · ${laudo.tipo}`;

  const abrirWhatsApp = () => {
    const tel = telefoneWa(telefone);
    const url = `https://wa.me/${tel}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank', 'noopener');
    if (!linkPdf) setAviso('Anexe o PDF na conversa do WhatsApp: use "Baixar PDF" e arraste o arquivo para o chat.');
  };

  const abrirEmail = () => {
    const url = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`;
    window.location.href = url;
    if (!linkPdf) setAviso('Anexe o PDF no e-mail: use "Baixar PDF" e anexe o arquivo antes de enviar.');
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensagem);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      setAviso('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  };

  const obterPdf = async (): Promise<Blob> => {
    if (!laudo.laudoAssinadoPdfUrl) throw new Error('Este laudo não tem PDF assinado anexado.');
    const { src, isBlobUrl } = await resolverUrlPdfVisualizacao(laudo.laudoAssinadoPdfUrl, laudo.id);
    const resp = await fetch(src);
    if (isBlobUrl) URL.revokeObjectURL(src);
    if (!resp.ok) throw new Error('Não foi possível baixar o PDF assinado.');
    return resp.blob();
  };

  const baixar = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      const blob = await obterPdf();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nomeArquivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e: any) {
      setAviso(e?.message || 'Não foi possível baixar o PDF.');
    } finally {
      setOcupado(false);
    }
  };

  const podeCompartilhar = typeof navigator !== 'undefined' && typeof (navigator as any).canShare === 'function';
  const compartilhar = async () => {
    setOcupado(true);
    setAviso(null);
    try {
      const blob = await obterPdf();
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });
      const dados = { files: [arquivo], title: assunto, text: mensagem };
      if (!(navigator as any).canShare(dados)) throw new Error('Este navegador não compartilha arquivos. Use WhatsApp ou E-mail.');
      await navigator.share(dados);
    } catch (e: any) {
      if (e?.name !== 'AbortError') setAviso(e?.message || 'Não foi possível compartilhar.');
    } finally {
      setOcupado(false);
    }
  };

  const campo = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)]" role="dialog" aria-modal="true" aria-labelledby="enviar-laudo-titulo">
      <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--blue)]/10 text-[var(--blue)]">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 id="enviar-laudo-titulo" className="text-[18px] font-bold">Enviar laudo ao cliente</h2>
              <p className="text-[var(--muted)] text-[12.5px] mt-0.5">
                {laudo.numero} · {cliente?.nomeFantasia || cliente?.razaoSocial || laudo.clienteNome}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto">
          {!linkPdf && (
            <p className="flex items-start gap-2 text-[12.5px] p-3 rounded-lg border border-amber-500/40 bg-amber-500/10">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                O PDF assinado não tem link público, então a mensagem não leva link do arquivo. No celular use
                "Compartilhar PDF"; no computador, baixe o PDF e anexe na conversa ou no e-mail.
              </span>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">WhatsApp</span>
              <input value={telefone} onChange={(e) => setTelefone(e.target.value)} className={campo} placeholder="(81) 99999-9999" inputMode="tel" />
            </label>
            <label className="block text-[12px] font-semibold">
              <span className="mb-1 block">E-mail</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} className={campo} placeholder="cliente@empresa.com.br" type="email" />
            </label>
          </div>

          <label className="block text-[12px] font-semibold">
            <span className="mb-1 flex items-center justify-between">
              <span>Mensagem</span>
              {mensagem !== textoBase && (
                <button type="button" onClick={() => setMensagem(textoBase)} className="text-[11.5px] font-medium text-[var(--blue)] hover:underline cursor-pointer">
                  Restaurar texto padrão
                </button>
              )}
            </span>
            <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={11} className={`${campo} font-normal text-[13px] leading-relaxed`} />
            <span className="block text-[11.5px] text-[var(--muted)] mt-1 font-normal">O mesmo texto vai no WhatsApp e no corpo do e-mail. Assunto: {assunto}</span>
          </label>

          {aviso && <p className="text-[12.5px] text-amber-700 dark:text-amber-400 font-medium" role="status">{aviso}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-[var(--line)]">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copiar} className="btn-tech sm text-[13px] px-3 py-2 inline-flex items-center gap-1.5">
              {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiado ? 'Copiado' : 'Copiar texto'}
            </button>
            <button type="button" onClick={baixar} disabled={ocupado} className="btn-tech sm text-[13px] px-3 py-2 inline-flex items-center gap-1.5">
              <Download className="w-4 h-4" /> Baixar PDF
            </button>
            {podeCompartilhar && (
              <button type="button" onClick={compartilhar} disabled={ocupado} className="btn-tech sm text-[13px] px-3 py-2 inline-flex items-center gap-1.5">
                <Share2 className="w-4 h-4" /> Compartilhar PDF
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={abrirEmail} disabled={!email.trim()} className="btn-tech text-[14px] px-4 py-2 inline-flex items-center gap-1.5 disabled:opacity-50">
              <Mail className="w-4 h-4" /> E-mail
            </button>
            <button type="button" onClick={abrirWhatsApp} className="btn-tech wa text-[14px] px-4 py-2 inline-flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
