import test from 'node:test';
import assert from 'node:assert/strict';
import type { ChecklistCampo, ChecklistCampoItem, ChecklistCampoItemStatus } from '../types';
import { migrarChecklistSinistro, precisaMigrarChecklistSinistro } from './migracaoChecklistSinistro';

const item = (n: number, status: ChecklistCampoItemStatus, observacao = '', extra: Partial<ChecklistCampoItem> = {}): ChecklistCampoItem => ({
  id: `it-servico-veic-causa-raiz-${n}`, numero: `7.3.${n}`, descricao: `antigo ${n}`, status, observacao, criticidade: 'media', ...extra,
});

function checklistAntigo(): ChecklistCampo {
  const itens = Array.from({ length: 37 }, (_, i) => item(i + 1, 'conforme'));
  itens[1] = item(2, 'nao_aplicavel', 'Empresa não possui seguro.');
  itens[2] = item(3, 'nao_aplicavel', 'Não houve registro de Boletim de Ocorrência.');
  itens[11] = item(12, 'nao_aplicavel', 'Sem BO.');
  itens[12] = item(13, 'conforme', 'Cabine com fundição.', { fotosUrls: ['a.jpg', 'b.jpg'] });
  itens[23] = item(24, 'nao_conforme', 'Sem capa protetora da bateria.', { criticidade: 'alta' });
  itens[33] = item(34, 'nao_aplicavel', 'Sem objetivo de viabilidade.');
  return {
    id: 'chk-1', numero: 'CHK-1', clienteId: 'c', ativoId: 'a', categoriaLaudo: 'x', tipoLaudoId: 'servico-pericia-veicular-veic-causa-raiz',
    tipoLaudoNome: 'Laudo de Avaliação de Sinistro Veicular e de Frota com Análise de Causa Raiz e Nexo Causal',
    itens, itensExtras: [], responsavelUid: 'u', dataPreenchimento: '2026-12-11', disponibilizadoParaCliente: false,
    status: 'finalizado', criadoEm: '2026-12-11', atualizadoEm: '2026-12-11',
  };
}

test('converte checklist de 37 itens para o roteiro atual', () => {
  const antigo = checklistAntigo();
  assert.equal(precisaMigrarChecklistSinistro(antigo), true);
  const novo = migrarChecklistSinistro(antigo);
  assert.equal(novo.itens.length, 21);
  assert.equal(precisaMigrarChecklistSinistro(novo), false);

  const docs = novo.itens[1];
  assert.equal(docs.descricao, 'Documentos do sinistro');
  assert.equal(docs.status, 'nao_aplicavel');
  assert.equal(docs.observacao, 'Empresa não possui seguro. Não houve registro de Boletim de Ocorrência.');

  const danos = novo.itens[7];
  assert.equal(danos.status, 'conforme');
  assert.equal(danos.observacao, 'Cabine com fundição.');
  assert.deepEqual(danos.fotosUrls, ['a.jpg', 'b.jpg']);

  const frota = novo.itens[14];
  assert.equal(frota.status, 'nao_conforme');
  assert.equal(frota.criticidade, 'alta');
  assert.equal(novo.itens.some((i) => (i.observacao || '').includes('viabilidade')), false);
});

test('converte checklist de 24 itens tirando método, quesitos e conclusão', () => {
  const nomes24 = ['a','b','c','d','e','f','g','h','i','j','k','l','m','n','o','p','q','r','Método de análise de causa raiz','Causa raiz e fatores contribuintes','Nexo causal e responsabilidade técnica','Recomendações à frota','Respostas aos quesitos','Conclusão, limitações e anexos'];
  const base = checklistAntigo();
  const v24 = { ...base, itens: nomes24.map((d, i) => ({ ...item(i + 1, 'conforme', `obs ${i + 1}`), descricao: d })) };
  assert.equal(precisaMigrarChecklistSinistro(v24), true);
  const novo = migrarChecklistSinistro(v24);
  assert.equal(novo.itens.length, 21);
  assert.equal(novo.itens[18].descricao, 'Causa raiz e fatores contribuintes');
  assert.equal(novo.itens[18].observacao, 'obs 20');
  assert.equal(novo.itens[20].observacao, 'obs 22');
  assert.equal(precisaMigrarChecklistSinistro(novo), false);
});

test('não altera checklists de outros tipos', () => {
  const outro = { ...checklistAntigo(), tipoLaudoId: 'nr12', modeloId: 'nr12', tipoLaudoNome: 'NR-12' };
  assert.equal(migrarChecklistSinistro(outro), outro);
});
