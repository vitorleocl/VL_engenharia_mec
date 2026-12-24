import { getDownloadURL, ref as storageRef, uploadString } from 'firebase/storage';
import { auth, storage } from './firebase';
import { TrabalhoPublicadoSite } from '../types';

/** Chave compartilhada entre o site público e o painel para atualizações instantâneas. */
export const PUBLICADOS_STORAGE_KEY = 'vl-publicados';
export const PUBLICADOS_UPDATED_EVENT = 'vl-publicados-updated';
export const MAX_FOTOS_TRABALHO = 10;
/** Proporção do card e do popup no site (16:10) e lado maior com que a foto é gravada. */
export const TAMANHO_IDEAL_FOTO = '1600 × 1000 px';
const LADO_MAXIMO_FOTO = 1600;
/** A Vercel recusa requisições acima de 4,5 MB; a foto em base64 precisa caber com folga. */
const MAX_CARACTERES_ENVIO = 3_500_000;

/** Aceita URLs públicas (https, /assets/..., /api/...) e data URL de fallback local. */
export function ehUrlFotoUtilizavel(valor: any): valor is string {
  return typeof valor === 'string'
    && /^(https:\/\/|data:image\/|\/(?!\/))/.test(valor.trim());
}

/** Galeria normalizada de uma publicação; o fallback só entra se não houver nenhuma foto. */
export function normalizarFotosPublicacao(raw: any, fallback: string): string[] {
  const vistas = new Set<string>();
  const candidatos = [
    ...(Array.isArray(raw?.fotos) ? raw.fotos : []),
    raw?.foto,
  ];
  for (const item of candidatos) {
    if (ehUrlFotoUtilizavel(item)) vistas.add(item.trim());
    if (vistas.size >= MAX_FOTOS_TRABALHO) break;
  }
  if (vistas.size === 0 && ehUrlFotoUtilizavel(fallback)) vistas.add(fallback.trim());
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

/** Reduz a foto e converte para JPEG, com fundo branco no lugar de transparência. */
function prepararFoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const origem = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(origem);
      reject(new Error('o navegador não conseguiu abrir este formato. Salve como JPG ou PNG.'));
    };
    img.onload = () => {
      URL.revokeObjectURL(origem);
      const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * escala));
      canvas.height = Math.max(1, Math.round(img.height * escala));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('não foi possível preparar a imagem neste navegador.'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let dataUrl = '';
      for (const qualidade of [0.86, 0.7, 0.5]) {
        dataUrl = canvas.toDataURL('image/jpeg', qualidade);
        if (dataUrl.length <= MAX_CARACTERES_ENVIO) break;
      }
      resolve(dataUrl);
    };
    img.src = origem;
  });
}

/** Envio direto do navegador ao Firebase Storage, como já fazem os vídeos e anexos dos laudos. */
async function enviarDiretoAoStorage(dataUrl: string, nomeArquivo: string, trabalhoId: string): Promise<string> {
  // A regra do Storage para laudos/ permite escrita da equipe logada e leitura pública.
  const nome = nomeArquivo.replace(/[^\w.\-]+/g, '_').slice(-80);
  const destino = storageRef(storage, `laudos/trabalhos-site/${trabalhoId}/${Date.now()}-${nome}`);
  let relogio = 0;
  const limite = new Promise<never>((_, reject) => {
    relogio = window.setTimeout(() => reject(new Error('tempo esgotado')), 60_000);
  });
  try {
    return await Promise.race([
      uploadString(destino, dataUrl, 'data_url').then(() => getDownloadURL(destino)),
      limite,
    ]);
  } finally {
    window.clearTimeout(relogio);
  }
}

/**
 * Envia a foto (data URL) ao Storage e devolve o link permanente: direto do navegador e, se
 * não der (ou sem login no Firebase), pela rota do servidor. Se as duas falharem, lança erro com
 * o motivo: a foto nunca é guardada dentro da publicação, que tem limite de 1 MB no Firestore.
 */
export async function enviarDataUrlTrabalho(dataUrl: string, nomeArquivo: string, trabalhoId: string): Promise<string> {
  if (auth?.currentUser) {
    try {
      return await enviarDiretoAoStorage(dataUrl, nomeArquivo, trabalhoId);
    } catch (erro) {
      console.warn('[Trabalhos realizados] Envio direto ao Storage falhou; tentando pelo servidor:', erro);
    }
  }
  let resp: Response;
  try {
    resp = await fetch('/api/trabalhos-publicados-imagem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, nomeArquivo, trabalhoId }),
    });
  } catch {
    throw new Error('sem conexão com o servidor. Tente de novo.');
  }
  const json: any = await resp.json().catch(() => ({}));
  if (!resp.ok || typeof json?.url !== 'string' || !json.url) {
    throw new Error(json?.error || `o servidor recusou o envio (código ${resp.status}).`);
  }
  return json.url;
}

/** Prepara e envia um arquivo escolhido no painel; devolve o link permanente da foto. */
export async function enviarImagemTrabalho(file: File, trabalhoId: string): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('não é uma imagem aceita. Use JPG, PNG ou WebP.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('passa de 12 MB.');
  }
  const dataUrl = await prepararFoto(file);
  return enviarDataUrlTrabalho(dataUrl, `${file.name.replace(/\.[^.]+$/, '') || 'foto'}.jpg`, trabalhoId);
}
