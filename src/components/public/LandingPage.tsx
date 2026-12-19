import React, { useState, useEffect } from 'react';
import { removerIdentificadores, resumoPublicoPadrao } from '../../lib/anonimizarPublicacao';
import reviewsDataJson from '../../data/googleReviews.json';

// Service slides images & AI generated engineering assets
import imgNr12 from '../../assets/images/slide_nr12_projetos_1788998249591.jpg';
import imgMunck from '../../assets/images/slide_munck_guindaste_1788998260570.jpg';
import imgMaquinas from '../../assets/images/slide_maquinas_pesadas_1788998270208.jpg';
import imgPmoc from '../../assets/images/slide_pmoc_hvac_1788998279644.jpg';
import imgPlayground from '../../assets/images/slide_playground_laudo_1788998292265.jpg';
import imgPericia from '../../assets/images/pericia_veicular_detran_male_1793129813207.jpg';
import imgManutencao from '../../assets/images/art_manutencao_pcm_male_1793129813030.jpg';
import imgVitorFallback from '../../assets/images/image.png';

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
  whatsappMsg?: string;
  origem?: 'real' | 'ilustrativo';
}

const TRABALHOS_INICIAIS: TrabalhoRealizado[] = [
  {
    id: 'w1',
    origem: 'ilustrativo',
    titulo: 'M├íquinas Pesadas & Terraplanagem',
    badge: 'Linha Amarela',
    norma: 'NR-11 ┬À NR-12 ┬À NR-18',
    escopo: 'Laudos de conformidade e seguran├ºa para frotas pesadas',
    prazo: '2 a 3 dias ├║teis',
    resumo: 'Inspe├º├úo t├®cnica em escavadeiras, p├ís carregadeiras e tratores com atesta├º├úo de prote├º├Áes ROPS/FOPS e c├ílculo de risco HRN.',
    foto: imgMaquinas,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Gostaria de um or├ºamento para laudo t├®cnico de M├íquinas Pesadas & Terraplanagem.'
  },
  {
    id: 'w2',
    origem: 'ilustrativo',
    titulo: 'Caminh├Áes Munck & Guindastes',
    badge: 'I├ºamento & Carga',
    norma: 'NR-11 ┬À NBR 14768 ┬À NBR 8400',
    escopo: 'Ensaio de carga, teste hidrost├ítico e calibra├º├úo',
    prazo: '2 dias ├║teis',
    resumo: 'Inspe├º├úo estrutural minuciosa, ensaio de estanqueidade e teste de carga est├ítico/din├ómico com tabela de carga atualizada.',
    foto: imgMunck,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Preciso de um or├ºamento para laudo t├®cnico e inspe├º├úo de Caminh├úo Munck ou Guindaste.'
  },
  {
    id: 'w3',
    origem: 'ilustrativo',
    titulo: 'Projetos Mec├ónicos 2D/3D & NR-12',
    badge: 'Projetos & NR-12',
    norma: 'NR-12 ┬À NBR ISO 12100 ┬À NBR ISO 13849',
    escopo: 'Aprecia├º├úo de risco HRN e prote├º├Áes mec├ónicas em CAD',
    prazo: 'Conforme escopo do projeto',
    resumo: 'Elabora├º├úo de projetos executivos em CAD, especifica├º├úo de enclausuramento e intertravamento de m├íquinas, c├ílculo de risco e valida├º├úo t├®cnica.',
    foto: imgNr12,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Gostaria de um or├ºamento para Projetos Mec├ónicos 2D/3D e Adequa├º├úo ├á NR-12.'
  },
  {
    id: 'w4',
    origem: 'ilustrativo',
    titulo: 'PMOC & Climatiza├º├úo Industrial (HVAC-R)',
    badge: 'Climatiza├º├úo Legal',
    norma: 'Lei Federal 13.589/2018 ┬À NBR 16401 ┬À ANVISA',
    escopo: 'Elabora├º├úo e acompanhamento cont├¡nuo de PMOC',
    prazo: '3 dias ├║teis',
    resumo: 'Plano de Manuten├º├úo, Opera├º├úo e Controle para sistemas de ar-condicionado e chillers, assegurando qualidade do ar interior e conformidade sanit├íria.',
    foto: imgPmoc,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Preciso de or├ºamento para elabora├º├úo de PMOC e laudo de climatiza├º├úo.'
  },
  {
    id: 'w5',
    origem: 'ilustrativo',
    titulo: 'Laudos de Playground & ├üreas de Lazer',
    badge: 'Seguran├ºa Infantil',
    norma: 'NBR 16071 (Partes 1 a 7)',
    escopo: 'Vistoria mec├ónica e avalia├º├úo de impacto em brinquedos',
    prazo: '1 a 2 dias ├║teis',
    resumo: 'Inspe├º├úo mec├ónica detalhada em brinquedos, ancoragens, correntes, escorregadores e pisos amortecedores para condom├¡nios, escolas e clubes.',
    foto: imgPlayground,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Gostaria de um or├ºamento para Laudo T├®cnico de Playground sob a NBR 16071.'
  },
  {
    id: 'w6',
    origem: 'ilustrativo',
    titulo: 'Per├¡cia Veicular & Reclassifica├º├úo de Monta',
    badge: 'Per├¡cia Automotiva',
    norma: 'Resolu├º├Áes CONTRAN ┬À Normas DETRAN',
    escopo: 'Per├¡cia t├®cnica forense e desbloqueio de ve├¡culo sinistrado',
    prazo: '3 dias ├║teis',
    resumo: 'Avalia├º├úo de danos estruturais, componentes mec├ónicos e sistemas de seguran├ºa com laudo pericial conclusivo para regulariza├º├úo junto ao DETRAN.',
    foto: imgPericia,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Preciso de parecer t├®cnico e per├¡cia veicular para regulariza├º├úo junto ao DETRAN.'
  },
  {
    id: 'w7',
    origem: 'ilustrativo',
    titulo: 'ART de Manuten├º├úo & Gest├úo PCM',
    badge: 'Gest├úo PCM',
    norma: 'Lei Federal 6.496 ┬À Resolu├º├Áes CONFEA',
    escopo: 'Responsabilidade t├®cnica formal e rotinas preventivas/preditivas',
    prazo: 'Contrato t├®cnico cont├¡nuo',
    resumo: 'Acompanhamento de rotinas de manuten├º├úo industrial e predial, controle de indicadores MTBF/MTTR e emiss├úo de ART de responsabilidade t├®cnica.',
    foto: imgManutencao,
    whatsappMsg: 'Ol├í, Eng. Vitor Leonardo! Gostaria de conversar sobre ART de Manuten├º├úo e Gest├úo PCM para nossa empresa.'
  }
];

import { SERVICOS_LISTA, ServicoItem, SubtipoServico } from '../../data/servicosCatalogo';
export { SERVICOS_LISTA };
export type { ServicoItem, SubtipoServico };

const DOMINIOS_SERVICOS = [
  {
    id: 'maquinas-icamento',
    nome: 'M├íquinas & i├ºamento',
    descricao: 'Inspe├º├úo e adequa├º├úo de m├íquinas, equipamentos m├│veis e opera├º├Áes de i├ºamento.',
    categorias: ['maquinas-pesadas', 'munck-guindastes']
  },
  {
    id: 'pressao-utilidades',
    nome: 'Press├úo & utilidades',
    descricao: 'Inspe├º├Áes NR-13 de vasos, caldeiras, tubula├º├Áes, tanques e sistemas de g├ís.',
    categorias: ['nr13-vasos-compressores', 'nr13-caldeiras', 'nr13-tubulacoes-tanques', 'gas-combustivel-glp-gn']
  },
  {
    id: 'seguranca-predial',
    nome: 'Seguran├ºa predial',
    descricao: 'Sistemas de inc├¬ndio, climatiza├º├úo, manuten├º├úo e ├íreas de lazer.',
    categorias: ['combate-incendio-cbm', 'pmoc-hvac', 'playgrounds']
  },
  {
    id: 'automotiva',
    nome: 'Engenharia automotiva',
    descricao: 'Per├¡cias veiculares, avalia├º├úo estrutural e an├ílise de falhas mec├ónicas.',
    categorias: ['pericia-veicular']
  },
  {
    id: 'projetos-infraestrutura',
    nome: 'Projetos & infraestrutura',
    descricao: 'Projetos mec├ónicos, transporte vertical e sistemas de bombeamento.',
    categorias: ['nr12-projetos', 'transporte-vertical-elevadores', 'saneamento-bombeamento']
  },
  {
    id: 'conformidade-documental',
    nome: 'Conformidade documental',
    descricao: 'Auditoria t├®cnica, ART e gest├úo de conformidade legal.',
    categorias: ['pcm-manutencao', 'engenharia-documental-auditoria']
  }
] as const;

const FAQ_ITENS = [
  {
    pergunta: 'Qual o prazo para emitir a ART no CREA-PE?',
    resposta: 'At├® 48 horas ├║teis ap├│s a vistoria t├®cnica. Em casos de notifica├º├úo fiscalizat├│ria ou embargo de obra, emitimos em regime de urg├¬ncia priorit├íria.'
  },
  {
    pergunta: 'Qual a validade do laudo de munck ou guindaste?',
    resposta: 'Em regra a validade ├® anual, ou ap├│s qualquer reparo estrutural relevante, substitui├º├úo de cabo de a├ºo ou interven├º├úo no sistema hidr├íulico.'
  },
  {
    pergunta: 'Todo condom├¡nio ou empresa precisa de PMOC?',
    resposta: 'Sim, a Lei Federal 13.589/2018 exige o Plano de Manuten├º├úo, Opera├º├úo e Controle em edif├¡cios de uso p├║blico e coletivo climatizados, sob pena de autua├º├úo sanit├íria.'
  },
  {
    pergunta: 'O laudo vale para seguradoras, auditorias e fiscaliza├º├úo?',
    resposta: 'Sim, com validade jur├¡dica plena. Todo laudo acompanha ART registrada no CREA-PE e QR Code oficial para valida├º├úo instant├ónea por auditores e fiscais.'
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
  if (t.includes('per├¡cia') || t.includes('pericia') || t.includes('veicular') || t.includes('automot')) return imgPericia;
  if (t.includes('escavadeira') || t.includes('linha amarela') || t.includes('pesad')) return imgMaquinas;
  if (t.includes('manuten') || t.includes('pcm') || t.includes('nr-13') || t.includes('vaso') || t.includes('caldeira')) return imgManutencao;
  return imgNr12;
}

function limparCodigoInternoPublico(texto: string): string {
  return texto
    .replace(/\s*[┬ÀÔÇó\-ÔÇô]\s*(?:LAR|VL|NR\d+|VEIC(?:-[A-Z]+)?|LAU)-\d{4}-\d+\s*$/i, '')
    .trim();
}

function normalizarTrabalhoPublicado(raw: any): TrabalhoRealizado | null {
  if (!raw || !raw.titulo) return null;
  const id = String(raw.id || raw.laudoId || raw.titulo);
  // Sem empresa, placa ou ativo no site p├║blico. Publica├º├Áes antigas (sem "anonimo")
  // podiam citar o cliente: nelas o escopo e o resumo viram texto gen├®rico.
  const tituloLimpo = removerIdentificadores(limparCodigoInternoPublico(String(raw.titulo)));
  const local = typeof raw.local === 'string' ? raw.local.replace(/\s*┬À\s*/, '/') : '';
  const escopo = raw.anonimo && raw.escopo
    ? removerIdentificadores(String(raw.escopo))
    : (local ? `Atendimento t├®cnico em ${local}` : 'Laudo t├®cnico com ART registrada no CREA-PE');
  const resumo = raw.anonimo && raw.resumo
    ? removerIdentificadores(String(raw.resumo))
    : resumoPublicoPadrao(tituloLimpo || 'Laudo t├®cnico');
  return {
    id,
    titulo: tituloLimpo || 'Laudo t├®cnico',
    badge: String(raw.badge || raw.resultado || 'Laudo Emitido'),
    norma: String(raw.norma || 'CREA-PE'),
    escopo,
    prazo: 'ART registrada no CREA-PE',
    resumo,
    foto: resolverFotoTrabalho(raw),
    whatsappMsg: `Ol├í, Eng. Vitor Leonardo! Gostaria de um or├ºamento similar ao trabalho: ${tituloLimpo}.`,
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
  // Official Vitor Photo URL from user request
  const VITOR_PHOTO_URL = 'https://www.vlengenhariamecanica.com.br/assets/image-Ca17hHDt.png';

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
  const [formServico, setFormServico] = useState(SERVICOS_LISTA[0].nome);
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



  return (
    <div className="bg-[var(--paper)] text-[var(--ink)] relative">
      {/* Hero */}
      <section className="pt-8 pb-4 md:pt-12 md:pb-6 relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_.9fr] gap-10 md:gap-12 items-end">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[12px] font-bold tracking-[0.14em] uppercase text-[var(--blue)] mb-4">
                <span className="w-7 h-[2px] bg-[var(--blue)] rounded-full" aria-hidden="true"></span>
                Engenharia mecânica · Recife e Pernambuco
              </p>

              <h1 className="text-[36px] sm:text-[46px] lg:text-[54px] font-extrabold leading-[1.07] tracking-tight max-w-[760px]">
                Laudos técnicos e ART com <span className="text-[var(--blue)]">responsável técnico</span> que vai até a sua operação.
              </h1>

              <p className="text-[18px] sm:text-[19px] text-[var(--muted)] max-w-[610px] my-5 sm:my-7 leading-relaxed font-[family-name:var(--b)]">
                Inspeção, adequação NR-12 e documentação técnica para máquinas, munck, guindastes, PMOC e playgrounds. Vistoria no local e ART em até 48 h úteis após a vistoria.
              </p>

              <div className="flex flex-wrap gap-3">
                <a
                  href="https://wa.me/5581984442592?text=Ol%C3%A1%2C%20quero%20um%20or%C3%A7amento."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tech wa text-[16px] px-6 py-3"
                >
                  Solicitar orçamento no WhatsApp
                </a>
                <a href="#servicos" className="btn-tech text-[16px] px-6 py-3">
                  Ver serviços principais
                </a>
              </div>

            </div>

            <div className="relative max-w-[430px] md:max-w-none mx-auto w-full md:ml-auto">
              <div
                className="relative block aspect-[4/5] rounded-[18px] border border-[var(--line)] bg-[#E8EEF6] overflow-hidden shadow-[0_10px_30px_rgba(11,31,58,0.08)]"
                aria-label="Vitor Leonardo, Engenheiro Mecânico CREA-PE 1822299490"
              >
                <img
                  src={VITOR_PHOTO_URL}
                  alt="Vitor Leonardo, Engenheiro Mecânico CREA-PE 1822299490"
                  onError={(e) => { e.currentTarget.src = imgVitorFallback; }}
                  className="absolute inset-0 w-full h-full object-cover object-[center_16%]"
                />
                <div className="absolute left-0 right-0 bottom-0 p-5 bg-gradient-to-t from-[rgba(11,31,58,0.92)] via-[rgba(11,31,58,0.55)] to-transparent text-white flex items-end justify-between gap-4">
                  <div>
                    <b className="block font-[family-name:var(--d)] text-[24px] text-white leading-tight">Vitor Leonardo</b>
                    <span className="text-[#D3DFEE] text-[13px] block mt-1">Engenheiro Mecânico · Fundador</span>
                  </div>
                  <span className="bg-[#1E5BD8]/30 text-[#DBEAFE] border border-[#93C5FD]/50 text-[11px] font-extrabold px-2.5 py-1.5 rounded-md tracking-wide leading-tight">
                    CREA-PE<br />1822299490
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Faixa de prova */}
          <div className="mt-7 bg-[var(--card)] border border-[var(--line)] rounded-[14px] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex gap-3 items-start">
              <div className="w-[38px] h-[38px] rounded-[9px] bg-[#EEF4FF] text-[var(--blue)] border border-[#D9E6FB] flex items-center justify-center font-extrabold text-[14px] flex-none">✓</div>
              <div className="text-[14px] text-[var(--muted)] leading-snug"><b className="block text-[var(--ink)] mb-0.5">CREA-PE 1822299490</b>Quem vistoria assina o laudo e a ART.</div>
            </div>
            <div className="flex gap-3 items-start">
              <div className="w-[38px] h-[38px] rounded-[9px] bg-[#EEF4FF] text-[var(--blue)] border border-[#D9E6FB] flex items-center justify-center font-extrabold text-[12px] flex-none">48h</div>
              <div className="text-[14px] text-[var(--muted)] leading-snug"><b className="block text-[var(--ink)] mb-0.5">ART em até 48 h úteis</b>Emissão após a vistoria técnica.</div>
            </div>
            <div className="flex gap-3 items-start">
              <div className="w-[38px] h-[38px] rounded-[9px] bg-[#EEF4FF] text-[var(--blue)] border border-[#D9E6FB] flex items-center justify-center font-extrabold text-[12px] flex-none">PE</div>
              <div className="text-[14px] text-[var(--muted)] leading-snug"><b className="block text-[var(--ink)] mb-0.5">Atendimento em campo</b>Recife, região metropolitana e todo Pernambuco.</div>
            </div>
            <a href="#avaliacoes" className="flex gap-3 items-start hover:text-[var(--blue)] transition-colors">
              <div className="w-[38px] h-[38px] rounded-[9px] bg-[#EEF4FF] text-[var(--blue)] border border-[#D9E6FB] flex items-center justify-center font-extrabold text-[14px] flex-none">★</div>
              <div className="text-[14px] text-[var(--muted)] leading-snug"><b className="block text-[var(--ink)] mb-0.5"><span className="text-amber-500">5,0</span> no Google</b>Avaliações e documentação válida para fiscalização.</div>
            </a>
          </div>
        </div>
      </section>
      {/* Serviços principais */}
      <section id="servicos" className="py-10 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-2 text-[var(--blue)]">Serviços principais</p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight">O que você precisa regularizar?</h2>
              <p className="text-[var(--muted)] text-[17px] mt-2 max-w-[650px] leading-relaxed">
                Os serviços mais procurados, com vistoria no local e documentação técnica pronta para fiscalização.
              </p>
            </div>
            <a href="#catalogo-servicos" className="text-[var(--blue)] font-bold text-[15px] hover:underline shrink-0">Ver todos os serviços →</a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { img: imgNr12, tag: 'NR-12 · NR-11', titulo: 'NR-12 & Adequação de Máquinas', desc: 'Apreciação de risco, adequação e laudo para máquinas e equipamentos, com foco em segurança e conformidade legal.', norma: 'NR-12 · NBR ISO 12100', msg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para NR-12 & Adequação de Máquinas.' },
              { img: imgMunck, tag: 'NR-11 · NBR 14768', titulo: 'Caminhão Munck & Guindastes', desc: 'Inspeção estrutural, ensaio e laudo técnico para operação segura de içamento e transporte de cargas.', norma: 'NR-11 · NBR 14768 · NBR 8400', msg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para Caminhão Munck / Guindaste.' },
              { img: imgPmoc, tag: 'Lei 13.589/2018', titulo: 'PMOC & Climatização', desc: 'Plano de manutenção, operação e controle para sistemas de ar-condicionado, com conformidade sanitária e documental.', norma: 'Lei 13.589/2018 · PMOC', msg: 'Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para PMOC & Climatização.' },
            ].map((s) => (
              <article key={s.titulo} className="bg-[var(--card)] border border-[var(--line)] rounded-[16px] overflow-hidden flex flex-col">
                <div className="h-[190px] bg-[#DCE6F2] relative overflow-hidden">
                  <img src={s.img} alt={s.titulo} className="w-full h-full object-cover" style={{ filter: 'saturate(.72) brightness(.97)' }} />
                  <span className="absolute left-3.5 top-3.5 bg-[rgba(11,36,71,0.84)] text-white text-[10px] font-extrabold tracking-[0.08em] px-2.5 py-1.5 rounded-md uppercase">{s.tag}</span>
                </div>
                <div className="p-5 flex flex-col gap-2.5 flex-1">
                  <h3 className="font-[family-name:var(--d)] text-[22px] leading-[1.2] font-extrabold">{s.titulo}</h3>
                  <p className="text-[var(--muted)] text-[15px] leading-relaxed m-0">{s.desc}</p>
                  <div className="text-[12px] text-[#6A7E96] font-bold tracking-[0.01em]">{s.norma}</div>
                  <a href={`https://wa.me/5581984442592?text=${encodeURIComponent(s.msg)}`} target="_blank" rel="noopener noreferrer" className="mt-auto pt-3 text-[var(--blue)] font-bold text-[14px] hover:underline">
                    Pedir orçamento desse serviço →
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>


      {/* Trabalhos realizados */}
      <div id="trabalhos">
      {trabalhosReais.length > 0 && (
        <section className="pt-8 pb-10 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
          <div className="max-w-[1160px] mx-auto px-6">
            <div className="mb-6">
              <p className="text-[11px] font-bold tracking-[0.14em] uppercase mb-2" style={{ color: 'var(--green)' }}>Casos reais</p>
              <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight">Trabalhos realizados</h2>
              <p className="text-[var(--muted)] text-[16px] mt-2 max-w-[54ch]">Serviços executados e publicados pela VL Engenharia, com registro técnico e ART.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {trabalhosReais.map((work, idx) => (
                <button key={`real-${work.id || idx}`} type="button" onClick={() => setModalTrabalho({ item: work, index: idx })} className="wk group text-left" style={{ width: '100%' }}>
                  <div className="wph relative overflow-hidden">
                    <img src={work.foto} alt={work.titulo} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    {work.badge && (<span className="absolute top-2.5 left-2.5 z-10 bg-[rgba(5,14,28,0.85)] text-[#3DD27A] backdrop-blur-xs text-[11.5px] font-bold px-2.5 py-0.5 rounded-full border border-white/10 flex items-center gap-1.5 shadow-sm"><span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] inline-block"></span>{work.badge}</span>)}
                  </div>
                  <div className="tx flex flex-col justify-between">
                    <div>
                      <h3>{work.titulo}</h3>
                      <p className="text-[var(--blue)] font-semibold text-[13.5px] mb-2">{work.norma}</p>
                      <p className="text-[var(--muted)] text-[14px] line-clamp-2 leading-snug">{work.resumo}</p>
                    </div>
                    <div className="pt-3 mt-2 border-t border-[var(--line)] flex items-center justify-between text-[13px] text-[var(--muted)] font-medium"><span>Ver detalhes</span><span className="text-[var(--blue)] font-bold">→</span></div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      {trabalhosReais.length === 0 && (
        <div className="py-5 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
          <div className="max-w-[1160px] mx-auto px-6 text-[14px] text-[var(--muted)]">
            <b className="text-[var(--ink)] font-bold">Trabalhos realizados:</b> os laudos publicados com ART aparecem aqui.
          </div>
        </div>
      )}
      </div>

      {/* Modal detalhe trabalho */}
      {modalTrabalho && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.65)] backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          onClick={(e) => { if (e.target === e.currentTarget) setModalTrabalho(null); }}
        >
          <div className="wk-dialog bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-[580px] max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="wph aspect-video relative overflow-hidden">
              <img src={modalTrabalho.item.foto} alt={modalTrabalho.item.titulo} className="w-full h-full object-cover" />
              {modalTrabalho.item.badge && (
                <span className="absolute top-3.5 left-3.5 z-10 bg-[rgba(5,14,28,0.85)] text-[#3DD27A] backdrop-blur-xs text-[12px] font-bold px-3 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] inline-block"></span>
                  {modalTrabalho.item.badge}
                </span>
              )}
            </div>
            <div className="tx p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 id="dialog-title" className="text-[22px] font-extrabold leading-snug">{modalTrabalho.item.titulo}</h3>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[14.5px] my-5 border-y border-[var(--line)] py-4">
                <dt className="text-[var(--muted)] font-medium">Normas aplicáveis</dt>
                <dd className="font-semibold text-[var(--ink)]">{modalTrabalho.item.norma}</dd>
                <dt className="text-[var(--muted)] font-medium">Escopo técnico</dt>
                <dd className="font-semibold text-[var(--ink)]">{modalTrabalho.item.escopo}</dd>
                <dt className="text-[var(--muted)] font-medium">Prazo estimado</dt>
                <dd className="font-semibold text-[var(--ink)]">{modalTrabalho.item.prazo}</dd>
              </dl>
              <div className="mb-6">
                <h4 className="text-xs uppercase tracking-wider font-bold text-[var(--muted)] mb-2">Resumo do serviço</h4>
                <p className="text-[var(--muted)] text-[14px] leading-relaxed">{modalTrabalho.item.resumo}</p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <a href={`https://wa.me/5581984442592?text=${encodeURIComponent(modalTrabalho.item.whatsappMsg || 'Quero orçar o serviço de: ' + modalTrabalho.item.titulo)}`} target="_blank" rel="noopener noreferrer" className="btn-tech wa text-[14.5px]">Orçar este serviço via WhatsApp</a>
                <button type="button" onClick={() => setModalTrabalho(null)} className="btn-tech text-[14.5px] ml-auto">Fechar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Avaliações */}
      <section id="avaliacoes" className="pt-2 pb-9 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="gg">
            <div>
              <div className="big">{reviewsData.rating}</div>
              <div className="stars" role="img" aria-label={`Nota ${reviewsData.rating} de 5 no Google`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <svg key={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z" />
                  </svg>
                ))}
              </div>
              <p className="text-[var(--muted)] text-[16px] font-[family-name:var(--b)]">
                <b className="text-[var(--ink)] font-bold">{reviewsData.user_ratings_total || reviewsData.totalReviews || '12'} avaliações</b> no Google
              </p>
            </div>
            <div className="rv">
              {reviewsData.reviews && reviewsData.reviews.length > 0 ? (
                reviewsData.reviews.slice(0, 1).map((rev, i) => (
                  <blockquote key={rev.id || i} className="py-4 border-b border-[var(--line)]">
                    <q className="text-[17px] font-[family-name:var(--b)] leading-relaxed">“{rev.text}”</q>
                    <small className="block text-[var(--muted)] text-[13.5px] mt-2">{rev.author_name || rev.author || 'Cliente Google'} · {rev.relative_time_description || rev.relativeTime || 'recente'}</small>
                  </blockquote>
                ))
              ) : (
                <div className="py-8 text-[var(--muted)] text-[15px]">Nenhum comentário público no momento.</div>
              )}
            </div>
          </div>
        </div>
      </section>


      {/* Catálogo completo de serviços */}
      <section id="catalogo-servicos" className="pt-8 pb-10 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-2 text-[var(--blue)]">Catálogo completo</p>
              <h2 className="text-[28px] sm:text-[36px] font-extrabold tracking-tight">O que a VL inspeciona e certifica</h2>
              <p className="text-[var(--muted)] text-[16px] mt-2 max-w-[54ch]">Explore todas as áreas de atuação e encontre o serviço técnico ideal para sua necessidade.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[250px_minmax(0,1fr)] gap-5 md:gap-8 items-start">
            <nav aria-label="Domínios de serviço" className="flex md:block gap-2 overflow-x-auto pb-2 md:pb-0 md:border-r md:border-[var(--line)] md:pr-4">
              {DOMINIOS_SERVICOS.map((dominio) => {
                const quantidade = SERVICOS_LISTA.filter((serv) => dominio.categorias.some((categoriaId) => categoriaId === serv.id)).length;
                const ativo = dominioServicoAtivo === dominio.id;
                return (
                  <button
                    key={dominio.id}
                    type="button"
                    onClick={() => setDominioServicoAtivo(dominio.id)}
                    aria-current={ativo ? 'page' : undefined}
                    className={`flex shrink-0 md:w-full items-center justify-between gap-3 text-left px-3 py-2.5 rounded-lg border transition-colors ${
                      ativo
                        ? 'border-[var(--blue)]/25 bg-[var(--card)] text-[var(--blue)] font-semibold'
                        : 'border-transparent text-[var(--ink)] hover:bg-[var(--card)]'
                    }`}
                  >
                    <span className="whitespace-nowrap md:whitespace-normal">{dominio.nome}</span>
                    <span className={`text-xs tabular-nums ${ativo ? 'text-[var(--blue)]' : 'text-[var(--muted)]'}`}>{quantidade}</span>
                  </button>
                );
              })}
            </nav>

            {DOMINIOS_SERVICOS.filter((dominio) => dominio.id === dominioServicoAtivo).map((dominio) => {
              const servicosDoDominio = SERVICOS_LISTA.filter((serv) => dominio.categorias.some((categoriaId) => categoriaId === serv.id));
              return (
                <div key={dominio.id} className="min-w-0">
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-[var(--ink)]">{dominio.nome}</h3>
                    <p className="text-sm text-[var(--muted)] mt-1">{dominio.descricao}</p>
                  </div>
                  <div className="border-t border-[var(--line)]">
                    {servicosDoDominio.map((serv) => {
                      const index = SERVICOS_LISTA.indexOf(serv);
                      const isExpanded = !!expandedServicos[index];
                      return (
                        <article key={serv.id || serv.nome} className="border-b border-[var(--line)] py-4">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                            <div className="min-w-0 flex-1">
                              <h4 className="font-semibold text-[16px] text-[var(--ink)]">{serv.nome}</h4>
                              <div className="mt-1.5">
                                <span className="font-[family-name:var(--b)] font-semibold text-[12px] bg-[var(--card)] border border-[var(--line)] rounded px-2 py-0.5 inline-block text-[var(--muted)]">{serv.norma}</span>
                              </div>
                              <p className="text-[14px] text-[var(--muted)] m-0 mt-2 leading-snug line-clamp-2">{serv.descricao}</p>
                            </div>
                            <div className="flex items-center gap-3 sm:shrink-0">
                              <button type="button" onClick={() => toggleExpandServico(index)} aria-expanded={isExpanded} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--blue)] hover:underline">
                                <span className={`inline-block text-lg leading-none transition-transform ${isExpanded ? 'rotate-45' : ''}`}>+</span>
                                {isExpanded ? 'Ocultar serviços' : `Ver ${serv.subtipos.length} serviços`}
                              </button>
                              <a href={`https://wa.me/5581984442592?text=${encodeURIComponent('Quero orçar: ' + serv.nome)}`} target="_blank" rel="noopener noreferrer" className="btn-tech wa sm text-[13px]">Orçar</a>
                            </div>
                          </div>
                          <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: isExpanded ? '1fr' : '0fr', opacity: isExpanded ? 1 : 0 }}>
                            <div className="overflow-hidden">
                              <div className="pt-3 pb-1 pl-3 sm:pl-5 border-l-2 border-[var(--blue)]/35 mt-3 space-y-3">
                                {serv.subtipos.map((sub, sIdx) => (
                                  <div key={sub.id || sIdx} className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4 py-1.5 border-b border-[var(--line)]/40 last:border-0">
                                    <div className="space-y-0.5 max-w-[76ch]">
                                      <div className="flex flex-wrap items-baseline gap-2">
                                        <span className="font-semibold text-[14px] text-[var(--ink)]">{sub.nome}</span>
                                        <span className="text-[12px] text-[var(--muted)] font-mono">· {sub.normaRef}</span>
                                      </div>
                                      <p className="text-[13px] text-[var(--muted)] m-0 leading-relaxed font-[family-name:var(--b)]">{sub.detalhe}</p>
                                    </div>
                                    <a href={`https://wa.me/5581984442592?text=${encodeURIComponent('Olá, Eng. Vitor Leonardo! Gostaria de um orçamento para: ' + sub.nome + ' (' + sub.normaRef + ')')}`} target="_blank" rel="noopener noreferrer" className="text-[13px] font-semibold text-[var(--blue)] hover:underline whitespace-nowrap self-start sm:self-auto flex items-center gap-1 transition-colors">
                                      <span>Orçar</span><span aria-hidden="true">→</span>
                                    </a>
                                  </div>
                                ))}
                              </div>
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


      {/* Como funciona */}
      <section id="processo" className="py-10 border-t border-[var(--line)] bg-[var(--card)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-2 text-[var(--blue)]">Como funciona</p>
          <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight mb-2">Do contato à documentação pronta</h2>
          <p className="text-[var(--muted)] text-[16px] mb-6 max-w-[620px] leading-relaxed">Um processo simples, com responsabilidade técnica em cada etapa.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--line)] rounded-[16px] overflow-hidden bg-[var(--paper)]">
            <div className="p-5 md:border-r border-b md:border-b-0 border-[var(--line)]">
              <div className="text-[13px] font-extrabold text-[var(--blue)] tracking-[0.06em] mb-3">01</div>
              <h3 className="text-[18px] font-bold font-[family-name:var(--d)] mb-2">Contato pelo WhatsApp</h3>
              <p className="text-[var(--muted)] text-[14px] leading-relaxed">Você explica o equipamento, a demanda e o local. Recebe orientação inicial e orçamento.</p>
            </div>
            <div className="p-5 md:border-r border-b md:border-b-0 border-[var(--line)]">
              <div className="text-[13px] font-extrabold text-[var(--blue)] tracking-[0.06em] mb-3">02</div>
              <h3 className="text-[18px] font-bold font-[family-name:var(--d)] mb-2">Vistoria técnica no local</h3>
              <p className="text-[var(--muted)] text-[14px] leading-relaxed">Inspeção presencial com critérios normativos, registro fotográfico e avaliação técnica.</p>
            </div>
            <div className="p-5">
              <div className="text-[13px] font-extrabold text-[var(--blue)] tracking-[0.06em] mb-3">03</div>
              <h3 className="text-[18px] font-bold font-[family-name:var(--d)] mb-2">Laudo + ART</h3>
              <p className="text-[var(--muted)] text-[14px] leading-relaxed">Entrega da documentação técnica e emissão da ART no CREA-PE, pronta para fiscalização e seguradora.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-10 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6">
          <div className="mb-8">
            <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight">Dúvidas frequentes</h2>
          </div>
          <div className="space-y-0">
            {FAQ_ITENS.map((item, idx) => {
              const isOpen = !!faqAberto[idx];
              return (
                <div key={idx} className="border-b border-[var(--line)] first:border-t-2 first:border-[var(--ink)] py-4 transition-colors">
                  <button type="button" onClick={() => toggleFaq(idx)} aria-expanded={isOpen} className="w-full text-left font-[family-name:var(--d)] font-bold text-[17px] sm:text-[18px] flex items-center justify-between gap-4 select-none cursor-pointer group">
                    <span className="text-[var(--ink)] group-hover:text-[var(--blue)] transition-colors leading-snug">{item.pergunta}</span>
                    <span className={`text-[var(--blue)] text-[24px] font-semibold leading-none transition-transform duration-300 inline-block select-none flex-none ${isOpen ? 'rotate-45' : 'rotate-0'}`} aria-hidden="true">+</span>
                  </button>
                  <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}>
                    <div className="overflow-hidden">
                      <p className="mt-3 text-[var(--muted)] text-[15px] sm:text-[15.5px] max-w-[68ch] leading-relaxed">{item.resposta}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="py-10 border-t border-[var(--line)] bg-[var(--paper)] relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-2 text-[var(--blue)]">Contato</p>
            <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight mb-3">Conte o que precisa inspecionar</h2>
            <p className="text-[var(--muted)] text-[17px] max-w-[42ch] leading-relaxed">Informe o equipamento e a cidade. A proposta volta em horário comercial.</p>

            <div className="mt-7 space-y-3 font-semibold text-[15.5px]">
              <div><a href="https://wa.me/5581984442592" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--blue)] flex items-center gap-2">WhatsApp: (81) 98444-2592</a></div>
              <div><a href="mailto:atendimento@vlengenhariamecanica.com.br" className="hover:text-[var(--blue)] flex items-center gap-2">atendimento@vlengenhariamecanica.com.br</a></div>
              <div><a href="https://instagram.com/vlengenharia.mec" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--blue)] flex items-center gap-2">@vlengenharia.mec</a></div>
            </div>

            <div className="mt-8 p-5 bg-[var(--card)] border border-[var(--line)] rounded-xl">
              <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--muted)] mb-2">Área de atendimento</p>
              <p className="text-[15px] text-[var(--ink)] font-semibold">Recife, Região Metropolitana e todo Pernambuco.</p>
              <p className="text-[14px] text-[var(--muted)] mt-1">Visita técnica no local. ART emitida no CREA-PE.</p>
            </div>
          </div>

          <form onSubmit={handleSendContact} className="bg-[var(--card)] border-[1.5px] border-[var(--line)] rounded-xl p-6 sm:p-7 space-y-4">
            <label className="block text-[14.5px] font-semibold">
              <span className="mb-1 block">Seu nome</span>
              <input type="text" value={formNome} onChange={(e) => setFormNome(e.target.value)} required placeholder="João da Silva" className="w-full font-[family-name:var(--b)] text-[15.5px] p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]" />
            </label>
            <label className="block text-[14.5px] font-semibold">
              <span className="mb-1 block">Serviço</span>
              <select value={formServico} onChange={(e) => setFormServico(e.target.value)} className="w-full font-[family-name:var(--b)] text-[15.5px] p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]">
                {SERVICOS_LISTA.map((s, idx) => (<option key={idx} value={s.nome}>{s.nome}</option>))}
              </select>
            </label>
            <label className="block text-[14.5px] font-semibold">
              <span className="mb-1 block">Equipamento e cidade</span>
              <textarea value={formMensagem} onChange={(e) => setFormMensagem(e.target.value)} rows={3} required placeholder="Ex: Munck 12 t, Jaboatão dos Guararapes" className="w-full font-[family-name:var(--b)] text-[15.5px] p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]" />
            </label>
            <button type="submit" className="btn-tech wa w-full justify-center text-[15.5px] py-3 mt-2">Enviar pelo WhatsApp</button>
          </form>
        </div>
      </section>

      {/* CTA final */}
      <section className="py-8 border-t border-[#17345D] bg-[var(--navy)] text-white relative z-10">
        <div className="max-w-[1160px] mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-2 text-[#93C5FD]">Próximo passo</p>
            <h2 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight text-white mb-2">Precisa regularizar um equipamento?</h2>
            <p className="text-[#C5D6EA] text-[17px] max-w-[640px]">Fale direto com o engenheiro responsável técnico e receba orientação sobre o laudo adequado.</p>
          </div>
          <a href="https://wa.me/5581984442592?text=Ol%C3%A1%2C%20quero%20um%20or%C3%A7amento." target="_blank" rel="noopener noreferrer" className="btn-tech wa text-[16px] px-6 py-3 shrink-0">Solicitar orçamento no WhatsApp</a>
        </div>
      </section>

    </div>
  );
};
