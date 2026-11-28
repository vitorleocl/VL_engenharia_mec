/**
 * Arquivo completo do laudo para o Agent IA VL (fora do site).
 *
 * O Agent IA VL não acessa o Firebase, então tudo o que ele precisa para montar o
 * PDF final vai dentro de um único arquivo .json: cliente, ativo, vistoria, checklist,
 * não conformidades, dados de emissão e as fotos (reduzidas e embutidas como data URL).
 */
import { getBlob, ref as storageRef } from 'firebase/storage';
import { storage } from './firebase';
import { lerPdfIndexedDb } from './pdfStorage';
import type { Laudo, ChecklistCampo, EvidenciaFoto } from '../types';

const LADO_MAX_FOTO = 1400;
const QUALIDADE_FOTO = 0.74;
const LIMITE_FOTOS = 80;
const LIMITE_ART_BYTES = 8 * 1024 * 1024;

const semHtml = (h?: string) => (h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    leitor.readAsDataURL(blob);
  });
}

/** Baixa um arquivo do site (Storage, data URL, IndexedDB ou link) como Blob. */
async function obterBlob(url: string, laudoId: string): Promise<Blob> {
  if (url.startsWith('data:')) return (await fetch(url)).blob();
  if (url.startsWith('idb://')) {
    const blob = await lerPdfIndexedDb(url.slice('idb://'.length) || laudoId);
    if (!blob) throw new Error('Arquivo local não encontrado neste navegador.');
    return blob;
  }
  const tentativas: (() => Promise<Blob>)[] = [];
  if (/^https:\/\/(firebasestorage|storage)\.googleapis\.com\//i.test(url)) {
    tentativas.push(() => getBlob(storageRef(storage, url)));
  }
  if (url.startsWith('http')) {
    tentativas.push(async () => {
      const r = await fetch(`${window.location.origin}/api/proxy-image?url=${encodeURIComponent(url)}`, { credentials: 'omit' });
      if (!r.ok) throw new Error(`Resposta ${r.status}`);
      return r.blob();
    });
  }
  tentativas.push(async () => {
    const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!r.ok) throw new Error(`Resposta ${r.status}`);
    return r.blob();
  });
  let erro: unknown = null;
  for (const t of tentativas) {
    try { return await t(); } catch (e) { erro = e; }
  }
  throw erro instanceof Error ? erro : new Error('Não foi possível baixar o arquivo.');
}

/** Reduz a foto para no máximo LADO_MAX_FOTO px e devolve um JPEG em data URL. */
async function fotoReduzida(url: string, laudoId: string): Promise<string> {
  const blob = await obterBlob(url, laudoId);
  if (!blob.type.startsWith('image/')) throw new Error('O arquivo não é uma imagem.');
  const original = await blobParaDataUrl(blob);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Imagem inválida.'));
    im.src = original;
  });
  const escala = Math.min(1, LADO_MAX_FOTO / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
  const ctx = canvas.getContext('2d');
  if (!ctx) return original;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', QUALIDADE_FOTO);
}

type ItemPacote = { item: string; status: string; obs?: string; numero?: string; norma?: string; gravidade?: string };
type FotoPendente = { url: string; legenda?: string; item: number | null; capa?: boolean; origem: string };

export interface OpcoesPacote {
  laudo: Laudo;
  tipoNome?: string;
  catNome?: string;
  subNome?: string;
  normas?: string;
  cliente?: any;
  ativo?: any;
  checklistOrigem?: ChecklistCampo | null;
  camposDoTipo?: any[];
}

/** Pacote só com texto (cabe na área de transferência). */
export function montarPacoteAgenteBase(o: OpcoesPacote) {
  const { laudo: l, cliente, ativo } = o;
  const contato = cliente?.contatos?.[0];
  const checklist: ItemPacote[] = [];
  const fotos: FotoPendente[] = [];

  l.secoes.forEach((sc) => {
    (sc.itens || []).forEach((i) => {
      const idx = checklist.length;
      checklist.push({ item: i.requisito, status: i.status, obs: i.observacao, norma: i.normaRef, gravidade: i.gravidade });
      (i.fotos || []).forEach((f) => fotos.push({ url: f.url, legenda: f.legenda || f.titulo || f.descricao, item: idx, origem: 'item' }));
    });
  });

  // Laudo sem itens próprios: usa o checklist de campo que originou o laudo.
  const chk = o.checklistOrigem;
  if (!checklist.length && chk) {
    [...(chk.itens || []), ...(chk.itensExtras || [])].forEach((i) => {
      const idx = checklist.length;
      const valor = i.tipoResposta && i.tipoResposta !== 'conformidade' && i.valor != null && i.valor !== '' ? `Valor: ${i.valor}${i.unidade ? ' ' + i.unidade : ''}. ` : '';
      checklist.push({
        item: i.descricao || i.campo || '',
        status: i.status,
        obs: (valor + (i.observacao || '')).trim() || undefined,
        numero: i.numero || i.codigoItem,
        norma: i.referenciaNormativa || i.criterioReferencia,
        gravidade: i.criticidade,
      });
      const urls: { url: string; legenda?: string }[] = [
        ...(i.fotos || []).map((f: EvidenciaFoto) => ({ url: f.url, legenda: f.legenda || f.descricao })),
        ...(i.fotosVinculadas || []).map((f) => ({ url: f.url, legenda: f.descricao })),
        ...(i.fotosUrls || []).map((url) => ({ url })),
        ...(i.fotoUrl ? [{ url: i.fotoUrl }] : []),
      ];
      urls.forEach((f) => fotos.push({ ...f, item: idx, origem: 'checklist' }));
    });
  }

  l.secoes.forEach((sc) => (sc.fotos || []).forEach((f) => fotos.push({ url: f.url, legenda: f.legenda || f.titulo || sc.titulo, item: null, origem: 'secao' })));
  (l.anexosFotos || []).forEach((f) => fotos.push({ url: f.url, legenda: f.legenda || f.titulo || f.descricao, item: null, origem: 'anexo' }));
  if (l.capaFotoUrl) fotos.unshift({ url: l.capaFotoUrl, legenda: l.capaFotoLegenda, item: null, capa: true, origem: 'capa' });

  const pacote = {
    formato: 'vl-laudo-pacote',
    versao: 2,
    geradoEm: new Date().toISOString(),
    laudoId: l.id,
    numero: l.numero,
    tipo: o.tipoNome,
    categoria: o.catNome,
    subcategoria: o.subNome,
    normas: o.normas || '',
    cliente: {
      nome: cliente?.razaoSocial || l.clienteNome,
      cnpj: cliente?.cnpj || cliente?.cpfCnpj || l.clienteCnpj,
      endereco: l.clienteEndereco,
      contato: l.clienteContato || contato?.nome,
      contatoCargo: l.clienteContatoCargo || contato?.cargo,
      telefone: l.clienteContatoTelefone || contato?.telefone,
      email: l.clienteContatoEmail || contato?.email,
    },
    ativo: {
      identificacao: ativo?.identificacao || l.ativoIdentificacao,
      fabricante: l.ativoFabricante, modelo: l.ativoModelo, serie: l.ativoNumeroSerie,
      capacidade: l.ativoCapacidade, ano: l.ativoAno,
    },
    vistoria: { data: l.dataInspecao, local: l.localVistoria, acompanhante: l.acompanhanteVistoria, acompanhanteCargo: l.acompanhanteCargo },
    responsavel: { nome: l.responsavelNome, crea: l.responsavelCrea },
    revisao: l.revisao,
    emitidoEm: l.emitidoEm,
    artNumero: l.artNumero,
    codigoVerificacao: l.codigoVerificacao,
    parecer: l.parecer,
    justificativaParecer: l.justificativaParecer,
    metodo: l.metodo,
    premissasLimitacoes: l.premissasLimitacoes,
    proximaInspecaoData: l.proximaInspecaoData,
    instrumentos: l.instrumentos || [],
    camposDoTipo: o.camposDoTipo || [],
    checklistOrigem: chk ? { numero: chk.numero, data: chk.dataPreenchimento, responsavel: chk.responsavelNome } : undefined,
    checklist: checklist.slice(0, 300),
    naoConformidades: (l.naoConformidadesEstruturadas || []).map((n) => ({
      id: n.id,
      titulo: n.titulo,
      descricao: n.descricao,
      risco: n.classificacaoRisco || n.risco,
      acao: n.acaoRecomendada,
      prazo: n.prazoAdequacao || n.prazo,
      item: n.itemRef || n.item,
    })),
    secoes: l.secoes
      .filter((sc) => !sc.ocultaNoPdf)
      .map((sc) => ({ id: sc.id, titulo: sc.titulo, tipo: sc.tipo, textoAtual: semHtml(sc.conteudoHtml).slice(0, 1500) })),
  };
  return { pacote, fotos };
}

export interface ResultadoArquivo {
  json: string;
  fotosIncluidas: number;
  fotosFalharam: number;
  artIncluida: boolean;
}

/** Pacote completo: o pacote base mais fotos e ART embutidas. */
export async function montarArquivoAgenteCompleto(o: OpcoesPacote, aoProgredir?: (feito: number, total: number) => void): Promise<ResultadoArquivo> {
  const { pacote, fotos } = montarPacoteAgenteBase(o);
  const vistas = new Set<string>();
  const unicas = fotos.filter((f) => f.url && !vistas.has(f.url) && vistas.add(f.url)).slice(0, LIMITE_FOTOS);
  const saida: { dataUrl: string; legenda?: string; item: number | null; capa?: boolean; origem: string }[] = [];
  let falhas = 0;
  for (let i = 0; i < unicas.length; i++) {
    aoProgredir?.(i, unicas.length);
    const f = unicas[i];
    try {
      saida.push({ dataUrl: await fotoReduzida(f.url, o.laudo.id), legenda: f.legenda, item: f.item, capa: f.capa, origem: f.origem });
    } catch {
      falhas += 1;
    }
  }
  aoProgredir?.(unicas.length, unicas.length);

  let art: { nome?: string; tipo?: string; dataUrl: string } | undefined;
  if (o.laudo.artArquivoUrl) {
    try {
      const blob = await obterBlob(o.laudo.artArquivoUrl, o.laudo.id);
      if (blob.size <= LIMITE_ART_BYTES) {
        const ehPdf = blob.type === 'application/pdf' || o.laudo.artTipoArquivo === 'pdf';
        const dados = await blobParaDataUrl(ehPdf && blob.type !== 'application/pdf' ? new Blob([blob], { type: 'application/pdf' }) : blob);
        art = { nome: o.laudo.artNomeArquivo, tipo: ehPdf ? 'pdf' : 'imagem', dataUrl: dados };
      }
    } catch {
      art = undefined;
    }
  }

  const completo = { ...pacote, completo: true, fotos: saida, artArquivo: art };
  return { json: JSON.stringify(completo), fotosIncluidas: saida.length, fotosFalharam: falhas, artIncluida: !!art };
}
