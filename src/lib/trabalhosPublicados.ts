import { redimensionarImagemArquivo } from './imageUtils';
import { TrabalhoPublicadoSite } from '../types';

/** Chave compartilhada entre o site público e o painel para atualizações instantâneas. */
export const PUBLICADOS_STORAGE_KEY = 'vl-publicados';
export const PUBLICADOS_UPDATED_EVENT = 'vl-publicados-updated';
export const MAX_FOTOS_TRABALHO = 10;

/** Aceita URLs públicas (https, /assets/..., /api/...) e data URL de fallback local. */
export function ehUrlFotoUtilizavel(valor: any): valor is string {
  return typeof valor === 'string'
    && /^(https:\/\/|data:image\/|\/(?!\/))/.test(valor.trim());
}

/** Galeria normalizada de uma publicação, sempre com ao menos a foto de capa/fallback. */
export function normalizarFotosPublicacao(raw: any, fallback: string): string[] {
  const vistas = new Set<string>();
  const candidatos = [
    ...(Array.isArray(raw?.fotos) ? raw.fotos : []),
    raw?.foto,
    fallback,
  ];
  for (const item of candidatos) {
    if (ehUrlFotoUtilizavel(item)) vistas.add(item.trim());
    if (vistas.size >= MAX_FOTOS_TRABALHO) break;
  }
  return Array.from(vistas);
}

/** Categoria usada para escolher a imagem padrão quando nenhuma foto é enviada. */
export function inferirCategoriaTrabalhoSite(
  texto: string
): { categoriaFoto: TrabalhoPublicadoSite['categoriaFoto']; badge: string; normaPadrao: string } {
  const t = texto.toLowerCase();
  if (t.includes('munck') || t.includes('guindaste') || t.includes('guindauto') || t.includes('ponte rolante') || t.includes('içamento') || t.includes('icamento') || t.includes('eleva')) {
    return { categoriaFoto: 'munck', badge: 'Içamento & Carga', normaPadrao: 'NR-11 · NBR 14768' };
  }
  if (t.includes('pmoc') || t.includes('climatiza') || t.includes('ar-condicionado') || t.includes('hvac') || t.includes('exaust')) {
    return { categoriaFoto: 'pmoc', badge: 'Climatização Legal', normaPadrao: 'Lei 13.589/2018 · NBR 16401' };
  }
  if (t.includes('playground') || t.includes('brinquedo') || t.includes('parque infantil') || t.includes('16071')) {
    return { categoriaFoto: 'playground', badge: 'Segurança Infantil', normaPadrao: 'ABNT NBR 16071' };
  }
  if (t.includes('perícia') || t.includes('pericia') || t.includes('veicular') || t.includes('automot') || t.includes('monta') || t.includes('causa raiz') || t.includes('sinistr')) {
    return { categoriaFoto: 'pericia', badge: 'Perícia Técnica', normaPadrao: 'CONTRAN · ABNT' };
  }
  if (t.includes('escavadeira') || t.includes('pá carregadeira') || t.includes('retroescavadeira') || t.includes('trator') || t.includes('pesad') || t.includes('linha amarela') || t.includes('empilhadeira') || t.includes('implemento') || t.includes('frota')) {
    return { categoriaFoto: 'maquinas', badge: 'Linha Amarela', normaPadrao: 'NR-11 · NR-12' };
  }
  if (t.includes('manuten') || t.includes('pcm') || t.includes('caldeira') || t.includes('vaso de press') || t.includes('nr-13') || t.includes('gás') || t.includes('glp') || t.includes('incêndio') || t.includes('incendio')) {
    return { categoriaFoto: 'manutencao', badge: 'Inspeção & PCM', normaPadrao: 'NR-13 · CONFEA' };
  }
  return { categoriaFoto: 'nr12', badge: 'Conformidade NR-12', normaPadrao: 'NR-12 · CREA-PE' };
}

export function carregarPublicacoesLocais(): any[] {
  try {
    const raw = localStorage.getItem(PUBLICADOS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Atualiza o cache local e avisa o site público (mesma aba ou outra aba). */
export function sincronizarPublicacoesLocais(lista: any[]): void {
  try {
    localStorage.setItem(PUBLICADOS_STORAGE_KEY, JSON.stringify(lista));
    window.dispatchEvent(new CustomEvent(PUBLICADOS_UPDATED_EVENT));
  } catch {
    // ignored
  }
}

/** Verifica se a URL devolvida pelo servidor realmente carrega no navegador. */
export function urlImagemCarrega(url: string, timeoutMs = 6000): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    let finalizado = false;
    const fim = (ok: boolean) => {
      if (finalizado) return;
      finalizado = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(ok);
    };
    const timer = window.setTimeout(() => fim(false), timeoutMs);
    img.onload = () => fim(true);
    img.onerror = () => fim(false);
    img.src = url;
  });
}

/**
 * Comprime a imagem e envia ao servidor para obter uma URL pública permanente
 * (Firebase Storage em produção, pasta de uploads no desenvolvimento local).
 * Se o servidor não responder ou a URL não abrir, devolve a data URL comprimida como fallback.
 */
export async function enviarImagemTrabalho(
  file: File,
  trabalhoId: string
): Promise<{ url: string; enviadaAoServidor: boolean }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 12 MB.');
  }

  const dataUrl = await redimensionarImagemArquivo(file, 1400, 1400, 0.86);
  try {
    const resp = await fetch('/api/trabalhos-publicados-imagem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, nomeArquivo: file.name, trabalhoId }),
    });
    if (resp.ok) {
      const json = await resp.json().catch(() => ({}));
      if (typeof json?.url === 'string' && json.url && await urlImagemCarrega(json.url)) {
        return { url: json.url, enviadaAoServidor: true };
      }
    }
  } catch {
    // fallback abaixo
  }
  return { url: dataUrl, enviadaAoServidor: false };
}
