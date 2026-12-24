import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit,
  Globe,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { TrabalhoPublicadoSite } from '../../types';
import { removerIdentificadores } from '../../lib/anonimizarPublicacao';
import {
  MAX_FOTOS_TRABALHO,
  TAMANHO_IDEAL_FOTO,
  carregarPublicacoesLocais,
  enviarDataUrlTrabalho,
  enviarImagemTrabalho,
  inferirCategoriaTrabalhoSite,
  sincronizarPublicacoesLocais,
} from '../../lib/trabalhosPublicados';

type PublicacaoLivre = TrabalhoPublicadoSite & {
  tipoPublicacao?: 'livre' | 'laudo';
  servicoNome?: string;
  subtipoNome?: string;
  nomeArquivosFoto?: string[];
};

interface FotoSelecionada {
  url: string;
  nomeArquivo: string;
}

interface Props {
  onToast: (mensagem: string) => void;
}

const ehLivre = (p: any): boolean => p?.tipoPublicacao === 'livre' || !p?.laudoId;
const novoId = () => `trab-livre-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const TrabalhosRealizadosView: React.FC<Props> = ({ onToast }) => {
  const { servicosCatalogo } = useData();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [todasPublicacoes, setTodasPublicacoes] = useState<PublicacaoLivre[]>(() => carregarPublicacoesLocais());
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [subtipoKey, setSubtipoKey] = useState('');
  const [titulo, setTitulo] = useState('');
  const [badge, setBadge] = useState('');
  const [norma, setNorma] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotos, setFotos] = useState<FotoSelecionada[]>([]);
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  const [progresso, setProgresso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const publicacoesLivres = useMemo(
    () => todasPublicacoes.filter(ehLivre),
    [todasPublicacoes]
  );

  const opcoesSubservicos = useMemo(
    () => servicosCatalogo.map((servico, sIdx) => ({
      servico,
      sIdx,
      subtipos: (servico.subtipos || []).map((sub, tIdx) => ({ sub, key: `${sIdx}:${tIdx}` })),
    })).filter(grupo => grupo.subtipos.length > 0),
    [servicosCatalogo]
  );

  useEffect(() => {
    let ativo = true;
    fetch('/api/trabalhos-publicados?painel=1')
      .then(r => r.ok ? r.json() : null)
      .then(json => {
        if (!ativo || !json || !Array.isArray(json.trabalhos)) return;
        if (json.trabalhos.length > 0) {
          setTodasPublicacoes(json.trabalhos);
          sincronizarPublicacoesLocais(json.trabalhos);
        }
      })
      .catch(() => {});
    return () => { ativo = false; };
  }, []);

  const limparForm = () => {
    setEditandoId(null);
    setSubtipoKey('');
    setTitulo('');
    setBadge('');
    setNorma('');
    setDescricao('');
    setFotos([]);
    setErro(null);
    setAviso(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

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

  // Texto do catálogo só entra na descrição quando a pessoa pede.
  const textoCatalogo = (() => {
    if (!subtipoKey) return '';
    const [sIdx, tIdx] = subtipoKey.split(':').map(Number);
    const detalhe = servicosCatalogo[sIdx]?.subtipos?.[tIdx]?.detalhe || '';
    return detalhe.length > 240 ? `${detalhe.slice(0, 237).trimEnd()}...` : detalhe;
  })();

  const handleSelecionarImagem = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(e.target.files || []);
    if (arquivos.length === 0) return;
    setErro(null);
    setAviso(null);
    const vagas = MAX_FOTOS_TRABALHO - fotos.length;
    if (vagas <= 0) {
      setErro(`O limite é de ${MAX_FOTOS_TRABALHO} imagens por publicação. Remova alguma antes de adicionar mais.`);
      e.target.value = '';
      return;
    }
    const selecionados = arquivos.slice(0, vagas);
    if (arquivos.length > vagas) {
      setAviso(`Adicionadas ${vagas} imagem(ns); o limite é de ${MAX_FOTOS_TRABALHO} por publicação.`);
    }
    setEnviandoImagem(true);
    const trabalhoId = editandoId || novoId();
    const falhas: string[] = [];
    // Cada foto é independente: uma que falhe não impede as outras de entrar.
    for (let i = 0; i < selecionados.length; i++) {
      const arquivo = selecionados[i];
      setProgresso(`${i + 1} de ${selecionados.length}`);
      try {
        const url = await enviarImagemTrabalho(arquivo, `${trabalhoId}-${Date.now()}-${i}`);
        setFotos(prev => [...prev, { url, nomeArquivo: arquivo.name }].slice(0, MAX_FOTOS_TRABALHO));
      } catch (err: any) {
        falhas.push(`${arquivo.name}: ${err?.message || 'falha no envio.'}`);
      }
    }
    if (falhas.length > 0) {
      setErro(`${falhas.length} de ${selecionados.length} imagem(ns) não entraram. ${falhas.join(' ')}`);
    }
    setProgresso('');
    setEnviandoImagem(false);
    e.target.value = '';
  };

  const handleRemoverFoto = (indice: number) => {
    setFotos(prev => prev.filter((_, i) => i !== indice));
    setErro(null);
  };

  const handleDefinirCapa = (indice: number) => {
    setFotos(prev => [prev[indice], ...prev.filter((_, i) => i !== indice)]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setAviso(null);

    const tituloLimpo = removerIdentificadores(titulo.trim());
    const normaLimpa = removerIdentificadores(norma.trim());
    const descricaoLimpa = removerIdentificadores(descricao.trim());

    if (!tituloLimpo) {
      setErro('Informe o título do trabalho (ou escolha um subserviço acima).');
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
    if (fotos.length === 0) {
      setErro('Selecione pelo menos uma imagem para a publicação.');
      return;
    }

    setSalvando(true);
    try {
      const id = editandoId || novoId();
      const fotosFinais: FotoSelecionada[] = [];

      // Publicações antigas podem ter a foto embutida (data:): ao salvar, ela vai para o Storage.
      for (let i = 0; i < fotos.length; i++) {
        let url = fotos[i].url;
        if (url.startsWith('data:image/')) {
          try {
            url = await enviarDataUrlTrabalho(url, fotos[i].nomeArquivo || `trabalho-${id}-${i}.jpg`, `${id}-${i}`);
          } catch (err: any) {
            throw new Error(`A foto ${i + 1} não foi enviada: ${err?.message || 'falha no envio.'} Nada foi publicado.`);
          }
        }
        fotosFinais.push({ url, nomeArquivo: fotos[i].nomeArquivo });
      }

      const infoCat = inferirCategoriaTrabalhoSite(`${tituloLimpo} ${normaLimpa} ${badge}`);
      const registroAnterior = editandoId ? todasPublicacoes.find(p => p.id === editandoId) : undefined;

      const publicacao: PublicacaoLivre = {
        ...(registroAnterior || {}),
        id,
        tipoPublicacao: 'livre',
        anonimo: true,
        titulo: tituloLimpo,
        badge: badge.trim() || infoCat.badge,
        norma: normaLimpa,
        // Sem subserviço escolhido, só usa um serviço do catálogo se o selo for o nome dele.
        escopo: (subtipoKey ? servicosCatalogo[Number(subtipoKey.split(':')[0])]?.nome : '')
          || servicosCatalogo.find(s => s.nome === badge.trim())?.nome
          || 'Trabalho técnico executado',
        prazo: '',
        resumo: descricaoLimpa,
        foto: fotosFinais[0].url,
        fotos: fotosFinais.map(f => f.url),
        categoriaFoto: infoCat.categoriaFoto,
        whatsappMsg: `Olá, Eng. Vitor Leonardo! Vi o trabalho "${tituloLimpo}" no site e gostaria de um orçamento similar.`,
        publicadoEm: registroAnterior?.publicadoEm || new Date().toISOString(),
        ...(subtipoKey ? {
          servicoNome: servicosCatalogo[Number(subtipoKey.split(':')[0])]?.nome,
          subtipoNome: servicosCatalogo[Number(subtipoKey.split(':')[0])]?.subtipos?.[Number(subtipoKey.split(':')[1])]?.nome,
        } : {}),
        nomeArquivosFoto: fotosFinais.map(f => f.nomeArquivo),
      };

      const resposta = await fetch('/api/trabalhos-publicados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trabalho: publicacao }),
      });
      if (!resposta.ok) {
        const json = await resposta.json().catch(() => ({}));
        throw new Error(json?.error || 'Não foi possível salvar a publicação no servidor.');
      }

      const proximaLista = [
        publicacao,
        ...todasPublicacoes.filter(p => p.id !== id && p.laudoId !== id),
      ];
      setTodasPublicacoes(proximaLista);
      sincronizarPublicacoesLocais(proximaLista);
      limparForm();
      onToast(editandoId
        ? 'Publicação atualizada em "Trabalhos realizados" no site!'
        : 'Publicado em "Trabalhos realizados" no site público!');
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível publicar. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const handleEditar = (pub: PublicacaoLivre) => {
    setEditandoId(pub.id);
    setTitulo(pub.titulo || '');
    setBadge(pub.badge || '');
    setNorma(pub.norma || '');
    setDescricao(pub.resumo || '');
    const urls = (Array.isArray(pub.fotos) && pub.fotos.length > 0 ? pub.fotos : pub.foto ? [pub.foto] : [])
      .slice(0, MAX_FOTOS_TRABALHO);
    setFotos(urls.map((url, i) => ({
      url,
      nomeArquivo: pub.nomeArquivosFoto?.[i] || (i === 0 ? pub.nomeArquivoFoto || '' : ''),
    })));
    setSubtipoKey('');
    setErro(null);
    setAviso(null);
    if (pub.subtipoNome) {
      const match = opcoesSubservicos
        .flatMap(g => g.subtipos)
        .find(s => s.sub.nome === pub.subtipoNome && s.sub.normaRef === pub.norma);
      if (match) setSubtipoKey(match.key);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemover = async (pub: PublicacaoLivre) => {
    if (!window.confirm(`Remover “${pub.titulo}” de "Trabalhos realizados" no site?`)) return;
    try {
      const resposta = await fetch('/api/trabalhos-publicados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ removerId: pub.id }),
      });
      if (!resposta.ok) throw new Error('Falha ao remover no servidor.');
      const proximaLista = todasPublicacoes.filter(p => p.id !== pub.id && p.laudoId !== pub.id);
      setTodasPublicacoes(proximaLista);
      sincronizarPublicacoesLocais(proximaLista);
      if (editandoId === pub.id) limparForm();
      onToast('Publicação removida do site.');
    } catch {
      setErro('Não foi possível remover a publicação. Tente novamente.');
    }
  };

  const inputClass = 'w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]';
  const labelClass = 'block text-[13px] font-semibold';

  return (
    <div className="space-y-6 max-w-[1200px]">
      {erro && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-600 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{erro}</span>
        </div>
      )}
      {aviso && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-700 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{aviso}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--blue)]">
            <Globe className="w-4 h-4" /> Publicações do site
          </p>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight">Trabalhos Realizados</h1>
          <p className="text-[var(--muted)] text-[14.5px] sm:text-[15.5px] mt-1 max-w-2xl">
            Publique uma ou mais imagens e uma descrição de qualquer trabalho executado, sem precisar ser um laudo. No site, as fotos aparecem em slide automático e selecionável em “Trabalhos realizados”.
          </p>
        </div>
        <span className="text-sm text-[var(--muted)]">
          <strong className="text-[var(--ink)]">{publicacoesLivres.length}</strong> publicação(ões)
        </span>
      </div>

      <form onSubmit={handleSubmit} className="bg-[var(--card)] border border-[var(--line)] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-[var(--blue)]/10 text-[var(--blue)]">
              {editandoId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </span>
            <h2 className="text-[17px] font-bold">{editandoId ? 'Editar publicação' : 'Nova publicação'}</h2>
          </div>
          {editandoId && (
            <button type="button" onClick={limparForm} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]">
              <X className="w-3.5 h-3.5" /> Cancelar edição
            </button>
          )}
        </div>

        {/* Imagens (galeria com slide no site) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Imagens do trabalho *</span>
            <span className="text-xs font-semibold text-[var(--muted)]">{fotos.length}/{MAX_FOTOS_TRABALHO} imagens</span>
          </div>

          {fotos.length === 0 ? (
            <div className="w-full sm:w-[280px] aspect-[16/10] rounded-xl border-2 border-dashed border-[var(--line)] bg-[var(--paper)] overflow-hidden flex items-center justify-center">
              <div className="text-center px-3 text-[var(--muted)]">
                <ImageIcon className="w-7 h-7 mx-auto mb-1.5 opacity-60" />
                <p className="text-xs font-medium m-0">Nenhuma imagem selecionada</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {fotos.map((foto, i) => (
                <div key={`${foto.url.slice(0, 60)}-${i}`} className="group/foto relative aspect-[16/10] rounded-lg border border-[var(--line)] bg-[var(--paper)] overflow-hidden">
                  <img src={foto.url} alt={foto.nomeArquivo || `Foto ${i + 1}`} title={foto.nomeArquivo} className="w-full h-full object-cover" />
                  {i === 0 && (
                    <span className="absolute left-1.5 bottom-1.5 rounded bg-[rgba(5,14,28,0.7)] px-1.5 py-0.5 text-[10px] font-bold text-white">Capa</span>
                  )}
                  <div className="absolute right-1 top-1 flex gap-1">
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDefinirCapa(i)}
                        disabled={salvando}
                        title="Definir como capa"
                        aria-label={`Definir foto ${i + 1} como capa`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[rgba(5,14,28,0.7)] text-white hover:bg-[rgba(5,14,28,0.95)]"
                      >
                        <Star className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoverFoto(i)}
                      disabled={salvando}
                      title="Remover imagem"
                      aria-label={`Remover foto ${i + 1}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[rgba(5,14,28,0.7)] text-white hover:bg-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleSelecionarImagem}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={enviandoImagem || salvando || fotos.length >= MAX_FOTOS_TRABALHO}
              className="btn-tech text-sm px-4 py-2 inline-flex items-center gap-2"
            >
              {enviandoImagem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>
                {enviandoImagem
                  ? `Enviando ${progresso}...`
                  : fotos.length >= MAX_FOTOS_TRABALHO
                    ? 'Limite de imagens atingido'
                    : fotos.length > 0
                      ? 'Adicionar mais imagens'
                      : 'Selecionar imagens'}
              </span>
            </button>
            <p className="text-xs text-[var(--muted)] m-0">
              Selecione várias fotos de uma vez (até {MAX_FOTOS_TRABALHO}; JPG, PNG ou WebP, até 12 MB cada). Tamanho ideal: {TAMANHO_IDEAL_FOTO}, na horizontal. A primeira é a capa; no site as imagens passam automaticamente em slide e também podem ser selecionadas.
            </p>
          </div>
        </div>

        {/* Subserviços cadastrados no Painel > Serviços */}
        <label className={labelClass}>
          <span className="mb-1 block">Abrir opções dos subserviços que você faz <span className="font-normal text-[var(--muted)]">(preenche título e normas automaticamente)</span></span>
          <select
            value={subtipoKey}
            onChange={e => handleSelecionarSubservico(e.target.value)}
            className={inputClass}
          >
            <option value="">Selecionar um subserviço... (ou preencher livremente abaixo)</option>
            {opcoesSubservicos.map(grupo => (
              <optgroup key={grupo.sIdx} label={grupo.servico.nome}>
                {grupo.subtipos.map(({ sub, key }) => (
                  <option key={key} value={key}>{sub.nome}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className={labelClass}>
            <span className="mb-1 block">Título *</span>
            <input
              type="text"
              value={titulo}
              onChange={e => { setTitulo(e.target.value); setErro(null); }}
              placeholder="Ex.: Inspeção de Vaso de Pressão NR-13"
              className={inputClass}
              required
            />
          </label>
          <label className={labelClass}>
            <span className="mb-1 block">Normas *</span>
            <input
              type="text"
              value={norma}
              onChange={e => { setNorma(e.target.value); setErro(null); }}
              placeholder="Ex.: NR-13 · ABNT NBR 16401"
              className={inputClass}
              required
            />
          </label>
        </div>

        <label className={labelClass}>
          <span className="mb-1 block">Descrição breve *</span>
          <textarea
            value={descricao}
            onChange={e => { setDescricao(e.target.value); setErro(null); }}
            rows={3}
            maxLength={500}
            placeholder="Descreva em poucas linhas o trabalho realizado, sem citar o cliente, placa ou identificações internas."
            className={`${inputClass} resize-y`}
            required
          />
          <span className="text-[11px] font-normal text-[var(--muted)]">{descricao.length}/500 · não informe nome de empresa, placa ou CNPJ</span>
        </label>
        {textoCatalogo && !descricao.trim() && (
          <button type="button" onClick={() => { setDescricao(textoCatalogo); setErro(null); }} className="text-xs font-semibold text-[var(--blue)] hover:underline">
            Usar o texto do catálogo deste serviço
          </button>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--line)]">
          {editandoId && (
            <button type="button" onClick={limparForm} className="btn-tech text-sm px-4 py-2">Cancelar</button>
          )}
          <button
            type="submit"
            disabled={salvando || enviandoImagem}
            className="btn-tech pri text-sm px-5 py-2 inline-flex items-center gap-2"
          >
            {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            <span>{salvando ? 'Publicando...' : editandoId ? 'Salvar alterações' : 'Publicar'}</span>
          </button>
        </div>
      </form>

      {/* Publicações existentes */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Publicações no site</h2>
        {publicacoesLivres.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--card)] p-8 text-center text-sm text-[var(--muted)]">
            Nenhum trabalho livre publicado ainda. Use o formulário acima para publicar o primeiro.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicacoesLivres.map(pub => (
              <article key={pub.id} className="bg-[var(--card)] border border-[var(--line)] rounded-xl overflow-hidden flex flex-col">
                <div className="relative aspect-[16/10] bg-[#DCE6F2] overflow-hidden">
                  {pub.foto && <img src={pub.foto} alt={pub.titulo} className="w-full h-full object-cover" />}
                  {(pub.fotos?.length || 1) > 1 && (
                    <span className="absolute right-2 top-2 rounded-full bg-[rgba(5,14,28,0.7)] px-2 py-0.5 text-[11px] font-semibold text-white">
                      {pub.fotos!.length} fotos
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-[12px] font-semibold text-[var(--green)] mb-1">{pub.badge}</p>
                  <h3 className="text-[15.5px] font-bold leading-snug">{pub.titulo}</h3>
                  <p className="text-xs text-[var(--muted)] mt-1">{pub.norma}</p>
                  <p className="text-[13px] text-[var(--muted)] mt-2 leading-relaxed line-clamp-3">{pub.resumo}</p>
                  <div className="mt-auto pt-3 flex items-center gap-2 border-t border-[var(--line)]">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mr-auto">
                      <CheckCircle2 className="w-3.5 h-3.5" /> No site
                    </span>
                    <button type="button" onClick={() => handleEditar(pub)} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue)] hover:underline">
                      <Edit className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button type="button" onClick={() => handleRemover(pub)} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                      <Trash2 className="w-3.5 h-3.5" /> Remover
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
