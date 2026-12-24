import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Globe, Loader2, Upload, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ChecklistCampo, Cliente, EvidenciaFoto, Laudo, TrabalhoPublicadoSite } from '../../types';
import { escopoPublicoPadrao, removerIdentificadores, resumoPublicoPadrao } from '../../lib/anonimizarPublicacao';
import {
  MAX_FOTOS_TRABALHO,
  TAMANHO_IDEAL_FOTO,
  ehUrlFotoUtilizavel,
  enviarImagemTrabalho,
  inferirCategoriaTrabalhoSite,
} from '../../lib/trabalhosPublicados';
import { FotoSelecionada, GaleriaFotosTrabalho } from './GaleriaFotosTrabalho';

interface FormularioProps {
  laudo: Laudo;
  cliente?: Cliente;
  publicacaoExistente?: Partial<TrabalhoPublicadoSite> | null;
  onClose: () => void;
  /** Deve lançar erro se a publicação não for gravada: o modal continua aberto com o motivo. */
  onConfirm: (trabalho: TrabalhoPublicadoSite) => Promise<void>;
}

interface PublicarNoSiteModalProps extends Omit<FormularioProps, 'laudo'> {
  isOpen: boolean;
  laudo: Laudo | null;
}

const MAX_DESCRICAO = 500;

function limparCodigoLaudoDoTitulo(texto: string): string {
  return texto
    .replace(/\s*[·•\-–]\s*(?:LAR|VL|NR\d+|VEIC(?:-[A-Z]+)?|LAU)-\d{4}-\d+\s*$/i, '')
    .trim();
}

/** Todas as fotos do laudo, sem repetição: seções, itens, anexos, capa e checklist de campo de origem. */
function reunirFotosDoLaudo(laudo: Laudo, checklist?: ChecklistCampo): FotoSelecionada[] {
  const fotos = new Map<string, FotoSelecionada>();
  const incluir = (url: string | undefined, nome: string) => {
    const limpa = (url || '').trim();
    if (ehUrlFotoUtilizavel(limpa) && !fotos.has(limpa)) fotos.set(limpa, { url: limpa, nomeArquivo: nome });
  };
  const incluirEvidencias = (lista: EvidenciaFoto[] | undefined, nome: string) =>
    (lista || []).forEach(f => incluir(f.url, f.titulo || f.legenda || f.descricao || nome));

  incluir(laudo.capaFotoUrl, laudo.capaFotoLegenda || 'Capa do laudo');
  (laudo.secoes || []).forEach(secao => {
    incluirEvidencias(secao.fotos, secao.titulo || 'Foto do laudo');
    (secao.itens || []).forEach(item => incluirEvidencias(item.fotos, item.requisito || 'Foto do laudo'));
  });
  incluirEvidencias(laudo.anexosFotos, 'Registro fotográfico');
  [...(checklist?.itens || []), ...(checklist?.itensExtras || [])].forEach(item => {
    const nome = item.descricao || 'Foto do checklist';
    incluirEvidencias(item.fotos, nome);
    (item.fotosVinculadas || []).forEach(f => incluir(f.url, f.descricao || nome));
    (item.fotosUrls || []).forEach(url => incluir(url, nome));
    incluir(item.fotoUrl, nome);
  });
  return Array.from(fotos.values());
}

export const PublicarNoSiteModal: React.FC<PublicarNoSiteModalProps> = ({ isOpen, laudo, ...resto }) =>
  // Montado a cada abertura: a sincronização dos dados em segundo plano não apaga o que foi digitado.
  isOpen && laudo ? <FormularioPublicacao key={laudo.id} laudo={laudo} {...resto} /> : null;

const FormularioPublicacao: React.FC<FormularioProps> = ({
  laudo,
  cliente,
  publicacaoExistente,
  onClose,
  onConfirm,
}) => {
  const { servicosCatalogo, checklistsCampo } = useData();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const termosPrivados = [
    cliente?.razaoSocial,
    cliente?.nomeFantasia,
    laudo.clienteNome && !/^cliente$/i.test(laudo.clienteNome.trim()) ? laudo.clienteNome : '',
    laudo.ativoIdentificacao,
    laudo.clienteCnpj,
  ];
  const limpar = (texto: string) => removerIdentificadores(texto.trim(), termosPrivados);
  const tipoLaudo = limparCodigoLaudoDoTitulo(laudo.tipo || 'Laudo técnico');
  const cidade = cliente?.endereco?.cidade;
  const estado = cliente?.endereco?.estado;
  // Publicações antigas (sem a marca "anonimo") podiam citar o cliente: o texto delas não é reaproveitado.
  const anterior = publicacaoExistente?.anonimo ? publicacaoExistente : null;

  const [subtipoKey, setSubtipoKey] = useState('');
  const [titulo, setTitulo] = useState(() => limpar(limparCodigoLaudoDoTitulo(publicacaoExistente?.titulo || tipoLaudo)));
  const [badge, setBadge] = useState(publicacaoExistente?.badge || '');
  const [norma, setNorma] = useState(publicacaoExistente?.norma || laudo.normasReferencia || '');
  const [descricao, setDescricao] = useState(anterior?.resumo || '');
  const [fotos, setFotos] = useState<FotoSelecionada[]>(() => {
    const urls = publicacaoExistente?.fotos?.length ? publicacaoExistente.fotos : [publicacaoExistente?.foto];
    return urls.filter(ehUrlFotoUtilizavel).slice(0, MAX_FOTOS_TRABALHO).map(url => ({ url, nomeArquivo: '' }));
  });
  const [fotosQuebradas, setFotosQuebradas] = useState<string[]>([]);
  const [progresso, setProgresso] = useState('');
  const [publicando, setPublicando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const fotosDoLaudo = useMemo(() => {
    const checklist = checklistsCampo.find(
      c => c.id === laudo.checklistCampoOrigemId || c.vinculadoALaudoId === laudo.id
    );
    return reunirFotosDoLaudo(laudo, checklist);
  }, [laudo, checklistsCampo]);
  const fotosDisponiveis = fotosDoLaudo.filter(f => !fotosQuebradas.includes(f.url));

  const enviando = Boolean(progresso);
  const ocupado = enviando || publicando;
  const limiteAtingido = fotos.length >= MAX_FOTOS_TRABALHO;

  const handleSelecionarSubservico = (key: string) => {
    setSubtipoKey(key);
    setErro(null);
    if (!key) return;
    const [sIdx, tIdx] = key.split(':').map(Number);
    const servico = servicosCatalogo[sIdx];
    const sub = servico?.subtipos?.[tIdx];
    if (!sub) return;
    setTitulo(sub.nome);
    setNorma(sub.normaRef || servico.norma || '');
    setBadge(servico.nome);
  };

  const alternarFotoDoLaudo = (foto: FotoSelecionada) => {
    setErro(null);
    setFotos(prev => prev.some(f => f.url === foto.url)
      ? prev.filter(f => f.url !== foto.url)
      : [...prev, foto].slice(0, MAX_FOTOS_TRABALHO));
  };

  const handleEnviarArquivos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const entrada = e.target;
    const arquivos = Array.from(entrada.files || []);
    if (arquivos.length === 0) return;
    setErro(null);
    const selecionados = arquivos.slice(0, MAX_FOTOS_TRABALHO - fotos.length);
    const avisos: string[] = [];
    for (let i = 0; i < selecionados.length; i++) {
      const arquivo = selecionados[i];
      setProgresso(`${i + 1} de ${selecionados.length}`);
      try {
        const url = await enviarImagemTrabalho(arquivo, `${laudo.id}-${Date.now()}-${i}`);
        setFotos(prev => [...prev, { url, nomeArquivo: arquivo.name }].slice(0, MAX_FOTOS_TRABALHO));
      } catch (err: any) {
        avisos.push(`${arquivo.name}: ${err?.message || 'falha no envio.'}`);
      }
    }
    if (arquivos.length > selecionados.length) {
      avisos.push(`O limite é de ${MAX_FOTOS_TRABALHO} imagens; ${arquivos.length - selecionados.length} ficaram de fora.`);
    }
    if (avisos.length > 0) setErro(avisos.join(' '));
    setProgresso('');
    entrada.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    const tituloLimpo = limpar(titulo);
    const normaLimpa = limpar(norma);
    const descricaoLimpa = limpar(descricao);
    if (fotos.length === 0) {
      setErro('Selecione pelo menos uma foto do laudo ou envie uma imagem.');
      return;
    }
    if (!tituloLimpo) {
      setErro('Informe o título do trabalho.');
      return;
    }
    if (!normaLimpa) {
      setErro('Informe as normas aplicáveis.');
      return;
    }
    if (!descricaoLimpa) {
      setErro('Escreva uma descrição breve do trabalho.');
      return;
    }

    setPublicando(true);
    try {
      const urls: string[] = [];
      for (let i = 0; i < fotos.length; i++) {
        let { url } = fotos[i];
        // Foto ainda embutida no laudo (data:): vai para o Storage, porque a publicação tem limite de 1 MB.
        if (url.startsWith('data:image/')) {
          try {
            const blob = await (await fetch(url)).blob();
            url = await enviarImagemTrabalho(new File([blob], `foto-${i + 1}.jpg`, { type: blob.type }), `${laudo.id}-${i}`);
          } catch (err: any) {
            throw new Error(`A foto ${i + 1} não foi enviada: ${err?.message || 'falha no envio.'} Nada foi publicado.`);
          }
        }
        urls.push(url);
      }

      const infoCat = inferirCategoriaTrabalhoSite(`${laudo.tipo || ''} ${tituloLimpo} ${normaLimpa}`);
      await onConfirm({
        id: laudo.id,
        laudoId: laudo.id,
        anonimo: true,
        titulo: tituloLimpo,
        badge: badge.trim() || infoCat.badge,
        norma: normaLimpa,
        escopo: limpar(anterior?.escopo || '') || escopoPublicoPadrao(cidade, estado),
        prazo: 'ART registrada no CREA-PE',
        resumo: descricaoLimpa,
        ...(cidade ? { local: estado ? `${cidade} · ${estado}` : cidade } : {}),
        foto: urls[0],
        fotos: urls,
        categoriaFoto: infoCat.categoriaFoto,
        whatsappMsg: `Olá, Eng. Vitor Leonardo! Vi o trabalho "${tituloLimpo}" no site e gostaria de um orçamento similar.`,
        publicadoEm: publicacaoExistente?.publicadoEm || new Date().toISOString(),
      });
      onClose();
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível publicar. Tente novamente.');
      setPublicando(false);
    }
  };

  const inputClass = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]';
  const labelClass = 'block text-[13px] font-semibold';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[rgba(5,14,28,0.74)] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-publicar-site-titulo"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[var(--line)]">
          <div className="min-w-0">
            <h2 id="modal-publicar-site-titulo" className="text-[19px] font-bold leading-snug">
              {publicacaoExistente ? 'Editar publicação no site' : 'Publicar no site'}
            </h2>
            <p className="text-[13px] text-[var(--muted)] mt-0.5 mb-0">
              Laudo {laudo.numero || 'sem número'}. Aparece em “Trabalhos realizados”, na página inicial.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={ocupado}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--paper)] transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Imagens da publicação *</span>
              <span className="text-xs font-semibold text-[var(--muted)]">{fotos.length}/{MAX_FOTOS_TRABALHO} imagens</span>
            </div>

            {fotos.length > 0 && (
              <GaleriaFotosTrabalho
                fotos={fotos}
                desabilitado={ocupado}
                onDefinirCapa={i => setFotos(prev => [prev[i], ...prev.filter((_, j) => j !== i)])}
                onRemover={i => setFotos(prev => prev.filter((_, j) => j !== i))}
              />
            )}

            {fotosDisponiveis.length > 0 ? (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3">
                <p className="text-xs font-semibold text-[var(--muted)] mt-0 mb-2">
                  Fotos deste laudo ({fotosDisponiveis.length}): toque nas que quer publicar
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[230px] overflow-y-auto">
                  {fotosDisponiveis.map((foto, i) => {
                    const posicao = fotos.findIndex(f => f.url === foto.url);
                    const marcada = posicao >= 0;
                    return (
                      <button
                        key={foto.url}
                        type="button"
                        onClick={() => alternarFotoDoLaudo(foto)}
                        disabled={ocupado || (!marcada && limiteAtingido)}
                        aria-pressed={marcada}
                        aria-label={`Foto ${i + 1} do laudo: ${foto.nomeArquivo}`}
                        title={foto.nomeArquivo}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          marcada
                            ? 'border-[var(--blue)]'
                            : `border-transparent hover:border-[var(--blue)]/60 ${limiteAtingido ? 'opacity-40' : ''}`
                        }`}
                      >
                        <img
                          src={foto.url}
                          alt=""
                          loading="lazy"
                          onError={() => setFotosQuebradas(prev => [...prev, foto.url])}
                          className="w-full h-full object-cover"
                        />
                        {marcada && (
                          <span className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--blue)] text-white">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--paper)] p-4 m-0 text-center text-xs text-[var(--muted)]">
                Este laudo não tem fotos disponíveis no painel. Envie as imagens do seu computador ou celular.
              </p>
            )}

            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleEnviarArquivos} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={ocupado || limiteAtingido}
              className="btn-tech text-sm px-4 py-2 inline-flex items-center gap-2"
            >
              {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{enviando ? `Enviando ${progresso}...` : limiteAtingido ? 'Limite de imagens atingido' : 'Enviar outras imagens'}</span>
            </button>
            <p className="text-xs text-[var(--muted)] m-0">
              A primeira é a capa. Tamanho ideal: {TAMANHO_IDEAL_FOTO}, na horizontal. Evite fotos em que apareçam placa, nome da empresa ou pessoas: a imagem é publicada como está.
            </p>
          </section>

          <label className={labelClass}>
            <span className="mb-1 block">Subserviço <span className="font-normal text-[var(--muted)]">(opcional, preenche título e normas)</span></span>
            <select value={subtipoKey} onChange={e => handleSelecionarSubservico(e.target.value)} className={inputClass}>
              <option value="">Manter os dados do laudo</option>
              {servicosCatalogo.map((servico, sIdx) => (servico.subtipos || []).length > 0 && (
                <optgroup key={sIdx} label={servico.nome}>
                  {servico.subtipos!.map((sub, tIdx) => (
                    <option key={tIdx} value={`${sIdx}:${tIdx}`}>{sub.nome}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className={labelClass}>
              <span className="mb-1 block">Título *</span>
              <input type="text" value={titulo} onChange={e => setTitulo(e.target.value)} className={inputClass} required />
            </label>
            <label className={labelClass}>
              <span className="mb-1 block">Normas *</span>
              <input
                type="text"
                value={norma}
                onChange={e => setNorma(e.target.value)}
                placeholder="Ex.: NR-13 · ABNT NBR 16401"
                className={inputClass}
                required
              />
            </label>
          </div>

          <div>
            <label className={labelClass}>
              <span className="mb-1 block">Descrição breve *</span>
              <textarea
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
                rows={3}
                maxLength={MAX_DESCRICAO}
                placeholder="Descreva em poucas linhas o trabalho realizado."
                className={`${inputClass} resize-y`}
                required
              />
              <span className="text-[11px] font-normal text-[var(--muted)]">
                {descricao.length}/{MAX_DESCRICAO} · nome do cliente, placa, CNPJ e número do laudo são retirados do texto ao publicar
              </span>
            </label>
            {/* A retirada automática pode deixar a frase quebrada: mostra o resultado antes de publicar. */}
            {[titulo, descricao].some(t => limpar(t) !== t.trim()) && (
              <p role="status" className="mt-2 mb-0 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-[var(--ink)]">
                Há dado identificável no texto. No site ficará: <strong>{limpar(titulo)}</strong>. {limpar(descricao)}
              </p>
            )}
            {!descricao.trim() && (
              <button
                type="button"
                onClick={() => setDescricao(resumoPublicoPadrao(limpar(titulo) || tipoLaudo, cidade, estado).slice(0, MAX_DESCRICAO))}
                className="mt-1 text-xs font-semibold text-[var(--blue)] hover:underline"
              >
                Usar um texto sugerido
              </button>
            )}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[var(--line)] space-y-3">
          {erro && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-600 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={onClose} disabled={ocupado} className="btn-tech text-sm px-4 py-2">Cancelar</button>
            <button type="submit" disabled={ocupado} className="btn-tech pri text-sm px-5 py-2 inline-flex items-center gap-2">
              {publicando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
              <span>{publicando ? 'Publicando...' : publicacaoExistente ? 'Salvar alterações' : 'Publicar'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
