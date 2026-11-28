/**
 * Gera api/_servicosBase.ts: o catálogo padrão de serviços e subtipos que o
 * conector do Claude usa quando o catálogo ainda não foi salvo no Firestore
 * (configuracoes/servicosCatalogo). Rode de novo depois de mudar src/data/servicosCatalogo.ts:
 *   npx tsx scripts/gerar-servicos-conector.ts
 */
import fs from 'node:fs';
import { SERVICOS_LISTA } from '../src/data/servicosCatalogo';

const base = SERVICOS_LISTA.map((s) => ({
  id: s.id, nome: s.nome, norma: s.norma, descricao: s.descricao,
  subtipos: (s.subtipos || []).map((t) => ({
    id: t.id, nome: t.nome, normaRef: t.normaRef, detalhe: t.detalhe,
    checklistSugerido: t.checklistSugerido || [], secoesSugeridas: t.secoesSugeridas || [],
  })),
}));
fs.writeFileSync('api/_servicosBase.ts',
  '/* Gerado por scripts/gerar-servicos-conector.ts a partir de src/data/servicosCatalogo.ts. Não edite à mão. */\n'
  + 'export const SERVICOS_BASE = ' + JSON.stringify(base, null, 1) + ';\n');
console.log(base.length, 'serviços,', base.reduce((n, s) => n + s.subtipos.length, 0), 'subtipos');
