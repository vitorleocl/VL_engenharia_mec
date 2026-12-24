import React, { useState, useEffect, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { removerIdentificadores, resumoPublicoPadrao } from '../../lib/anonimizarPublicacao';
import { normalizarFotosPublicacao } from '../../lib/trabalhosPublicados';
import { GaleriaFotosTrabalho } from './GaleriaFotosTrabalho';
import reviewsDataJson from '../../data/googleReviews.json';

// Service slides images & AI generated engineering assets
import imgNr12 from '../../assets/images/web/nr12.webp';
import imgMunck from '../../assets/images/web/munck.webp';
import imgMaquinas from '../../assets/images/web/maquinas.webp';
import imgPmoc from '../../assets/images/web/pmoc.webp';
import imgPlayground from '../../assets/images/web/playground.webp';
import imgPericia from '../../assets/images/web/pericia.webp';
import imgManutencao from '../../assets/images/web/manutencao.webp';
import imgVitor from '../../assets/images/web/vitor-leonardo.webp';

interface ReviewItem {
  id?: string;
  text: string;
  author_name?: string;
  author?: string;
  relative_time_description?: string;
  relativeTime?: string;
  rating?: number;
}

interface GoogleReviewsData {
  rating: string;
  user_ratings_total?: number;
  totalReviews?: string;
  google_maps_url?: string;
  googleMapsUrl?: string;
  reviews?: ReviewItem[];
}

const reviewsData = reviewsDataJson as unknown as GoogleReviewsData;

interface TrabalhoRealizado {
  id: string;
  titulo: string;
  badge: string;
  norma: string;
  escopo: string;
  prazo: string;
  resumo: string;
  foto: string;
  fotos?: string[];
  whatsappMsg?: string;
  origem?: 'real' | 'ilustrativo';
}

const fotosDoTrabalho = (trabalho: TrabalhoRealizado): string[] =>
  normalizarFotosPublicacao({ fotos: trabalho.fotos, foto: trabalho.foto }, trabalho.foto);

const TRABALHOS_INICIAIS: TrabalhoRealizado[] = [
  {
    id: 'w1',
    origem: 'ilustrativo',
    titulo: 'Máquinas Pesadas & Terraplanagem',
    badge: 'Linha Amarela',
    norma: 'NR-11 · NR-12 · NR-18',
    escopo: 'Laudos de conformidade e segurança para frotas pesadas',
    prazo: '2 a 3 dias úteis',
    resumo: 'Inspeção técnica em escavadeiras, pás carregadeiras e tratores com atestação de proteções ROPS/FOPS e cálculo de risco HRN.',
    foto: imgMaquinas,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para laudo técnico de Máquinas Pesadas & Terraplanagem.'
  },
  {
    id: 'w2',
    origem: 'ilustrativo',
    titulo: 'Caminhões Munck & Guindastes',
    badge: 'Içamento & Carga',
    norma: 'NR-11 · NBR 14768 · NBR 8400',
    escopo: 'Ensaio de carga, teste hidrostático e calibração',
    prazo: '2 dias úteis',
    resumo: 'Inspeção estrutural minuciosa, ensaio de estanqueidade e teste de carga estático/dinâmico com tabela de carga atualizada.',
    foto: imgMunck,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Preciso de um orçamento para laudo técnico e inspeção de Caminhão Munck ou Guindaste.'
  },
  {
    id: 'w3',
    origem: 'ilustrativo',
    titulo: 'Projetos Mecânicos 2D/3D & NR-12',
    badge: 'Projetos & NR-12',
    norma: 'NR-12 · NBR ISO 12100 · NBR ISO 13849',
    escopo: 'Apreciação de risco HRN e proteções mecânicas em CAD',
    prazo: 'Conforme escopo do projeto',
    resumo: 'Elaboração de projetos executivos em CAD, especificação de enclausuramento e intertravamento de máquinas, cálculo de risco e validação técnica.',
    foto: imgNr12,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para Projetos Mecânicos 2D/3D e Adequação à NR-12.'
  },
  {
    id: 'w4',
    origem: 'ilustrativo',
    titulo: 'PMOC & Climatização Industrial (HVAC-R)',
    badge: 'Climatização Legal',
    norma: 'Lei Federal 13.589/2018 · NBR 16401 · ANVISA',
    escopo: 'Elaboração e acompanhamento contínuo de PMOC',
    prazo: '3 dias úteis',
    resumo: 'Plano de Manutenção, Operação e Controle para sistemas de ar-condicionado e chillers, assegurando qualidade do ar interior e conformidade sanitária.',
    foto: imgPmoc,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Preciso de orçamento para elaboração de PMOC e laudo de climatização.'
  },
  {
    id: 'w5',
    origem: 'ilustrativo',
    titulo: 'Laudos de Playground & Áreas de Lazer',
    badge: 'Segurança Infantil',
    norma: 'NBR 16071 (Partes 1 a 7)',
    escopo: 'Vistoria mecânica e avaliação de impacto em brinquedos',
    prazo: '1 a 2 dias úteis',
    resumo: 'Inspeção mecânica detalhada em brinquedos, ancoragens, correntes, escorregadores e pisos amortecedores para condomínios, escolas e clubes.',
    foto: imgPlayground,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para Laudo Técnico de Playground sob a NBR 16071.'
  },
  {
    id: 'w6',
    origem: 'ilustrativo',
    titulo: 'Perícia Veicular & Reclassificação de Monta',
    badge: 'Perícia Automotiva',
    norma: 'Resoluções CONTRAN · Normas DETRAN',
    escopo: 'Perícia técnica forense e desbloqueio de veículo sinistrado',
    prazo: '3 dias úteis',
    resumo: 'Avaliação de danos estruturais, componentes mecânicos e sistemas de segurança com laudo pericial conclusivo para regularização junto ao DETRAN.',
    foto: imgPericia,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Preciso de parecer técnico e perícia veicular para regularização junto ao DETRAN.'
  },
  {
    id: 'w7',
    origem: 'ilustrativo',
    titulo: 'ART de Manutenção & Gestão PCM',
    badge: 'Gestão PCM',
    norma: 'Lei Federal 6.496 · Resoluções CONFEA',
    escopo: 'Responsabilidade técnica formal e rotinas preventivas/preditivas',
    prazo: 'Contrato técnico contínuo',
    resumo: 'Acompanhamento de rotinas de manutenção industrial e predial, controle de indicadores MTBF/MTTR e emissão de ART de responsabilidade técnica.',
    foto: imgManutencao,
    whatsappMsg: 'Olá, Eng. Vitor Leonardo! Gostaria de conversar sobre ART de Manutenção e Gestão PCM para nossa empresa.'
  }
];

import { SERVICOS_LISTA, ServicoItem, SubtipoServico } from '../../data/servicosCatalogo';
export { SERVICOS_LISTA };
export type { ServicoItem, SubtipoServico };

interface DominioServico {
  id: string;
  nome: string;
  descricao: string;
  categorias: readonly string[];
  palavrasChave: readonly string[];
}

const normalizarTextoServico = (texto: string) =>
  String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const DOMINIOS_SERVICOS: DominioServico[] = [
  {
    id: 'maquinas-icamento',
    nome: 'Máquinas & içamento',
    descricao: 'Inspeção e adequação de máquinas, equipamentos móveis e operações de içamento.',
    categorias: ['maquinas-pesadas', 'munck-guindastes'],
    palavrasChave: ['máquina', 'maquina', 'munck', 'guindaste', 'içamento', 'icamento', 'ponte rolante', 'empilhadeira']
  },
  {
    id: 'frota-implementos',
    nome: 'Frota & implementos',
    descricao: 'Integridade física, condição operacional e segurança de implementos e frotas.',
    categorias: ['integridade-implementos-frota'],
    palavrasChave: ['implemento', 'frota', 'reboque', 'carreta', 'basculante']
  },
  {
    id: 'pressao-utilidades',
    nome: 'Pressão & utilidades',
    descricao: 'Inspeções NR-13 de vasos, caldeiras, tubulações, tanques e sistemas de gás.',
    categorias: ['nr13-vasos-compressores', 'nr13-caldeiras', 'nr13-tubulacoes-tanques', 'gas-combustivel-glp-gn'],
    palavrasChave: ['pressão', 'pressao', 'vaso', 'compressor', 'caldeira', 'nr-13', 'tubulação', 'tubulacao', 'tanque', 'gás', 'gas', 'glp']
  },
  {
    id: 'seguranca-predial',
    nome: 'Segurança predial',
    descricao: 'Sistemas de incêndio, climatização, manutenção e áreas de lazer.',
    categorias: ['combate-incendio-cbm', 'pmoc-hvac', 'playgrounds'],
    palavrasChave: ['incêndio', 'incendio', 'bombeiros', 'avcb', 'clcb', 'pmoc', 'climatiza', 'hvac', 'playground', 'brinquedo', 'lazer']
  },
  {
    id: 'automotiva',
    nome: 'Engenharia automotiva',
    descricao: 'Perícias veiculares, avaliação estrutural e análise de falhas mecânicas.',
    categorias: ['pericia-veicular'],
    palavrasChave: ['perícia', 'pericia', 'veicular', 'veículo', 'veiculo', 'automot', 'monta', 'detran', 'sinistro']
  },
  {
    id: 'projetos-infraestrutura',
    nome: 'Projetos & infraestrutura',
    descricao: 'Projetos mecânicos, transporte vertical e sistemas de bombeamento.',
    categorias: ['nr12-projetos', 'transporte-vertical-elevadores', 'saneamento-bombeamento'],
    palavrasChave: ['nr-12', 'nr12', 'projeto', 'CAD', 'elevador', 'transporte vertical', 'bombeamento', 'bomba', 'saneamento', 'elevatória']
  },
  {
    id: 'conformidade-documental',
    nome: 'Conformidade documental',
    descricao: 'Auditoria técnica, ART e gestão de conformidade legal.',
    categorias: ['pcm-manutencao', 'engenharia-documental-auditoria'],
    palavrasChave: ['manutenção', 'manutencao', 'pcm', 'auditoria', 'documental', 'conformidade', 'art']
  },
  {
    id: 'outros-servicos',
    nome: 'Outros serviços',
    descricao: 'Serviços e especialidades adicionais cadastrados no catálogo.',
    categorias: [],
    palavrasChave: []
  }
];

const FAQ_ITENS = [
  {
    pergunta: 'Qual o prazo para emitir a ART no CREA-PE?',
    resposta: 'Até 48 horas úteis após a vistoria técnica. Em casos de notificação fiscalizatória ou embargo de obra, emitimos em regime de urgência prioritária.'
  },
  {
    pergunta: 'Qual a validade do laudo de munck ou guindaste?',
    resposta: 'Em regra a validade é anual, ou após qualquer reparo estrutural relevante, substituição de cabo de aço ou intervenção no sistema hidráulico.'
  },
  {
    pergunta: 'Todo condomínio ou empresa precisa de PMOC?',
    resposta: 'Sim, a Lei Federal 13.589/2018 exige o Plano de Manutenção, Operação e Controle em edifícios de uso público e coletivo climatizados, sob pena de autuação sanitária.'
  },
  {
    pergunta: 'O laudo vale para seguradoras, auditorias e fiscalização?',
    resposta: 'Sim, com validade jurídica plena. Todo laudo acompanha ART registrada no CREA-PE e QR Code oficial para validação instantânea por auditores e fiscais.'
  }
];

const FOTO_POR_CATEGORIA: Record<string, string> = {
  nr12: imgNr12,
  munck: imgMunck,
  maquinas: imgMaquinas,
  pmoc: imgPmoc,
  playground: imgPlayground,
  pericia: imgPericia,
  manutencao: imgManutencao,
};

function resolverFotoTrabalho(raw: any): string {
  if (typeof raw?.foto === 'string' && raw.foto.trim()) {
    return raw.foto;
  }
  if (raw?.categoriaFoto && FOTO_POR_CATEGORIA[raw.categoriaFoto]) {
    return FOTO_POR_CATEGORIA[raw.categoriaFoto];
  }
  const t = `${raw?.titulo || ''} ${raw?.norma || ''} ${raw?.escopo || ''}`.toLowerCase();
  if (t.includes('munck') || t.includes('guindaste') || t.includes('ponte rolante')) return imgMunck;
  if (t.includes('pmoc') || t.includes('climatiza') || t.includes('hvac')) return imgPmoc;
  if (t.includes('playground') || t.includes('brinquedo') || t.includes('16071')) return imgPlayground;
  if (t.includes('perícia') || t.includes('pericia') || t.includes('veicular') || t.includes('automot')) return imgPericia;
  if (t.includes('escavadeira') || t.includes('linha amarela') || t.includes('pesad')) return imgMaquinas;
  if (t.includes('manuten') || t.includes('pcm') || t.includes('nr-13') || t.includes('vaso') || t.includes('caldeira')) return imgManutencao;
  return imgNr12;
}

function limparCodigoInternoPublico(texto: string): string {
  return texto
    .replace(/\s*[·•\-–]\s*(?:LAR|VL|NR\d+|VEIC(?:-[A-Z]+)?|LAU)-\d{4}-\d+\s*$/i, '')
    .trim();
}

function normalizarTrabalhoPublicado(raw: any): TrabalhoRealizado | null {
  if (!raw || !raw.titulo) return null;
  const id = String(raw.id || raw.laudoId || raw.titulo);
  // Sem empresa, placa ou ativo no site público. Publicações antigas (sem "anonimo")
  // podiam citar o cliente: nelas o escopo e o resumo viram texto genérico.
  const tituloLimpo = removerIdentificadores(limparCodigoInternoPublico(String(raw.titulo)));
  const local = typeof raw.local === 'string' ? raw.local.replace(/\s*·\s*/, '/') : '';
  const escopo = raw.anonimo && raw.escopo
    ? removerIdentificadores(String(raw.escopo))
    : (local ? `Atendimento técnico em ${local}` : 'Laudo técnico com ART registrada no CREA-PE');
  const resumo = raw.anonimo && raw.resumo
    ? removerIdentificadores(String(raw.resumo))
    : resumoPublicoPadrao(tituloLimpo || 'Laudo técnico');
  const fotoCapa = resolverFotoTrabalho(raw);
  return {
    id,
    titulo: tituloLimpo || 'Laudo técnico',
    badge: String(raw.badge || raw.resultado || 'Trabalho Realizado'),
    norma: String(raw.norma || 'CREA-PE'),
    escopo,
    prazo: String(raw.prazo || (raw.tipoPublicacao === 'livre' ? 'Trabalho técnico executado' : 'ART registrada no CREA-PE')),
    resumo,
    foto: fotoCapa,
    fotos: normalizarFotosPublicacao(raw, fotoCapa),
    whatsappMsg: `Olá, Eng. Vitor Leonardo! Gostaria de um orçamento similar ao trabalho: ${tituloLimpo}.`,
    origem: 'real',
  };
}

function combinarTrabalhosPublicados(publicadosRaw: any[]): TrabalhoRealizado[] {
  const map = new Map<string, TrabalhoRealizado>();
  for (const item of publicadosRaw) {
    const norm = normalizarTrabalhoPublicado(item);
    if (norm && !map.has(norm.id)) {
      map.set(norm.id, norm);
    }
  }
  for (const base of TRABALHOS_INICIAIS) {
    if (!map.has(base.id)) {
      map.set(base.id, base);
    }
  }
  return Array.from(map.values());
}

export const LandingPage: React.FC = () => {
  const { servicosCatalogo } = useData();

  // Agrupa o catálogo vivo do painel (Painel > Serviços) nas áreas do site.
  // Serviços/subtipos cadastrados ou editados no painel aparecem automaticamente;
  // os que não se enquadram nas áreas conhecidas vão para "Outros serviços".
  const dominiosComServicos = useMemo(() => {
    const grupos = new Map<string, ServicoItem[]>(DOMINIOS_SERVICOS.map(d => [d.id, []]));
    for (const serv of servicosCatalogo) {
      const explicito = serv.id
        ? DOMINIOS_SERVICOS.find(d => d.categorias.includes(serv.id!))
        : undefined;
      if (explicito) {
        grupos.get(explicito.id)!.push(serv);
        continue;
      }
      const texto = normalizarTextoServico(`${serv.nome} ${serv.norma} ${serv.descricao}`);
      const porPalavra = DOMINIOS_SERVICOS.find(d =>
        d.palavrasChave.some(palavra => texto.includes(normalizarTextoServico(palavra)))
      );
      grupos.get(porPalavra?.id || 'outros-servicos')!.push(serv);
    }
    return DOMINIOS_SERVICOS
      .filter(d => (grupos.get(d.id) || []).length > 0)
      .map(d => ({ ...d, servicos: grupos.get(d.id)! }));
  }, [servicosCatalogo]);

  // Works state (combina trabalhos publicados da Central de Laudos + catálogo inicial)
  const [trabalhos, setTrabalhos] = useState<TrabalhoRealizado[]>(() => {
    try {
      const raw = localStorage.getItem('vl-publicados');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return combinarTrabalhosPublicados(parsed);
      }
    } catch {
      // ignore
    }
    return TRABALHOS_INICIAIS;
  });
  const [modalTrabalho, setModalTrabalho] = useState<{ item: TrabalhoRealizado; index: number } | null>(null);
  const trabalhosReais = trabalhos.filter((t) => t.origem === 'real');

  useEffect(() => {
    let ativo = true;

    const carregarDoLocalStorage = () => {
      try {
        const raw = localStorage.getItem('vl-publicados');
        const parsed = raw ? JSON.parse(raw) : [];
        if (ativo && Array.isArray(parsed)) {
          setTrabalhos(combinarTrabalhosPublicados(parsed));
        }
      } catch {
        // ignore
      }
    };

    fetch('/api/trabalhos-publicados')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!ativo || !json || !Array.isArray(json.trabalhos)) return;
        if (json.trabalhos.length > 0) {
          setTrabalhos(combinarTrabalhosPublicados(json.trabalhos));
          try {
            localStorage.setItem('vl-publicados', JSON.stringify(json.trabalhos));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});

    window.addEventListener('vl-publicados-updated', carregarDoLocalStorage);
    window.addEventListener('storage', carregarDoLocalStorage);
    return () => {
      ativo = false;
      window.removeEventListener('vl-publicados-updated', carregarDoLocalStorage);
      window.removeEventListener('storage', carregarDoLocalStorage);
    };
  }, []);

  // Expandable services sub-panels state
  const [expandedServicos, setExpandedServicos] = useState<Record<number, boolean>>({});
  const [dominioServicoAtivo, setDominioServicoAtivo] = useState<string>(DOMINIOS_SERVICOS[0].id);

  useEffect(() => {
    if (!dominiosComServicos.some(d => d.id === dominioServicoAtivo) && dominiosComServicos[0]) {
      setDominioServicoAtivo(dominiosComServicos[0].id);
    }
  }, [dominiosComServicos, dominioServicoAtivo]);

  const toggleExpandServico = (index: number) => {
    setExpandedServicos(prev => ({ ...prev, [index]: !prev[index] }));
  };

  // Expandable FAQ state with smooth slide
  const [faqAberto, setFaqAberto] = useState<Record<number, boolean>>({ 0: true });

  const toggleFaq = (idx: number) => {
    setFaqAberto(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Contact form state
  const [formNome, setFormNome] = useState('');
  const [formServico, setFormServico] = useState(servicosCatalogo[0]?.nome || SERVICOS_LISTA[0].nome);

  useEffect(() => {
    if (servicosCatalogo.length && !servicosCatalogo.some(s => s.nome === formServico)) {
      setFormServico(servicosCatalogo[0].nome);
    }
  }, [servicosCatalogo, formServico]);
  const [formMensagem, setFormMensagem] = useState('');

  const handleSendContact = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Olá, sou ${formNome || 'Cliente'}. Quero orçar: ${formServico}. ${formMensagem}`;
    const url = `https://wa.me/5581984442592?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalTrabalho) {
        setModalTrabalho(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalTrabalho]);



  const WHATSAPP_ORCAMENTO = 'https://wa.me/5581984442592?text=Ol%C3%A1%2C%20quero%20um%20or%C3%A7amento.';
  const linkGoogle = reviewsData.googleMapsUrl || reviewsData.google_maps_url;
  const etapas = [
    { quando: 'No mesmo dia', titulo: 'Conversa pelo WhatsApp', texto: 'Você conta qual é o equipamento e onde ele está. O orçamento vem em seguida.' },
    { quando: 'Na data combinada', titulo: 'Vistoria no local', texto: 'Inspeção presencial pelos critérios da norma, com registro fotográfico.' },
    { quando: 'Até 48 h úteis depois', titulo: 'Laudo e ART no CREA-PE', texto: 'Documentação pronta para fiscalização, auditoria e seguradora.' },
  ];

  return (
    <div className="bg-[var(--paper)] text-[var(--ink)] relative">
      {/* Abertura: oferta, uma ação e o engenheiro */}
      <section className="pt-10 md:pt-16 relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 grid grid-cols-1 md:grid-cols-[1.3fr_.7fr] gap-10 md:gap-16 items-end">
          <div className="md:pb-4">
            <h1 className="text-[38px] sm:text-[48px] lg:text-[60px] font-extrabold leading-[1.03] tracking-tight max-w-[14ch]">
              Laudos técnicos e ART, assinados por <span className="text-[var(--blue)]">quem vistoria</span>.
            </h1>
            <p className="text-[18px] sm:text-[20px] text-[var(--muted)] max-w-[33rem] mt-6 leading-relaxed">
              Máquinas, munck, guindastes, vasos de pressão, PMOC e playgrounds em Recife e todo Pernambuco. O engenheiro vai até o equipamento.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href={WHATSAPP_ORCAMENTO} target="_blank" rel="noopener noreferrer" className="btn-tech wa text-[16.5px] px-7 py-3.5">
                Pedir orçamento no WhatsApp
              </a>
              <a href="#servicos" className="font-semibold text-[16px] text-[var(--blue)] hover:underline underline-offset-4">
                Ver serviços
              </a>
            </div>
          </div>

          <figure className="m-0 max-w-[230px] sm:max-w-[320px] md:max-w-none w-full mx-auto">
            <div className="relative aspect-[4/5] rounded-[14px] bg-[#E3EAF3] overflow-hidden">
              <img
                src={imgVitor}
                alt="Vitor Leonardo, engenheiro mecânico, de capacete branco e braços cruzados"
                width={747}
                height={910}
                fetchPriority="high"
                className="absolute inset-0 w-full h-full object-cover object-[center_16%]"
              />
            </div>
            <figcaption className="mt-3 text-[14.5px] text-[var(--muted)]">
              <b className="font-[family-name:var(--d)] text-[17px] text-[var(--ink)]">Vitor Leonardo</b>, engenheiro mecânico · CREA-PE 1822299490
            </figcaption>
          </figure>
        </div>

        {/* Percurso: do contato à ART, num traço só */}
        <div id="processo" className="max-w-[1160px] mx-auto px-6 mt-14 md:mt-16 pb-14 md:pb-20">
          <h2 className="sr-only">Como funciona</h2>
          <div className="hidden md:block relative h-[150px]" aria-hidden="true">
            <svg viewBox="0 0 1000 150" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
              <path d="M40 130 C 260 130, 300 75, 500 75 S 760 20, 960 20" fill="none" stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <path className="vl-percurso" d="M40 130 C 260 130, 300 75, 500 75 S 760 20, 960 20" fill="none" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength={1} />
            </svg>
            {[{ x: '4%', y: '86.7%' }, { x: '50%', y: '50%' }, { x: '96%', y: '13.3%' }].map((p, i) => (
              <span key={i} className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-[var(--blue)] ring-[5px] ring-[var(--paper)]" style={{ left: p.x, top: p.y }} />
            ))}
          </div>
          <ol className="relative grid grid-cols-1 md:grid-cols-3 gap-7 md:gap-10 list-none p-0 m-0 md:mt-6">
            <span aria-hidden="true" className="md:hidden absolute top-1 bottom-1 left-[7px] w-[2px] bg-[var(--line)]"></span>
            {etapas.map((etapa, i) => (
              <li key={etapa.titulo} className={`relative pl-8 md:pl-0 ${i === 1 ? 'md:text-center md:px-6' : ''} ${i === 2 ? 'md:text-right' : ''}`}>
                <span aria-hidden="true" className="md:hidden absolute left-0 top-1 w-4 h-4 rounded-full bg-[var(--blue)] ring-4 ring-[var(--paper)]"></span>
                <p className="text-[14px] font-semibold text-[var(--blue)] mb-1">{etapa.quando}</p>
                <h3 className="text-[20px] font-bold mb-1.5">{etapa.titulo}</h3>
                <p className={`text-[var(--muted)] text-[15px] leading-relaxed max-w-[32ch] ${i === 1 ? 'md:mx-auto' : ''} ${i === 2 ? 'md:ml-auto' : ''}`}>{etapa.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Serviços: um catálogo só, por área */}
      <section id="servicos" className="py-14 md:py-20 border-t border-[var(--line)] bg-[var(--card)] relative z-10">
        <div id="catalogo-servicos" className="max-w-[1160px] mx-auto px-6">
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight max-w-[20ch]">O que você precisa regularizar?</h2>
          <p className="text-[var(--muted)] text-[17px] mt-3 max-w-[56ch] leading-relaxed">
            Escolha a área e abra o serviço para ver o que entra em cada laudo.
          </p>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-6 md:gap-12 items-start">
            <nav aria-label="Áreas de serviço" className="flex md:flex-col gap-1 overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0 pb-1 md:pb-0 md:sticky md:top-[88px]">
              {dominiosComServicos.map((dominio) => {
                const ativo = dominioServicoAtivo === dominio.id;
                return (
                  <button
                    key={dominio.id}
                    type="button"
                    onClick={() => setDominioServicoAtivo(dominio.id)}
                    aria-pressed={ativo}
                    className={`shrink-0 text-left px-3.5 py-2.5 rounded-lg text-[15.5px] transition-colors whitespace-nowrap md:whitespace-normal ${
                      ativo ? 'bg-[var(--paper)] text-[var(--blue)] font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {dominio.nome}
                  </button>
                );
              })}
            </nav>

            {dominiosComServicos.filter((dominio) => dominio.id === dominioServicoAtivo).map((dominio) => {
              const servicosDoDominio = dominio.servicos;
              return (
                <div key={dominio.id} className="min-w-0">
                  <p className="text-[16px] text-[var(--muted)] mb-2">{dominio.descricao}</p>
                  <div>
                    {servicosDoDominio.map((serv) => {
                      const index = servicosCatalogo.indexOf(serv);
                      const isExpanded = !!expandedServicos[index];
                      return (
                        <article key={serv.id || serv.nome} className="border-b border-[var(--line)] py-5">
                          <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-6">
                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-[19px] leading-snug">{serv.nome}</h3>
                              <p className="text-[14px] text-[var(--muted)] mt-1">{serv.norma}</p>
                              <p className="text-[15px] text-[var(--muted)] mt-2 leading-relaxed max-w-[62ch]">{serv.descricao}</p>
                              {serv.subtipos.length > 0 && (
                                <button type="button" onClick={() => toggleExpandServico(index)} aria-expanded={isExpanded} className="mt-3 text-[14.5px] font-semibold text-[var(--blue)] hover:underline underline-offset-4 py-1">
                                  {isExpanded ? 'Fechar lista' : `Ver os ${serv.subtipos.length} laudos desta linha`}
                                </button>
                              )}
                            </div>
                            <a href={`https://wa.me/5581984442592?text=${encodeURIComponent('Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para: ' + serv.nome)}`} target="_blank" rel="noopener noreferrer" className="btn-tech text-[14.5px] py-2 px-4 shrink-0 self-start">
                              Orçar
                            </a>
                          </div>
                          <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: isExpanded ? '1fr' : '0fr', opacity: isExpanded ? 1 : 0 }}>
                            <div className="overflow-hidden">
                              <ul className="list-none p-0 m-0 mt-4 pl-4 border-l-2 border-[var(--blue)]/30 space-y-3">
                                {serv.subtipos.map((sub, sIdx) => (
                                  <li key={sub.id || sIdx}>
                                    <span className="font-semibold text-[15px]">{sub.nome}</span>
                                    <span className="text-[13.5px] text-[var(--muted)]"> · {sub.normaRef}</span>
                                    <p className="text-[14px] text-[var(--muted)] m-0 mt-0.5 leading-relaxed max-w-[70ch]">{sub.detalhe}</p>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trabalhos realizados (só aparece com laudos publicados) */}
      <div id="trabalhos">
        {trabalhosReais.length > 0 && (
          <section className="py-14 md:py-20 border-t border-[var(--line)] relative z-10">
            <div className="max-w-[1160px] mx-auto px-6">
              <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight">Trabalhos realizados</h2>
              <p className="text-[var(--muted)] text-[17px] mt-3 max-w-[54ch]">Laudos e trabalhos publicados, sem dados do cliente.</p>
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {trabalhosReais.map((work, idx) => (
                  <article key={`real-${work.id || idx}`} className="group text-left bg-[var(--card)] border border-[var(--line)] rounded-[14px] overflow-hidden hover:border-[var(--blue)] transition-colors">
                    <GaleriaFotosTrabalho
                      fotos={fotosDoTrabalho(work)}
                      titulo={work.titulo}
                      onAbrir={() => setModalTrabalho({ item: work, index: idx })}
                      className="aspect-[16/10]"
                      imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <button type="button" onClick={() => setModalTrabalho({ item: work, index: idx })} className="block w-full text-left p-5">
                      <p className="text-[13.5px] font-semibold text-[var(--green)] mb-1">{work.badge}</p>
                      <h3 className="text-[18px] font-bold leading-snug line-clamp-3">{work.titulo}</h3>
                      <p className="text-[14px] text-[var(--muted)] mt-2">{work.norma}</p>
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Detalhe do trabalho */}
      {modalTrabalho && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.65)] backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          onClick={(e) => { if (e.target === e.currentTarget) setModalTrabalho(null); }}
        >
          <div className="wk-dialog bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] rounded-2xl w-full max-w-[580px] max-h-[90vh] overflow-y-auto shadow-2xl">
            <GaleriaFotosTrabalho
              fotos={fotosDoTrabalho(modalTrabalho.item)}
              titulo={modalTrabalho.item.titulo}
              ativarTeclado
              className="aspect-video"
            />
            <div className="p-6">
              <h3 id="dialog-title" className="text-[22px] font-extrabold leading-snug">{modalTrabalho.item.titulo}</h3>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[14.5px] my-5 border-y border-[var(--line)] py-4">
                <dt className="text-[var(--muted)]">Normas</dt>
                <dd className="font-semibold">{modalTrabalho.item.norma}</dd>
                <dt className="text-[var(--muted)]">Escopo</dt>
                <dd className="font-semibold">{modalTrabalho.item.escopo}</dd>
              </dl>
              <p className="text-[var(--muted)] text-[15px] leading-relaxed mb-6">{modalTrabalho.item.resumo}</p>
              <div className="flex flex-wrap gap-2.5">
                <a href={`https://wa.me/5581984442592?text=${encodeURIComponent(modalTrabalho.item.whatsappMsg || 'Quero orçar o serviço de: ' + modalTrabalho.item.titulo)}`} target="_blank" rel="noopener noreferrer" className="btn-tech wa text-[14.5px]">Orçar um serviço parecido</a>
                <button type="button" onClick={() => setModalTrabalho(null)} className="btn-tech text-[14.5px] ml-auto">Fechar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Avaliações: o único lugar da nota do Google */}
      <section id="avaliacoes" className="py-14 md:py-20 border-t border-[var(--line)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 grid grid-cols-1 md:grid-cols-[.8fr_1.2fr] gap-8 md:gap-16 items-start">
          <div>
            <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight">Avaliações no Google</h2>
            <div className="mt-5 flex items-center gap-4">
              <span className="font-[family-name:var(--d)] font-extrabold text-[64px] leading-none">{reviewsData.rating}</span>
              <div>
                <div className="stars !m-0" role="img" aria-label={`Nota ${reviewsData.rating} de 5 no Google`}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <svg key={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z" />
                    </svg>
                  ))}
                </div>
                <p className="text-[15px] text-[var(--muted)] mt-1">{reviewsData.user_ratings_total || reviewsData.totalReviews} avaliações</p>
              </div>
            </div>
            {linkGoogle && (
              <a href={linkGoogle} target="_blank" rel="noopener noreferrer" className="inline-block mt-5 font-semibold text-[15.5px] text-[var(--blue)] hover:underline underline-offset-4">
                Ver todas no Google
              </a>
            )}
          </div>
          <div className="md:pt-3">
            {(reviewsData.reviews || []).slice(0, 2).map((rev, i) => (
              <blockquote key={rev.id || i} className="m-0 py-6 border-t border-[var(--line)] first:border-t-2 first:border-[var(--ink)]">
                <p className="text-[19px] sm:text-[21px] leading-relaxed font-[family-name:var(--d)] font-medium m-0">“{rev.text}”</p>
                <footer className="text-[var(--muted)] text-[14.5px] mt-3">{rev.author_name || rev.author} · {rev.relative_time_description || rev.relativeTime}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Dúvidas */}
      <section id="faq" className="py-14 md:py-20 border-t border-[var(--line)] bg-[var(--card)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 grid grid-cols-1 md:grid-cols-[.8fr_1.2fr] gap-8 md:gap-16 items-start">
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight">Dúvidas frequentes</h2>
          <div>
            {FAQ_ITENS.map((item, idx) => {
              const isOpen = !!faqAberto[idx];
              return (
                <div key={idx} className="border-b border-[var(--line)] first:border-t-2 first:border-t-[var(--ink)]">
                  <button type="button" onClick={() => toggleFaq(idx)} aria-expanded={isOpen} className="w-full text-left py-5 font-[family-name:var(--d)] font-bold text-[18px] flex items-center justify-between gap-4 cursor-pointer group">
                    <span className="group-hover:text-[var(--blue)] transition-colors leading-snug">{item.pergunta}</span>
                    <span className={`text-[var(--blue)] text-[26px] font-semibold leading-none transition-transform duration-300 flex-none ${isOpen ? 'rotate-45' : ''}`} aria-hidden="true">+</span>
                  </button>
                  <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}>
                    <div className="overflow-hidden">
                      <p className="pb-5 text-[var(--muted)] text-[16px] max-w-[64ch] leading-relaxed m-0">{item.resposta}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contato: fechamento escuro, um formulário só */}
      <section id="contato" className="py-14 md:py-20 bg-[var(--navy)] text-white relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-10 md:gap-16 items-start">
          <div>
            <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight text-white max-w-[16ch]">Conte o que precisa inspecionar</h2>
            <p className="text-[#C5D6EA] text-[17px] mt-4 max-w-[40ch] leading-relaxed">
              Diga o equipamento e a cidade. A proposta volta em horário comercial, direto com o engenheiro.
            </p>
            <ul className="list-none p-0 m-0 mt-8 space-y-2 text-[16px]">
              <li><a href="mailto:atendimento@vlengenhariamecanica.com.br" className="text-white hover:underline underline-offset-4 break-all">atendimento@vlengenhariamecanica.com.br</a></li>
              <li><a href="https://instagram.com/vlengenharia.mec" target="_blank" rel="noopener noreferrer" className="text-white hover:underline underline-offset-4">Instagram @vlengenharia.mec</a></li>
              <li className="text-[#C5D6EA]">WhatsApp (81) 98444-2592</li>
            </ul>
          </div>

          <form onSubmit={handleSendContact} className="bg-[var(--card)] text-[var(--ink)] rounded-[14px] p-6 sm:p-7 space-y-4">
            <label className="block text-[15px] font-semibold">
              <span className="mb-1.5 block">Seu nome</span>
              <input type="text" value={formNome} onChange={(e) => setFormNome(e.target.value)} required autoComplete="name" placeholder="João da Silva" className="w-full text-[16px] p-3 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]" />
            </label>
            <label className="block text-[15px] font-semibold">
              <span className="mb-1.5 block">Serviço</span>
              <select value={formServico} onChange={(e) => setFormServico(e.target.value)} className="w-full text-[16px] p-3 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]">
                {servicosCatalogo.map((s, idx) => (<option key={s.id || idx} value={s.nome}>{s.nome}</option>))}
              </select>
            </label>
            <label className="block text-[15px] font-semibold">
              <span className="mb-1.5 block">Equipamento e cidade</span>
              <textarea value={formMensagem} onChange={(e) => setFormMensagem(e.target.value)} rows={3} required placeholder="Ex: Munck 12 t, Jaboatão dos Guararapes" className="w-full text-[16px] p-3 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]" />
            </label>
            <button type="submit" className="btn-tech wa w-full text-[16px] py-3.5">Enviar pelo WhatsApp</button>
          </form>
        </div>
      </section>
    </div>
  );
};
