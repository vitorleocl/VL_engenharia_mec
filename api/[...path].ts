import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SERVICOS_BASE } from './_servicosBase.js';

/**
 * Handler da API usado pela Vercel.
 *
 * Usa apenas módulos nativos do Node: o bundle de função da Vercel não inclui as
 * dependências do package.json, então importar Express (ou server.ts) fazia TODA
 * rota /api cair com FUNCTION_INVOCATION_FAILED — e isso quebrava a troca de
 * checklists entre desktop e celular.
 */

const DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'app_storage.json')
  : path.join(process.cwd(), 'data', 'app_storage.json');

const FICTITIOUS_IDS = {
  clientes: new Set(['cli-01', 'cli-02', 'cli-03']),
  ativos: new Set(['atv-01', 'atv-02', 'atv-03', 'atv-pgx7098']),
  orcamentos: new Set(['orc-01', 'orc-02', 'orc-03', 'orc-2026-002', 'orc-adf-pgx7098', 'orc-1789155592909']),
  laudos: new Set(['lau-2025-045', 'lau-2026-003', 'lau-2026-001']),
  checklistsCampo: new Set(['chk-01', 'chk-02']),
  agenda: new Set(['ag-01', 'ag-02']),
  usuarios: new Set(['usr-colab-1', 'usr-cli-1']),
};

function getItemTimestamp(item: any): number {
  const raw = item?.atualizadoEm || item?.criadoEm || 0;
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : 0;
}

function mergeCollectionSafely(
  currentList: any[],
  incomingList: any[] | undefined,
  removedSet: Set<string>,
  fictitiousSet: Set<string>,
  idField: 'id' | 'uid' = 'id'
): any[] {
  const map = new Map<string, any>();
  if (Array.isArray(currentList)) {
    for (const item of currentList) {
      const id = item?.[idField];
      if (!id || removedSet.has(id) || fictitiousSet.has(id)) continue;
      map.set(id, item);
    }
  }
  if (Array.isArray(incomingList)) {
    for (const item of incomingList) {
      const id = item?.[idField];
      if (!id || removedSet.has(id) || fictitiousSet.has(id)) continue;
      const atual = map.get(id);
      if (!atual) {
        map.set(id, item);
      } else {
        map.set(id, getItemTimestamp(item) >= getItemTimestamp(atual)
          ? { ...atual, ...item }
          : atual);
      }
    }
  }
  return Array.from(map.values());
}

function lerArmazenamento(): Record<string, any> {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) || {};
    }
  } catch (erro) {
    // Na Vercel o filesystem é efêmero; o Firestore continua sendo a fonte confiável.
    console.warn('[API] Falha ao ler armazenamento local:', erro);
  }
  return {};
}

function salvarArmazenamento(dados: Record<string, any>): void {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(dados, null, 2), 'utf-8');
}

function responder(res: ServerResponse, status: number, dados: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(dados));
}

function lerCorpo(req: IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve) => {
    const partes: Buffer[] = [];
    req.on('data', (parte: Buffer) => partes.push(Buffer.from(parte)));
    req.on('end', () => {
      try {
        const texto = Buffer.concat(partes).toString('utf-8');
        resolve(texto ? JSON.parse(texto) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

async function obterAppDados(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const data = lerArmazenamento();
  const rem = (chave: string) => new Set<string>(data[chave] || []);
  const cliRem = rem('clientesRemovidosIds');
  const atvRem = rem('ativosRemovidosIds');
  const orcRem = rem('orcamentosRemovidosIds');
  const lauRem = rem('laudosRemovidosIds');
  const chkRem = rem('checklistsRemovidosIds');
  const agRem = rem('agendaRemovidosIds');
  const usrRem = rem('usuariosRemovidosIds');

  const filtrar = (chave: string, removidos: Set<string>, ficticios: Set<string>, campo: 'id' | 'uid' = 'id') => {
    if (Array.isArray(data[chave])) {
      data[chave] = data[chave].filter(
        (item: any) => !removidos.has(item?.[campo]) && !ficticios.has(item?.[campo])
      );
    }
  };
  filtrar('clientes', cliRem, FICTITIOUS_IDS.clientes);
  filtrar('ativos', atvRem, FICTITIOUS_IDS.ativos);
  filtrar('orcamentos', orcRem, FICTITIOUS_IDS.orcamentos);
  filtrar('laudos', lauRem, FICTITIOUS_IDS.laudos);
  filtrar('checklistsCampo', chkRem, FICTITIOUS_IDS.checklistsCampo);
  filtrar('agenda', agRem, FICTITIOUS_IDS.agenda);
  filtrar('usuarios', usrRem, FICTITIOUS_IDS.usuarios, 'uid');

  responder(res, 200, data);
}

async function salvarAppDados(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const corpo = await lerCorpo(req);
  const atual = lerArmazenamento();
  const combinado = (chave: string) => Array.from(new Set<string>([
    ...(Array.isArray(atual[chave]) ? atual[chave] : []),
    ...(Array.isArray(corpo[chave]) ? corpo[chave] : []),
  ]));

  const removidos: Record<string, string[]> = {};
  for (const chave of [
    'clientesRemovidosIds', 'ativosRemovidosIds', 'orcamentosRemovidosIds',
    'laudosRemovidosIds', 'checklistsRemovidosIds', 'agendaRemovidosIds', 'usuariosRemovidosIds',
  ]) {
    removidos[chave] = combinado(chave);
  }

  const merged: Record<string, any> = {
    ...atual,
    ...corpo,
    ...removidos,
    updatedAt: new Date().toISOString(),
  };
  merged.clientes = mergeCollectionSafely(atual.clientes, corpo.clientes, new Set(removidos.clientesRemovidosIds), FICTITIOUS_IDS.clientes);
  merged.ativos = mergeCollectionSafely(atual.ativos, corpo.ativos, new Set(removidos.ativosRemovidosIds), FICTITIOUS_IDS.ativos);
  merged.orcamentos = mergeCollectionSafely(atual.orcamentos, corpo.orcamentos, new Set(removidos.orcamentosRemovidosIds), FICTITIOUS_IDS.orcamentos);
  merged.laudos = mergeCollectionSafely(atual.laudos, corpo.laudos, new Set(removidos.laudosRemovidosIds), FICTITIOUS_IDS.laudos);
  merged.checklistsCampo = mergeCollectionSafely(
    atual.checklistsCampo, corpo.checklistsCampo,
    new Set(removidos.checklistsRemovidosIds), FICTITIOUS_IDS.checklistsCampo
  );
  merged.agenda = mergeCollectionSafely(atual.agenda, corpo.agenda, new Set(removidos.agendaRemovidosIds), FICTITIOUS_IDS.agenda);
  merged.usuarios = mergeCollectionSafely(atual.usuarios, corpo.usuarios, new Set(removidos.usuariosRemovidosIds), FICTITIOUS_IDS.usuarios, 'uid');

  salvarArmazenamento(merged);
  responder(res, 200, { success: true, savedAt: merged.updatedAt });
}

async function proxyImagem(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const alvo = String(url.searchParams.get('url') || '');
  if (!/^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\//i.test(alvo)) {
    responder(res, 400, { error: 'URL de imagem não permitida.' });
    return;
  }
  try {
    const resposta = await fetch(alvo);
    if (!resposta.ok) {
      responder(res, 502, { error: 'Não foi possível obter a imagem.' });
      return;
    }
    const contentType = resposta.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      responder(res, 415, { error: 'Conteúdo não é uma imagem.' });
      return;
    }
    const buffer = Buffer.from(await resposta.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(buffer);
  } catch {
    responder(res, 502, { error: 'Falha ao carregar a imagem.' });
  }
}

// ======================================================================
// Conector do Claude (MCP) — só leitura de clientes, ativos, laudos e
// checklists do Firestore, para o Agent IA VL e o Claude consultarem.
//
// Endereço: /api/mcp/<VL_MCP_TOKEN>
// Variáveis na Vercel:
//   VL_MCP_TOKEN              chave longa e aleatória (mín. 32 caracteres)
//   FIREBASE_SERVICE_ACCOUNT  JSON da conta de serviço (texto ou base64)
//   FIREBASE_PROJECT_ID / FIRESTORE_DATABASE_ID (opcionais)
// Sem dependências: assina o JWT com node:crypto e usa a API REST do Firestore.
// ======================================================================

const MCP_PROJETO_PADRAO = 'vl-engenharia-55105';
const MCP_BANCO_PADRAO = 'ai-studio-vlengenharia-d49d141e-9a79-4062-9b93-1502675c2f71';
const MCP_VERSOES = ['2025-06-18', '2025-03-26', '2024-11-05'];
let mcpToken: { valor: string; expira: number } | null = null;
const mcpCache = new Map<string, { em: number; docs: any[] }>();

function mcpContaServico(): { client_email: string; private_key: string; project_id?: string } {
  const bruto = String(process.env.FIREBASE_SERVICE_ACCOUNT || '').trim();
  if (!bruto) throw new Error('FIREBASE_SERVICE_ACCOUNT não configurada na Vercel.');
  const texto = bruto.startsWith('{') ? bruto : Buffer.from(bruto, 'base64').toString('utf-8');
  const conta = JSON.parse(texto);
  if (!conta.client_email || !conta.private_key) throw new Error('FIREBASE_SERVICE_ACCOUNT incompleta.');
  conta.private_key = String(conta.private_key).replace(/\\n/g, '\n');
  return conta;
}

async function mcpAcesso(): Promise<string> {
  if (mcpToken && mcpToken.expira > Date.now() + 60_000) return mcpToken.valor;
  const conta = mcpContaServico();
  const agora = Math.floor(Date.now() / 1000);
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const corpo = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: conta.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_write',
    aud: 'https://oauth2.googleapis.com/token', iat: agora, exp: agora + 3600,
  })}`;
  const assinatura = crypto.createSign('RSA-SHA256').update(corpo).sign(conta.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${corpo}.${assinatura}` }),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('Não foi possível autenticar no Google com a conta de serviço.');
  mcpToken = { valor: j.access_token, expira: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return mcpToken.valor;
}

function mcpValor(v: any): any {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return mcpCampos(v.mapValue?.fields || {});
  if ('arrayValue' in v) return (v.arrayValue?.values || []).map(mcpValor);
  if ('referenceValue' in v) return v.referenceValue;
  if ('geoPointValue' in v) return v.geoPointValue;
  return null;
}
function mcpCampos(campos: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(campos || {})) out[k] = mcpValor(v);
  return out;
}

async function mcpColecao(nome: string): Promise<any[]> {
  const c = mcpCache.get(nome);
  if (c && Date.now() - c.em < 60_000) return c.docs;
  const projeto = process.env.FIREBASE_PROJECT_ID || MCP_PROJETO_PADRAO;
  const banco = process.env.FIRESTORE_DATABASE_ID || MCP_BANCO_PADRAO;
  const token = await mcpAcesso();
  const docs: any[] = [];
  let pagina = '';
  for (let i = 0; i < 20; i++) {
    const u = new URL(`https://firestore.googleapis.com/v1/projects/${projeto}/databases/${encodeURIComponent(banco)}/documents/${nome}`);
    u.searchParams.set('pageSize', '300');
    if (pagina) u.searchParams.set('pageToken', pagina);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Firestore respondeu ${r.status} ao ler ${nome}.`);
    for (const d of j.documents || []) docs.push({ id: String(d.name).split('/').pop(), ...mcpCampos(d.fields || {}) });
    pagina = j.nextPageToken || '';
    if (!pagina) break;
  }
  mcpCache.set(nome, { em: Date.now(), docs });
  return docs;
}

async function mcpDocumento(caminho: string): Promise<any | null> {
  const c = mcpCache.get('doc:' + caminho);
  if (c && Date.now() - c.em < 60_000) return c.docs[0] ?? null;
  const projeto = process.env.FIREBASE_PROJECT_ID || MCP_PROJETO_PADRAO;
  const banco = process.env.FIRESTORE_DATABASE_ID || MCP_BANCO_PADRAO;
  const token = await mcpAcesso();
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${projeto}/databases/${encodeURIComponent(banco)}/documents/${caminho}`, { headers: { Authorization: `Bearer ${token}` } });
  let doc: any = null;
  if (r.ok) { const j: any = await r.json().catch(() => ({})); doc = mcpCampos(j.fields || {}); }
  else if (r.status !== 404) throw new Error(`Firestore respondeu ${r.status} ao ler ${caminho}.`);
  mcpCache.set('doc:' + caminho, { em: Date.now(), docs: [doc] });
  return doc;
}

function mcpValorFirestore(v: any): any {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(mcpValorFirestore) } };
  if (typeof v === 'object') {
    return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mcpValorFirestore(x)])) } };
  }
  return { stringValue: String(v) };
}

/** Grava campos de um documento do Firestore via REST (conta de serviço). */
async function mcpSalvarDocumento(caminho: string, campos: Record<string, any>): Promise<void> {
  const projeto = process.env.FIREBASE_PROJECT_ID || MCP_PROJETO_PADRAO;
  const banco = process.env.FIRESTORE_DATABASE_ID || MCP_BANCO_PADRAO;
  const token = await mcpAcesso();
  const u = new URL(`https://firestore.googleapis.com/v1/projects/${projeto}/databases/${encodeURIComponent(banco)}/documents/${caminho}`);
  for (const campo of Object.keys(campos)) u.searchParams.append('updateMask.fieldPaths', campo);
  const r = await fetch(u, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, mcpValorFirestore(v)])),
    }),
  });
  if (!r.ok) {
    const j: any = await r.json().catch(() => ({}));
    throw new Error(j?.error?.message || `Firestore respondeu ${r.status} ao gravar ${caminho}.`);
  }
  mcpCache.delete('doc:' + caminho);
}

/** Catálogo de serviços e subtipos: o salvo no site (Firestore) ou, se não houver, o padrão do código. */
async function mcpServicos(): Promise<{ origem: string; servicos: any[] }> {
  const d = await mcpDocumento('configuracoes/servicosCatalogo');
  if (Array.isArray(d?.servicos) && d.servicos.length) return { origem: 'site', servicos: d.servicos };
  return { origem: 'padrao', servicos: SERVICOS_BASE };
}
/** Chave do arquivo da foto: o mesmo arquivo do Storage aparece com tokens e formatos de URL diferentes. */
function mcpChaveFoto(url: string): string {
  if (url.startsWith('data:')) return url.length + ':' + url.slice(-200);
  try {
    const u = new URL(url);
    const o = u.pathname.match(/\/o\/([^/]+)$/);
    if (o) return decodeURIComponent(o[1]);
    if (/storage\.googleapis\.com$/i.test(u.hostname)) return decodeURIComponent(u.pathname.replace(/^\/[^/]+\//, ''));
    return u.origin + u.pathname;
  } catch {
    return url;
  }
}
/** Fotos de um item de checklist, sem repetir o mesmo arquivo (o site grava a foto em mais de um campo). */
function mcpFotosItem(i: any): { url: string; legenda?: string }[] {
  const vistas = new Set<string>();
  const todas = [
    ...(i.fotos || []).map((f: any) => ({ url: f?.url, legenda: f?.legenda || f?.titulo || f?.descricao })),
    ...(i.fotosVinculadas || []).map((f: any) => ({ url: f?.url, legenda: f?.descricao })),
    ...(i.fotosUrls || []).map((url: any) => ({ url })),
    ...(i.fotoUrl ? [{ url: i.fotoUrl }] : []),
  ];
  return todas.filter((f) => {
    if (typeof f.url !== 'string' || !f.url) return false;
    const k = mcpChaveFoto(f.url);
    if (vistas.has(k)) return false;
    vistas.add(k);
    return true;
  });
}
/**
 * Impressão digital do conteúdo da foto. O site grava a mesma imagem em vários campos
 * (fotos, fotosUrls, fotoUrl), e cada campo pode ter sido enviado ao Storage como um
 * arquivo separado: caminhos diferentes, bytes iguais. O md5 do Storage (só metadados,
 * sem baixar a foto) ou o hash da data URL identifica essas cópias.
 */
const mcpImpressoes = new Map<string, string>();
async function mcpImpressaoFoto(url: string): Promise<string> {
  const chave = mcpChaveFoto(url);
  const salva = mcpImpressoes.get(chave);
  if (salva) return salva;
  let impressao = chave;
  if (url.startsWith('data:')) {
    // Mesmo formato do md5Hash do Storage (base64 do md5 dos bytes), para casar a cópia
    // embutida com a cópia enviada ao Storage.
    const bytes = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    impressao = 'md5:' + crypto.createHash('md5').update(bytes).digest('base64');
  } else {
    try {
      const u = new URL(url);
      if (u.protocol === 'https:' && MCP_HOSTS_FOTO.test(u.hostname) && /\/o\/[^/]+$/.test(u.pathname)) {
        const r = await fetch(u.origin + u.pathname, { headers: { Authorization: `Bearer ${await mcpAcesso()}` } });
        if (r.ok) {
          const meta: any = await r.json().catch(() => ({}));
          if (meta?.md5Hash) impressao = 'md5:' + meta.md5Hash;
        }
      }
    } catch { /* tenta baixar abaixo */ }
    if (!impressao.startsWith('md5:')) {
      // Sem metadados: baixa a foto e calcula o md5 dos bytes.
      const baixada = await mcpFotoDataUrl(url).catch(() => ({} as { dataUrl?: string }));
      if (baixada.dataUrl) {
        const bytes = Buffer.from(baixada.dataUrl.slice(baixada.dataUrl.indexOf(',') + 1), 'base64');
        impressao = 'md5:' + crypto.createHash('md5').update(bytes).digest('base64');
      }
    }
  }
  mcpImpressoes.set(chave, impressao);
  return impressao;
}
/** Fotos do item sem cópias do mesmo conteúdo. */
async function mcpFotosItemUnicas(i: any): Promise<{ url: string; legenda?: string }[]> {
  const fotos = mcpFotosItem(i);
  const impressoes = await Promise.all(fotos.map((f) => mcpImpressaoFoto(f.url)));
  const vistas = new Set<string>();
  return fotos.filter((_, k) => {
    if (vistas.has(impressoes[k])) return false;
    vistas.add(impressoes[k]);
    return true;
  });
}
async function mcpFotosChecklist(x: any) {
  const itens = [...(x.itens || []), ...(x.itensExtras || [])];
  const porItem = await Promise.all(itens.map((i: any) => mcpFotosItemUnicas(i)));
  return itens.flatMap((i: any, k: number) => porItem[k].map((f) => ({
    ...f, itemNumero: i.numero || i.codigoItem, item: i.descricao || i.campo,
  })));
}
const MCP_FOTO_MAX = 1_400_000;
const MCP_HOSTS_FOTO = /^(firebasestorage\.googleapis\.com|storage\.googleapis\.com|[a-z0-9-]+\.firebasestorage\.app)$/i;
/** Baixa uma foto do Storage (ou usa a data URL embutida) e devolve como data URL. */
async function mcpFotoDataUrl(url: string): Promise<{ dataUrl?: string; erro?: string }> {
  if (url.startsWith('data:image/')) return url.length > MCP_FOTO_MAX * 1.4 ? { erro: 'foto grande demais' } : { dataUrl: url };
  let u: URL; try { u = new URL(url); } catch { return { erro: 'endereço inválido' }; }
  if (u.protocol !== 'https:' || !MCP_HOSTS_FOTO.test(u.hostname)) return { erro: 'endereço fora do Storage' };
  const semToken = !u.searchParams.get('token');
  const r = await fetch(u, semToken ? { headers: { Authorization: `Bearer ${await mcpAcesso()}` } } : undefined);
  if (!r.ok) return { erro: `Storage respondeu ${r.status}` };
  const tipo = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
  if (!tipo.startsWith('image/')) return { erro: 'não é imagem' };
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MCP_FOTO_MAX) return { erro: 'foto grande demais' };
  return { dataUrl: `data:${tipo};base64,${buf.toString('base64')}` };
}
const mcpSubtipoResumo = (t: any) => ({ id: t.id, nome: t.nome, normaRef: t.normaRef, detalhe: t.detalhe });

/** Tira imagens embutidas e textos enormes da resposta. */
function mcpLimpo(v: any, prof = 0): any {
  if (typeof v === 'string') {
    if (v.startsWith('data:')) return '[arquivo embutido]';
    return v.length > 4000 ? v.slice(0, 4000) + '…' : v;
  }
  if (Array.isArray(v)) return v.slice(0, 300).map((x) => mcpLimpo(x, prof + 1));
  if (v && typeof v === 'object' && prof < 8) {
    const o: Record<string, any> = {};
    for (const [k, x] of Object.entries(v)) o[k] = mcpLimpo(x, prof + 1);
    return o;
  }
  return v;
}
const mcpNorm = (s: any) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const mcpTem = (termo: string, ...campos: any[]) => !termo || campos.some((c) => mcpNorm(c).includes(mcpNorm(termo)));
const mcpLim = (n: any, padrao = 20) => Math.min(100, Math.max(1, Number(n) || padrao));
const semHtmlMcp = (h?: string) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function mcpResumoCliente(c: any) {
  const e = c.endereco || {};
  const ct = (c.contatos || [])[0] || {};
  return {
    id: c.id, razaoSocial: c.razaoSocial, nomeFantasia: c.nomeFantasia, cpfCnpj: c.cpfCnpj || c.cnpj,
    cidade: e.cidade, estado: e.estado,
    endereco: [e.logradouro, e.numero, e.complemento, e.bairro, e.cidade && `${e.cidade}/${e.estado || ''}`, e.cep].filter(Boolean).join(', '),
    contato: ct.nome ? { nome: ct.nome, cargo: ct.cargo, telefone: ct.telefone, email: ct.email } : undefined,
  };
}
function mcpResumoAtivo(a: any) {
  return {
    id: a.id, clienteId: a.clienteId, clienteNome: a.clienteNome, tipo: a.tipo, subcategoria: a.subcategoria,
    identificacao: a.identificacao, fabricante: a.fabricante || a.marca, modelo: a.modelo, numeroSerie: a.numeroSerie || a.chassi,
    placa: a.placa, ano: a.ano || a.anoFabricacao, capacidade: a.capacidade, localizacao: a.localizacao,
  };
}
function mcpResumoLaudo(l: any) {
  return { id: l.id, numero: l.numero, tipo: l.tipo, status: l.status, dataInspecao: l.dataInspecao, clienteId: l.clienteId, clienteNome: l.clienteNome, ativoId: l.ativoId, ativoIdentificacao: l.ativoIdentificacao, parecer: l.parecer, atualizadoEm: l.atualizadoEm };
}

const MCP_FERRAMENTAS = [
  { name: 'buscar_clientes', description: 'Busca clientes da VL Engenharia por nome, fantasia, CNPJ/CPF ou cidade. Sem termo, lista os mais recentes.',
    inputSchema: { type: 'object', properties: { termo: { type: 'string' }, limite: { type: 'integer', minimum: 1, maximum: 100 } } } },
  { name: 'obter_cliente', description: 'Ficha completa de um cliente (endereço e contatos) com a lista dos ativos dele.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'buscar_ativos', description: 'Busca ativos (máquinas, veículos, vasos, equipamentos) por cliente e/ou termo: identificação, placa, fabricante, modelo, série.',
    inputSchema: { type: 'object', properties: { clienteId: { type: 'string' }, termo: { type: 'string' }, limite: { type: 'integer', minimum: 1, maximum: 100 } } } },
  { name: 'buscar_laudos', description: 'Lista laudos por cliente, ativo ou termo (número, tipo).',
    inputSchema: { type: 'object', properties: { clienteId: { type: 'string' }, ativoId: { type: 'string' }, termo: { type: 'string' }, limite: { type: 'integer', minimum: 1, maximum: 100 } } } },
  { name: 'obter_laudo', description: 'Dados de um laudo no formato do Agent IA VL (vl-laudo-pacote): cliente, ativo, vistoria, checklist, não conformidades, dados de emissão e seções. Sem fotos.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'buscar_checklists', description: 'Lista checklists de campo por cliente, ativo ou termo.',
    inputSchema: { type: 'object', properties: { clienteId: { type: 'string' }, ativoId: { type: 'string' }, termo: { type: 'string' }, limite: { type: 'integer', minimum: 1, maximum: 100 } } } },
  { name: 'obter_checklist', description: 'Itens de um checklist de campo com status, observações, valores medidos e criticidade. Sem fotos.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'obter_fotos_checklist', description: 'Fotos de um checklist de campo, em lotes: cada foto vem como data URL com o número do item e a legenda. Use inicio para paginar.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' }, inicio: { type: 'integer', minimum: 0 }, limite: { type: 'integer', minimum: 1, maximum: 6 } }, required: ['id'] } },
  { name: 'listar_servicos', description: 'Catálogo de serviços da VL Engenharia (áreas de laudo) com os subtipos de cada um: nome, normas e descrição.',
    inputSchema: { type: 'object', properties: { termo: { type: 'string' } } } },
  { name: 'obter_subtipo', description: 'Detalhe de um subtipo de serviço: normas, descrição, checklist sugerido e seções sugeridas do laudo.',
    inputSchema: { type: 'object', properties: { servicoId: { type: 'string' }, subtipoId: { type: 'string' } }, required: ['subtipoId'] } },
];

const recentes = (a: any, b: any) => String(b.atualizadoEm || b.criadoEm || '').localeCompare(String(a.atualizadoEm || a.criadoEm || ''));

async function mcpExecutar(nome: string, a: Record<string, any>): Promise<unknown> {
  switch (nome) {
    case 'buscar_clientes': {
      const cs = (await mcpColecao('clientes')).filter((c) => mcpTem(a.termo, c.razaoSocial, c.nomeFantasia, c.cpfCnpj, c.cnpj, c.endereco?.cidade));
      return { encontrados: cs.length, clientes: cs.sort(recentes).slice(0, mcpLim(a.limite)).map(mcpResumoCliente) };
    }
    case 'obter_cliente': {
      const c = (await mcpColecao('clientes')).find((x) => x.id === a.id);
      if (!c) throw new Error('Cliente não encontrado.');
      const ativos = (await mcpColecao('ativos')).filter((x) => x.clienteId === c.id).map(mcpResumoAtivo);
      return { ...mcpResumoCliente(c), contatos: c.contatos || [], tipoPessoa: c.tipoPessoa, ativos };
    }
    case 'buscar_ativos': {
      const as = (await mcpColecao('ativos')).filter((x) => (!a.clienteId || x.clienteId === a.clienteId)
        && mcpTem(a.termo, x.identificacao, x.placa, x.fabricante, x.marca, x.modelo, x.numeroSerie, x.chassi, x.tipo, x.clienteNome));
      return { encontrados: as.length, ativos: as.sort(recentes).slice(0, mcpLim(a.limite)).map(mcpResumoAtivo) };
    }
    case 'buscar_laudos': {
      const ls = (await mcpColecao('laudos')).filter((x) => (!a.clienteId || x.clienteId === a.clienteId) && (!a.ativoId || x.ativoId === a.ativoId)
        && mcpTem(a.termo, x.numero, x.tipo, x.clienteNome, x.ativoIdentificacao));
      return { encontrados: ls.length, laudos: ls.sort(recentes).slice(0, mcpLim(a.limite)).map(mcpResumoLaudo) };
    }
    case 'obter_laudo': {
      const l = (await mcpColecao('laudos')).find((x) => x.id === a.id);
      if (!l) throw new Error('Laudo não encontrado.');
      const c = (await mcpColecao('clientes')).find((x) => x.id === l.clienteId);
      const at = (await mcpColecao('ativos')).find((x) => x.id === l.ativoId);
      const rc = c ? mcpResumoCliente(c) : null;
      const secoes: any[] = Array.isArray(l.secoes) ? l.secoes : [];
      return {
        formato: 'vl-laudo-pacote', versao: 2, origem: 'conector', laudoId: l.id, numero: l.numero, tipo: l.tipo,
        normas: l.normasReferencia || '',
        cliente: { nome: rc?.razaoSocial || l.clienteNome, cnpj: rc?.cpfCnpj || l.clienteCnpj, endereco: l.clienteEndereco || rc?.endereco,
          contato: l.clienteContato || rc?.contato?.nome, telefone: l.clienteContatoTelefone || rc?.contato?.telefone, email: l.clienteContatoEmail || rc?.contato?.email },
        ativo: { identificacao: at?.identificacao || l.ativoIdentificacao, fabricante: l.ativoFabricante || at?.fabricante, modelo: l.ativoModelo || at?.modelo,
          serie: l.ativoNumeroSerie || at?.numeroSerie, capacidade: l.ativoCapacidade || at?.capacidade, ano: l.ativoAno || at?.ano },
        vistoria: { data: l.dataInspecao, local: l.localVistoria, acompanhante: l.acompanhanteVistoria },
        responsavel: { nome: l.responsavelNome, crea: l.responsavelCrea },
        revisao: l.revisao, emitidoEm: l.emitidoEm, artNumero: l.artNumero, codigoVerificacao: l.codigoVerificacao,
        parecer: l.parecer, justificativaParecer: l.justificativaParecer, metodo: l.metodo, premissasLimitacoes: l.premissasLimitacoes,
        proximaInspecaoData: l.proximaInspecaoData, instrumentos: l.instrumentos || [],
        checklist: secoes.flatMap((s) => (s.itens || []).map((i: any) => ({ item: i.requisito, status: i.status, obs: i.observacao, norma: i.normaRef, gravidade: i.gravidade }))),
        naoConformidades: (l.naoConformidadesEstruturadas || []).map((n: any) => ({ id: n.id, titulo: n.titulo, descricao: n.descricao,
          risco: n.classificacaoRisco || n.risco, acao: n.acaoRecomendada, prazo: n.prazoAdequacao || n.prazo, item: n.itemRef || n.item })),
        secoes: secoes.filter((s) => !s.ocultaNoPdf).map((s) => ({ id: s.id, titulo: s.titulo, tipo: s.tipo, textoAtual: semHtmlMcp(s.conteudoHtml).slice(0, 1500) })),
      };
    }
    case 'buscar_checklists': {
      const cs = (await mcpColecao('checklistsCampo')).filter((x) => (!a.clienteId || x.clienteId === a.clienteId) && (!a.ativoId || x.ativoId === a.ativoId)
        && mcpTem(a.termo, x.numero, x.tipoLaudoNome, x.clienteNome, x.ativoIdentificacao));
      return { encontrados: cs.length, checklists: cs.sort(recentes).slice(0, mcpLim(a.limite)).map((x) => ({ id: x.id, numero: x.numero, tipo: x.tipoLaudoNome, status: x.status,
        data: x.dataPreenchimento, clienteId: x.clienteId, clienteNome: x.clienteNome, ativoId: x.ativoId, ativoIdentificacao: x.ativoIdentificacao, laudoId: x.vinculadoALaudoId })) };
    }
    case 'obter_checklist': {
      const x = (await mcpColecao('checklistsCampo')).find((c) => c.id === a.id);
      if (!x) throw new Error('Checklist não encontrado.');
      const fotosPorItem = await mcpFotosChecklist(x);
      const itens = [...(x.itens || []), ...(x.itensExtras || [])].map((i: any) => ({
        numero: i.numero || i.codigoItem, item: i.descricao || i.campo, status: i.status, valor: i.valor ?? i.valorResposta, unidade: i.unidade,
        obs: i.observacao, criticidade: i.criticidade, norma: i.referenciaNormativa || i.criterioReferencia, acao: i.acaoRecomendada,
        fotos: fotosPorItem.filter((f) => f.itemNumero === (i.numero || i.codigoItem)).length,
      }));
      return { id: x.id, numero: x.numero, tipo: x.tipoLaudoNome, clienteId: x.clienteId, clienteNome: x.clienteNome, ativoId: x.ativoId, ativoIdentificacao: x.ativoIdentificacao,
        data: x.dataPreenchimento, responsavel: x.responsavelNome, conclusao: x.conclusaoAutomatica, fotosTotal: fotosPorItem.length, itens };
    }
    case 'obter_fotos_checklist': {
      const x = (await mcpColecao('checklistsCampo')).find((c) => c.id === a.id);
      if (!x) throw new Error('Checklist não encontrado.');
      const todas = await mcpFotosChecklist(x), inicio = Math.max(0, Number(a.inicio) || 0), lim = Math.min(6, Math.max(1, Number(a.limite) || 3));
      const fotos = [];
      for (const [k, f] of todas.slice(inicio, inicio + lim).entries()) {
        const r = await mcpFotoDataUrl(f.url).catch(() => ({ erro: 'falha ao baixar' } as { dataUrl?: string; erro?: string }));
        fotos.push({ indice: inicio + k, itemNumero: f.itemNumero, item: String(f.item || '').slice(0, 200), legenda: f.legenda, ...r });
      }
      return { id: x.id, total: todas.length, inicio, proximo: inicio + lim < todas.length ? inicio + lim : null, fotos };
    }
    case 'listar_servicos': {
      const { origem, servicos } = await mcpServicos();
      const lista = servicos.filter((s) => mcpTem(a.termo, s.nome, s.norma, s.descricao, ...(s.subtipos || []).map((t: any) => t.nome)));
      return { origem, encontrados: lista.length, servicos: lista.map((s) => ({ id: s.id, nome: s.nome, norma: s.norma, descricao: s.descricao, subtipos: (s.subtipos || []).map(mcpSubtipoResumo) })) };
    }
    case 'obter_subtipo': {
      const { servicos } = await mcpServicos();
      for (const s of servicos) {
        if (a.servicoId && s.id !== a.servicoId) continue;
        const t = (s.subtipos || []).find((x: any) => x.id === a.subtipoId || mcpNorm(x.nome) === mcpNorm(a.subtipoId));
        if (t) return { servico: { id: s.id, nome: s.nome, norma: s.norma }, ...mcpSubtipoResumo(t),
          checklistSugerido: t.checklistSugerido || [], secoesSugeridas: t.secoesSugeridas || [],
          checklistDetalhado: (t.checklistDetalhado || []).slice(0, 200).map((i: any) => ({ numero: i.numero, item: i.item, criterio: i.criterio })) };
      }
      throw new Error('Subtipo não encontrado.');
    }
    default:
      throw Object.assign(new Error(`Ferramenta desconhecida: ${nome}`), { codigo: -32602 });
  }
}

function mcpChaveValida(token: string): boolean {
  const esperado = String(process.env.VL_MCP_TOKEN || '');
  if (esperado.length < 32) return false;
  const a = Buffer.from(token), b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function mcpResponder(msg: any): Promise<any | null> {
  const id = msg?.id;
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id, result });
  const erro = (code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return erro(-32600, 'Requisição inválida.');
  if (id === undefined || id === null) return null; // notificação
  switch (msg.method) {
    case 'initialize': {
      const pedida = msg.params?.protocolVersion;
      return ok({
        protocolVersion: MCP_VERSOES.includes(pedida) ? pedida : MCP_VERSOES[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'vl-engenharia-dados', version: '1.0.0' },
        instructions: 'Dados da VL Engenharia Mecânica (só leitura): clientes, ativos, laudos e checklists de campo. Busque o cliente, depois os ativos dele; use obter_laudo para o pacote completo do laudo.',
      });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: MCP_FERRAMENTAS });
    case 'tools/call': {
      const nome = String(msg.params?.name || '');
      if (!MCP_FERRAMENTAS.some((f) => f.name === nome)) return erro(-32602, `Ferramenta desconhecida: ${nome}`);
      try {
        const bruto = await mcpExecutar(nome, msg.params?.arguments || {});
        // As fotos já vêm como data URL de propósito: não passam pela limpeza e vão só como texto, para não dobrar o tamanho.
        if (nome === 'obter_fotos_checklist') return ok({ content: [{ type: 'text', text: JSON.stringify(bruto) }], isError: false });
        const dados = mcpLimpo(bruto);
        return ok({ content: [{ type: 'text', text: JSON.stringify(dados) }], structuredContent: dados, isError: false });
      } catch (e: any) {
        return ok({ content: [{ type: 'text', text: e?.message || 'Falha ao consultar os dados.' }], isError: true });
      }
    }
    default: return erro(-32601, `Método não suportado: ${msg.method}`);
  }
}

async function conectorMcp(req: IncomingMessage, res: ServerResponse, token: string, metodo: string): Promise<void> {
  if (!mcpChaveValida(token)) { responder(res, 404, { error: 'Rota não encontrada.' }); return; }
  if (metodo === 'GET' || metodo === 'DELETE') { res.statusCode = 405; res.setHeader('Allow', 'POST'); res.end(); return; }
  if (metodo !== 'POST') { responder(res, 405, { error: 'Use POST.' }); return; }
  const corpo: any = await lerCorpo(req);
  const lote = Array.isArray(corpo) ? corpo : [corpo];
  const respostas = (await Promise.all(lote.map(mcpResponder))).filter(Boolean);
  if (!respostas.length) { res.statusCode = 202; res.end(); return; }
  res.setHeader('Cache-Control', 'no-store');
  responder(res, 200, Array.isArray(corpo) ? respostas : respostas[0]);
}


/* Verificação pública (QR code do laudo): quem escaneia não está logado e as regras do
   Firestore não deixam ler laudos. Esta rota lê no servidor e devolve só os campos que a
   página /verificar mostra, sem anexos, contatos nem textos internos. */
const normCodigo = (v: any) => String(v || '').toUpperCase().replace(/^LAU-/, 'LAR-').replace(/[^A-Z0-9]/g, '');
async function verificarLaudoPublico(res: ServerResponse, url: URL): Promise<void> {
  const codigo = normCodigo(url.searchParams.get('codigo'));
  if (codigo.length < 4 || codigo.length > 60) { responder(res, 400, { error: 'Informe o código do laudo.' }); return; }
  const laudos = await mcpColecao('laudos');
  const l = laudos.find((x) => normCodigo(x.codigoVerificacao) === codigo || normCodigo(x.numero) === codigo);
  res.setHeader('Cache-Control', 'no-store');
  if (!l) { responder(res, 404, { encontrado: false }); return; }
  const campos = ['id', 'numero', 'tipo', 'status', 'revisao', 'emitidoEm', 'dataInspecao', 'clienteId', 'clienteNome', 'clienteCnpj',
    'ativoId', 'ativoIdentificacao', 'ativoFabricante', 'ativoModelo', 'ativoNumeroSerie', 'localVistoria', 'artNumero', 'parecer',
    'justificativaParecer', 'codigoVerificacao', 'hashPdf'];
  const laudo: Record<string, unknown> = {};
  for (const c of campos) if (l[c] != null && l[c] !== '') laudo[c] = l[c];
  // Complementa com dados do ativo cadastrado quando faltarem no laudo (ex.: chassi).
  if (l.ativoId) {
    const ativos = await mcpColecao('ativos');
    const ativo = ativos.find((a: any) => a.id === l.ativoId);
    if (ativo) {
      if (!laudo.ativoIdentificacao && ativo.identificacao) laudo.ativoIdentificacao = ativo.identificacao;
      if (!laudo.ativoFabricante && (ativo.fabricante || ativo.marca)) laudo.ativoFabricante = ativo.fabricante || ativo.marca;
      if (!laudo.ativoModelo && ativo.modelo) laudo.ativoModelo = ativo.modelo;
      const serieAtivo = ativo.numeroSerie || ativo.chassi;
      if (!laudo.ativoNumeroSerie && serieAtivo) laudo.ativoNumeroSerie = serieAtivo;
      if (ativo.chassi) laudo.ativoChassi = ativo.chassi;
    }
  }
  if (l.artArquivoUrl) laudo.artArquivoUrl = 'anexada';
  // PDF do laudo (assinado) para visualização pública na página de verificação.
  const pdfUrl = [l.laudoAssinadoPdfUrl, l.pdfUrl].find((u: any) =>
    typeof u === 'string' && (/^https:\/\/firebasestorage\.googleapis\.com\//.test(u) || /^https:\/\//.test(u) || u.startsWith('/api/'))
  );
  if (pdfUrl) {
    laudo.pdfUrl = pdfUrl;
    if (typeof l.laudoAssinadoPdfNome === 'string' && l.laudoAssinadoPdfNome) laudo.pdfNome = l.laudoAssinadoPdfNome;
  }
  // Vídeos que a equipe escolheu mostrar na verificação: só o link do Storage e a legenda.
  if (Array.isArray(l.videosVerificacao)) {
    const videos = l.videosVerificacao
      .filter((v: any) => v && typeof v.url === 'string' && /^https:\/\/firebasestorage\.googleapis\.com\//.test(v.url))
      .slice(0, 10)
      .map((v: any) => ({ url: v.url, legenda: String(v.legenda || '').slice(0, 140), tipo: String(v.tipo || 'video/mp4') }));
    if (videos.length) laudo.videos = videos;
  }
  // Anexos extras (PDFs/vídeos) para verificação pública (inclui legacy videos)
  const anexosOut: any[] = [];
  if (Array.isArray(l.anexosVerificacao)) {
    for (const a of l.anexosVerificacao) {
      if (a && typeof a.url === 'string' && /^https:\/\/firebasestorage\.googleapis\.com\//.test(a.url)) {
        anexosOut.push({ url: a.url, legenda: String(a.legenda || '').slice(0, 140), tipo: String(a.tipo || 'pdf'), nome: String(a.nome || 'Anexo').slice(0, 120), mimeType: String(a.mimeType || '') });
      }
    }
  }
  if (Array.isArray(l.videosVerificacao)) {
    for (const v of l.videosVerificacao) {
      if (v && typeof v.url === 'string' && /^https:\/\/firebasestorage\.googleapis\.com\//.test(v.url)) {
        anexosOut.push({ url: v.url, legenda: String(v.legenda || '').slice(0, 140), tipo: 'video', nome: String(v.nome || 'Vídeo').slice(0, 120), mimeType: String(v.tipo || 'video/mp4') });
      }
    }
  }
  if (anexosOut.length) laudo.anexos = anexosOut.slice(0, 20);
  responder(res, 200, { encontrado: true, laudo });
}

// ---------- PDF assinado do laudo (upload server-side para Firebase Storage) ----------
const LAUDOS_PDF_TMP = process.env.VERCEL ? path.join('/tmp', 'laudos_pdf') : path.join(process.cwd(), 'data', 'uploads', 'laudos');
function sanitizeSafeId(raw: string): string {
  return String(raw || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 120);
}

async function uploadBufferToFirebaseStorage(buffer: Buffer, objectName: string, contentType: string): Promise<string> {
  const conta = mcpContaServico();
  const bucket = process.env.FIREBASE_STORAGE_BUCKET || (conta.project_id ? `${conta.project_id}.firebasestorage.app` : `${MCP_PROJETO_PADRAO}.firebasestorage.app`);
  const token = await mcpAcesso();
  // Arquivo e token de download vão no mesmo envio: ou os dois ficam gravados ou a
  // chamada falha. Sem o token, o link devolvido responde 403 no navegador.
  const downloadToken = crypto.randomUUID();
  const limite = `vl-${crypto.randomUUID()}`;
  const metadados = JSON.stringify({
    name: objectName,
    contentType,
    metadata: { firebaseStorageDownloadTokens: downloadToken },
  });
  const corpo = Buffer.concat([
    Buffer.from(`--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadados}\r\n--${limite}\r\nContent-Type: ${contentType}\r\n\r\n`),
    buffer,
    Buffer.from(`\r\n--${limite}--\r\n`),
  ]);
  const r = await fetch(`https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o?uploadType=multipart`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${limite}`,
    },
    body: new Uint8Array(corpo),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.error?.message || `Falha no upload para Storage (${r.status}).`;
    throw new Error(msg);
  }
  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}?alt=media&token=${encodeURIComponent(downloadToken)}`;
}

async function handleUploadPdfAssinadoApi(req: IncomingMessage, res: ServerResponse, rawId: string): Promise<void> {
  const body = await lerCorpo(req);
  const safeId = sanitizeSafeId(rawId || String(body?.laudoId || ''));
  if (!safeId) { responder(res, 400, { error: 'Identificador do laudo inválido.' }); return; }
  const { dataUrl, nomeArquivo, chunkData, chunkIndex, totalChunks, uploadId } = body || {};
  const safeFileName = String(nomeArquivo || `${safeId}-assinado.pdf`).replace(/[^\w.\-() ]+/g, '_').slice(0, 140);

  if (!fs.existsSync(LAUDOS_PDF_TMP)) fs.mkdirSync(LAUDOS_PDF_TMP, { recursive: true });

  // Modo em partes (chunked)
  if (chunkData !== undefined && chunkIndex !== undefined && totalChunks !== undefined) {
    const idx = Number(chunkIndex);
    const total = Number(totalChunks);
    if (!Number.isInteger(idx) || !Number.isInteger(total) || idx < 0 || total <= 0 || idx >= total) {
      responder(res, 400, { error: 'Parâmetros de envio em partes inválidos.' }); return;
    }
    const safeUploadId = sanitizeSafeId(uploadId || 'default') || 'default';
    const partPath = path.join(LAUDOS_PDF_TMP, `${safeId}.${safeUploadId}.part`);
    const cleanB64 = String(chunkData).replace(/^data:[^;]+;base64,/, '');
    const chunkBuf = Buffer.from(cleanB64, 'base64');

    if (idx === 0) {
      fs.writeFileSync(partPath, chunkBuf);
    } else {
      if (!fs.existsSync(partPath)) { responder(res, 400, { error: 'Sessão de upload interrompida. Tente enviar novamente.' }); return; }
      fs.appendFileSync(partPath, chunkBuf);
    }
    const stats = fs.statSync(partPath);
    if (stats.size > 30 * 1024 * 1024) { try { fs.unlinkSync(partPath); } catch {} responder(res, 413, { error: 'O arquivo PDF excede o limite de 30 MB.' }); return; }
    if (idx < total - 1) { responder(res, 200, { success: true, partial: true, chunkIndex: idx, bytesRecebidos: stats.size }); return; }

    const finalBuffer = fs.readFileSync(partPath);
    const headerSample = finalBuffer.subarray(0, 1024).toString('latin1');
    if (!finalBuffer.length || !headerSample.includes('%PDF')) { try { fs.unlinkSync(partPath); } catch {} responder(res, 400, { error: 'O arquivo enviado não possui cabeçalho PDF válido.' }); return; }
    try { fs.unlinkSync(partPath); } catch {}
    const objectName = `laudos/${safeId}/${Date.now()}-${safeFileName}`;
    const url = await uploadBufferToFirebaseStorage(finalBuffer, objectName, 'application/pdf');
    responder(res, 200, { success: true, url, nomeArquivo: safeFileName, tamanhoBytes: finalBuffer.length });
    return;
  }

  // Modo envio único (compatibilidade)
  if (!dataUrl || typeof dataUrl !== 'string') { responder(res, 400, { error: 'Arquivo PDF não enviado.' }); return; }
  const base64Match = dataUrl.match(/^data:[^;]+;base64,(.+)$/);
  const base64Body = base64Match ? base64Match[1] : dataUrl;
  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer.length) { responder(res, 400, { error: 'Arquivo PDF vazio ou inválido.' }); return; }
  if (buffer.length > 30 * 1024 * 1024) { responder(res, 413, { error: 'O arquivo PDF excede o limite de 30 MB.' }); return; }
  if (!buffer.subarray(0, 1024).toString('latin1').includes('%PDF')) { responder(res, 400, { error: 'O arquivo enviado não possui cabeçalho PDF válido.' }); return; }
  const objectName = `laudos/${safeId}/${Date.now()}-${safeFileName}`;
  const url = await uploadBufferToFirebaseStorage(buffer, objectName, 'application/pdf');
  responder(res, 200, { success: true, url, nomeArquivo: safeFileName, tamanhoBytes: buffer.length });
}

async function handleDeletePdfAssinadoApi(res: ServerResponse, _rawId: string): Promise<void> {
  // O arquivo fica no Firebase Storage; o cliente remove a referência no Firestore.
  // Aqui apenas respondemos OK para compatibilidade com o fluxo do modal.
  responder(res, 200, { success: true });
}

/* Trabalhos publicados no site (página inicial). Os dados ficam no próprio laudo
   (publicadoNoSite + publicacaoSite), que só a equipe grava; esta rota lê no servidor e
   devolve só o card público, sem empresa, placa, CNPJ ou ativo. */
const PUB_PLACA = /\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b/gi;
const PUB_DOC = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b|\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PUB_COD = /\b(?:LAR|VL|LAU|CHK|PROP|NR\d+|VEIC(?:-[A-Z]+)?)-[A-Z0-9-]*\d{3,}\b/gi;
function pubLimpar(texto: any, termos: any[] = []): string {
  let r = String(texto || '');
  for (const t of termos.map((x) => String(x || '').trim()).filter((x) => x.length >= 3).sort((a, b) => b.length - a.length)) {
    r = r.split(t).join('').replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '');
  }
  return r.replace(/\bART\s*(?:n[ºo°.]?\s*)?\d{5,}\b/gi, 'ART').replace(PUB_COD, '').replace(PUB_DOC, '').replace(PUB_PLACA, '')
    .replace(/\(\s*[,/·-]?\s*\)/g, '').replace(/(?:\s*[·•|,-]\s*){2,}/g, ' · ').replace(/\s+([,.;:)])/g, '$1')
    .replace(/^\s*[·•|,;:-]\s*|\s*[·•|,;:-]\s*$/g, '').replace(/\s{2,}/g, ' ').trim();
}
const FOTO_PUBLICA = /^https:\/\//;
const FOTO_LOCAL = /^\/(?!\/)[\w\-./%]+\.(?:jpe?g|png|webp|gif)$/i;
const MAX_FOTOS_PUBLICACAO = 10;
// Publicações antigas guardaram a foto dentro do próprio documento (data:), quando o envio
// ao Storage falhava. Elas continuam valendo: descartá-las deixava só a capa no site.
const FOTO_EMBUTIDA = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i;
const fotoPublicaValida = (foto: any) =>
  typeof foto === 'string' && (FOTO_PUBLICA.test(foto) || FOTO_LOCAL.test(foto) || FOTO_EMBUTIDA.test(foto));

/** Fotos da galeria de uma publicação: capa + demais fotos públicas, sem duplicatas. */
function fotosValidasPublicacao(p: any): string[] {
  const vistas = new Set<string>();
  if (fotoPublicaValida(p?.foto)) vistas.add(p.foto);
  if (Array.isArray(p?.fotos)) {
    for (const f of p.fotos) {
      if (fotoPublicaValida(f)) vistas.add(String(f));
      if (vistas.size >= MAX_FOTOS_PUBLICACAO) break;
    }
  }
  return Array.from(vistas).slice(0, MAX_FOTOS_PUBLICACAO);
}

function limitarFotos(t: any): any {
  if (!t || typeof t !== 'object' || !Array.isArray(t.fotos)) return t;
  return { ...t, fotos: t.fotos.filter((f: any) => typeof f === 'string').slice(0, MAX_FOTOS_PUBLICACAO) };
}

async function trabalhosPublicados(res: ServerResponse, semCache = false): Promise<void> {
  const laudos = await mcpColecao('laudos');
  let docLivres: any = null;
  try {
    // Sem o cache em memória: outra instância pode ter acabado de gravar uma publicação.
    mcpCache.delete('doc:configuracoes/trabalhosRealizados');
    docLivres = await mcpDocumento('configuracoes/trabalhosRealizados');
  } catch (erro) {
    console.warn('[API] Não foi possível ler trabalhos realizados:', erro);
  }

  const deLaudos = laudos
    .filter((l) => l.publicadoNoSite === true)
    .map((l) => {
      const p = (l.publicacaoSite && typeof l.publicacaoSite === 'object') ? l.publicacaoSite : {};
      const termos = [l.clienteNome, l.clienteCnpj, l.ativoIdentificacao];
      const titulo = pubLimpar(p.titulo || l.tipo || 'Laudo técnico', termos) || 'Laudo técnico';
      const local = typeof p.local === 'string' ? pubLimpar(p.local, termos) : '';
      const anonimo = p.anonimo === true;
      return {
        id: String(l.id),
        laudoId: String(l.id),
        tipoPublicacao: 'laudo',
        anonimo: true,
        titulo,
        badge: pubLimpar(p.badge || 'Laudo emitido', termos),
        norma: pubLimpar(p.norma || l.normasReferencia || 'CREA-PE', termos),
        escopo: anonimo && p.escopo ? pubLimpar(p.escopo, termos) : (local ? `Atendimento técnico em ${local.replace(/\s*·\s*/, '/')}` : 'Laudo técnico com ART registrada no CREA-PE'),
        prazo: 'ART registrada no CREA-PE',
        resumo: anonimo && p.resumo ? pubLimpar(p.resumo, termos) : `${titulo}, com vistoria em campo, registro fotográfico e ART registrada no CREA-PE.`,
        local,
        // Link https (Storage) ou imagem do próprio site, como as fotos de laudo em /assets/laudos/...
        ...(fotoPublicaValida(p.foto) ? { foto: p.foto } : {}),
        ...(() => { const fotos = fotosValidasPublicacao(p); return fotos.length ? { fotos } : {}; })(),
        ...(p.categoriaFoto ? { categoriaFoto: String(p.categoriaFoto) } : {}),
        publicadoEm: String(p.publicadoEm || l.publicadoNoSiteEm || l.atualizadoEm || ''),
      };
    });

  // Publicações independentes (imagem + título + normas + descrição), feitas na aba
  // "Trabalhos Realizados" da Central de Laudos — não exigem um laudo cadastrado.
  // Laudos publicados também deixam uma cópia nesse documento (com laudoId): ela só vale
  // se o laudo não vier da coleção, e nunca como publicação livre.
  const idsLaudos = new Set(deLaudos.map((l) => l.id));
  const deLivres = (Array.isArray(docLivres?.publicacoes) ? docLivres.publicacoes : [])
    .filter((p: any) => p && p.id && p.titulo && !(p.laudoId && idsLaudos.has(String(p.laudoId))))
    .map((p: any) => ({
      id: String(p.id),
      ...(p.laudoId ? { laudoId: String(p.laudoId) } : {}),
      tipoPublicacao: p.laudoId ? 'laudo' : 'livre',
      anonimo: true,
      titulo: pubLimpar(p.titulo) || 'Trabalho Realizado',
      badge: pubLimpar(p.badge || 'Trabalho Realizado'),
      norma: pubLimpar(p.norma || 'CREA-PE'),
      escopo: pubLimpar(p.escopo || 'Trabalho técnico executado'),
      prazo: '',
      resumo: pubLimpar(p.resumo || ''),
      ...(fotoPublicaValida(p.foto) ? { foto: p.foto } : {}),
      ...(() => { const fotos = fotosValidasPublicacao(p); return fotos.length ? { fotos } : {}; })(),
      ...(p.categoriaFoto ? { categoriaFoto: String(p.categoriaFoto) } : {}),
      publicadoEm: String(p.publicadoEm || ''),
    }));

  const trabalhos = [...deLivres, ...deLaudos]
    .sort((a, b) => b.publicadoEm.localeCompare(a.publicadoEm));
  res.setHeader('Cache-Control', semCache ? 'no-store' : 'public, s-maxage=15, stale-while-revalidate=30');
  responder(res, 200, { trabalhos });
}

async function salvarTrabalhosPublicados(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await lerCorpo(req);
  const { trabalho, trabalhos, removerId } = body || {};
  // A lista inteira é regravada abaixo: precisa partir da versão atual do Firestore. Se a
  // leitura falhar, o erro sobe e nada é gravado (antes, a lista era trocada por uma vazia).
  mcpCache.delete('doc:configuracoes/trabalhosRealizados');
  const doc = await mcpDocumento('configuracoes/trabalhosRealizados');
  let atual: any[] = Array.isArray(doc?.publicacoes) ? doc.publicacoes : [];

  if (Array.isArray(trabalhos)) {
    atual = trabalhos.filter((t: any) => t && t.id).map(limitarFotos);
  } else if (removerId) {
    atual = atual.filter((t: any) => String(t?.id) !== String(removerId));
  } else if (trabalho && trabalho.id) {
    atual = [
      limitarFotos(trabalho),
      ...atual.filter((t: any) => String(t?.id) !== String(trabalho.id)),
    ];
  } else {
    responder(res, 400, { error: "Envie 'trabalho', 'trabalhos' ou 'removerId'." });
    return;
  }

  await mcpSalvarDocumento('configuracoes/trabalhosRealizados', {
    publicacoes: atual,
    atualizadoEm: new Date().toISOString(),
  });
  responder(res, 200, { success: true, trabalhos: atual });
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(String(request.url || '/'), 'http://localhost');
  const caminho = url.pathname;
  const metodo = String(request.method || 'GET').toUpperCase();

  try {
    if (caminho === '/api/health' || caminho === '/health') {
      responder(response, 200, { status: 'ok', company: 'VL Engenharia', timestamp: new Date().toISOString() });
      return;
    }
    if (caminho === '/api/app-data' && metodo === 'GET') {
      await obterAppDados(request, response);
      return;
    }
    if (caminho === '/api/app-data' && metodo === 'POST') {
      await salvarAppDados(request, response);
      return;
    }
    // A Vercel só entrega a esta função caminhos de um segmento (/api/xxx), então a chave
    // chega como ?chave= (direto ou pela reescrita de /api/mcp/<chave> no vercel.json).
    const rotaMcp = caminho.match(/^\/api\/mcp(?:\/([^/]+))?\/?$/);
    if (rotaMcp) {
      const chave = rotaMcp[1] ? decodeURIComponent(rotaMcp[1]) : String(url.searchParams.get('chave') || '');
      await conectorMcp(request, response, chave, metodo);
      return;
    }
    if (caminho === '/api/verificar' && metodo === 'GET') {
      await verificarLaudoPublico(response, url);
      return;
    }
    if (caminho === '/api/trabalhos-publicados' && metodo === 'GET') {
      await trabalhosPublicados(response, url.searchParams.get('painel') === '1');
      return;
    }
    if (caminho === '/api/trabalhos-publicados' && metodo === 'POST') {
      await salvarTrabalhosPublicados(request, response);
      return;
    }
    if (caminho === '/api/proxy-image' && metodo === 'GET') {
      await proxyImagem(request, response, url);
      return;
    }

    // Upload de imagem para "Trabalhos publicados" (server-side -> Firebase Storage).
    // Também aceita /api/trabalhos-publicados-imagem (um segmento, como as demais rotas na Vercel).
    if ((caminho === '/api/trabalhos-publicados/imagem' || caminho === '/api/trabalhos-publicados-imagem') && metodo === 'POST') {
      try {
        const body = await lerCorpo(request);
        const { dataUrl, nomeArquivo, trabalhoId } = body || {};
        if (!dataUrl || typeof dataUrl !== 'string') { responder(response, 400, { error: 'Imagem não enviada.' }); return; }
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
        if (!match) { responder(response, 400, { error: 'Formato de imagem inválido. Utilize JPG, PNG ou WebP.' }); return; }
        const extRaw = match[1].toLowerCase();
        const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
        const buffer = Buffer.from(match[2], 'base64');
        if (!buffer.length || buffer.length > 10 * 1024 * 1024) { responder(response, 400, { error: 'A imagem deve ter no máximo 10 MB.' }); return; }
        const safeId = sanitizeSafeId(String(trabalhoId || `trab-${Date.now()}`)) || `trab-${Date.now()}`;
        const safeName = String(nomeArquivo || `${safeId}.${ext}`).replace(/[^\w.\-() ]+/g, '_').slice(0, 120);
        const objectName = `trabalhos-publicados/${safeId}/${Date.now()}-${safeName.endsWith('.' + ext) ? safeName : safeName + '.' + ext}`;
        const url = await uploadBufferToFirebaseStorage(buffer, objectName, `image/${ext === 'jpg' ? 'jpeg' : ext}`);
        responder(response, 200, { success: true, url, nomeArquivo: safeName });
        return;
      } catch (err: any) {
        responder(response, 500, { error: err?.message || 'Falha ao enviar imagem.' });
        return;
      }
    }

    // Upload do PDF assinado do laudo (server-side -> Firebase Storage). Funciona na Vercel
    // sem depender de sessão Firebase no navegador.
    const rotaPdfLaudo = caminho.match(/^\/api\/laudos\/([^/]+)\/pdf-assinado\/?$/);
    if (caminho === '/api/laudo-pdf-assinado' || rotaPdfLaudo) {
      const id = rotaPdfLaudo ? decodeURIComponent(rotaPdfLaudo[1]) : String(url.searchParams.get('id') || '');
      if (metodo === 'POST') {
        try {
          // O id pode vir no body; handleUploadPdfAssinadoApi lê o corpo e resolve o id.
          await handleUploadPdfAssinadoApi(request, response, id);
        } catch (err: any) {
          const msg = String(err?.message || 'Falha ao enviar PDF.');
          const status = /inválido|não enviado|vazio|cabeçalho|interrompida|Parâmetros/.test(msg) ? 400 : 500;
          responder(response, status, { error: msg });
        }
        return;
      }
      if (metodo === 'DELETE') {
        await handleDeletePdfAssinadoApi(response, id);
        return;
      }
      if (metodo === 'GET') {
        // Compatibilidade: se o laudo tiver uma URL pública no Storage, redireciona.
        try {
          const safeId = sanitizeSafeId(id);
          if (safeId) {
            const laudos = await mcpColecao('laudos');
            const laudo = laudos.find((l: any) => String(l?.id || '') === safeId);
            const pdfUrl = [laudo?.laudoAssinadoPdfUrl, laudo?.pdfUrl].find((u: any) => typeof u === 'string' && /^https:\/\//.test(u));
            if (pdfUrl) {
              response.statusCode = 302;
              response.setHeader('Location', pdfUrl);
              response.setHeader('Cache-Control', 'no-store');
              response.end();
              return;
            }
          }
        } catch { /* fallback abaixo */ }
        responder(response, 404, { error: 'PDF não encontrado neste endpoint. Use a URL do Storage.' });
        return;
      }
      responder(response, 405, { error: 'Método não suportado.' });
      return;
    }
    responder(response, 404, { error: 'Rota não encontrada.' });
  } catch (erro: any) {
    console.error('[API] Falha ao processar requisição:', erro);
    responder(response, 500, { error: erro?.message || 'Erro interno.' });
  }
}
