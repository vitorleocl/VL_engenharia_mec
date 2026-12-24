export type UserRole = 'master' | 'colaborador' | 'cliente';

export interface Usuario {
  uid: string;
  nome: string;
  email: string;
  role: UserRole;
  clienteId?: string;
  cargo?: string;
  crea?: string;
  ativo?: boolean;
  fotoUrl?: string;
  criadoEm: string;
  aprovadoPor?: string;
}

export interface SolicitacaoAcesso {
  id: string;
  email: string;
  nome: string;
  fotoUrl?: string;
  dataSolicitacao: string;
  status: 'pendente' | 'aprovado' | 'recusado';
  motivo?: string;
  /** Papel concedido na aprovação (quando já processada). */
  roleAprovado?: UserRole;
  /** Cliente vinculado quando aprovado como cliente. */
  clienteIdVinculado?: string;
}

export interface ClienteContato {
  nome: string;
  cargo?: string;
  telefone: string;
  email: string;
}

export interface ClienteEndereco {
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}

export interface Cliente {
  id: string;
  tipoPessoa?: 'juridica' | 'fisica';
  razaoSocial: string;
  nomeFantasia?: string;
  cpfCnpj: string;
  cnpj?: string;
  rg?: string;
  contatos: ClienteContato[];
  endereco: ClienteEndereco;
  criadoEm: string;
  atualizadoEm?: string;
}

export interface AtivoHistoricoItem {
  laudoId: string;
  numeroLaudo: string;
  data: string;
  tipo: string;
  status: 'rascunho' | 'em_revisao' | 'finalizado';
  resultado: 'Aprovado' | 'Aprovado com Restrições' | 'Reprovado';
  hrnNivel?: string;
  totalNaoConformidades: number;
}

/** Categoria de ativo com subcategorias editáveis. */
export interface CategoriaAtivoDef {
  id: string;
  nome: string;
  subcategorias: string[];
}

export interface Ativo {
  id: string;
  clienteId: string;
  clienteNome?: string;
  proprietario?: string;
  tipo: string;
  categoriaId?: string;
  subcategoria?: string;
  identificacao: string; // Ex: Placa, Chassi, Tag, Prefixo
  fabricante: string;
  modelo?: string;
  marca?: string;
  ano: number | string;
  anoFabricacao?: number | string;
  placa?: string;
  renavam?: string;
  chassi?: string;
  horimetroOuKm?: number | string;
  numeroSerie?: string;
  capacidade?: string;
  localizacao?: string;
  fotoUrl?: string;
  historico: AtivoHistoricoItem[];
  criadoEm: string;
  atualizadoEm?: string;
}

export type OrcamentoStatus = 'rascunho' | 'enviado' | 'aprovado' | 'recusado' | 'faturado';

export interface PropostaPagina {
  id?: string;
  numero: number;
  titulo: string;
  subtitulo?: string;
  conteudoHtml: string;
  ocultarNoPdf?: boolean;
}

export interface OrcamentoSecao {
  id: string; // ex: 'capa', 'missao', 'principios', 'entregamos', 'problemas', 'catalogo', 'identificacao', 'equipe', 'etapa1', 'etapa2', 'operacional', 'etapa3', 'contato'
  numero: number;
  titulo: string;
  subtitulo?: string;
  conteudoHtml: string;
  ocultarNoPdf?: boolean;
}

export interface OrcamentoHistorico {
  editadoEm: string;
  editadoPorUid: string;
  editadoPorNome?: string;
  resumoAlteracao: string;
  versaoAnterior?: {
    secoes?: OrcamentoSecao[];
    imagemCapaUrl?: string;
  };
}

export interface OrcamentoItemCalculo {
  id: string;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  modoCalculo?: 'unitario' | 'total_fixo';
  exibirComoGlobal?: boolean;
  observacaoDizima?: string;
}

export interface OrcamentoOpcaoValorItem {
  id: string;
  descricao: string;
  valor: number;
  valorFormatado?: string;
}

export interface OrcamentoOpcaoValor {
  id: string;
  nome: string;
  descricao?: string;
  itens: OrcamentoOpcaoValorItem[];
}

export interface OrcamentoMetodologiaFase {
  id: string;
  faseNumero?: number;
  tag?: string; // ex: 'Fase'
  titulo: string;
  subtituloBadge?: string; // ex: 'Vistoria de campo', 'Conformidade legal', 'Instrumentado', etc.
  descricao: string;
  entregavel: string;
  ativa: boolean;
}

export type OrcamentoParcela = { 
  parcela: string; 
  quando?: string; 
  gatilho?: string;
  percentual: number; 
  valor: number; 
};
export type OrcamentoCronogramaItem = { 
  fase?: string; 
  marco?: string; 
  dias?: string; 
  prazo?: string; 
  descricao?: string; 
  responsavel?: string; 
};
export type OrcamentoAtivoItem = { 
  id: string; 
  tipo?: string; 
  identificacao: string; 
  fabricante?: string; 
  modelo?: string; 
  quantidade?: number;
  valorUnitario?: number;
  valorTotal?: number;
};

export interface Orcamento {
  id: string;
  codigoProposta?: string; // ex: PROP-2026-001
  clienteId: string;
  clienteNome?: string;
  cnpjCliente?: string;
  representanteNome?: string;
  representanteCargo?: string;
  emailCliente?: string;
  telefoneCliente?: string;
  localidadeServico?: string;
  servico: string;
  descricaoEscopo?: string;
  normasTecnicas?: string;
  qtdEquipamentos?: string;
  horasEngenharia?: string;
  mobilizacao?: string;
  ativoId?: string;
  ativoIdentificacao?: string;
  valor: number;
  valorFormatado?: string;
  itensCalculo?: OrcamentoItemCalculo[]; // Memorial de cálculo detalhado por ativo/serviço
  /** Modo de precificação: valor único (padrão) ou cenários/opções comparativas. */
  modoPrecificacao?: 'simples' | 'opcoes';
  /** Cenários/opções de valor para a proposta (quando modoPrecificacao === 'opcoes'). */
  opcoesValores?: OrcamentoOpcaoValor[];
  prazoDias?: number;
  prazoEntrega?: string;
  validadeDias?: number;
  condicoesPagamento?: string;
  /** Forma de pagamento escolhida no Gerador de Proposta. */
  formaPagamento?: '50_50' | '100_apos_laudo_art';
  /** Metodologia de engenharia em etapas selecionada no gerador. */
  metodologiaEmEtapas?: boolean;
  incluiNotaFiscal?: boolean;
  chavePixTipo?: 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria';
  chavePix?: string;
  qrCodePixUrl?: string;
  status: OrcamentoStatus;
  aprovadoEm?: string;
  faturadoEm?: string;
  dataInicioServico?: string;
  dataEntregaServico?: string;
  comprovantePagamentoUrl?: string;
  comprovantePagamentoNome?: string;
  comprovantePagamentoTipo?: 'imagem' | 'pdf';
  laudoGeradoId?: string;
  tipoLaudoVinculadoId?: string;
  fotosDescricao?: string;
  propostaGeradaEm?: string;
  imagemCapaUrl?: string;
  imagemCapaLegenda?: string;
  capaApresentacao?: boolean; // capa de apresentação da empresa no PDF (padrão: ligada)
  // Novos campos estruturados para o Modelo Base A4 Vetorial (6 folhas)
  layoutVersao?: 'legado' | 'v2';
  emitidaEm?: string;
  validaAte?: string;
  revisao?: string;
  contratadaCnpj?: string;
  contratadaNome?: string;
  contratadaResponsavel?: string;
  contratadaCrea?: string;
  contratadaTelefone?: string;
  contratadaEmail?: string;
  contratadaEndereco?: string;
  contratadaCidade?: string;
  contratadaPixChave?: string;
  contratadaPixTitular?: string;
  contratadaPixCidade?: string;
  pixChave?: string;
  pixTitular?: string;
  pixCidade?: string;
  parcelas?: OrcamentoParcela[];
  cronograma?: OrcamentoCronogramaItem[];
  tituloMetodologia?: string;
  metodologiaFases?: OrcamentoMetodologiaFase[];
  incluso?: string[];
  foraDoEscopo?: string[];
  ativos?: OrcamentoAtivoItem[];
  ativosLista?: OrcamentoAtivoItem[];
  modoExportacaoPdf?: 'executiva' | 'completa';
  secoes?: OrcamentoSecao[];
  secoesOcultasPdf?: string[];
  historico?: OrcamentoHistorico[];
  paginas?: PropostaPagina[];
  paginasProposta?: PropostaPagina[];
  aceiteDigital?: {
    aprovado: boolean;
    dataHora: string;
    responsavelCliente: string;
    ipOuHash?: string;
  };
  checklistCampoOrigemId?: string;
  criadoEm: string;
  atualizadoEm?: string;
}

export type VistoriaStatus = 'agendada' | 'em_andamento' | 'concluida' | 'remarcada';

export interface AgendaVistoria {
  id: string;
  clienteId: string;
  clienteNome: string;
  ativoId?: string;
  ativoIdentificacao?: string;
  laudoId?: string;
  dataHora: string;
  responsavelUid: string;
  responsavelNome: string;
  status: VistoriaStatus;
  observacoes?: string;
  criadoEm: string;
}

export interface ContatoFormulario {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  servicoInteresse: string;
  mensagem: string;
  criadoEm: string;
  respondido: boolean;
}

export interface LogAuditoria {
  id: string;
  colecaoAfetada: string;
  documentoId: string;
  acao: 'criar' | 'editar' | 'finalizar' | 'excluir';
  usuarioUid: string;
  usuarioNome: string;
  usuarioEmail: string;
  timestamp: string;
  detalhes?: string;
}

export interface UsoIAMetricas {
  totalChamadas: number;
  limiteMensal: number;
  mesAno: string;
  mesReferencia?: string;
  custoEstimadoUSD?: number;
}

export interface HRNValues {
  lo: number; // Probabilidade (0.033 a 15)
  fe: number; // Frequência (0.1 a 5)
  dph: number; // Dano Máximo (0.1 a 15)
  np: number; // Pessoas em Risco (1 a 12)
}

export interface HRNResult {
  score: number;
  nivel: 'Insignificante' | 'Baixo' | 'Médio' | 'Alto' | 'Muito Alto' | 'Crítico';
  cor: string;
  recomendacao: string;
}

export interface EvidenciaFoto {
  id: string;
  url: string;
  titulo?: string;
  legenda?: string;
  descricao?: string;
  timestamp?: string;
  dataHora?: string;
  autorUid?: string;
}

export type TipoRespostaChecklist = 
  | 'conformidade' 
  | 'medida' 
  | 'informacao' 
  | 'sim_nao' 
  | 'multipla_escolha' 
  | 'data'
  | 'C_NC_NA' 
  | 'VALOR' 
  | 'SELECAO' 
  | 'FOTO';

export interface TipoLaudoItemChecklist {
  id: string;
  descricao: string;
  campo?: string;
  tipoResposta?: TipoRespostaChecklist;
  unidade?: string;
  opcoes?: string[];
  valorMinimo?: number;
  valorMaximo?: number;
  fotoObrigatoria?: boolean;
  valor?: string | number | null;
  status: 'conforme' | 'nao_conforme' | 'nao_aplicavel' | 'pendente';
  observacao?: string;
  fotoUrl?: string;
  fotosUrls?: string[];
  criterioReferencia?: string;
  obrigatorioFoto?: boolean;
  exigeFotoSeNaoConforme?: boolean;
  impeditivo?: boolean;
  valorResposta?: string;
}

export interface TipoLaudoSecaoPadrao {
  id: string;
  titulo: string;
  ordem: number;
  conteudoHtml?: string;
}

export type StatusSugeridoIA = 'Conforme' | 'Não Conforme' | 'Não Aplicável' | 'Pendente de Verificação em Campo';

export interface SecaoEspecificaDef {
  titulo: string;
  conteudoSugeridoIA?: string;
}

export interface ItemChecklistDef {
  id?: string;
  campo?: string;
  item?: string;
  descricao?: string;
  tipoResposta?: TipoRespostaChecklist;
  unidade?: string;
  opcoes?: string[];
  valorMinimo?: number;
  valorMaximo?: number;
  fotoObrigatoria?: boolean;
  valor?: string | number | null;
  criterioReferencia?: string;
  obrigatorioFoto?: boolean;
  exigeFotoSeNaoConforme?: boolean;
  statusSugeridoIA?: StatusSugeridoIA;
  observacaoSugeridaIA?: string;
  valorSugeridoIA?: string | number;
}

export interface TipoLaudoDef {
  id: string;
  codigo: string;
  nome: string;
  descricaoCurta?: string;
  normasRef: string;
  apresentacaoPadrao: string;
  metodologiaPadrao: string;
  checklistPadrao: TipoLaudoItemChecklist[];
  secoesPadrao?: TipoLaudoSecaoPadrao[];
  temHrn?: boolean;
  hrn?: boolean;
  textoBaseApresentacao?: string;
  permitePreenchimentoIA?: boolean;
  permitePreenchimentoPreliminar?: boolean;
  statusTag?: string;
  botaoTexto?: string;
  escopoResumido?: string;
  secoesEspecificas?: (string | SecaoEspecificaDef)[];
  checklistInicial?: (string | ItemChecklistDef)[];
}

export interface SubcategoriaLaudoDef {
  id: string;
  nome: string;
  tipos: TipoLaudoDef[];
}

export interface CategoriaLaudoDef {
  id: string;
  numero: number;
  nome: string;
  icone?: string;
  descricao?: string;
  subcategorias: SubcategoriaLaudoDef[];
}

export type CategoriaLaudoTaxonomia = CategoriaLaudoDef;
export type SubcategoriaLaudoTaxonomia = SubcategoriaLaudoDef;
export type TipoLaudoTaxonomia = TipoLaudoDef;

export interface TabelaNaoConformidadeItem {
  id: string;
  item: string;
  descricao: string;
  prioridade: 'Baixa' | 'Média' | 'Alta' | 'Crítica';
  recomendacao: string;
  prazo: string;
}

export type NexoCausalClassificacao = 'confirmado' | 'indeterminado' | 'descartado';

export interface MatrizNexoCausal {
  classificacao: NexoCausalClassificacao;
  rotulo: string; // ex: 'Nexo Descartado', 'Nexo Confirmado', 'Nexo Indeterminado'
  cor: string; // Tailwind classes
  justificativa: string;
  intervaloKm?: number | string;
  intervaloDias?: number;
  garantiaExpirada?: boolean;
}

export interface AssinaturaDigitalLaudo {
  responsavelNome: string;
  responsavelCrea: string;
  dataHora: string;
  hashAutenticidade: string;
  assinaturaUrl?: string;
  representanteCliente?: string;
  dataHoraCliente?: string;
}

export interface LaudoItemChecklist {
  id: string;
  requisito: string;
  normaRef?: string;
  status: 'conforme' | 'nao_conforme' | 'nao_aplicavel' | 'pendente';
  gravidade?: 'baixa' | 'media' | 'alta' | 'critica';
  observacao?: string;
  hrn?: HRNValues;
  hrnScore?: number;
  hrnNivel?: string;
  fotos?: EvidenciaFoto[];
}

export interface LaudoSecao {
  id: string;
  titulo: string;
  ordem: number;
  tipo?: 'capa' | 'apresentacao' | 'diretrizes' | 'corpo_tecnico' | 'checklist' | 'conclusao' | 'art_assinatura' | 'custom' | string;
  conteudoHtml?: string;
  conteudoJson?: any;
  parecerTecnico?: string;
  recomendacoes?: string[];
  itens?: LaudoItemChecklist[];
  fotos?: EvidenciaFoto[];
  resultado?: 'conforme' | 'nao_conforme' | 'nao_aplicavel' | 'liberado_restricoes';
  criterioReferencia?: string;
  ncCodigo?: string;
  medicoes?: { componente: string; condicao: string; parecer: string }[];
  origemChecklistItem?: number | string;
  isFixa?: boolean;
  isObrigatoria?: boolean;
  ocultaNoPdf?: boolean;
}

export interface LaudoTemplate {
  id: string;
  tipoBase: string;
  nome: string;
  secoes: LaudoSecao[];
  criadoPorUid: string;
  criadoEm: string;
}

export interface LaudoRevisao {
  id: string;
  dataHora: string;
  usuarioUid: string;
  usuarioNome: string;
  descricao: string;
}

export type LaudoStatus = 'rascunho' | 'em_andamento' | 'em_revisao' | 'finalizado';

export interface Laudo {
  id: string;
  numero: string; // ex: NR12-2026-001
  tipo: string;
  tipoLaudoId?: string;
  categoriaId?: string;
  subcategoriaId?: string;
  clienteId: string;
  clienteNome: string;
  clienteCnpj?: string;
  clienteContato?: string;
  clienteContatoCargo?: string;
  clienteContatoTelefone?: string;
  clienteContatoEmail?: string;
  clienteEndereco?: string;
  ativoId: string;
  ativoIdentificacao: string;
  status: LaudoStatus;
  artNumero: string;
  dataInspecao: string;
  responsavelNome: string;
  responsavelCrea: string;
  capaFotoUrl?: string;
  capaFotoLegenda?: string;
  apresentacao?: string;
  metodologia?: string;
  normasReferencia?: string;
  conclusao?: string;
  checklist?: TipoLaudoItemChecklist[];
  tabelaNaoConformidades?: TabelaNaoConformidadeItem[];
  artArquivoUrl?: string;
  artNomeArquivo?: string;
  artTipoArquivo?: 'imagem' | 'pdf';
  artDataHomologacao?: string;
  assinaturaDigital?: AssinaturaDigitalLaudo;
  assinaturaUrl?: string;
  resumoExecutivo?: string;
  secoes: LaudoSecao[];
  anexosFotos?: EvidenciaFoto[];
  hrnCalculoGeral?: HRNResult;
  matrizNexoCausal?: MatrizNexoCausal;
  revisoes?: LaudoRevisao[];
  usoIA: { chamadas: number };
  iniciadoComIA?: boolean;
  modoCriacao?: 'em_branco' | 'sugestao_ia';
  checklistCampoOrigemId?: string;
  orcamentoOrigemId?: string;
  orcamentoNumero?: string;
  // Campos estruturados do novo layout (Parte C, D, E)
  layoutVersao?: 'classico' | 'novo' | 'novo-2026';
  revisao?: string; // ex: '00'
  revisaoCongelada?: boolean;
  emitidoEm?: string;
  codigoVerificacao?: string; // ex: 'VL-LTP-2026-0001-7K4Q'
  hashPdf?: string;
  parecer?: 'liberado' | 'liberado_restricoes' | 'nao_liberado';
  justificativaParecer?: string;
  localVistoria?: string;
  acompanhanteVistoria?: string;
  acompanhanteCargo?: string;
  metodo?: string;
  normasLista?: (string | { norma: string; titulo: string; edicao?: string })[];
  instrumentos?: {
    id?: string;
    nome: string;
    tag?: string;
    serie?: string;
    certificado?: string;
    certificadoNumero?: string;
    validadeCalibracao?: string;
    calibracaoValidade?: string;
  }[];
  proximaInspecaoData?: string;
  premissasLimitacoes?: string;
  ativoFabricante?: string;
  ativoModelo?: string;
  ativoNumeroSerie?: string;
  ativoCapacidade?: string;
  ativoAno?: number;
  naoConformidadesEstruturadas?: {
    id: string; // NC-01, NC-02...
    codigo?: string;
    titulo?: string;
    item?: string;
    descricao?: string;
    risco?: 'baixo' | 'medio' | 'alto' | 'critico';
    classificacaoRisco?: 'baixo' | 'medio' | 'alto' | 'critico';
    acaoRecomendada?: string;
    prazo?: string;
    prazoAdequacao?: string;
    responsavel?: string;
    itemRef?: string;
    fotoRef?: string;
  }[];
  trechosIaPendentes?: { secaoId: string; revisado: boolean }[] | number;
  publicadoNoSite?: boolean;
  publicadoNoSiteEm?: string;
  /** Card público do site (sem empresa, placa ou ativo), lido por /api/trabalhos-publicados. */
  publicacaoSite?: TrabalhoPublicadoSite;
  /** Vídeos mostrados na página pública de verificação (QR code do laudo). */
  videosVerificacao?: VideoVerificacao[];
  /** Anexos (PDFs/vídeos extras) mostrados na página pública de verificação. */
  anexosVerificacao?: AnexoVerificacao[];
  laudoAssinadoPdfUrl?: string;
  laudoAssinadoPdfNome?: string;
  laudoAssinadoEm?: string;
  laudoAssinadoTamanho?: number;
  criadoEm: string;
  atualizadoEm: string;
}

/** Vídeo anexado ao laudo para a página /verificar (Firebase Storage em laudos/{id}/videos). */
export interface VideoVerificacao {
  id: string;
  url: string;
  caminho: string;
  nome: string;
  legenda: string;
  tamanho: number;
  tipo: string;
  enviadoEm: string;
}

/** Anexo (PDF ou vídeo) exibido na página pública de verificação do laudo. */
export interface AnexoVerificacao {
  id: string;
  tipo: 'pdf' | 'video';
  url: string;
  caminho?: string;
  nome: string;
  legenda: string;
  tamanho: number;
  mimeType?: string;
  enviadoEm: string;
}

export interface TrabalhoPublicadoSite {
  id: string;
  laudoId?: string;
  /** Texto já sem empresa, placa e ativo (publicações a partir de dez/2026). */
  anonimo?: boolean;
  titulo: string;
  badge: string;
  norma: string;
  escopo: string;
  prazo: string;
  resumo: string;
  local?: string;
  /** Foto de capa (compatibilidade com publicações de foto única). */
  foto?: string;
  /** Galeria de fotos da publicação; a primeira é a capa. */
  fotos?: string[];
  nomeArquivoFoto?: string;
  nomeArquivosFoto?: string[];
  categoriaFoto?: 'nr12' | 'munck' | 'maquinas' | 'pmoc' | 'playground' | 'pericia' | 'manutencao';
  whatsappMsg?: string;
  publicadoEm: string;
}

export type VistoriaInspecao = ChecklistCampo;

export type ChecklistCampoItemStatus = 'conforme' | 'nao_conforme' | 'nao_aplicavel' | 'nao_evidenciado' | 'medicao' | 'pendente';

export type ChecklistCriticidade = 'critica' | 'alta' | 'media' | 'baixa' | 'observacao';

export type ChecklistTipoEvidencia = 
  | 'inspecao_visual' 
  | 'medicao' 
  | 'teste_funcional' 
  | 'ensaio' 
  | 'documento' 
  | 'fotografia' 
  | 'video' 
  | 'entrevista' 
  | 'historico_manutencao';

export interface ChecklistMedicaoDetalhada {
  valorEncontrado?: string | number;
  unidade?: string;
  valorMinimo?: number;
  valorMaximo?: number;
  tolerancia?: string;
  instrumentoUtilizado?: string;
  instrumentoNumSerie?: string;
  certificadoCalibracao?: string;
  dataCalibracao?: string;
}

export interface ChecklistNaoConformidadeDetalhada {
  descricao?: string;
  evidencia?: string;
  riscoAssociado?: string;
  recomendacao?: string;
  prazoRecomendado?: string;
  referenciaNormativa?: string;
  criticidade?: ChecklistCriticidade;
  impeditivo?: boolean;
}

export interface ChecklistFotoVinculada {
  id: string;
  url: string;
  numeroFoto?: number;
  dataHora?: string;
  local?: string;
  descricao?: string;
  coordenada?: string;
  vinculoNaoConformidade?: boolean;
}

export interface ChecklistCampoItem {
  id: string;
  numero?: string;             // Ex: '1.1', '1.2'
  codigoItem?: string;
  descricao: string;
  secaoLaudo?: string;         // Item/seção do laudo ao qual pertence
  tipoResposta?: TipoRespostaChecklist;
  unidade?: string;            // apenas para tipo 'medida' (ex.: 'mm', 'bar', 'dB(A)', 'HRN', 'h', 'm/s²')
  opcoes?: string[];           // apenas para tipo 'multipla_escolha'
  valorMinimo?: number;        // apenas para 'medida' — dispara alerta visual se fora da faixa
  valorMaximo?: number;
  fotoObrigatoria?: boolean;   // se true, bloqueia salvamento do item sem foto anexada
  valor?: string | number | null; // resposta preenchida (status, número, texto, opção ou data)
  observacao?: string;
  fotosUrls?: string[];
  // Campos de compatibilidade e legado
  campo?: string;
  grupoInspecao?: string;
  criterioInspecao?: string;
  criterioConformidade?: string;
  status: ChecklistCampoItemStatus;
  fotoUrl?: string;
  fotoNome?: string;
  criterioReferencia?: string;
  referenciaNormativa?: string;
  obrigatorioFoto?: boolean;
  exigeFotoSeNaoConforme?: boolean;
  valorResposta?: string;
  // Campos detalhados do Prompt Mestre
  criticidade?: ChecklistCriticidade;
  tipoEvidencia?: ChecklistTipoEvidencia;
  medicao?: ChecklistMedicaoDetalhada;
  naoConformidade?: ChecklistNaoConformidadeDetalhada;
  acaoRecomendada?: string;
  fotos?: EvidenciaFoto[];
  fotosVinculadas?: ChecklistFotoVinculada[];
}

export interface ChecklistModeloItemDef {
  id: string;
  numero: string;
  texto: string;
  norma: string;
  secaoLaudo: string;
  tipoResposta?: TipoRespostaChecklist;
  unidade?: string;
  criterioConformidade?: string;
  metodoVerificacao?: 'visual' | 'dimensional' | 'end' | 'funcional' | 'documental' | 'instrumental';
  criticidade?: ChecklistCriticidade;
  impeditivo?: boolean;
  fotoObrigatoria?: boolean;
  exigeFotoSeNaoConforme?: boolean;
}

export interface ChecklistModeloServico {
  id: string;
  nome: string;
  subtitulo?: string;
  norma: string;
  secoesLaudoPadrao?: string[];
  itens: ChecklistModeloItemDef[];
  atualizadoEm?: string;
  editadoManualmente?: boolean;
}

export interface PerigoApreciacaoRiscoNR12 {
  id: string;
  pontoOperacao: string; // Zona/ponto de operação (informacao)
  faseVida: string; // Operação Normal / Setup / Limpeza / Manutenção / Falha Previsível (multipla_escolha)
  tipoPerigo: string; // Mecânico-Esmagamento, Corte, Perfuração, etc. (multipla_escolha)
  lo: number; // Probabilidade de Ocorrência (1-15)
  fe: number; // Frequência de Exposição (1-5)
  dph: number; // Grau de Dano Possível (1-15)
  np: number; // Número de Pessoas Expostas (1-8)
  hrn: number; // HRN Calculado (LO × FE × DPH × NP)
  classificacaoRisco: 'Trivial' | 'Tolerável' | 'Moderado' | 'Substancial' | 'Intolerável' | string;
  medidaExistente: string; // Medida de controle existente (informacao)
  nivelControleRecomendado: 'Eliminação' | 'Substituição' | 'Controle de Engenharia' | 'Controle Administrativo' | 'EPI' | string;
  medidaRecomendadaDetalhada: string; // Medida de controle recomendada (detalhamento) (informacao)
  hrnResidual?: number; // HRN residual após medida proposta (medida)
  prazoImplementacao?: string; // Prazo de implementação (data)
  responsavelImplementacao?: string; // Responsável pela implementação (informacao)
  fotoUrl?: string; // Foto do ponto de perigo (fotoObrigatoria: true)
  fotosUrls?: string[];
  observacao?: string;
}

export interface ChecklistConclusaoAutomatica {
  totalAvaliados: number;
  totalConforme: number;
  totalNaoConforme: number;
  totalNaoAplicavel: number;
  totalNaoEvidenciado: number;
  totalMedicoes: number;
  totalCriticas: number;
  totalAltas: number;
  totalMedias: number;
  totalBaixas: number;
  totalObservacoes: number;
  percentualConformidade: number;
  temItemImpeditivo: boolean;
  itensImpeditivos: string[];
  necessidadeReinspecao: boolean;
  parecerSeguranca: 'Liberado' | 'Liberado com Restrições' | 'Interdição / Bloqueio Imediato';
  recomendacoesGerais?: string[];
}

export interface ChecklistCampo {
  id: string;
  numero: string; // Ex: CHK-2026-001
  clienteId: string;
  clienteNome?: string;
  clienteCnpj?: string;
  ativoId: string;
  ativoIdentificacao?: string;
  categoriaLaudo: string;
  subcategoriaLaudo?: string;
  modeloId?: string;
  tipoLaudoId: string;
  tipoLaudoNome?: string;
  tipoAtivo?: string;
  itens: ChecklistCampoItem[];
  itensExtras: ChecklistCampoItem[];
  perigosApreciacaoRisco?: PerigoApreciacaoRiscoNR12[];
  rubricaUrl?: string;
  rubricaTimestamp?: string;
  responsavelUid: string;
  responsavelNome?: string;
  responsavelCrea?: string;
  dataPreenchimento: string;
  concluidaEm?: string;
  geolocalizacao?: {
    lat: number;
    lng: number;
    precisao?: number;
    enderecoAproximado?: string;
  } | null;
  conclusaoAutomatica?: ChecklistConclusaoAutomatica;
  pdfUrl?: string;
  disponibilizadoParaCliente: boolean;
  status: 'rascunho' | 'finalizado';
  vinculadoALaudoId?: string | null;
  vinculadoAOrcamentoId?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ModuloLaudoCatalogo {
  id: string;
  nome: string;
  status: 'Ativo' | 'NOVO' | 'NOVO IA';
  descricao: string;
  botao: string;
  escopo: string;
  iconName: string;
}

// -------------------------------------------------------------
// BANCO MESTRE DE CHECKLISTS TÉCNICOS DE ENGENHARIA MECÂNICA
// -------------------------------------------------------------

export type ResultadoInspecaoMestre = 
  | 'CONFORME' 
  | 'NAO_CONFORME' 
  | 'NA' 
  | 'NAO_EVIDENCIADO' 
  | 'MEDICAO';

export type CriticidadeInspecao = 
  | 'Critica' 
  | 'Alta' 
  | 'Media' 
  | 'Baixa' 
  | 'Observacao';

export type TipoEvidenciaMestre = 
  | 'Inspeção visual' 
  | 'Medição' 
  | 'Teste funcional' 
  | 'Ensaio' 
  | 'Documento' 
  | 'Fotografia' 
  | 'Vídeo' 
  | 'Entrevista' 
  | 'Histórico de manutenção';

export interface ReferenciaNormativaMestre {
  norma: string;
  edicaoAno?: string;
  itemRequisito?: string;
  observacaoTecnica?: string;
}

export interface CampoMedicaoMestre {
  valorEncontrado?: number | string;
  unidade?: string;
  valorMinimo?: number | string;
  valorMaximo?: number | string;
  tolerancia?: string;
  instrumentoUtilizado?: string;
  numeroSerieInstrumento?: string;
  certificadoCalibracao?: string;
  dataCalibracao?: string;
}

export interface RegistroFotograficoMestre {
  id: string;
  numeroFoto: number;
  dataHora: string;
  local?: string;
  itemRelacionadoCodigo?: string;
  descricao: string;
  coordenada?: string;
  fotoUrl: string;
  vinculadaNC: boolean;
}

export interface DetalhesNaoConformidadeMestre {
  descricaoNC: string;
  evidencia: TipoEvidenciaMestre | string;
  fotografiaUrl?: string;
  fotografiaNome?: string;
  criticidade: CriticidadeInspecao;
  riscoAssociado: string;
  recomendacao: string;
  prazoRecomendado: string;
  referenciaNormativa: ReferenciaNormativaMestre;
  bloqueioImediato?: boolean;
}

export interface ItemInspecaoMestre {
  codigo: string; // Ex: INC-01-001, NR12-01-003, TER-01-005
  descricao: string;
  criterioInspecao: string;
  grupoInspecao?: string;
  tipoAtivo?: string;
  resultado: ResultadoInspecaoMestre;
  campoMedicao?: CampoMedicaoMestre;
  observacao?: string;
  fotos?: RegistroFotograficoMestre[];
  evidenciaDocumental?: TipoEvidenciaMestre;
  criticidadePadrao?: CriticidadeInspecao;
  recomendacaoPadrao?: string;
  referenciaNormativa: ReferenciaNormativaMestre;
  statusInspecao?: 'Pendente' | 'Inspecionado' | 'Impedido';
  detalhesNC?: DetalhesNaoConformidadeMestre;
}

export interface TipoLaudoMestreDef {
  id: string;
  codigo: string;
  nome: string;
  normasRef: string;
  tiposAtivos?: string[];
  gruposInspecao?: string[];
  itens: ItemInspecaoMestre[];
}

export interface SubcategoriaMestreDef {
  id: string;
  codigo: string; // Ex: 1.1, 1.2, 2.1, 3.1
  nome: string;
  tiposAtivos?: string[];
  tiposLaudo: TipoLaudoMestreDef[];
}

export interface CategoriaMestreDef {
  numero: number;
  id: string;
  nome: string;
  icone: string;
  descricao?: string;
  subcategorias: SubcategoriaMestreDef[];
}

export interface ConclusaoAutomaticaChecklist {
  totalItensAvaliados: number;
  totalConforme: number;
  totalNaoConforme: number;
  totalNA: number;
  totalNaoEvidenciado: number;
  totalMedicoes: number;
  ncCriticas: number;
  ncAltas: number;
  ncMedias: number;
  ncBaixas: number;
  ncObservacoes: number;
  percentualConformidade: number; // % (base: Conformes / (Conformes + NCs))
  itensImpeditivos: {
    codigo: string;
    descricao: string;
    risco: string;
    recomendacao: string;
  }[];
  recomendacoesConsolidadas: string[];
  necessidadeReinspecao: boolean;
  parecerSeguranca: 'LIBERADO' | 'LIBERADO_COM_RESTRICOES' | 'INTERDICAO_IMEDIATA';
  justificativaRegraSeguranca: string;
}

// Aliases for component convenience
export type UsuarioPerfil = Usuario & {
  ativo?: boolean;
  crea?: string;
  clienteIdVinculado?: string;
};
export type SecaoLaudo = LaudoSecao;
export type ItemChecklist = LaudoItemChecklist;

