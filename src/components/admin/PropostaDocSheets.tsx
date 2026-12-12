import React, { useMemo, useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Orcamento, Cliente, Ativo, OrcamentoItemCalculo } from '../../types';
import { 
  DADOS_VL_PADRAO, 
  formatarDataBrasileira, 
  calcularValidadeAte, 
  obterDescricaoAtivosUnificada,
  obterTituloLaudoProposta,
  FASES_METODOLOGIA_PADRAO
} from '../../lib/orcamentoTemplatePadrao';
import { gerarPixCopiaECola } from '../../lib/pixEmv';
import { TEXTO_NFS_E_COM, TEXTO_NFS_E_SEM } from '../../lib/textosPadraoVL';
import { VlLogoVector } from './PropostaViewerModal';

export interface PropostaDocSheetsProps {
  orcamento: Orcamento;
  cliente?: Cliente;
  ativo?: Ativo;
  modo?: 'executiva' | 'completa';
  folhaEspecifica?: number; // 1, 2, 3, 4, 5, 6 ou undefined para todas
  embutidoNoModal?: boolean;
}

export const PropostaDocSheets: React.FC<PropostaDocSheetsProps> = ({
  orcamento,
  cliente,
  ativo,
  modo = 'executiva',
  folhaEspecifica,
  embutidoNoModal = false,
}) => {
  const [qrCodeSvg, setQrCodeSvg] = useState<string>('');
  const [pixPayload, setPixPayload] = useState<string>('');
  const [copiadoPix, setCopiadoPix] = useState(false);

  // Informações do Contratante e da Proposta
  const codigo = orcamento.codigoProposta || orcamento.id || 'PROP-2026/001';
  const revisao = orcamento.revisao || '00';
  const emitidaEm = orcamento.emitidaEm || formatarDataBrasileira(orcamento.criadoEm);
  const validadeDias = orcamento.validadeDias || 15;
  const validaAte = orcamento.validaAte || calcularValidadeAte(emitidaEm, validadeDias);

  const clienteNome = orcamento.clienteNome || cliente?.nomeFantasia || cliente?.razaoSocial || 'Cliente Contratante';
  const cnpjCliente = orcamento.cnpjCliente || cliente?.cpfCnpj || cliente?.cnpj || 'A preencher';
  const primeiroContato = cliente?.contatos?.[0];
  const representanteNome = orcamento.representanteNome || primeiroContato?.nome || 'Diretoria / Coordenação Técnica';
  const localidadeServico = orcamento.localidadeServico || (cliente?.endereco?.cidade ? `${cliente.endereco.cidade}, ${cliente.endereco.estado || 'PE'}` : 'Recife / Região Metropolitana, PE');
  const emailCliente = orcamento.emailCliente || primeiroContato?.email || 'comercial@cliente.com.br';
  const telefoneCliente = orcamento.telefoneCliente || primeiroContato?.telefone || '(81) 98444-2592';

  const servicoTitulo = orcamento.servico || 'Laudo de Análise e Conformidade de Engenharia Mecânica';
  const tituloLaudoDestaque = obterTituloLaudoProposta(orcamento);
  // Ativo: descreve o equipamento real (tipo, marca/modelo, placa ou tag, ano).
  // Textos genéricos ("01 Ativo Principal", "A combinar") não vão para o PDF.
  const descreverAtivo = (a?: Ativo) => {
    if (!a) return '';
    const tipo = [a.tipo, a.subcategoria].filter(Boolean).join(' · ');
    const modelo = [a.marca || a.fabricante, a.modelo].filter(Boolean).join(' ');
    const ident = a.placa ? `placa ${a.placa}` : (a.identificacao ? a.identificacao : (a.numeroSerie ? `nº de série ${a.numeroSerie}` : ''));
    const ano = a.anoFabricacao || a.ano;
    return [tipo, modelo, ident, ano ? String(ano) : ''].filter(Boolean).join(', ');
  };
  const textoAtivoGenerico = (t?: string) => !t || /^\s*(0?\d+\s+ativos?\s+principa(l|is)|a combinar|a definir)/i.test(t);
  const ativosDescricao = (() => {
    const unificada = obterDescricaoAtivosUnificada(orcamento, { ativo });
    if (!textoAtivoGenerico(unificada) && unificada !== ativo?.identificacao) return unificada;
    return descreverAtivo(ativo) || '';
  })();
  const prazoEntrega = orcamento.prazoEntrega || `${orcamento.prazoDias || 7} dias úteis`;
  const valorTotalNum = orcamento.valor || 2280;
  const valorTotalFormatado = orcamento.valorFormatado || valorTotalNum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const condicoesPagamento = orcamento.condicoesPagamento || '50% na aprovação da proposta e 50% após emissão do laudo e ART.';
  const normasTecnicas = orcamento.normasTecnicas || 'ABNT NBR, NR-10, NR-11, NR-12 e NR-13 conforme aplicável';
  const descricaoEscopo = orcamento.descricaoEscopo || 'Prestação de serviços especializados em Engenharia Mecânica, diagnóstico de integridade estrutural, verificação de conformidade com as Normas Regulamentadoras federais (ABNT / Ministério do Trabalho) e emissão de Anotação de Responsabilidade Técnica (ART) oficial junto ao CREA-PE.';

  // Memorial de Cálculo dinâmico
  const itensCalculo = useMemo(() => {
    if (orcamento.itensCalculo && orcamento.itensCalculo.length > 0) {
      return orcamento.itensCalculo;
    }
    return [
      {
        id: 'item-1',
        descricao: servicoTitulo,
        quantidade: 1,
        valorUnitario: valorTotalNum,
        valorTotal: valorTotalNum,
      }
    ];
  }, [orcamento.itensCalculo, servicoTitulo, valorTotalNum]);

  // Metodologia em etapas dinâmica
  const fasesMetodologia = useMemo(() => {
    const fasesBase = (orcamento.metodologiaFases && orcamento.metodologiaFases.length > 0)
      ? orcamento.metodologiaFases
      : FASES_METODOLOGIA_PADRAO;
    const ativas = fasesBase.filter(f => f.ativa !== false);
    return ativas.length > 0 ? ativas : fasesBase;
  }, [orcamento.metodologiaFases]);

  const tituloMetodologia = orcamento.tituloMetodologia || 'Metodologia de engenharia em etapas';

  // Parcelas: respeita formaPagamento/condições, com fallback inteligente
  const parcelas = useMemo(() => {
    const parcelasOrig = Array.isArray(orcamento.parcelas) ? orcamento.parcelas : [];
    const forma100 = orcamento.formaPagamento === '100_apos_laudo_art'
      || /100%\s*(ap[oó]s|no envio)/i.test(orcamento.condicoesPagamento || '');
    const parcelasSao50_50Padrao = parcelasOrig.length === 2
      && parcelasOrig.every((p) => Math.abs(Number(p.percentual) - 50) < 0.01);

    if (forma100 && (parcelasOrig.length === 0 || parcelasSao50_50Padrao)) {
      return [
        {
          parcela: '1ª',
          quando: 'Após envio do laudo técnico pericial e da ART registrada no CREA-PE',
          percentual: 100,
          valor: valorTotalNum,
        }
      ];
    }

    if (parcelasOrig.length > 0) return parcelasOrig;

    if (forma100) {
      return [
        {
          parcela: '1ª',
          quando: 'Após envio do laudo técnico pericial e da ART registrada no CREA-PE',
          percentual: 100,
          valor: valorTotalNum,
        }
      ];
    }

    const metade = Math.round((valorTotalNum / 2) * 100) / 100;
    return [
      { parcela: '1ª', quando: 'Na aprovação da proposta comercial', percentual: 50, valor: metade },
      { parcela: '2ª', quando: 'Após emissão do laudo técnico pericial e registro da ART no CREA-PE', percentual: 50, valor: Math.round((valorTotalNum - metade) * 100) / 100 }
    ];
  }, [orcamento.parcelas, orcamento.formaPagamento, orcamento.condicoesPagamento, valorTotalNum]);

  // Pagamento único após a entrega: não existe 1ª/2ª parcela a informar no PDF.
  const pagamentoUnicoAposLaudo = parcelas.length === 1 && Number(parcelas[0]?.percentual) === 100;

  const modoOpcoes = orcamento.modoPrecificacao === 'opcoes' && (orcamento.opcoesValores?.length || 0) > 0;
  const opcoesValoresValidas = useMemo(
    () => (orcamento.opcoesValores || []).filter((op) => op && (op.nome || op.descricao || (op.itens && op.itens.length > 0))),
    [orcamento.opcoesValores]
  );
  const faixaValoresOpcoes = useMemo(() => {
    const valores = opcoesValoresValidas.flatMap((op) => (op.itens || []).map((it) => Number(it.valor) || 0)).filter((v) => v > 0);
    if (valores.length === 0) return null;
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    return { min, max, label: min === max ? fmt(min) : `${fmt(min)} a ${fmt(max)}`, aPartirDe: `A partir de ${fmt(min)}` };
  }, [opcoesValoresValidas]);
  const valorExibicao = modoOpcoes ? (faixaValoresOpcoes?.aPartirDe || valorTotalFormatado) : valorTotalFormatado;
  const rotuloInvestimento = modoOpcoes ? 'Investimento (conforme cenário)' : 'Investimento total';

  // Total de folhas conforme modo
  // Capa de apresentação da empresa (folha 1): ligada por padrão; desligue com capaApresentacao: false.
  const comCapa = orcamento.capaApresentacao !== false;
  const off = comCapa ? 1 : 0;
  const totalFolhas = (modo === 'completa' ? 3 : 2) + off;

  // Geração do QR Code e Copia e Cola do PIX (EMV rigoroso padrão Bacen)
  useEffect(() => {
    const chavePix = orcamento.chavePix || DADOS_VL_PADRAO.pixChave;
    const titular = DADOS_VL_PADRAO.pixTitular;
    const cidade = DADOS_VL_PADRAO.pixCidade;
    const primeiraParcelaValor = parcelas[0]?.valor || (valorTotalNum / 2);

    const pixCode = gerarPixCopiaECola({
      chavePix,
      valor: primeiraParcelaValor,
      titular,
      cidade,
      identificador: codigo.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'PROP2026',
    });

    setPixPayload(pixCode);

    QRCode.toString(pixCode, {
      type: 'svg',
      margin: 4,
      color: {
        dark: '#15264B',
        light: '#FFFFFF'
      }
    })
      .then(svg => setQrCodeSvg(svg))
      .catch(err => console.error('Erro ao gerar QR Code SVG no modal:', err));
  }, [orcamento.chavePix, parcelas, valorTotalNum, codigo]);

  const handleCopiarPix = () => {
    if (!pixPayload) return;
    navigator.clipboard.writeText(pixPayload);
    setCopiadoPix(true);
    setTimeout(() => setCopiadoPix(false), 2500);
  };

  // Data por extenso da capa ("dezembro de 2026"), via Intl.
  const mesAnoCapa = (() => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(emitidaEm);
    const d = m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : new Date();
    return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d);
  })();

  // Engrenagem em traço técnico para a arte da capa (sem foto).
  const engrenagemPath = (cx: number, cy: number, rExt: number, rInt: number, dentes: number) => {
    const pts: string[] = [];
    const passo = (Math.PI * 2) / dentes;
    for (let i = 0; i < dentes; i++) {
      const a0 = i * passo;
      const seq: [number, number][] = [
        [a0, rInt], [a0 + passo * 0.12, rExt], [a0 + passo * 0.42, rExt], [a0 + passo * 0.54, rInt],
      ];
      seq.forEach(([ang, r]) => pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)} ${(cy + r * Math.sin(ang)).toFixed(1)}`));
    }
    return `M${pts.join('L')}Z`;
  };

  const pilaresCapa = [
    { t: 'Inspeções', d: 'NR-12, NR-13, içamento e frota', icone: (
      <g><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.3 7.5 9.5 4.4-1.2 7.5-4.9 7.5-9.5V6Z" /><path d="m8.6 12 2.4 2.4 4.6-4.8" /></g>
    ) },
    { t: 'Laudos com ART', d: 'Assinados e verificáveis por QR code', icone: (
      <g><path d="M6 2.8h8.5L19 7.3v13.9H6Z" /><path d="M14.5 2.8v4.5H19" /><path d="M9 11.5h7M9 14.5h7M9 17.5h4" /></g>
    ) },
    { t: 'Projetos mecânicos', d: 'Dimensionamento, adequações e memoriais', icone: (
      <g><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" /></g>
    ) },
    { t: 'Perícias', d: 'Análise de falha, causa raiz e sinistros', icone: (
      <g><circle cx="10.5" cy="10.5" r="6.2" /><path d="m15 15 5.6 5.6" /><path d="M8 10.5h5M10.5 8v5" /></g>
    ) },
  ];

  // Arte da capa sem foto: desenho técnico conforme o tipo de serviço/ativo.
  const tipoArte = (() => {
    const t = `${servicoTitulo} ${ativo?.tipo || ''} ${ativo?.subcategoria || ''}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (/munck|guindaste|guindauto|ponte rolante|icamento|portico|nr-?11/.test(t)) return 'icamento';
    if (/vaso|caldeira|pressao|nr-?13|compressor/.test(t)) return 'pressao';
    if (/caminhao|pipa|carreta|implemento|tanque/.test(t)) return 'caminhao';
    if (/veicul|sinistro|frota|carro|automovel|monta|colisao/.test(t)) return 'veiculo';
    return 'maquina';
  })();

  const rodaArte = (cx: number, cy: number, r: number) => (
    <g key={`r${cx}`}><circle cx={cx} cy={cy} r={r} /><circle cx={cx} cy={cy} r={r * 0.46} stroke="#38BDF8" /><circle cx={cx} cy={cy} r={2.2} fill="#38BDF8" stroke="none" /></g>
  );

  const caminhaoBase = (
    <g>
      <path d="M34 262V204L52 170H114V262Z" />
      <path d="M58 178L44 204H104V178Z" strokeOpacity=".7" />
      <path d="M114 238H376V252H114M34 252H114" />
      {rodaArte(80, 268, 26)}{rodaArte(262, 268, 26)}{rodaArte(320, 268, 26)}
    </g>
  );

  const desenhoArte = {
    veiculo: (
      <g>
        <path d="M40 262V236Q42 222 60 218L140 208L178 168Q186 162 200 162H282Q296 162 304 172L330 206L352 212Q362 216 362 232V262H334A34 34 0 0 0 266 262H144A34 34 0 0 0 76 262Z" />
        <path d="M170 204L190 174Q194 170 200 170H244V204ZM252 170H286Q292 170 296 176L318 204H252Z" strokeOpacity=".7" />
        <path d="M248 206V256M160 210V256M42 232H58M346 222H360" strokeOpacity=".55" />
        {rodaArte(110, 262, 28)}{rodaArte(300, 262, 28)}
        <g stroke="#38BDF8">
          <circle cx="52" cy="238" r="16" />
          <circle cx="52" cy="238" r="30" strokeDasharray="3 4" strokeOpacity=".8" />
          <path d="M52 198V214M52 262V278M12 238H28M76 238H92" />
        </g>
        <g strokeOpacity=".45" strokeWidth=".8">
          <path d="M40 316H362M40 308V324M362 308V324" />
          <path d="M392 162V290M384 162H400M384 290H400" />
          <path d="M40 162H372" strokeDasharray="2 5" />
        </g>
      </g>
    ),
    caminhao: (
      <g>
        {caminhaoBase}
        <path d="M132 238V184Q132 166 150 166H350Q368 166 368 184V238" />
        <path d="M190 166V238M250 166V238M310 166V238" strokeOpacity=".4" strokeDasharray="4 4" />
        <path d="M236 166V154H264V166" stroke="#38BDF8" />
        <g strokeOpacity=".45" strokeWidth=".8"><path d="M34 318H376M34 310V326M376 310V326" /><path d="M396 166V294M388 166H404M388 294H404" /></g>
      </g>
    ),
    icamento: (
      <g>
        {caminhaoBase}
        <path d="M150 238V226H376V238" strokeOpacity=".7" />
        <path d="M120 238V150H142V238" />
        <path d="M128 148L334 58M138 162L340 74M334 58L340 74" />
        <path d="M146 222L206 124" stroke="#38BDF8" strokeWidth="2" />
        <path d="M337 70V150" strokeOpacity=".7" />
        <path d="M337 150V160A7 7 0 1 1 329 165" stroke="#38BDF8" />
        <path d="M124 252L112 284H144L134 252" strokeOpacity=".7" />
        <path d="M352 156A222 222 0 0 0 296 12" stroke="#38BDF8" strokeOpacity=".7" strokeDasharray="5 5" />
        <g strokeOpacity=".45" strokeWidth=".8"><path d="M131 318H337M131 310V326M337 310V326" /></g>
      </g>
    ),
    pressao: (
      <g>
        <path d="M80 140H290A50 50 0 0 1 290 240H80A50 50 0 0 1 80 140Z" />
        <path d="M80 140V240M290 140V240" strokeOpacity=".4" strokeDasharray="4 4" />
        <path d="M130 140V116H150V140M226 140V122H240V140M124 116H156M220 122H246" />
        <path d="M104 240L92 268H148L136 240M234 240L222 268H278L266 240M60 268H310" />
        <path d="M14 190H352" stroke="#38BDF8" strokeOpacity=".8" strokeDasharray="14 4 2 4" strokeWidth=".9" />
        <circle cx="233" cy="98" r="16" stroke="#38BDF8" />
        <path d="M233 98L242 90" stroke="#38BDF8" strokeWidth="1.8" />
        <g strokeOpacity=".45" strokeWidth=".8"><path d="M30 312H340M30 304V320M340 304V320" /><path d="M368 140V240M360 140H376M360 240H376" /></g>
      </g>
    ),
    maquina: (
      <g>
        <path d={engrenagemPath(150, 200, 80, 68, 18)} />
        <circle cx="150" cy="200" r="24" stroke="#38BDF8" />
        <path d={engrenagemPath(260, 112, 50, 41, 11)} strokeOpacity=".8" />
        <circle cx="260" cy="112" r="14" stroke="#38BDF8" />
        <path d="M150 200L260 112" stroke="#38BDF8" strokeOpacity=".7" strokeDasharray="14 4 2 4" strokeWidth=".9" />
        <path d="M40 200H350M150 90V320M260 30V180" strokeOpacity=".35" strokeDasharray="10 4 2 4" strokeWidth=".8" />
        <circle cx="150" cy="200" r="96" strokeOpacity=".3" strokeDasharray="3 5" />
      </g>
    ),
  }[tipoArte];

  const arteCapa = (
    <svg className="cv-arte" viewBox="0 0 420 380" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
      <rect width="420" height="380" fill="#0F172A" />
      <g stroke="#1E3A5F" strokeWidth=".6">
        {Array.from({ length: 21 }, (_, k) => <path key={`v${k}`} d={`M${k * 20} 0V380`} />)}
        {Array.from({ length: 19 }, (_, k) => <path key={`h${k}`} d={`M0 ${k * 20}H420`} />)}
      </g>
      <g fill="none" stroke="#BAE6FD" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" transform={tipoArte === 'caminhao' || tipoArte === 'icamento' ? 'translate(16 24) scale(.88)' : undefined}>{desenhoArte}</g>
    </svg>
  );

  // Título do serviço: a parte antes de "•" é o título; o resto vira subtítulo.
  const [servicoPrincipal, ...servicoResto] = servicoTitulo.replace(/\b(NR|NBR)-(\d)/g, '$1\u2011$2').split(/\s+[•|–]\s+/);
  const servicoSub = servicoResto.join(' · ');
  const tamServico = servicoPrincipal.length > 90 ? '12pt' : servicoPrincipal.length > 60 ? '14pt' : '17pt';

  const renderCapa = (
    <section className={`sheet capa-vl ${orcamento.imagemCapaUrl ? 'com-foto' : 'sem-foto'}`} id="p0" key="folha-capa">
      <header className="cv-mast">
        <VlLogoVector className="h-9 w-auto" style={{ width: '158px', height: '31px' }} />
        <div className="cv-mast-r">
          <span className="cv-eyebrow">Proposta técnica e comercial</span>
          <span className="cv-mast-n">Nº {codigo} <i>·</i> Rev. {revisao} <i>·</i> {mesAnoCapa}</span>
        </div>
      </header>

      <div className="cv-palco">
        <figure className="cv-foto">
          {orcamento.imagemCapaUrl ? (
            <img src={orcamento.imagemCapaUrl} alt={orcamento.imagemCapaLegenda || 'Equipamento objeto da proposta'} width={600} height={520} />
          ) : (
            arteCapa
          )}
        </figure>

        <div className="cv-painel">
          <span className="cv-eyebrow cv-claro">01 · Objeto da proposta</span>
          <h2 className="cv-servico" style={{ fontSize: tamServico }}>{servicoPrincipal}</h2>
          {servicoSub && <p className="cv-servico-sub">{servicoSub}</p>}
          <i className="cv-barra" aria-hidden="true"></i>
          <span className="cv-eyebrow cv-claro">Entrega do laudo</span>
          <span className="cv-painel-v">{prazoEntrega}</span>
          <span className="cv-painel-s">após a vistoria, com ART</span>
        </div>
      </div>

      <div className="cv-cliente-box">
        <span className="cv-eyebrow">02 · Preparada para</span>
        <h1 className="cv-cliente">{clienteNome}</h1>
        {ativosDescricao && <p className="cv-ativo">{ativosDescricao}</p>}
      </div>

      <blockquote className="cv-citacao">
        <span className="cv-aspas" aria-hidden="true">“</span>
        <p>Inspeções, laudos com ART, projetos e perícias em equipamentos industriais, veículos e sistemas mecânicos, com rigor normativo e entrega ágil.</p>
      </blockquote>

      <div className="cv-pilares">
        {pilaresCapa.map(p => (
          <div className="cv-pilar" key={p.t}>
            <span className="cv-ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p.icone}</svg>
            </span>
            <span className="cv-pt">{p.t}</span>
            <span className="cv-pd">{p.d}</span>
          </div>
        ))}
      </div>

      <footer className="cv-faixa">
        <div className="cv-meta">
          <div><span className="cv-eyebrow cv-claro">Responsável técnico</span><span className="cv-v">{DADOS_VL_PADRAO.responsavelTecnico}</span><span className="cv-s">CREA-PE {DADOS_VL_PADRAO.crea}</span></div>
          <div><span className="cv-eyebrow cv-claro">Emissão</span><span className="cv-v">{emitidaEm}</span></div>
          <div><span className="cv-eyebrow cv-claro">Validade</span><span className="cv-v">{validaAte}</span><span className="cv-s">{validadeDias} dias</span></div>
        </div>
        <div className="cv-rodape">
          <span className="cv-site">www.vlengenhariamecanica.com.br</span>
          <span>{DADOS_VL_PADRAO.telefone} · {DADOS_VL_PADRAO.sede}</span>
        </div>
      </footer>
    </section>
  );

  // ---------- Folhas internas (redesenho editorial, mesma linguagem da capa) ----------
  const fmtBRL = (v: number) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const resumoPagamento = pagamentoUnicoAposLaudo
    ? '100% após o laudo'
    : parcelas.map(p => `${p.percentual}%`).join(' + ');
  const cnpjClienteValido = cnpjCliente && cnpjCliente !== 'A preencher' ? cnpjCliente : '';
  const incluso = (orcamento.incluso && orcamento.incluso.length > 0) ? orcamento.incluso : [
    'Vistoria técnica no local, com registro fotográfico',
    'Laudo técnico em PDF com assinatura digital',
    'ART registrada no CREA-PE, taxa inclusa',
    'Deslocamento na Região Metropolitana do Recife',
    orcamento.incluiNotaFiscal !== false ? 'Nota fiscal de serviço (NFS-e)' : 'Recibo de prestação de serviço',
  ];
  const foraEscopo = (orcamento.foraDoEscopo && orcamento.foraDoEscopo.length > 0) ? orcamento.foraDoEscopo : [
    'Reparos, troca de peças e intervenções corretivas',
    'Paradas, bloqueios e estruturas de acesso (andaimes, escadas)',
    'Nova vistoria após correções, sob nova proposta',
  ];
  const folhaTotal = (n: number) => `${String(n).padStart(2, '0')} / ${String(totalFolhas).padStart(2, '0')}`;

  const cabecalho = (secao: string, titulo: string) => (
    <header className="pv-hd">
      <VlLogoVector className="h-7 w-auto" style={{ width: '128px', height: '25px' }} />
      <div className="pv-hd-r">
        <span className="pv-eyebrow">{secao}</span>
        <span className="pv-hd-t">{titulo}</span>
      </div>
    </header>
  );

  const rodape = (n: number) => (
    <footer className="pv-ft">
      <span>{clienteNome} <i>·</i> Proposta {codigo} <i>·</i> Rev. {revisao}</span>
      <span>www.vlengenhariamecanica.com.br <i>·</i> {DADOS_VL_PADRAO.telefone} <b>{folhaTotal(n)}</b></span>
    </footer>
  );

  const iconeOk = <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4l2.7 2.7L10.2 3.3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const iconeNao = <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;

  // Folha "A proposta": objeto, partes, investimento, pagamento e escopo (uma folha só).
  const renderFolhaProposta = (
    <section className="sheet pv" id="p1" key="folha-proposta">
      {cabecalho('01 · A proposta', 'Objeto, investimento e escopo')}
      <div className="pv-corpo">
        <span className="pv-eyebrow">Objeto</span>
        <h2 className="pv-h2">{servicoPrincipal}</h2>
        {servicoSub && <p className="pv-sub">{servicoSub}</p>}
        <p className="pv-lead">{descricaoEscopo}</p>

        <div className="pv-2col">
          <div>
            <h3 className="pv-h3">Contratante</h3>
            <dl className="pv-dl">
              <dt>Razão social</dt><dd>{clienteNome}</dd>
              {cnpjClienteValido && (<><dt>CNPJ / CPF</dt><dd>{cnpjClienteValido}</dd></>)}
              <dt>Representante</dt><dd>{representanteNome}</dd>
              <dt>Contato</dt><dd>{emailCliente}<br />{telefoneCliente}</dd>
              <dt>Local do serviço</dt><dd>{localidadeServico}</dd>
            </dl>
          </div>
          <div>
            <h3 className="pv-h3">Serviço e referências</h3>
            <dl className="pv-dl">
              <dt>Ativo</dt><dd>{ativosDescricao || 'Identificado na vistoria (placa, chassi ou nº de série)'}</dd>
              <dt>Normas</dt><dd>{normasTecnicas}</dd>
              <dt>ART</dt><dd>Lei 5.194/1966 e Resolução Confea 1.025/2009</dd>
              <dt>Responsável</dt><dd>{DADOS_VL_PADRAO.responsavelTecnico}<br />CREA-PE {DADOS_VL_PADRAO.crea}</dd>
            </dl>
          </div>
        </div>

        {modoOpcoes ? (
          <div className="pv-opcoes">
            {opcoesValoresValidas.map((op, opIdx) => {
              const itens = (op.itens && op.itens.length > 0) ? op.itens : [{ id: `op-${opIdx}-1`, descricao: 'Valor da opção', valor: 0 }];
              return (
                <div className="pv-opcao" key={op.id || opIdx}>
                  <div className="pv-opcao-hd"><b>{String(opIdx + 1).padStart(2, '0')}</b><div><h4>{op.nome || `Opção ${opIdx + 1}`}</h4>{op.descricao && <p>{op.descricao}</p>}</div></div>
                  <table className="pv-tab"><tbody>
                    {itens.map((it, idx) => (<tr key={it.id || idx}><td>{it.descricao || 'Item'}</td><td className="r">{fmtBRL(Number(it.valor))}</td></tr>))}
                  </tbody></table>
                </div>
              );
            })}
          </div>
        ) : (
          <table className="pv-tab">
            <thead><tr><th>Descrição</th><th className="r">Qtd.</th><th className="r">Unitário</th><th className="r">Subtotal</th></tr></thead>
            <tbody>
              {itensCalculo.map((it) => {
                const qtd = Number(it.quantidade) || 1;
                const subtotal = Number(it.valorTotal) || (qtd * (Number(it.valorUnitario) || 0));
                const unit = Number(it.valorUnitario) > 0 ? Number(it.valorUnitario) : subtotal / qtd;
                return (
                  <tr key={it.id}>
                    <td>{it.descricao}</td>
                    <td className="r">{qtd}</td>
                    <td className="r">{it.exibirComoGlobal ? 'Global' : fmtBRL(unit)}</td>
                    <td className="r"><b>{fmtBRL(subtotal)}</b></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="pv-total">
          <div><span className="pv-eyebrow pv-claro">{modoOpcoes ? 'Faixa de investimento' : 'Investimento total'}</span><span className="pv-total-s">{orcamento.incluiNotaFiscal !== false ? TEXTO_NFS_E_COM : TEXTO_NFS_E_SEM}</span></div>
          <div className="pv-total-meta">
            <div><span className="pv-k">Prazo do laudo</span><b>{prazoEntrega}</b></div>
            <div><span className="pv-k">Válida até</span><b>{validaAte}</b></div>
          </div>
          <span className="pv-total-v">{modoOpcoes ? (faixaValoresOpcoes?.label || valorTotalFormatado) : valorTotalFormatado}</span>
        </div>

        <div className="pv-2col pv-pag">
          <div>
            <h3 className="pv-h3">Condições de pagamento</h3>
            <table className="pv-tab pv-tab-s">
              <tbody>
                {parcelas.map((p, idx) => (
                  <tr key={idx}>
                    <td><b>{pagamentoUnicoAposLaudo ? 'Parcela única' : `${p.parcela} parcela`}</b><span className="pv-td-s">{p.quando}</span></td>
                    <td className="r">{p.percentual}%</td>
                    <td className="r"><b>{fmtBRL(p.valor)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pv-pix">
            <div className="pv-qr" dangerouslySetInnerHTML={{ __html: qrCodeSvg || '<svg></svg>' }} />
            <div className="pv-pix-d">
              <h3 className="pv-h3">PIX</h3>
              <span className="pv-k">Chave (CPF)</span><b>{orcamento.chavePix || DADOS_VL_PADRAO.pixChave}</b>
              <span className="pv-k">Titular</span><b>{DADOS_VL_PADRAO.pixTitular}</b>
              <span className="pv-k">{pagamentoUnicoAposLaudo ? 'Valor integral' : `1ª parcela (${parcelas[0]?.percentual ?? 50}%)`}</span><b>{fmtBRL(parcelas[0]?.valor || valorTotalNum / 2)}</b>
            </div>
          </div>
        </div>
        <div className="pv-copia">
          <span className="pv-k">PIX copia e cola</span>
          <code>{pixPayload || '00020126...'}</code>
          <button type="button" data-html2canvas-ignore="true" onClick={handleCopiarPix} className="pv-btn">{copiadoPix ? 'Copiado' : 'Copiar'}</button>
        </div>

        <div className="pv-2col pv-escopo">
          <div>
            <h3 className="pv-h3">Está incluído</h3>
            <ul className="pv-lista ok">{incluso.map((t, i) => <li key={i}>{iconeOk}<span>{t}</span></li>)}</ul>
          </div>
          <div>
            <h3 className="pv-h3">Fora do escopo</h3>
            <ul className="pv-lista no">{foraEscopo.map((t, i) => <li key={i}>{iconeNao}<span>{t}</span></li>)}</ul>
          </div>
        </div>

      </div>
      {rodape(1 + off)}
    </section>
  );

  // Folha "Como faremos": metodologia, condições de acesso e cronograma.
  const renderFolhaExecucao = (
    <section className="sheet pv" id="p2" key="folha-execucao">
      {cabecalho('02 · Execução e aceite', 'Como o trabalho será feito')}
      <div className="pv-corpo">
        <span className="pv-eyebrow">Metodologia</span>
        <h2 className="pv-h2">{tituloMetodologia}</h2>

        <ol className="pv-fases">
          {fasesMetodologia.map((fase, idx) => {
            const desc = (fase.descricao || '').replace(/\{normasTecnicas\}/g, normasTecnicas);
            return (
              <li key={fase.id || `fase-${idx}`}>
                <span className="pv-fase-n">{String(idx + 1).padStart(2, '0')}</span>
                <div>
                  <div className="pv-fase-hd">
                    <h4>{fase.titulo}</h4>
                    {fase.subtituloBadge && <span className="pv-tag">{fase.subtituloBadge}</span>}
                  </div>
                  <p>{desc}</p>
                  {fase.entregavel && <p className="pv-entrega">{iconeOk}<span><b>Entregável:</b> {fase.entregavel}</span></p>}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="pv-cronograma">
          <h3 className="pv-h3">Cronograma</h3>
          <ol>
            <li><b>D+0</b><span>{pagamentoUnicoAposLaudo ? 'Aceite da proposta' : 'Aceite e PIX'}</span></li>
            <li><b>D+1</b><span>Alinhamento e agenda</span></li>
            <li><b>D+2 a D+4</b><span>Vistoria em campo</span></li>
            <li><b>{prazoEntrega}</b><span>Laudo em PDF e ART</span></li>
          </ol>
        </div>

        <div className="pv-vistoria">
          <h3 className="pv-h3">Para a vistoria</h3>
          <p className="pv-vist-s">1 engenheiro mecânico com ART, pela manhã ou à tarde, em data combinada{localidadeServico ? ` · ${localidadeServico}` : ''}.</p>
          <ul className="pv-lista ok pv-lista-2">
            <li>{iconeOk}<span>Equipamento liberado e acessível no horário agendado.</span></li>
            <li>{iconeOk}<span>Um responsável ou operador acompanhando a vistoria.</span></li>
            <li>{iconeOk}<span>Manuais, documentos e laudos anteriores, se houver.</span></li>
            <li>{iconeOk}<span>EPIs e permissões de trabalho exigidos no local.</span></li>
          </ul>
        </div>

        <div className="pv-aprovar">
          <span className="pv-eyebrow">Como aprovar</span>
          <ol>
            <li><b>1</b><span><strong>Aceite.</strong> Responda “de acordo” por WhatsApp ou e-mail, ou assine abaixo, até {validaAte}.</span></li>
            <li><b>2</b><span><strong>{pagamentoUnicoAposLaudo ? 'Agendamento.' : 'Pagamento.'}</strong> {pagamentoUnicoAposLaudo ? 'Combinamos data e horário da vistoria.' : `${parcelas[0]?.percentual ?? 50}% via PIX, pelo QR code da folha anterior.`}</span></li>
            <li><b>3</b><span><strong>Vistoria.</strong> Mobilização em até 48 h úteis; laudo com ART em {prazoEntrega}.</span></li>
          </ol>
        </div>
        <div className="pv-aceite">
          <div className="pv-assin">
            <div><i></i><b>{DADOS_VL_PADRAO.razaoSocial}</b><span>{DADOS_VL_PADRAO.responsavelTecnico} · CREA-PE {DADOS_VL_PADRAO.crea}</span><span>Data: {emitidaEm}</span></div>
            <div><i></i><b>{clienteNome}</b><span>{representanteNome} · de acordo</span><span>Data: ____ / ____ / ______</span></div>
          </div>
        </div>
      </div>
      {rodape(2 + off)}
    </section>
  );

  const servicosVL = [
    { t: 'NR-12 · Máquinas', d: 'Apreciação de risco, HRN e laudos de prensas, tornos e esteiras.' },
    { t: 'NR-11 · Içamento', d: 'Pontes rolantes, guindastes, pórticos e acessórios de carga.' },
    { t: 'NR-13 · Pressão', d: 'Vasos, caldeiras e compressores, com prontuário e espessura por ultrassom.' },
    { t: 'Frota e veículos', d: 'Tanques, caminhões-pipa e implementos, com laudos para órgãos fiscalizadores.' },
    { t: 'Perícias', d: 'Análise de falha, causa raiz, nexo causal e assistência técnica judicial.' },
    { t: 'NR-35 · Ancoragem', d: 'Linhas de vida e pontos de ancoragem, com cálculo e ensaio.' },
  ];

  // Folha "Sobre a VL" (modo completo).
  const renderFolhaSobre = (
    <section className="sheet pv" id="p3" key="folha-sobre">
      {cabecalho('03 · Sobre a VL', 'Quem assina o seu laudo')}
      <div className="pv-corpo">
        <div className="pv-bio">
          <img src="/vitor-leonardo.png" alt={DADOS_VL_PADRAO.responsavelTecnico} width={240} height={300} />
          <div>
            <span className="pv-eyebrow">Responsável técnico</span>
            <h2 className="pv-h2">{DADOS_VL_PADRAO.responsavelTecnico}</h2>
            <p className="pv-bio-r">Engenheiro mecânico · CREA-PE {DADOS_VL_PADRAO.crea}</p>
            <p className="pv-lead">Engenharia diagnóstica, laudos com ART, adequação às normas regulamentadoras (NR-11, NR-12, NR-13) e perícias em equipamentos industriais e veículos, com atuação em Pernambuco e no Nordeste.</p>
          </div>
        </div>

        <blockquote className="pv-citacao">
          <span aria-hidden="true">“</span>
          <p>Um ambiente operacional mais seguro e juridicamente protegido, com rigor técnico, agilidade e ética.</p>
        </blockquote>

        <h3 className="pv-h3">Princípios</h3>
        <div className="pv-principios">
          <div><b>01</b><h4>Prazo cumprido</h4><p>O prazo assumido na proposta é o prazo de entrega.</p></div>
          <div><b>02</b><h4>Imparcialidade</h4><p>Pareceres baseados no que foi medido e nas normas.</p></div>
          <div><b>03</b><h4>Clareza</h4><p>Laudos objetivos, com plano de ação que a equipe entende.</p></div>
          <div><b>04</b><h4>Parceria</h4><p>Apoio técnico também depois da entrega.</p></div>
        </div>

        <h3 className="pv-h3">Serviços</h3>
        <div className="pv-servicos">
          {servicosVL.map(s => (<div key={s.t}><h4>{s.t}</h4><p>{s.d}</p></div>))}
        </div>

        <div className="pv-contatos">
          <div><span className="pv-k">WhatsApp</span><b>{DADOS_VL_PADRAO.telefone}</b></div>
          <div><span className="pv-k">E-mail</span><b>{DADOS_VL_PADRAO.email}</b></div>
          <div><span className="pv-k">Site</span><b>www.vlengenhariamecanica.com.br</b></div>
          <div><span className="pv-k">Sede</span><b>{DADOS_VL_PADRAO.sede}</b></div>
        </div>
      </div>
      {rodape(3 + off)}
    </section>
  );

  const sheetStyles = (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap');

      .proposta-print-page {
        --ink: #0B1E3D;
        --blue: #1565D8;
        --amber: #D4AF37;
        --text: #1F2937;
        --muted: #4B5563;
        --rule: #D1D5DB;
        --tint: #F3F4F6;
        --tint2: #F8FAFC;
        --sans: 'Barlow Semi Condensed', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        --serif: 'Source Serif 4', Georgia, Cambria, 'Times New Roman', serif;
        --w1: .3pt;
        --w2: .7pt;
        --w3: 1.4pt;
        color: var(--text);
        font-family: var(--serif);
        line-height: 1.45;
        background: transparent;
      }

      .proposta-print-page .proposta-container {
        padding: 16px 0 32px 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
      }

      .proposta-print-page .sheet {
        width: 210mm;
        min-height: 297mm;
        max-height: 297mm;
        height: 297mm;
        background: #fff;
        box-sizing: border-box;
        position: relative;
        color: var(--text);
        font-family: var(--serif);
        font-size: 9.2pt;
        line-height: 1.45;
        page-break-after: always;
        break-after: page;
        box-shadow: 0 4px 24px rgba(0,0,0,0.18);
        border: 1px solid #CBD5E1;
      }

      .proposta-print-page .sheet.cover {
        padding: 8.5mm 14mm 6mm;
        display: flex;
        flex-direction: column;
      }

      .proposta-print-page .sheet:not(.cover) {
        padding: 0 14mm 6mm;
        display: flex;
        flex-direction: column;
      }

      .proposta-print-page .sheet:not(.cover) .body {
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding-top: 2.5mm;
      }
      /* Mantém a tabela de fases logo abaixo do título da metodologia */
      .proposta-print-page .sheet:not(.cover) .body.metodologia {
        justify-content: flex-start;
      }

      .proposta-print-page .rh {
        height: 12.5mm;
        border-bottom: var(--w2) solid var(--ink);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-top: 1.5mm;
        margin-bottom: 2mm;
        overflow: visible;
      }
      .proposta-print-page .rh .where {
        font: 500 8pt var(--sans);
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: .06em;
      }
      .proposta-print-page .rh .where b { color: var(--ink); font-weight: 700; margin-right: 4mm; }

      .proposta-print-page .lg {
        display: grid;
        grid-template-columns: 2fr 1fr .6fr 1fr 1fr .8fr;
        gap: 0 3mm;
        border-top: var(--w1) solid var(--rule);
        padding: 1.4mm 0 1.2mm;
        font: 500 7pt/1.2 var(--sans);
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: .05em;
        margin-top: auto;
      }
      .proposta-print-page .lg .k { color: #9CA3AF; display: block; font-size: 6.2pt; }
      .proposta-print-page .lg .v { color: var(--ink); font-weight: 600; display: block; }

      .proposta-print-page .ft {
        border-top: var(--w2) solid var(--ink);
        padding-top: 1.4mm;
        display: flex;
        justify-content: space-between;
        font: 500 7.5pt/1.2 var(--sans);
        color: var(--muted);
      }
      .proposta-print-page .ft span { display: inline-flex; gap: 4mm; }
      .proposta-print-page .ft a { color: var(--blue); text-decoration: none; }

      .proposta-print-page .cover .ch {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        border-bottom: var(--w3) solid var(--ink);
        padding-bottom: 2.6mm;
        overflow: visible;
      }
      .proposta-print-page .cover .ch .meta {
        text-align: right;
        font: 500 8pt/1.3 var(--sans);
        color: var(--muted);
      }
      .proposta-print-page .cover .ch .meta b { color: var(--ink); font-weight: 700; }

      .proposta-print-page .cover .top { padding: 4mm 0 2.8mm; border-bottom: var(--w1) solid var(--rule); }
      .proposta-print-page .cover h1 {
        font: 700 20pt/1.1 var(--sans);
        color: var(--ink);
        letter-spacing: -.01em;
        margin: 0;
      }
      .proposta-print-page .cover .sub {
        font: 600 10.2pt/1.3 var(--sans);
        color: var(--blue);
        margin-top: 1mm;
        text-transform: uppercase;
        letter-spacing: .04em;
      }
      .proposta-print-page .cover .lead {
        font: 400 9pt/1.42 var(--serif);
        color: var(--muted);
        margin-top: 1.8mm;
      }

      .proposta-print-page .cover .mid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6mm;
        padding: 3mm 0 3mm;
        border-bottom: var(--w1) solid var(--rule);
      }
      .proposta-print-page .cover h3, .proposta-print-page .blk h3 {
        font: 700 8pt/1 var(--sans);
        color: var(--ink);
        text-transform: uppercase;
        letter-spacing: .08em;
        margin-bottom: 2mm;
      }

      .proposta-print-page .cover .idx { list-style: none; padding: 0; margin: 0; }
      .proposta-print-page .cover .idx li {
        display: grid;
        grid-template-columns: 14mm 1fr auto;
        gap: 2mm;
        padding: 1.4mm 0;
        border-top: var(--w1) solid var(--rule);
        align-items: baseline;
        font-family: var(--sans);
      }
      .proposta-print-page .cover .idx li:first-child { border-top: none; }
      .proposta-print-page .cover .idx .e { font: 700 8pt var(--sans); color: var(--ink); text-transform: uppercase; }
      .proposta-print-page .cover .idx .t { font: 600 8.8pt var(--sans); color: var(--ink); display: block; }
      .proposta-print-page .cover .idx .d { font: 400 7.4pt/1.25 var(--serif); color: var(--muted); display: block; }
      .proposta-print-page .cover .idx .p { font: 700 8pt var(--sans); color: var(--blue); }
      .proposta-print-page .cover .idx a { text-decoration: none; color: inherit; }

      .proposta-print-page .cover .approve ol { list-style: none; padding: 0; margin: 0; }
      .proposta-print-page .cover .approve li {
        display: grid;
        grid-template-columns: 6mm 1fr;
        gap: 2.5mm;
        padding: 1.5mm 0;
        align-items: flex-start;
        border-top: var(--w1) solid var(--rule);
      }
      .proposta-print-page .cover .approve li:first-child { border-top: none; }
      .proposta-print-page .cover .approve .n {
        width: 5.5mm;
        height: 5.5mm;
        background: var(--ink);
        color: #fff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font: 700 7.5pt var(--sans);
      }
      .proposta-print-page .cover .approve p { font-size: 8.4pt; line-height: 1.35; margin: 0; }
      .proposta-print-page .cover .approve b { font-family: var(--sans); font-weight: 700; color: var(--ink); }

      .proposta-print-page .cover .tb {
        display: grid;
        grid-template-columns: repeat(12, 1fr);
        gap: 0;
        border-top: var(--w2) solid var(--ink);
        border-left: var(--w1) solid var(--rule);
        margin: 3mm 0;
        background: #fff;
      }
      .proposta-print-page .cover .tb > div {
        border-right: var(--w1) solid var(--rule);
        border-bottom: var(--w1) solid var(--rule);
        padding: 2mm 2.5mm;
        box-sizing: border-box;
      }
      .proposta-print-page .cover .tb .c8 { grid-column: span 8; }
      .proposta-print-page .cover .tb .c6 { grid-column: span 6; }
      .proposta-print-page .cover .tb .c5 { grid-column: span 5; }
      .proposta-print-page .cover .tb .c4 { grid-column: span 4; }
      .proposta-print-page .cover .tb .c3 { grid-column: span 3; }
      .proposta-print-page .cover .tb .c2 { grid-column: span 2; }

      .proposta-print-page .cover .tb .k {
        font: 600 6.8pt/1 var(--sans);
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: .08em;
        display: block;
        margin-bottom: .8mm;
      }
      .proposta-print-page .cover .tb .v {
        font: 600 9.8pt/1.2 var(--sans);
        color: var(--ink);
        display: block;
      }
      .proposta-print-page .cover .tb .v.sm2 { font-size: 8.5pt; font-weight: 500; }
      .proposta-print-page .cover .tb .big {
        font: 700 13pt/1.05 var(--sans);
        color: var(--ink);
        display: block;
      }
      .proposta-print-page .cover .tb .cap {
        font: 400 7pt/1.2 var(--serif);
        color: var(--muted);
        display: block;
        margin-top: .6mm;
      }
      .proposta-print-page .cover .tb .price { background: var(--tint2); }
      .proposta-print-page .cover .tb .price .n {
        font: 700 19pt/1 var(--sans);
        color: var(--blue);
        display: block;
        letter-spacing: -.02em;
      }
      .proposta-print-page .cover .tb .price .dim {
        display: flex;
        align-items: center;
        gap: 1.5mm;
        margin: .6mm 0 .2mm;
      }
      .proposta-print-page .cover .tb .price .dim svg { width: 5px; height: 5px; fill: var(--amber); }
      .proposta-print-page .cover .tb .price .dim i { flex: 1; height: var(--w1); background: var(--amber); }

      .proposta-print-page h2 {
        font: 700 14.5pt/1.1 var(--sans);
        color: var(--ink);
        letter-spacing: -.01em;
        margin: 0 0 2mm 0;
        padding-bottom: 1.2mm;
        border-bottom: var(--w2) solid var(--ink);
        display: flex;
        justify-content: space-between;
        align-items: baseline;
      }
      .proposta-print-page .blk {
        border: var(--w1) solid var(--rule);
        background: #fff;
        padding: 2.4mm 3mm;
        margin-bottom: 2mm;
      }
      .proposta-print-page .blk.tight { padding: 2mm 2.8mm; margin-bottom: 2mm; }
      .proposta-print-page .cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }

      .proposta-print-page table.kv { width: 100%; border-collapse: collapse; font-family: var(--sans); font-size: 8.3pt; }
      .proposta-print-page table.kv th {
        text-align: left;
        width: 32mm;
        color: var(--muted);
        font-weight: 500;
        padding: .8mm 0;
        border-bottom: var(--w1) solid var(--tint);
        vertical-align: top;
      }
      .proposta-print-page table.kv td {
        padding: .8mm 0;
        color: var(--ink);
        font-weight: 600;
        border-bottom: var(--w1) solid var(--tint);
      }
      .proposta-print-page table.kv td.t { font-family: var(--serif); font-weight: 400; font-size: 8.5pt; color: var(--text); line-height: 1.35; }
      .proposta-print-page table.kv.wide th { width: 36mm; }
      .proposta-print-page table.kv a { color: var(--blue); text-decoration: none; }

      .proposta-print-page .obj {
        margin-top: 1.4mm;
        padding: 1.2mm 2mm;
        background: var(--tint);
        font: 500 8pt/1.3 var(--sans);
        color: var(--ink);
      }
      .proposta-print-page .obj span { color: var(--muted); }

      .proposta-print-page .chk { list-style: none; padding: 0; margin: 0; font-size: 8.4pt; }
      .proposta-print-page .chk li {
        display: grid;
        grid-template-columns: 4mm 1fr;
        gap: 1.8mm;
        padding: .9mm 0;
        border-bottom: var(--w1) solid var(--tint);
        align-items: baseline;
      }
      .proposta-print-page .chk li:last-child { border-bottom: none; }
      .proposta-print-page .chk.ok svg { color: var(--blue); width: 3.2mm; height: 3.2mm; }
      .proposta-print-page .chk.no svg { color: #9CA3AF; width: 3.2mm; height: 3.2mm; }

      .proposta-print-page .band {
        background: var(--ink);
        color: #fff;
        padding: 1.8mm 3mm;
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        font-family: var(--sans);
      }
      .proposta-print-page .band b { font-weight: 700; font-size: 9.6pt; }
      .proposta-print-page .band span { font-weight: 400; font-size: 8pt; color: #BFCBE8; margin-left: 2mm; }
      .proposta-print-page .band em { font-style: normal; font-weight: 600; font-size: 7.6pt; color: var(--amber); text-transform: uppercase; letter-spacing: .06em; }

      .proposta-print-page .ph {
        display: grid;
        grid-template-columns: 11mm 1fr;
        gap: 2.6mm;
        border: var(--w1) solid var(--rule);
        border-top: none;
        padding: 1.8mm 2.6mm;
        background: #fff;
      }
      .proposta-print-page .ph:nth-child(even) { background: var(--tint2); }
      .proposta-print-page .ph .no {
        font: 700 15pt/1 var(--sans);
        color: var(--blue);
        border-right: var(--w1) solid var(--rule);
        padding-right: 2mm;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      .proposta-print-page .ph .no small { font: 500 6pt/1 var(--sans); color: var(--muted); text-transform: uppercase; }
      .proposta-print-page .ph .hd { display: flex; justify-content: space-between; align-items: baseline; }
      .proposta-print-page .ph h4 { font: 600 9.4pt/1.2 var(--sans); color: var(--ink); margin: 0; }
      .proposta-print-page .ph .tag { font: 500 7pt var(--sans); color: var(--muted); text-transform: uppercase; }
      .proposta-print-page .ph p { font-size: 8.4pt; line-height: 1.35; margin: .8mm 0; color: var(--text); }
      .proposta-print-page .ph .dl { display: flex; align-items: center; gap: 1.5mm; font-size: 7.9pt; color: var(--muted); }
      .proposta-print-page .ph .dl svg { width: 3.2mm; height: 3.2mm; color: var(--blue); shrink: 0; }
      .proposta-print-page .ph .dl b { font-family: var(--sans); color: var(--ink); }

      .proposta-print-page .facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5mm; margin: 1mm 0 2mm; }
      .proposta-print-page .facts div { background: var(--tint2); border: var(--w1) solid var(--rule); padding: 1.6mm 2.2mm; }
      .proposta-print-page .facts .k { font: 600 6.5pt var(--sans); color: var(--muted); text-transform: uppercase; display: block; margin-bottom: .4mm; }
      .proposta-print-page .facts b { font: 600 9pt/1.2 var(--sans); color: var(--ink); display: block; }
      .proposta-print-page ul.sq { list-style: square; padding-left: 4.5mm; margin: 1mm 0; font-size: 8.3pt; line-height: 1.4; color: var(--text); }

      .proposta-print-page table.memo { width: 100%; border-collapse: collapse; font-family: var(--sans); font-size: 8.5pt; }
      .proposta-print-page table.memo th {
        background: var(--tint);
        color: var(--ink);
        font-weight: 700;
        text-transform: uppercase;
        font-size: 7.2pt;
        letter-spacing: .06em;
        padding: 1.4mm 2mm;
        border-bottom: var(--w2) solid var(--ink);
      }
      .proposta-print-page table.memo td {
        padding: 1.6mm 2mm;
        border-bottom: var(--w1) solid var(--rule);
        vertical-align: middle;
      }
      .proposta-print-page table.memo td.r, .proposta-print-page table.memo th.r { text-align: right; }
      .proposta-print-page table.memo tfoot td {
        background: var(--tint2);
        border-top: var(--w2) solid var(--ink);
        border-bottom: none;
        padding: 2mm;
      }
      .proposta-print-page table.memo .tot { font-size: 13pt; font-weight: 700; color: var(--blue); }
      .proposta-print-page table.memo .lab { font-weight: 700; color: var(--ink); text-transform: uppercase; font-size: 8.5pt; }
      .proposta-print-page table.memo .lab span { display: block; font-weight: 400; font-size: 7pt; color: var(--muted); text-transform: none; margin-top: .4mm; }

      .proposta-print-page .cond { display: grid; grid-template-columns: 1fr 1.6fr 1fr; gap: 3mm; padding-bottom: 1.6mm; }
      .proposta-print-page .cond .k { font: 600 6.8pt/1 var(--sans); color: var(--muted); text-transform: uppercase; display: block; }
      .proposta-print-page .cond b { font: 600 9.4pt/1.2 var(--sans); color: var(--ink); display: block; margin: .6mm 0; }
      .proposta-print-page .cond p { font-size: 7.8pt; line-height: 1.3; color: var(--muted); margin: 0; }

      .proposta-print-page table.inst { width: 100%; border-collapse: collapse; font-family: var(--sans); font-size: 8.3pt; margin-top: 1.4mm; }
      .proposta-print-page table.inst th {
        background: var(--tint);
        color: var(--ink);
        font-weight: 600;
        font-size: 6.8pt;
        text-transform: uppercase;
        padding: 1mm 1.8mm;
        text-align: left;
      }
      .proposta-print-page table.inst td { padding: 1.2mm 1.8mm; border-bottom: var(--w1) solid var(--tint); }
      .proposta-print-page table.inst td.r, .proposta-print-page table.inst th.r { text-align: right; font-weight: 700; }
      .proposta-print-page table.inst td.t { font-family: var(--serif); }

      .proposta-print-page .tl { position: relative; padding: 1.8mm 0; }
      .proposta-print-page .tl .rail { position: absolute; left: 0; right: 0; top: 3.4mm; height: var(--w2); background: var(--ink); z-index: 1; }
      .proposta-print-page .tl ol {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 2mm;
        position: relative;
        z-index: 2;
      }
      .proposta-print-page .tl li { font-family: var(--sans); }
      .proposta-print-page .tl li i {
        width: 3.4mm;
        height: 3.4mm;
        background: #fff;
        border: var(--w2) solid var(--blue);
        border-radius: 50%;
        display: block;
        margin-bottom: 1.4mm;
      }
      .proposta-print-page .tl li b { font: 700 8.5pt/1 var(--sans); color: var(--ink); display: block; }
      .proposta-print-page .tl li span { font: 400 7pt/1.2 var(--serif); color: var(--muted); display: block; margin-top: .4mm; }

      .proposta-print-page .pix {
        display: grid;
        grid-template-columns: 28mm 1fr;
        gap: 3.5mm;
        background: var(--tint2);
        border: var(--w1) solid #86EFAC;
        padding: 2.2mm 2.8mm;
        align-items: center;
      }
      .proposta-print-page .pix .qr { width: 28mm; height: 28mm; background: #fff; padding: 1mm; border: var(--w1) solid #CBD5E1; }
      .proposta-print-page .pix .qr svg { width: 100%; height: 100%; display: block; }
      .proposta-print-page .pix .row { font: 500 8.2pt/1.3 var(--sans); margin-top: .6mm; color: var(--text); }
      .proposta-print-page .pix .row span { color: var(--muted); margin-right: 2mm; }
      .proposta-print-page .pix .how { font-size: 7.5pt; color: var(--muted); margin: 1mm 0 0; line-height: 1.25; }
      .proposta-print-page .pix .code {
        background: #fff;
        border: var(--w1) solid var(--rule);
        padding: .8mm 1.5mm;
        font: 500 6.8pt/1.2 monospace;
        color: var(--muted);
      }

      .proposta-print-page .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; margin-top: 1mm; }
      .proposta-print-page .sign .line { height: 9mm; border-bottom: var(--w2) solid var(--ink); }
      .proposta-print-page .sign b { font: 700 9pt/1.1 var(--sans); color: var(--ink); display: block; margin-top: 1mm; }
      .proposta-print-page .sign .n { font: 600 8.2pt/1.2 var(--sans); color: var(--blue); display: block; }
      .proposta-print-page .sign .m { font: 400 7.4pt/1.2 var(--serif); color: var(--muted); display: block; }
      .proposta-print-page .sign .dt { font: 500 7.5pt var(--sans); color: var(--muted); margin-top: 1mm; }

      .proposta-print-page .bio { display: grid; grid-template-columns: 28mm 1fr; gap: 4mm; align-items: start; margin-bottom: 2mm; }
      .proposta-print-page .bio img { width: 28mm; height: 35mm; object-fit: cover; border: var(--w1) solid var(--rule); }
      .proposta-print-page .bio .role { font: 600 8.8pt/1.2 var(--sans); color: var(--blue); margin-top: .4mm; }
      .proposta-print-page .bio p { font-size: 8.2pt; line-height: 1.35; color: var(--text); margin: 1mm 0 1.5mm; }
      .proposta-print-page .bio .chk { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm; }

      .proposta-print-page .quote {
        border-left: var(--w3) solid var(--amber);
        padding: .8mm 0 .8mm 3mm;
        font: italic 400 9.2pt/1.4 var(--serif);
        color: var(--ink);
        background: var(--tint2);
        margin-bottom: 2mm;
      }
      .proposta-print-page .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 4mm; }
      .proposta-print-page .it { padding: 1mm 0; border-bottom: var(--w1) solid var(--tint); }
      .proposta-print-page .it h4 { margin: 0 0 .4mm; font-size: 8.8pt; }
      .proposta-print-page .it p { margin: 0; font-size: 8pt; line-height: 1.3; color: var(--muted); }

      .proposta-print-page .pb { padding: 1mm 0; border-bottom: var(--w1) solid var(--tint); }
      .proposta-print-page .pb h4 { margin: 0 0 .4mm; font-size: 8.8pt; }
      .proposta-print-page .pb p { margin: 0; font-size: 8pt; line-height: 1.3; color: var(--muted); }

      .proposta-print-page .sv3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5mm; margin-top: 1mm; }
      .proposta-print-page .sv { border: var(--w1) solid var(--rule); padding: 1.6mm 2mm; background: #fff; }
      .proposta-print-page .sv .cd { font: 700 12pt/1 var(--sans); color: var(--blue); }
      .proposta-print-page .sv h4 { font-size: 8.6pt; margin: .6mm 0 .2mm; }
      .proposta-print-page .sv .tg { font: 600 6.8pt var(--sans); color: var(--amber); text-transform: uppercase; margin-bottom: .6mm; }
      .proposta-print-page .sv p { margin: 0; font-size: 7.6pt; line-height: 1.3; color: var(--muted); }

      .proposta-print-page .thanks {
        background: var(--ink);
        color: #fff;
        padding: 2.4mm 3.2mm;
        margin-bottom: 2mm;
      }
      .proposta-print-page .thanks .th { display: flex; justify-content: space-between; align-items: baseline; }
      .proposta-print-page .thanks b { font: 700 10.5pt/1.2 var(--sans); color: #fff; }
      .proposta-print-page .thanks .tg { font: 600 7.5pt var(--sans); color: var(--amber); text-transform: uppercase; }
      .proposta-print-page .thanks p { margin: .8mm 0 0; font-size: 8.2pt; line-height: 1.35; color: #E7ECF7; }

      .proposta-print-page .ct { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.5mm; }
      .proposta-print-page .ct > div { border: var(--w1) solid var(--rule); padding: 1.6mm 2mm; background: var(--tint2); }
      .proposta-print-page .ct .k { font: 600 6.5pt var(--sans); color: var(--muted); text-transform: uppercase; display: block; margin-bottom: .4mm; }
      .proposta-print-page .ct b { font: 600 8.8pt/1.2 var(--sans); color: var(--ink); display: block; }
      .proposta-print-page .ct .sub { font: 500 7.2pt var(--sans); color: var(--blue); display: block; margin-top: .4mm; }
      .proposta-print-page .ct p { font-size: 7.2pt; line-height: 1.25; color: var(--muted); margin: .6mm 0 0; }

      @media print {
        @page {
          size: 210mm 297mm;
          margin: 0;
        }
        body {
          margin: 0 !important;
          padding: 0 !important;
          background: #fff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .proposta-print-page .proposta-container {
          padding: 0 !important;
          gap: 0 !important;
        }
        .proposta-print-page .sheet {
          box-shadow: none !important;
          border: none !important;
          margin: 0 !important;
          page-break-after: always !important;
          break-after: page !important;
        }
        .proposta-print-page .sheet:last-of-type {
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
      }

      /* ---------- capa de apresentação (folha 1): editorial, navy + azul ---------- */
      @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/capa/PlusJakartaSans-latin.woff2') format('woff2'); font-weight: 200 800; font-style: normal; font-display: block; }
      .proposta-print-page .sheet.capa-vl { --cv-navy: #0F172A; --cv-navy2: #1E293B; --cv-azul: #0369A1; --cv-ceu: #7DD3FC; --cv-papel: #F8FAFC; --cv-linha: #E2E8F0; --cv-texto: #334155; --cv-suave: #475569; --cv-jak: 'Plus Jakarta Sans', var(--sans);
        padding: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--cv-papel); color: var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-eyebrow { display: block; font: 600 6.8pt/1.3 var(--cv-jak); letter-spacing: .16em; text-transform: uppercase; color: var(--cv-azul); }
      .proposta-print-page .capa-vl .cv-claro { color: var(--cv-ceu); }
      .proposta-print-page .capa-vl .cv-mast { flex: none; height: 25mm; margin: 0 14mm; display: flex; align-items: center; justify-content: space-between; border-bottom: .5mm solid var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-mast-r { display: flex; flex-direction: column; align-items: flex-end; gap: 1.2mm; }
      .proposta-print-page .capa-vl .cv-mast-n { font: 600 8.6pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-mast-n i { font-style: normal; color: var(--cv-azul); padding: 0 .8mm; }
      .proposta-print-page .capa-vl .cv-palco { flex: none; position: relative; height: 120mm; margin-top: 7mm; }
      .proposta-print-page .capa-vl .cv-foto { position: absolute; left: 0; top: 0; width: 146mm; height: 120mm; margin: 0; overflow: hidden; background: var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-foto img, .proposta-print-page .capa-vl .cv-arte { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
      .proposta-print-page .capa-vl .cv-painel { position: absolute; right: 14mm; top: 14mm; bottom: -10mm; width: 68mm; padding: 9mm 7mm 8mm; background: var(--cv-navy); color: #FFFFFF; display: flex; flex-direction: column; box-shadow: 0 0 0 .01mm var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-servico { margin: 3mm 0 0; font: 800 17pt/1.12 var(--cv-jak); color: #FFFFFF; letter-spacing: -.01em; text-wrap: balance; overflow-wrap: anywhere; }
      .proposta-print-page .capa-vl .cv-servico-sub { margin: 2.6mm 0 0; font: 500 8.4pt/1.4 var(--cv-jak); color: #CBD5E1; }
      .proposta-print-page .capa-vl .cv-barra { display: block; width: 12mm; height: 1mm; background: var(--cv-ceu); margin: auto 0 5mm; }
      .proposta-print-page .capa-vl .cv-painel-v { display: block; margin-top: 1.4mm; font: 800 13pt var(--cv-jak); color: #FFFFFF; }
      .proposta-print-page .capa-vl .cv-painel-s { display: block; margin-top: .6mm; font: 400 8pt var(--cv-jak); color: #CBD5E1; }
      .proposta-print-page .capa-vl .cv-cliente-box { flex: none; margin: 0 14mm; padding: 15mm 0 0; }
      .proposta-print-page .capa-vl .cv-cliente { margin: 2.4mm 0 0; font: 800 26pt/1.05 var(--cv-jak); color: var(--cv-navy); letter-spacing: -.02em; text-wrap: balance; overflow-wrap: anywhere; }
      .proposta-print-page .capa-vl .cv-ativo { margin: 2.4mm 0 0; font: 400 9.6pt/1.45 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .capa-vl .cv-citacao { flex: none; margin: 7mm 14mm 0; padding: 0 0 0 9mm; position: relative; border: 0; }
      .proposta-print-page .capa-vl .cv-aspas { position: absolute; left: -1mm; top: -4mm; font: 800 34pt/1 var(--cv-jak); color: var(--cv-azul); }
      .proposta-print-page .capa-vl .cv-citacao p { margin: 0; max-width: 170mm; font: italic 400 11.4pt/1.5 var(--serif); color: var(--cv-texto); }
      .proposta-print-page .capa-vl .cv-pilares { flex: none; margin: 7mm 14mm 0; display: grid; grid-template-columns: repeat(4, 1fr); border-top: .3mm solid var(--cv-linha); }
      .proposta-print-page .capa-vl .cv-pilar { padding: 5mm 4mm 0; display: flex; flex-direction: column; gap: 1.2mm; border-left: .3mm solid var(--cv-linha); }
      .proposta-print-page .capa-vl .cv-pilar:first-child { padding-left: 0; border-left: 0; }
      .proposta-print-page .capa-vl .cv-ico { width: 7mm; height: 7mm; color: var(--cv-azul); margin-bottom: 1.6mm; }
      .proposta-print-page .capa-vl .cv-ico svg { width: 100%; height: 100%; display: block; }
      .proposta-print-page .capa-vl .cv-pt { font: 700 9.2pt/1.2 var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .capa-vl .cv-pd { font: 400 7.8pt/1.42 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .capa-vl .cv-faixa { margin-top: auto; flex: none; background: var(--cv-navy); color: #FFFFFF; padding: 7mm 14mm 6mm; }
      .proposta-print-page .capa-vl .cv-meta { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 6mm; padding-bottom: 5mm; border-bottom: .3mm solid rgba(203,213,225,.25); }
      .proposta-print-page .capa-vl .cv-v { display: block; margin-top: 1.6mm; font: 700 9.8pt var(--cv-jak); color: #FFFFFF; }
      .proposta-print-page .capa-vl .cv-s { display: block; margin-top: .4mm; font: 400 7.8pt var(--cv-jak); color: #CBD5E1; }
      .proposta-print-page .capa-vl .cv-rodape { display: flex; justify-content: space-between; gap: 6mm; padding-top: 4mm; font: 500 7.6pt var(--cv-jak); color: #CBD5E1; }
      .proposta-print-page .capa-vl .cv-site { color: #FFFFFF; font-weight: 700; }
      /* ---------- folhas internas: editorial, navy + azul (mesma linguagem da capa) ---------- */
      .proposta-print-page .sheet.pv { --cv-navy: #0F172A; --cv-azul: #0369A1; --cv-ceu: #7DD3FC; --cv-papel: #FFFFFF; --cv-fundo: #F1F5F9; --cv-linha: #E2E8F0; --cv-texto: #334155; --cv-suave: #475569; --cv-jak: 'Plus Jakarta Sans', var(--sans);
        padding: 0 !important; display: flex; flex-direction: column; overflow: hidden; background: var(--cv-papel); color: var(--cv-navy); font-family: var(--cv-jak); }
      .proposta-print-page .pv .pv-eyebrow { display: block; font: 600 6.6pt/1.3 var(--cv-jak); letter-spacing: .16em; text-transform: uppercase; color: var(--cv-azul); }
      .proposta-print-page .pv .pv-claro { color: var(--cv-ceu); }
      .proposta-print-page .pv .pv-k { display: block; font: 600 6.4pt/1.3 var(--cv-jak); letter-spacing: .12em; text-transform: uppercase; color: var(--cv-suave); }
      .proposta-print-page .pv .pv-hd { flex: none; height: 19mm; margin: 0 14mm; display: flex; align-items: center; justify-content: space-between; border-bottom: .5mm solid var(--cv-navy); }
      .proposta-print-page .pv .pv-hd-r { display: flex; flex-direction: column; align-items: flex-end; gap: .8mm; }
      .proposta-print-page .pv .pv-hd-t { font: 600 8.4pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-corpo { flex: 1; min-height: 0; padding: 8mm 14mm 0; display: flex; flex-direction: column; }
      .proposta-print-page .pv .pv-h2 { border: 0 !important; padding: 0 !important; margin: 1.6mm 0 0; font: 800 18pt/1.12 var(--cv-jak); color: var(--cv-navy); letter-spacing: -.015em; text-wrap: balance; }
      .proposta-print-page .pv .pv-h3 { margin: 0 0 2.4mm; font: 700 9pt var(--cv-jak); color: var(--cv-navy); padding-bottom: 1.6mm; border-bottom: .3mm solid var(--cv-linha); }
      .proposta-print-page .pv .pv-lead { margin: 2.6mm 0 0; font: 400 9.6pt/1.55 var(--serif); color: var(--cv-texto); max-width: 175mm; }
      .proposta-print-page .pv .pv-numeros { margin-top: 7mm; display: grid; grid-template-columns: 1.35fr 1fr 1fr 1fr; border: .3mm solid var(--cv-linha); }
      .proposta-print-page .pv .pv-numeros > div { padding: 4mm 4.5mm; border-left: .3mm solid var(--cv-linha); display: flex; flex-direction: column; gap: 1.2mm; }
      .proposta-print-page .pv .pv-numeros > div:first-child { border-left: 0; }
      .proposta-print-page .pv .pv-num-destaque { background: var(--cv-navy); }
      .proposta-print-page .pv .pv-num-destaque .pv-k { color: var(--cv-ceu); }
      .proposta-print-page .pv .pv-num-destaque .pv-n { color: #FFFFFF; font-size: 15pt; }
      .proposta-print-page .pv .pv-n { font: 800 11.5pt/1.15 var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-s { font: 400 7.6pt var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-2col { margin-top: 7mm; display: grid; grid-template-columns: 1fr 1fr; gap: 9mm; }
      .proposta-print-page .pv .pv-dl { margin: 0; display: grid; grid-template-columns: 25mm 1fr; row-gap: 2mm; column-gap: 3mm; }
      .proposta-print-page .pv .pv-dl dt { font: 600 6.4pt/1.6 var(--cv-jak); letter-spacing: .1em; text-transform: uppercase; color: var(--cv-suave); }
      .proposta-print-page .pv .pv-dl dd { margin: 0; font: 500 8.4pt/1.4 var(--cv-jak); color: var(--cv-navy); overflow-wrap: anywhere; }
      .proposta-print-page .pv .pv-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 1.8mm; }
      .proposta-print-page .pv .pv-lista li { display: flex; gap: 2.2mm; align-items: flex-start; font: 400 8.4pt/1.42 var(--cv-jak); color: var(--cv-texto); }
      .proposta-print-page .pv .pv-lista svg { flex: none; width: 3.2mm; height: 3.2mm; margin-top: .5mm; }
      .proposta-print-page .pv .pv-lista.ok svg { color: var(--cv-azul); }
      .proposta-print-page .pv .pv-lista.no svg { color: #94A3B8; }
      .proposta-print-page .pv .pv-aprovar { margin-top: 5mm; margin-bottom: 0; padding: 4mm 5mm; background: var(--cv-fundo); }
      .proposta-print-page .pv .pv-aprovar ol { list-style: none; margin: 3mm 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; }
      .proposta-print-page .pv .pv-aprovar li { display: flex; gap: 2.6mm; align-items: flex-start; font: 400 8pt/1.45 var(--cv-jak); color: var(--cv-texto); }
      .proposta-print-page .pv .pv-aprovar li b { flex: none; width: 6mm; height: 6mm; border-radius: 50%; background: var(--cv-navy); color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font: 700 8pt var(--cv-jak); }
      .proposta-print-page .pv .pv-aprovar strong { color: var(--cv-navy); font-weight: 700; }
      .proposta-print-page .pv .pv-fases { list-style: none; margin: 4mm 0 0; padding: 0; }
      .proposta-print-page .pv .pv-fases > li { display: grid; grid-template-columns: 13mm 1fr; gap: 3mm; padding: 2.6mm 0; border-top: .3mm solid var(--cv-linha); }
      .proposta-print-page .pv .pv-fases > li:last-child { border-bottom: .3mm solid var(--cv-linha); }
      .proposta-print-page .pv .pv-fase-n { font: 800 16pt/1 var(--cv-jak); color: var(--cv-azul); letter-spacing: -.02em; }
      .proposta-print-page .pv .pv-fase-hd { display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
      .proposta-print-page .pv .pv-fase-hd h4 { margin: 0; font: 700 9.4pt/1.3 var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-tag { flex: none; font: 600 6pt var(--cv-jak); letter-spacing: .12em; text-transform: uppercase; color: var(--cv-suave); }
      .proposta-print-page .pv .pv-fases p { margin: 1mm 0 0; font: 400 8.1pt/1.42 var(--serif); color: var(--cv-texto); }
      .proposta-print-page .pv .pv-fases .pv-entrega { display: flex; gap: 1.8mm; align-items: flex-start; font-family: var(--cv-jak); font-size: 7.8pt; color: var(--cv-suave); }
      .proposta-print-page .pv .pv-entrega svg { flex: none; width: 3mm; height: 3mm; margin-top: .5mm; color: var(--cv-azul); }
      .proposta-print-page .pv .pv-entrega b { color: var(--cv-navy); font-weight: 600; }
      .proposta-print-page .pv .pv-cronograma { margin-top: 5mm; }
      .proposta-print-page .pv .pv-cronograma ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); }
      .proposta-print-page .pv .pv-cronograma li { position: relative; padding: 4mm 3mm 0 0; border-top: .9mm solid var(--cv-linha); display: flex; flex-direction: column; gap: .8mm; }
      .proposta-print-page .pv .pv-cronograma li::before { content: ''; position: absolute; left: 0; top: -1.75mm; width: 2.6mm; height: 2.6mm; border-radius: 50%; background: var(--cv-azul); }
      .proposta-print-page .pv .pv-cronograma li:first-child { border-top-color: var(--cv-azul); }
      .proposta-print-page .pv .pv-cronograma li b { font: 700 9pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-cronograma li span { font: 400 7.8pt/1.35 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-acesso { margin-top: 7mm; margin-bottom: 7mm; }
      .proposta-print-page .pv .pv-tab { width: 100%; margin-top: 5mm; border-collapse: collapse; font-family: var(--cv-jak); }
      .proposta-print-page .pv .pv-tab th { text-align: left; padding: 0 0 2mm; font: 600 6.4pt var(--cv-jak); letter-spacing: .12em; text-transform: uppercase; color: var(--cv-suave); border-bottom: .5mm solid var(--cv-navy); }
      .proposta-print-page .pv .pv-tab td { padding: 2.6mm 0; font: 400 8.6pt/1.4 var(--cv-jak); color: var(--cv-texto); border-bottom: .3mm solid var(--cv-linha); vertical-align: top; }
      .proposta-print-page .pv .pv-tab td b { color: var(--cv-navy); font-weight: 700; }
      .proposta-print-page .pv .pv-tab .r { text-align: right; white-space: nowrap; padding-left: 4mm; }
      .proposta-print-page .pv .pv-tab-s { margin-top: 0; }
      .proposta-print-page .pv .pv-td-s { display: block; margin-top: .6mm; font-size: 7.6pt; color: var(--cv-suave); }
      .proposta-print-page .pv .pv-opcoes { margin-top: 4mm; display: flex; flex-direction: column; gap: 4mm; }
      .proposta-print-page .pv .pv-opcao-hd { display: flex; gap: 3mm; align-items: baseline; }
      .proposta-print-page .pv .pv-opcao-hd b { font: 800 12pt var(--cv-jak); color: var(--cv-azul); }
      .proposta-print-page .pv .pv-opcao-hd h4 { margin: 0; font: 700 9.4pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-opcao-hd p { margin: .6mm 0 0; font: 400 7.8pt var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-opcao .pv-tab { margin-top: 1.6mm; }
      .proposta-print-page .pv .pv-total { margin-top: 4mm; padding: 5mm 6mm; background: var(--cv-navy); color: #FFFFFF; display: flex; justify-content: space-between; align-items: center; gap: 6mm; }
      .proposta-print-page .pv .pv-total-s { display: block; margin-top: 1.2mm; max-width: 62mm; font: 400 7.6pt/1.4 var(--cv-jak); color: #CBD5E1; }
      .proposta-print-page .pv .pv-total-meta { display: flex; gap: 6mm; margin-left: auto; }
      .proposta-print-page .pv .pv-total-meta > div { display: flex; flex-direction: column; gap: .8mm; padding-left: 4mm; border-left: .3mm solid #334155; }
      .proposta-print-page .pv .pv-total-meta .pv-k { color: #94A3B8; }
      .proposta-print-page .pv .pv-total-meta b { font: 700 9.4pt var(--cv-jak); color: #FFFFFF; white-space: nowrap; }
      .proposta-print-page .pv .pv-sub { margin: 1.6mm 0 0; font: 500 9pt/1.4 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-vistoria { margin-top: 5mm; }
      .proposta-print-page .pv .pv-vist-s { margin: 1mm 0 2mm; font: 400 8pt/1.45 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-lista-2 { display: grid; grid-template-columns: 1fr 1fr; column-gap: 8mm; }
      .proposta-print-page .pv .pv-total-v { font: 800 20pt var(--cv-jak); color: #FFFFFF; white-space: nowrap; }
      .proposta-print-page .pv .pv-pag { margin-top: 7mm; gap: 8mm; }
      .proposta-print-page .pv .pv-pix { display: flex; gap: 4mm; align-items: flex-start; }
      .proposta-print-page .pv .pv-qr { flex: none; width: 30mm; height: 30mm; border: .3mm solid var(--cv-linha); }
      .proposta-print-page .pv .pv-qr svg { width: 100%; height: 100%; display: block; }
      .proposta-print-page .pv .pv-pix-d { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .proposta-print-page .pv .pv-pix-d .pv-h3 { margin-bottom: 1.6mm; }
      .proposta-print-page .pv .pv-pix-d .pv-k { margin-top: 1.4mm; }
      .proposta-print-page .pv .pv-pix-d b { font: 700 8.6pt var(--cv-jak); color: var(--cv-navy); overflow-wrap: anywhere; }
      .proposta-print-page .pv .pv-copia { margin-top: 4mm; padding: 3mm 3.5mm; background: var(--cv-fundo); display: grid; grid-template-columns: auto 1fr auto; gap: 3mm; align-items: center; }
      .proposta-print-page .pv .pv-copia code { font: 400 6.6pt/1.35 ui-monospace, monospace; color: var(--cv-texto); overflow-wrap: anywhere; word-break: break-all; }
      .proposta-print-page .pv .pv-btn { font: 700 7.4pt var(--cv-jak); color: #FFFFFF; background: var(--cv-navy); border: 0; padding: 1.6mm 3mm; cursor: pointer; }
      .proposta-print-page .pv .pv-aceite { margin-top: auto; margin-bottom: 6mm; padding-top: 4mm; }
      .proposta-print-page .pv .pv-aceite-t { margin: 0; font: 400 8.2pt/1.5 var(--cv-jak); color: var(--cv-texto); }
      .proposta-print-page .pv .pv-assin { display: grid; grid-template-columns: 1fr 1fr; gap: 12mm; padding-top: 10mm; }
      .proposta-print-page .pv .pv-assin > div { display: flex; flex-direction: column; gap: .8mm; }
      .proposta-print-page .pv .pv-assin i { display: block; height: 0; border-top: .3mm solid var(--cv-navy); margin-bottom: 1.6mm; }
      .proposta-print-page .pv .pv-assin b { font: 700 8.6pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-assin span { font: 400 7.6pt var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-bio { display: grid; grid-template-columns: 40mm 1fr; gap: 7mm; align-items: end; }
      .proposta-print-page .pv .pv-bio img { width: 40mm; height: 50mm; object-fit: cover; object-position: top; background: var(--cv-fundo); display: block; }
      .proposta-print-page .pv .pv-bio-r { margin: 1.4mm 0 0; font: 600 8.4pt var(--cv-jak); color: var(--cv-azul); }
      .proposta-print-page .pv .pv-citacao { margin: 8mm 0 0; padding: 0 0 0 9mm; position: relative; }
      .proposta-print-page .pv .pv-citacao span { position: absolute; left: -1mm; top: -4mm; font: 800 32pt/1 var(--cv-jak); color: var(--cv-azul); }
      .proposta-print-page .pv .pv-citacao p { margin: 0; font: italic 400 11pt/1.5 var(--serif); color: var(--cv-texto); }
      .proposta-print-page .pv .pv-corpo > .pv-h3 { margin-top: 8mm; }
      .proposta-print-page .pv .pv-principios { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm; }
      .proposta-print-page .pv .pv-principios b { font: 800 12pt var(--cv-jak); color: var(--cv-azul); }
      .proposta-print-page .pv .pv-principios h4, .proposta-print-page .pv .pv-servicos h4 { margin: 1.4mm 0 0; font: 700 9pt var(--cv-jak); color: var(--cv-navy); }
      .proposta-print-page .pv .pv-principios p, .proposta-print-page .pv .pv-servicos p { margin: 1mm 0 0; font: 400 7.8pt/1.45 var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-servicos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm 6mm; }
      .proposta-print-page .pv .pv-servicos > div { padding-left: 3mm; border-left: .8mm solid var(--cv-azul); }
      .proposta-print-page .pv .pv-servicos h4 { margin-top: 0; }
      .proposta-print-page .pv .pv-contatos { margin-top: auto; margin-bottom: 7mm; padding: 5mm 6mm; background: var(--cv-navy); display: grid; grid-template-columns: .9fr 2.1fr 1.9fr 1fr; gap: 4mm; }
      .proposta-print-page .pv .pv-contatos .pv-k { color: var(--cv-ceu); }
      .proposta-print-page .pv .pv-contatos b { display: block; margin-top: 1.2mm; font: 600 7.3pt var(--cv-jak); color: #FFFFFF; white-space: nowrap; }
      .proposta-print-page .pv .pv-ft { flex: none; margin: 0 14mm; padding: 3.5mm 0 6mm; border-top: .3mm solid var(--cv-linha); display: flex; justify-content: space-between; gap: 6mm; font: 500 6.8pt var(--cv-jak); color: var(--cv-suave); }
      .proposta-print-page .pv .pv-ft i { font-style: normal; color: var(--cv-azul); padding: 0 .6mm; }
      .proposta-print-page .pv .pv-ft b { margin-left: 3mm; color: var(--cv-navy); font-weight: 700; }
    `}</style>
  );

  // Seleção de páginas a renderizar
  const todasFolhas = [
    ...(comCapa ? [{ num: 1, element: renderCapa }] : []),
    { num: 1 + off, element: renderFolhaProposta },
    { num: 2 + off, element: renderFolhaExecucao },
    ...(modo === 'completa' ? [{ num: 3 + off, element: renderFolhaSobre }] : []),
  ];

  if (folhaEspecifica && folhaEspecifica >= 1) {
    const folhaEncontrada = todasFolhas.find(f => f.num === folhaEspecifica);
    return (
      <div className={`proposta-print-page ${embutidoNoModal ? 'modal-scale' : ''}`}>
        {sheetStyles}
        {folhaEncontrada ? folhaEncontrada.element : todasFolhas[0].element}
      </div>
    );
  }

  return (
    <div className={`proposta-print-page ${embutidoNoModal ? 'modal-scale' : ''}`}>
      {sheetStyles}
      <div className="proposta-container">
        {todasFolhas.map(f => f.element)}
      </div>
    </div>
  );
};
