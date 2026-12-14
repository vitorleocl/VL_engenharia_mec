import type { ChecklistCampo, ChecklistCampoItem, ChecklistCampoItemStatus, ChecklistCriticidade } from '../types';
import { CHECKLISTS_CATALOGO_MARKDOWN } from '../data/checklistsCatalogoMarkdown';

/**
 * O roteiro "Laudo de Avaliação de Sinistro Veicular e de Frota" (veic-causa-raiz)
 * já teve 37 e 24 itens e hoje tem 21. Checklists preenchidos numa versão anterior
 * são convertidos para a atual: itens fundidos juntam status, observações e fotos;
 * itens retirados do padrão saem (recall/garantia, viabilidade de reparo, método
 * de causa raiz, respostas aos quesitos e conclusão, que ficam no laudo).
 *
 * Chave: número do item atual (7.3.N). Valor: números dos itens antigos que o compõem.
 */
const MAPA_V37: Record<number, number[]> = {
  1: [1], 2: [2, 3], 3: [4], 4: [5, 7], 5: [6], 6: [9], 7: [10, 11], 8: [12, 13],
  9: [14], 10: [15], 11: [16, 20], 12: [17], 13: [18, 19], 14: [21, 22], 15: [23, 24],
  16: [25], 17: [26, 27], 18: [28], 19: [31], 20: [32, 33], 21: [35],
};
const MAPA_V24: Record<number, number[]> = {
  ...Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i + 1, [i + 1]])),
  19: [20], 20: [21], 21: [22],
};

const PESO_STATUS: Record<ChecklistCampoItemStatus, number> = {
  nao_conforme: 6, medicao: 5, conforme: 4, nao_evidenciado: 3, nao_aplicavel: 2, pendente: 1,
};
const PESO_CRITICIDADE: Record<ChecklistCriticidade, number> = {
  critica: 5, alta: 4, media: 3, baixa: 2, observacao: 1,
};

const TITULOS_DO_TIPO = [
  'laudo de avaliacao de sinistro veicular e de frota',
  'laudo pericial de analise de falha mecanica (root cause analysis)',
];

const normalizar = (valor?: string) => (valor || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function mapaDaVersao(checklist: ChecklistCampo): Record<number, number[]> | null {
  const itens = Array.isArray(checklist?.itens) ? checklist.itens : [];
  const numeros = new Set(itens.map((item) => item?.numero));
  if (numeros.has('7.3.37')) return MAPA_V37;
  const item19 = itens.find((item) => item?.numero === '7.3.19');
  if (numeros.has('7.3.24') && !numeros.has('7.3.25')
    && normalizar(item19?.descricao) === 'metodo de analise de causa raiz') return MAPA_V24;
  return null;
}

/** True quando o checklist é deste tipo e está numa versão anterior do roteiro. */
export function precisaMigrarChecklistSinistro(checklist: ChecklistCampo): boolean {
  if (!mapaDaVersao(checklist)) return false;
  const nome = normalizar(checklist.tipoLaudoNome);
  return String(checklist.modeloId || '').includes('veic-causa-raiz')
    || String(checklist.tipoLaudoId || '').includes('veic-causa-raiz')
    || TITULOS_DO_TIPO.some((titulo) => nome.startsWith(titulo));
}

function juntarListas<T>(itens: ChecklistCampoItem[], campo: keyof ChecklistCampoItem): T[] | undefined {
  const todos = itens.flatMap((item) => (Array.isArray(item[campo]) ? (item[campo] as unknown as T[]) : []));
  return todos.length > 0 ? todos : undefined;
}

export function migrarChecklistSinistro(checklist: ChecklistCampo): ChecklistCampo {
  if (!precisaMigrarChecklistSinistro(checklist)) return checklist;
  const roteiro = CHECKLISTS_CATALOGO_MARKDOWN['veic-causa-raiz'];
  const mapa = mapaDaVersao(checklist) || {};
  const porNumero = new Map(checklist.itens.map((item) => [item.numero, item]));

  const itens = roteiro.items.map((novo, indice): ChecklistCampoItem => {
    const antigos = (mapa[indice + 1] || [])
      .map((n) => porNumero.get(`7.3.${n}`))
      .filter((item): item is ChecklistCampoItem => Boolean(item));

    const status = antigos.reduce<ChecklistCampoItemStatus>(
      (melhor, item) => ((PESO_STATUS[item.status] || 0) > (PESO_STATUS[melhor] || 0) ? item.status : melhor),
      'pendente',
    );
    const principal = antigos.find((item) => item.status === status) || antigos[0];
    // Só as observações dos itens que definem o status resultante, para não misturar
    // a justificativa de um "não aplicável" com a de um item avaliado.
    const observacao = antigos
      .filter((item) => item.status === status)
      .map((item) => (item.observacao || '').trim())
      .filter(Boolean)
      .join(' ');
    const criticidade = antigos.reduce<ChecklistCriticidade | undefined>((maior, item) => {
      if (!item.criticidade) return maior;
      if (!maior) return item.criticidade;
      return PESO_CRITICIDADE[item.criticidade] > PESO_CRITICIDADE[maior] ? item.criticidade : maior;
    }, undefined);

    const comFotoUnica = antigos.filter((item) => item.fotoUrl);
    const fotosUrls = [
      ...(juntarListas<string>(antigos, 'fotosUrls') || []),
      ...comFotoUnica.slice(1).map((item) => item.fotoUrl as string),
    ].filter((url, i, lista) => lista.indexOf(url) === i);

    return {
      ...(principal || {}),
      id: principal?.id || `it-servico-veic-causa-raiz-${indice + 1}`,
      numero: novo.number,
      descricao: novo.item,
      criterioInspecao: novo.criterion,
      criterioConformidade: novo.criterion,
      status,
      observacao,
      criticidade: criticidade || principal?.criticidade || 'media',
      fotos: juntarListas(antigos, 'fotos'),
      fotosUrls: fotosUrls.length > 0 ? fotosUrls : undefined,
      fotosVinculadas: juntarListas(antigos, 'fotosVinculadas'),
      fotoUrl: comFotoUnica[0]?.fotoUrl,
      fotoNome: comFotoUnica[0]?.fotoNome,
    };
  });

  return {
    ...checklist,
    tipoLaudoNome: roteiro.title,
    itens,
  };
}
