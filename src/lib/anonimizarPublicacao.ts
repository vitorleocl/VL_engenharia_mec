/**
 * Publicação de trabalhos no site público: o texto não pode citar empresa,
 * placa de veículo, CNPJ/CPF nem o ativo. Estas funções limpam o texto e
 * montam um resumo simples do serviço.
 */

const PLACA = /\b[A-Z]{3}-?\d[A-Z0-9]\d{2}\b/gi;
const CNPJ_CPF = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b|\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const CODIGO_INTERNO = /\b(?:LAR|VL|LAU|CHK|PROP|NR\d+|VEIC(?:-[A-Z]+)?)-[A-Z0-9-]*\d{3,}\b/gi;
const ART_NUMERO = /\bART\s*(?:n[ºo°.]?\s*)?\d{5,}\b/gi;

const escaparRegex = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Remove nomes conhecidos (cliente, ativo), placas, CNPJ/CPF e códigos internos. */
export function removerIdentificadores(texto: string, termos: Array<string | undefined | null> = []): string {
  let r = String(texto || '');
  const lista = termos
    .map((t) => String(t || '').trim())
    .filter((t) => t.length >= 3)
    .sort((a, b) => b.length - a.length);
  for (const t of lista) {
    r = r.replace(new RegExp(escaparRegex(t), 'gi'), '');
  }
  r = r
    .replace(ART_NUMERO, 'ART')
    .replace(CODIGO_INTERNO, '')
    .replace(CNPJ_CPF, '')
    .replace(PLACA, '');
  return r
    .replace(/\(\s*[,/·-]?\s*\)/g, '')
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/([(])\s+/g, '$1')
    .replace(/(?:\s*[·•|,-]\s*){2,}/g, ' · ')
    .replace(/\b(?:CNPJ|CPF|placa)\s*:?\s*(?=[.,;)]|$)/gi, '')
    .replace(/\s+(?:para|da|do|de|na|no|ao|à)\s*(?=[(.,;]|$)/gi, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/\.\s*\./g, '.')
    .replace(/^\s*[·•|,;:-]\s*|\s*[·•|,;:-]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/\s+(?:para|da|do|de|na|no|ao|à)$/i, '');
}

/** Resumo genérico do serviço, sem citar cliente nem ativo. */
export function resumoPublicoPadrao(tipoServico: string, cidade?: string, estado?: string): string {
  const tipo = removerIdentificadores(tipoServico || 'Laudo técnico');
  const local = cidade ? ` Atendimento em ${cidade}${estado ? `/${estado}` : ''}.` : '';
  return `${tipo}, com vistoria em campo, registro fotográfico, análise conforme as normas aplicáveis e ART registrada no CREA-PE.${local}`;
}

export function escopoPublicoPadrao(cidade?: string, estado?: string): string {
  return cidade ? `Atendimento técnico em ${cidade}${estado ? `/${estado}` : ''}` : 'Laudo técnico com ART registrada no CREA-PE';
}
