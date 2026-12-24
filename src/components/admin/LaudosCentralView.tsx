import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  FileCheck2, 
  CheckCircle2, 
  Clock, 
  X, 
  Eye, 
  Edit, 
  Download,
  Share2,
  Trash2,
  FileUp,
  Globe,
  Send,
  Film,
  Paperclip,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { LaudoPdfExportModal } from './LaudoPdfExportModal';
import { AnexarLaudoAssinadoModal } from './AnexarLaudoAssinadoModal';
import { PublicarNoSiteModal } from './PublicarNoSiteModal';
import { RenomearLaudoModal } from './RenomearLaudoModal';
import { EnviarLaudoClienteModal } from './EnviarLaudoClienteModal';
import { AnexosVerificacaoModal } from './AnexosVerificacaoModal';
import { Laudo, TrabalhoPublicadoSite } from '../../types';
import { TrabalhosRealizadosView } from './TrabalhosRealizadosView';
import { resolverUrlPdfVisualizacao } from '../../lib/pdfStorage';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';

export const LaudosCentralView: React.FC = () => {
  const { 
    laudos, 
    clientes, 
    ativos, 
    gerarNumeroLaudo,
    criarNovoLaudo,
    criarLaudoPorTaxonomia,
    atualizarLaudo,
    removerLaudo,
    servicosCatalogo,
  } = useData();
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Search & Status Filter
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<'' | 'ART' | 'Em' | 'Aguard'>('');
  const [abaCentral, setAbaCentral] = useState<'laudos' | 'trabalhos'>(
    searchParams.get('aba') === 'trabalhos' ? 'trabalhos' : 'laudos'
  );

  // Modals
  const [modalNovoAberto, setModalNovoAberto] = useState(searchParams.get('novo') === '1');
  const [laudoExportandoPdf, setLaudoExportandoPdf] = useState<Laudo | null>(null);
  const [laudoParaExcluir, setLaudoParaExcluir] = useState<Laudo | null>(null);
  const [laudoRenomeando, setLaudoRenomeando] = useState<Laudo | null>(null);
  const [modalPdfAssinadoAberto, setModalPdfAssinadoAberto] = useState(false);
  const [laudoParaAnexarPdf, setLaudoParaAnexarPdf] = useState<Laudo | null>(null);
  const [laudoVisualizandoPdfAssinado, setLaudoVisualizandoPdfAssinado] = useState<Laudo | null>(null);
  const [laudoParaEnviar, setLaudoParaEnviar] = useState<Laudo | null>(null);
  const [laudoAnexosId, setLaudoAnexosId] = useState<string | null>(null);
  const [pdfPreviewSrc, setPdfPreviewSrc] = useState<string | null>(null);
  const [pdfPreviewErro, setPdfPreviewErro] = useState<string | null>(null);
  const [laudoParaPublicar, setLaudoParaPublicar] = useState<Laudo | null>(null);
  const [publicacoesMap, setPublicacoesMap] = useState<Record<string, TrabalhoPublicadoSite>>(() => {
    const mapa: Record<string, TrabalhoPublicadoSite> = {};
    try {
      const raw = localStorage.getItem('vl-publicados');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        parsed.forEach((w: any) => {
          const key = String(w?.laudoId || w?.id || '');
          if (key) mapa[key] = w;
        });
      }
    } catch {
      // ignore
    }
    return mapa;
  });
  const [publicadosIds, setPublicadosIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('vl-publicados');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        return new Set(parsed.map((w: any) => String(w?.laudoId || w?.id || '')).filter(Boolean));
      }
    } catch {
      // ignore
    }
    return new Set();
  });
  const [toastMensagem, setToastMensagem] = useState<string | null>(null);

  // Template & Form State for Novo Laudo
  const [categoriaIndex, setCategoriaIndex] = useState(0);
  const [subtipoIndex, setSubtipoIndex] = useState(0);
  const [novoClienteId, setNovoClienteId] = useState(clientes[0]?.id || '');
  const [erroClienteNovo, setErroClienteNovo] = useState<string | null>(null);
  const [novoAtivoId, setNovoAtivoId] = useState('');
  const [erroAtivoNovo, setErroAtivoNovo] = useState<string | null>(null);
  const [novaData, setNovaData] = useState(new Date().toISOString().split('T')[0]);
  const [novoNumero, setNovoNumero] = useState('');
  const [erroNumeroNovo, setErroNumeroNovo] = useState<string | null>(null);

  const ativosDoCliente = useMemo(
    () => ativos.filter((a) => a.clienteId === novoClienteId),
    [ativos, novoClienteId]
  );

  const isCliente = currentUser?.role === 'cliente';
  const laudosBase = useMemo(() => {
    if (!isCliente) return laudos;
    if (!currentUser?.clienteId) return [];
    return laudos.filter((l) => l.clienteId === currentUser.clienteId);
  }, [laudos, isCliente, currentUser?.clienteId]);

  useEffect(() => {
    if (!isCliente && searchParams.get('novo') === '1') {
      setModalNovoAberto(true);
    }
    setAbaCentral(searchParams.get('aba') === 'trabalhos' ? 'trabalhos' : 'laudos');
    const st = searchParams.get('status');
    if (st === 'ART' || st === 'finalizado') {
      setStatusFiltro('ART');
    } else if (st === 'Em' || st === 'em_andamento') {
      setStatusFiltro('Em');
    } else if (st === 'Aguard' || st === 'rascunho') {
      setStatusFiltro('Aguard');
    }
  }, [searchParams, isCliente]);

  useEffect(() => {
    let ativo = true;
    fetch('/api/trabalhos-publicados?painel=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!ativo || !json || !Array.isArray(json.trabalhos)) return;
        if (json.trabalhos.length > 0) {
          const ids = new Set<string>(
            json.trabalhos.map((w: any) => String(w?.laudoId || w?.id || '')).filter(Boolean)
          );
          const mapa: Record<string, TrabalhoPublicadoSite> = {};
          json.trabalhos.forEach((w: any) => {
            const k = String(w?.laudoId || w?.id || '');
            if (k) mapa[k] = w;
          });
          setPublicadosIds(ids);
          setPublicacoesMap(mapa);
          try {
            localStorage.setItem('vl-publicados', JSON.stringify(json.trabalhos));
            window.dispatchEvent(new CustomEvent('vl-publicados-updated'));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    let cancelado = false;
    let blobUrlToRevoke: string | null = null;
    setPdfPreviewErro(null);

    if (!laudoVisualizandoPdfAssinado?.laudoAssinadoPdfUrl) {
      setPdfPreviewSrc(null);
      return;
    }

    resolverUrlPdfVisualizacao(
      laudoVisualizandoPdfAssinado.laudoAssinadoPdfUrl,
      laudoVisualizandoPdfAssinado.id
    )
      .then(({ src, isBlobUrl }) => {
        if (cancelado) {
          if (isBlobUrl) URL.revokeObjectURL(src);
          return;
        }
        if (isBlobUrl) blobUrlToRevoke = src;
        setPdfPreviewSrc(src);
      })
      .catch((err) => {
        if (!cancelado) {
          setPdfPreviewSrc(null);
          setPdfPreviewErro(err?.message || 'Não foi possível carregar o PDF.');
        }
      });

    return () => {
      cancelado = true;
      if (blobUrlToRevoke) {
        URL.revokeObjectURL(blobUrlToRevoke);
      }
    };
  }, [laudoVisualizandoPdfAssinado]);

  const showToast = (msg: string) => {
    setToastMensagem(msg);
    setTimeout(() => setToastMensagem(null), 3000);
  };


  const contagemStatus = useMemo(() => ({
    todos: laudosBase.length,
    art: laudosBase.filter(l => l.status === 'finalizado').length,
    em: laudosBase.filter(l => l.status === 'em_andamento').length,
    aguard: laudosBase.filter(l => l.status === 'rascunho' || l.status === 'em_revisao' || !l.status).length,
  }), [laudosBase]);

  // Filtered reports
  const laudosFiltrados = useMemo(() => {
    return laudosBase.filter((l) => {
      const cliente = clientes.find(c => c.id === l.clienteId);
      const textQuery = `${l.numero} ${l.tipo} ${cliente?.nomeFantasia || ''} ${cliente?.razaoSocial || ''}`.toLowerCase();
      const matchSearch = textQuery.includes(busca.toLowerCase());

      if (!matchSearch) return false;

      if (statusFiltro === 'ART') {
        return l.status === 'finalizado';
      } else if (statusFiltro === 'Em') {
        return l.status === 'em_andamento';
      } else if (statusFiltro === 'Aguard') {
        return l.status === 'rascunho' || l.status === 'em_revisao' || !l.status;
      }
      return true;
    });
  }, [laudos, clientes, busca, statusFiltro]);

  // Publish to site handler (called after confirming modal with chosen photo & title)
  const handleConfirmarPublicarNoSite = async (trabalhoModal: TrabalhoPublicadoSite) => {
    const laudoId = trabalhoModal.laudoId || trabalhoModal.id;
    const agora = trabalhoModal.publicadoEm || new Date().toISOString();
    let novoTrabalho: TrabalhoPublicadoSite = trabalhoModal;

    // Foto enviada do aparelho chega como data URL: vai para o Storage, para o card
    // não pesar no documento do laudo e abrir para qualquer visitante.
    if (novoTrabalho.foto && novoTrabalho.foto.startsWith('data:')) {
      try {
        const destino = storageRef(storage, `laudos/${laudoId}/site/capa-${Date.now()}.jpg`);
        await uploadString(destino, novoTrabalho.foto, 'data_url');
        novoTrabalho = { ...novoTrabalho, foto: await getDownloadURL(destino) };
      } catch (erro) {
        console.error('[Publicar no site] Falha ao enviar a foto:', erro);
        const { foto: _semFoto, ...semFoto } = novoTrabalho;
        novoTrabalho = semFoto as TrabalhoPublicadoSite;
        showToast('A foto não foi enviada; o card usa a imagem padrão da categoria.');
      }
    }

    try {
      const existingRaw = localStorage.getItem('vl-publicados');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [
        novoTrabalho,
        ...(Array.isArray(existing) ? existing.filter((w: any) => w?.id !== laudoId && w?.laudoId !== laudoId) : []),
      ];
      localStorage.setItem('vl-publicados', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('vl-publicados-updated'));
    } catch {
      // ignore storage errors
    }

    setPublicadosIds(prev => new Set(prev).add(laudoId));
    setPublicacoesMap(prev => ({ ...prev, [laudoId]: novoTrabalho }));
    // Fica no próprio laudo (Firestore): a página inicial lê pela rota /api/trabalhos-publicados.
    atualizarLaudo(laudoId, { publicadoNoSite: true, publicadoNoSiteEm: agora, publicacaoSite: novoTrabalho });

    try {
      await fetch('/api/trabalhos-publicados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trabalho: novoTrabalho }),
      });
    } catch {
      // servidor fallback já coberto pelo localStorage + app-data
    }

    showToast('Publicado em "Trabalhos realizados" no site público!');
  };

  const handleDespublicarDoSite = async (laudo: Laudo) => {
    try {
      const existingRaw = localStorage.getItem('vl-publicados');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      if (Array.isArray(existing)) {
        const updated = existing.filter((w: any) => w?.id !== laudo.id && w?.laudoId !== laudo.id);
        localStorage.setItem('vl-publicados', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('vl-publicados-updated'));
      }
    } catch {
      // ignore
    }

    setPublicadosIds(prev => {
      const next = new Set(prev);
      next.delete(laudo.id);
      return next;
    });
    setPublicacoesMap(prev => {
      const copy = { ...prev };
      delete copy[laudo.id];
      return copy;
    });
    atualizarLaudo(laudo.id, { publicadoNoSite: false, publicadoNoSiteEm: null, publicacaoSite: null });

    try {
      await fetch('/api/trabalhos-publicados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ removerId: laudo.id }),
      });
    } catch {
      // ignore
    }

    showToast('Laudo removido da seção pública do site.');
  };

  const handleSalvarNovoLaudo = () => {
    const clienteSel = clientes.find(c => c.id === novoClienteId);
    const nomeClienteReal = (clienteSel?.razaoSocial || clienteSel?.nomeFantasia || '').trim();
    if (!clienteSel || !nomeClienteReal || /^cliente(\s+contratante|\s+corporativo)?$/i.test(nomeClienteReal)) {
      setErroClienteNovo('Selecione um cliente real cadastrado antes de salvar o laudo.');
      return;
    }
    setErroClienteNovo(null);

    const numeroEscolhido = novoNumero.trim();
    if (numeroEscolhido && laudos.some(l => (l.numero || '').trim().toLowerCase() === numeroEscolhido.toLowerCase())) {
      setErroNumeroNovo(`Já existe um laudo com o número ${numeroEscolhido}.`);
      return;
    }
    setErroNumeroNovo(null);

    const ativoSel = ativosDoCliente.find(a => a.id === novoAtivoId);
    if (!ativoSel) {
      setErroAtivoNovo(
        ativosDoCliente.length === 0
          ? 'Este cliente não possui ativos cadastrados. Cadastre um ativo na página Ativos antes de abrir o laudo.'
          : 'Selecione o ativo periciado.'
      );
      return;
    }
    setErroAtivoNovo(null);

    const activeCategory = servicosCatalogo[categoriaIndex] || servicosCatalogo[0];
    if (!activeCategory?.subtipos?.length) {
      showToast('Cadastre ao menos um subtipo na página Serviços antes de criar o laudo.');
      return;
    }
    const activeSubtipo = activeCategory.subtipos[subtipoIndex] || activeCategory.subtipos[0];
    const equip = ativoSel.identificacao;

    const clienteSelecionado = clienteSel;

    // Laudo sempre nasce em branco: o conteúdo técnico é gerado fora do site, no Agent IA VL.
    const secoesModelo = [
      { id: 'sec-1', titulo: '1. Identificação do Ativo e Escopo da Vistoria', ordem: 1, conteudoHtml: '', itens: [], fotos: [] },
      { id: 'sec-2', titulo: '2. Avaliação de Conformidade e Normas Aplicáveis', ordem: 2, conteudoHtml: '', itens: [], fotos: [] },
    ];
    const checklistModelo: never[] = [];

    const primContato = clienteSel?.contatos?.[0];
    const endStr = clienteSel?.endereco?.cidade
      ? `${clienteSel.endereco.logradouro ? clienteSel.endereco.logradouro + ', ' : ''}${clienteSel.endereco.numero ? clienteSel.endereco.numero + ' - ' : ''}${clienteSel.endereco.bairro ? clienteSel.endereco.bairro + ' - ' : ''}${clienteSel.endereco.cidade}/${clienteSel.endereco.estado || 'PE'}`.trim()
      : '';

    criarNovoLaudo({
      tipo: activeSubtipo.nome,
      clienteId: clienteSel.id,
      clienteNome: clienteSel.razaoSocial || clienteSel.nomeFantasia,
      clienteCnpj: clienteSel?.cpfCnpj || clienteSel?.cnpj || '',
      clienteContato: primContato?.nome || '',
      clienteContatoCargo: primContato?.cargo || '',
      clienteContatoTelefone: primContato?.telefone || '',
      clienteContatoEmail: primContato?.email || '',
      clienteEndereco: endStr,
      ativoId: ativoSel.id,
      ativoIdentificacao: ativoSel.identificacao,
      ativoFabricante: ativoSel.fabricante,
      ativoModelo: ativoSel.modelo || '',
      ativoNumeroSerie: ativoSel.numeroSerie || '',
      ativoCapacidade: ativoSel.capacidade || '',
      dataInspecao: novaData,
      ...(numeroEscolhido ? { numero: numeroEscolhido } : {}),
      normasReferencia: activeSubtipo.normaRef,
      resumoExecutivo: `Laudo técnico de ${activeSubtipo.nome} referente ao equipamento ${equip}. Normas de referência: ${activeSubtipo.normaRef}. Escopo: ${activeSubtipo.detalhe}`,
      apresentacao: `O presente laudo técnico pericial tem por escopo inspecionar, avaliar e homologar as condições mecânicas, estruturais e de segurança operacional de ${equip}, em estrita conformidade com as diretrizes de ${activeSubtipo.normaRef}.`,
      metodologia: `A metodologia adotada contemplou inspeção visual minuciosa, análise dimensional e estrutural, conferência de componentes críticos e apreciação de risco em conformidade com os preceitos da ABNT e normas do Ministério do Trabalho.`,
      conclusao: '',
      secoes: secoesModelo,
      checklist: checklistModelo,
      modoCriacao: 'em_branco'
    });

    setNovoNumero('');
    setModalNovoAberto(false);
    setSearchParams({});
    showToast('Rascunho de laudo criado com sucesso!');
  };

  return (
    <div className="space-y-6 max-w-[1200px]">
      
      {/* Toast Notification */}
      {toastMensagem && (
        <div 
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[var(--ink)] text-[var(--paper)] px-5 py-2.5 rounded-lg font-semibold text-sm shadow-xl flex items-center gap-2"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 text-[var(--green)]" />
          <span>{toastMensagem}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold tracking-tight">
            Central de Laudos
          </h1>
          <p className="text-[var(--muted)] text-[15px] sm:text-[16px] mt-0.5">
            {laudosBase.length} {isCliente ? 'documento(s) disponível(is) para você.' : 'documentos emitidos.'}
          </p>
        </div>

        {!isCliente && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setLaudoParaAnexarPdf(null);
                setModalPdfAssinadoAberto(true);
              }}
              className="btn-tech text-[14.5px] px-3.5 py-2 border-[var(--blue)]/40 text-[var(--blue)] hover:bg-[var(--blue)]/10"
            >
              <FileUp className="w-4 h-4 mr-1.5" />
              <span>Anexar laudo assinado (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModalNovoAberto(true);
              }}
              className="btn-tech text-[14.5px] px-3.5 py-2"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              <span>Novo laudo</span>
            </button>
          </div>
        )}
      </div>

      {/* Menu horizontal da Central de Laudos */}
      <nav aria-label="Seções da Central de Laudos" className="flex w-full gap-2 overflow-x-auto border-b border-[var(--line)]">
        <button
          type="button"
          onClick={() => {
            setAbaCentral('laudos');
            setSearchParams({});
          }}
          aria-current={abaCentral === 'laudos' ? 'page' : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-bold transition-colors ${
            abaCentral === 'laudos'
              ? 'border-[var(--blue)] text-[var(--blue)]'
              : 'border-transparent text-[var(--muted)] hover:border-[var(--blue)] hover:text-[var(--ink)]'
          }`}
        >
          <FileText className="w-4 h-4" /> Central de Laudos
        </button>
        <button
          type="button"
          onClick={() => {
            setAbaCentral('trabalhos');
            setSearchParams({ aba: 'trabalhos' });
          }}
          aria-current={abaCentral === 'trabalhos' ? 'page' : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-bold transition-colors ${
            abaCentral === 'trabalhos'
              ? 'border-[var(--blue)] text-[var(--blue)]'
              : 'border-transparent text-[var(--muted)] hover:border-[var(--blue)] hover:text-[var(--ink)]'
          }`}
        >
          <ImageIcon className="w-4 h-4" /> Trabalhos Realizados
        </button>
      </nav>

      {abaCentral === 'trabalhos' ? (
        <TrabalhosRealizadosView onToast={showToast} />
      ) : (
        <>
      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por número ou cliente"
            className="w-full pl-9 pr-3 py-2 font-[family-name:var(--b)] text-[14.5px] border border-[var(--line)] rounded-lg bg-[var(--card)] text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
        </div>

        {/* Status Chips com contagem */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFiltro('')}
            className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
              statusFiltro === ''
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'bg-[var(--card)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--ink)]'
            }`}
          >
            Todos ({contagemStatus.todos})
          </button>
          <button
            type="button"
            onClick={() => setStatusFiltro('ART')}
            className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
              statusFiltro === 'ART'
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'bg-[var(--card)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--ink)]'
            }`}
          >
            ART emitida ({contagemStatus.art})
          </button>
          <button
            type="button"
            onClick={() => setStatusFiltro('Em')}
            className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
              statusFiltro === 'Em'
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'bg-[var(--card)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--ink)]'
            }`}
          >
            Em elaboração ({contagemStatus.em})
          </button>
          <button
            type="button"
            onClick={() => setStatusFiltro('Aguard')}
            className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
              statusFiltro === 'Aguard'
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'bg-[var(--card)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--ink)]'
            }`}
          >
            Aguardando ART ({contagemStatus.aguard})
          </button>
        </div>
      </div>

      {/* Main Table Panel */}
      <div className="bg-[var(--card)] border border-[var(--line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14.5px] min-w-[640px]">
            <thead>
              <tr className="border-b-[1.5px] border-[var(--ink)] text-[var(--muted)] text-[13.5px] bg-[var(--paper)]">
                <th className="py-2.5 px-4 font-semibold">Laudo</th>
                <th className="py-2.5 px-4 font-semibold">Cliente</th>
                <th className="py-2.5 px-4 font-semibold">Data</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                {!isCliente && <th className="py-2.5 px-4 font-semibold">No site</th>}
                <th className="py-2.5 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {laudosFiltrados.map((laudo) => {
                const cliente = clientes.find(c => c.id === laudo.clienteId);
                const dataFormatada = new Date(laudo.criadoEm || Date.now()).toLocaleDateString('pt-BR');
                const isFinalizado = laudo.status === 'finalizado';
                const estaPublicadoNoSite = Boolean(laudo.publicadoNoSite || publicadosIds.has(laudo.id));
                const temPdfAssinado = Boolean(laudo.laudoAssinadoPdfUrl);

                return (
                  <tr key={laudo.id} className="hover:bg-[var(--paper)] transition-colors">
                    <td className="py-3 px-4 align-top">
                      <span className="block text-[var(--ink)] font-semibold" title={laudo.numero}>{laudo.numero}</span>
                      <small className="text-[var(--muted)] text-xs block max-w-[240px] truncate">
                        {laudo.tipo}
                      </small>
                      {temPdfAssinado && (
                        <button
                          type="button"
                          onClick={() => setLaudoVisualizandoPdfAssinado(laudo)}
                          className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                          title={`Visualizar PDF assinado: ${laudo.laudoAssinadoPdfNome || 'laudo-assinado.pdf'}`}
                        >
                          <FileCheck2 className="w-3 h-3" />
                          <span>PDF Assinado</span>
                        </button>
                      )}
                      {temPdfAssinado && !isCliente && (
                        <button
                          type="button"
                          onClick={() => setLaudoParaEnviar(laudo)}
                          className="mt-1.5 ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#25D366]/10 text-[#128C4B] border border-[#25D366]/40 hover:bg-[#25D366]/20 transition-colors cursor-pointer"
                          title="Enviar o laudo assinado ao cliente por WhatsApp ou e-mail"
                        >
                          <Send className="w-3 h-3" />
                          <span>Enviar</span>
                        </button>
                      )}
                      {!isCliente && (
                        <button
                          type="button"
                          onClick={() => setLaudoAnexosId(laudo.id)}
                          className="mt-1.5 ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--blue)]/10 text-[var(--blue)] border border-[var(--blue)]/30 hover:bg-[var(--blue)]/20 transition-colors cursor-pointer"
                          title="Anexos (PDFs e vídeos) na página de verificação"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>Anexos{((laudo.anexosVerificacao?.length || 0) + (laudo.videosVerificacao?.length || 0)) ? ` (${(laudo.anexosVerificacao?.length || 0) + (laudo.videosVerificacao?.length || 0)})` : ''}</span>
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-4 align-top text-[var(--ink)]">
                      <span>
                        {cliente?.nomeFantasia ||
                          cliente?.razaoSocial ||
                          (laudo.clienteNome && !/^cliente$/i.test(laudo.clienteNome.trim())
                            ? laudo.clienteNome
                            : 'Cliente não vinculado')}
                      </span>
                      <small className="text-[var(--muted)] text-xs block">
                        {cliente?.endereco?.cidade || 'PE'}
                      </small>
                    </td>

                    <td className="py-3 px-4 align-top text-[var(--muted)]">
                      {dataFormatada}
                    </td>

                    <td className="py-3 px-4 align-top">
                      {isFinalizado ? (
                        <span className="tag-tech ok inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
                          <span>ART emitida</span>
                        </span>
                      ) : laudo.status === 'em_andamento' ? (
                        <span className="tag-tech bl inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
                          <span>Em elaboração</span>
                        </span>
                      ) : (
                        <span className="tag-tech w inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
                          <span>Aguardando ART</span>
                        </span>
                      )}
                    </td>

                    {/* Botão Publicar no Site */}
                    {!isCliente && (
                      <td className="py-3 px-4 align-top">
                        {isFinalizado || temPdfAssinado ? (
                          estaPublicadoNoSite ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/30">
                                <Globe className="w-3 h-3" />
                                <span>Publicado ✓</span>
                              </span>
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => setLaudoParaPublicar(laudo)}
                                  className="text-[11px] font-semibold text-[var(--blue)] hover:underline cursor-pointer"
                                >
                                  Editar foto/título
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDespublicarDoSite(laudo)}
                                  className="text-[11px] font-semibold text-[var(--muted)] hover:text-rose-600 underline cursor-pointer"
                                >
                                  Remover
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setLaudoParaPublicar(laudo)}
                              className="btn-tech sm text-xs py-1 px-2.5 inline-flex items-center gap-1"
                              title="Escolher foto e publicar este trabalho na página inicial pública"
                            >
                              <Globe className="w-3 h-3" />
                              <span>Publicar no site</span>
                            </button>
                          )
                        ) : (
                          <span className="text-[var(--muted)] text-xs">—</span>
                        )}
                      </td>
                    )}

                    {/* Quick actions */}
                    <td className="py-3 px-4 align-top text-right space-x-1 whitespace-nowrap">
                      {!isCliente && (
                        <button
                          type="button"
                          onClick={() => {
                            setLaudoParaAnexarPdf(laudo);
                            setModalPdfAssinadoAberto(true);
                          }}
                          className={`btn-tech sm text-xs py-1 px-2 ${
                            temPdfAssinado
                              ? 'text-emerald-600 border-emerald-500/40'
                              : 'text-[var(--blue)]'
                          }`}
                          title={temPdfAssinado ? 'Gerenciar / substituir PDF assinado' : 'Anexar PDF já finalizado e assinado'}
                        >
                          <FileUp className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {temPdfAssinado && (
                        <button
                          type="button"
                          onClick={() => setLaudoVisualizandoPdfAssinado(laudo)}
                          className="btn-tech sm text-xs py-1 px-2"
                          title="Visualizar PDF assinado anexado"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {!isCliente && (
                        <>
                          <button
                            type="button"
                            onClick={() => setLaudoRenomeando(laudo)}
                            className="btn-tech sm text-xs py-1 px-2"
                            title="Editar nome/número e tipo do laudo"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setLaudoExportandoPdf(laudo)}
                            className="btn-tech sm text-xs py-1 px-2"
                            title="Exportar documento PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setLaudoParaExcluir(laudo)}
                            className="btn-tech sm text-xs py-1 px-2 text-rose-500 hover:text-rose-700 hover:border-rose-300 hover:bg-rose-50/10 cursor-pointer"
                            title="Excluir este laudo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}

              {laudosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={isCliente ? 5 : 6} className="text-center py-12 text-[var(--muted)]">
                    Nenhum laudo encontrado com os filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Novo Laudo */}
      {modalNovoAberto && !isCliente && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)] backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl">
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
              <div>
                <h2 className="text-[18px] font-bold">Novo laudo</h2>
                <p className="text-[var(--muted)] text-[12.5px] mt-0.5">
                  Escolha o serviço, o cliente e o ativo periciado. O texto técnico do laudo é gerado no Agent IA VL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalNovoAberto(false);
                  setSearchParams({});
                }}
                className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 overflow-y-auto">

                <label className="block text-[12px] font-semibold">
                  <span className="mb-1 block">Número do laudo</span>
                  <input
                    value={novoNumero}
                    onChange={(e) => { setNovoNumero(e.target.value); setErroNumeroNovo(null); }}
                    placeholder={`${gerarNumeroLaudo()} (padrão, deixe em branco para usar)`}
                    className={`w-full p-2.5 border rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium ${erroNumeroNovo ? 'border-rose-500' : 'border-[var(--line)]'}`}
                  />
                  {erroNumeroNovo && <span className="text-xs text-rose-500 font-semibold mt-1 block">{erroNumeroNovo}</span>}
                </label>

                {/* 1. Especialidade (7 core services) */}
                <label className="block text-[12px] font-semibold">
                  <span className="mb-1 block">Especialidade</span>
                  <select
                    value={categoriaIndex}
                    onChange={(e) => {
                      const idx = parseInt(e.target.value, 10);
                      setCategoriaIndex(idx);
                      setSubtipoIndex(0);
                    }}
                    className="w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium"
                  >
                    {servicosCatalogo.map((serv, idx) => (
                      <option key={serv.id || idx} value={idx}>
                        {serv.nome} ({serv.norma})
                      </option>
                    ))}
                  </select>
                </label>

                {/* 2. Subtipo técnico */}
                <label className="block text-[12px] font-semibold">
                  <span className="mb-1 block">Modelo de laudo / subtipo técnico</span>
                  <select
                    value={subtipoIndex}
                    onChange={(e) => setSubtipoIndex(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)] font-medium"
                  >
                    {servicosCatalogo[categoriaIndex]?.subtipos.map((sub, sIdx) => (
                      <option key={sub.id || sIdx} value={sIdx}>
                        {sub.nome}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Template Info Card */}
                {(() => {
                  const activeCat = servicosCatalogo[categoriaIndex] || servicosCatalogo[0];
                  const activeSub = activeCat?.subtipos[subtipoIndex] || activeCat?.subtipos[0];
                  if (!activeSub) return null;
                  return (
                    <div className="p-3.5 rounded-lg border border-[var(--blue)]/30 bg-[var(--blue)]/5 space-y-1.5 text-xs sm:text-sm">
                      <div className="flex items-center justify-between font-semibold text-[var(--blue)]">
                        <span>Norma: {activeSub.normaRef}</span>
                      </div>
                      <p className="text-[var(--muted)] text-[12.5px] leading-relaxed">
                        {activeSub.detalhe}
                      </p>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block text-[12px] font-semibold">
                    <span className="mb-1 block">Cliente contratante *</span>
                    <select
                      value={novoClienteId}
                      onChange={(e) => {
                        setNovoClienteId(e.target.value);
                        setNovoAtivoId('');
                        setErroClienteNovo(null);
                        setErroAtivoNovo(null);
                      }}
                      className={`w-full p-2.5 border rounded-lg bg-[var(--paper)] text-[var(--ink)] ${
                        erroClienteNovo ? 'border-rose-500' : 'border-[var(--line)]'
                      }`}
                    >
                      <option value="">Selecione um cliente cadastrado...</option>
                      {clientes.map(c => (
                        <option key={c.id} value={c.id}>{c.nomeFantasia || c.razaoSocial}</option>
                      ))}
                    </select>
                    {erroClienteNovo && (
                      <span className="text-xs text-rose-500 font-semibold mt-1 block">
                        {erroClienteNovo}
                      </span>
                    )}
                  </label>

                  <label className="block text-[12px] font-semibold">
                    <span className="mb-1 block">Data da vistoria</span>
                    <input
                      type="date"
                      value={novaData}
                      onChange={(e) => setNovaData(e.target.value)}
                      className="w-full p-2.5 border border-[var(--line)] rounded-lg bg-[var(--paper)] text-[var(--ink)]"
                    />
                  </label>
                </div>

                {/* Dados Automáticos do Cliente para o Laudo */}
                {(() => {
                  const cliSel = clientes.find(c => c.id === (novoClienteId || clientes[0]?.id));
                  if (!cliSel) return null;
                  return (
                    <div className="p-2.5 rounded-lg bg-[var(--paper)] border border-[var(--line)] text-xs flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[var(--muted)]">CNPJ/CPF:</span>
                        <strong className="text-[var(--ink)] font-mono font-bold">
                          {cliSel.cpfCnpj || cliSel.cnpj || 'Não informado'}
                        </strong>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[var(--muted)]">Principal Contato:</span>
                        <strong className="text-[var(--ink)] font-semibold">
                          {cliSel.contatos?.[0]?.nome || 'Diretoria Técnica'}
                        </strong>
                        {cliSel.contatos?.[0]?.cargo && (
                          <span className="text-[10px] text-[var(--blue)]">
                            ({cliSel.contatos[0].cargo})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <label className="block text-[12px] font-semibold">Ativo periciado *</label>
                    <Link to="/admin/ativos" className="text-[11px] font-medium text-[var(--blue)] hover:underline">
                      Gerenciar ativos
                    </Link>
                  </div>

                  <select
                    value={novoAtivoId}
                    onChange={(e) => {
                      setNovoAtivoId(e.target.value);
                      setErroAtivoNovo(null);
                    }}
                    disabled={ativosDoCliente.length === 0}
                    className={`w-full p-2.5 border rounded-lg bg-[var(--paper)] text-[var(--ink)] text-[13px] disabled:opacity-60 ${
                      erroAtivoNovo ? 'border-rose-500' : 'border-[var(--line)]'
                    }`}
                  >
                    <option value="">
                      {ativosDoCliente.length === 0
                        ? 'Nenhum ativo cadastrado para este cliente'
                        : 'Selecione um ativo cadastrado...'}
                    </option>
                    {ativosDoCliente.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.identificacao} — {a.tipo}{a.fabricante ? ` · ${a.fabricante}` : ''}{a.modelo ? ` ${a.modelo}` : ''}
                      </option>
                    ))}
                  </select>

                  {erroAtivoNovo && (
                    <span className="text-xs text-rose-500 font-semibold mt-1 block">
                      {erroAtivoNovo}
                    </span>
                  )}

                  {ativosDoCliente.length === 0 && (
                    <p className="text-[11.5px] text-[var(--muted)] mt-1">
                      Cadastre o ativo em{' '}
                      <Link to="/admin/ativos" className="text-[var(--blue)] font-semibold hover:underline">
                        Ativos
                      </Link>{' '}
                      para poder abrir o laudo.
                    </p>
                  )}

                  {(() => {
                    const ativoSel = ativosDoCliente.find((a) => a.id === novoAtivoId);
                    if (!ativoSel) return null;
                    return (
                      <div className="mt-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-[11.5px] text-[var(--muted)] grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                        <span><b className="text-[var(--ink)] font-semibold">Tipo:</b> {ativoSel.tipo}</span>
                        <span><b className="text-[var(--ink)] font-semibold">Fabricante:</b> {ativoSel.fabricante}</span>
                        <span><b className="text-[var(--ink)] font-semibold">Modelo:</b> {ativoSel.modelo || '—'}</span>
                        <span><b className="text-[var(--ink)] font-semibold">Série:</b> {ativoSel.numeroSerie || '—'}</span>
                        <span><b className="text-[var(--ink)] font-semibold">Capacidade:</b> {ativoSel.capacidade || '—'}</span>
                        <span><b className="text-[var(--ink)] font-semibold">Local:</b> {ativoSel.localizacao || '—'}</span>
                      </div>
                    );
                  })()}
                </div>

            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4 border-t border-[var(--line)]">
              <p className="text-[11.5px] text-[var(--muted)] sm:mr-auto">
                O laudo é criado como rascunho. A ART só é emitida após a revisão técnica.
              </p>
              <button
                type="button"
                onClick={() => {
                  setModalNovoAberto(false);
                  setSearchParams({});
                }}
                className="px-3.5 py-2 rounded-lg border border-[var(--line)] text-[12.5px] font-semibold text-[var(--ink)] hover:bg-[var(--paper)] cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarNovoLaudo}
                className="px-3.5 py-2 rounded-lg bg-[var(--blue)] text-[var(--onblue)] text-[12.5px] font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Salvar rascunho
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmação de Exclusão de Laudo */}
      {laudoParaExcluir && !isCliente && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)] backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-rose-100 text-rose-600">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[18px] font-bold text-[var(--ink)]">Excluir Laudo Técnico</h2>
                  <p className="text-xs text-[var(--muted)]">Confirmação de exclusão</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLaudoParaExcluir(null)}
                className="p-1 rounded text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <p className="text-[var(--ink)]">
                Tem certeza de que deseja excluir permanentemente este laudo?
              </p>

              <div className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--line)] space-y-1 text-xs">
                <div><strong>Número:</strong> <span className="font-mono">{laudoParaExcluir.numero}</span></div>
                <div><strong>Tipo:</strong> {laudoParaExcluir.tipo}</div>
                <div><strong>Status:</strong> {laudoParaExcluir.status === 'finalizado' ? 'ART emitida / Concluído' : laudoParaExcluir.status === 'em_andamento' ? 'Em elaboração' : 'Pendente / Rascunho'}</div>
                <div><strong>Criado em:</strong> {new Date(laudoParaExcluir.criadoEm || Date.now()).toLocaleDateString('pt-BR')}</div>
              </div>

              <p className="text-xs text-rose-500 font-medium">
                Esta ação removerá este laudo permanentemente do banco de dados e do painel técnico.
              </p>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-[var(--line)]">
              <button
                type="button"
                onClick={() => setLaudoParaExcluir(null)}
                className="btn-tech text-sm px-4 py-2"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const idParaRemover = laudoParaExcluir.id;
                  removerLaudo(idParaRemover);
                  setLaudoParaExcluir(null);
                  showToast('Laudo excluído com sucesso!');
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors cursor-pointer shadow-xs"
              >
                Sim, excluir laudo
              </button>
            </div>
          </div>
        </div>
      )}

      {laudoRenomeando && !isCliente && (
        <RenomearLaudoModal
          laudo={laudoRenomeando}
          onClose={() => setLaudoRenomeando(null)}
          onSalvo={showToast}
        />
      )}

      {/* PDF Export Modal */}
      {laudoExportandoPdf && !isCliente && (
        <LaudoPdfExportModal
          isOpen={true}
          laudo={laudoExportandoPdf}
          onClose={() => setLaudoExportandoPdf(null)}
        />
      )}

      {/* Modal: Anexar Laudo Finalizado e Assinado (PDF) */}
      <AnexarLaudoAssinadoModal
        isOpen={modalPdfAssinadoAberto && !isCliente}
        laudoExistente={laudoParaAnexarPdf}
        clientes={clientes}
        ativos={ativos}
        gerarNumeroLaudo={gerarNumeroLaudo}
        onClose={() => {
          setModalPdfAssinadoAberto(false);
          setLaudoParaAnexarPdf(null);
        }}
        onCriarComPdf={criarNovoLaudo}
        onAtualizarLaudoPdf={atualizarLaudo}
        onSuccessToast={showToast}
      />

      {/* Modal: Visualizador In-App do PDF Assinado */}
      {laudoParaEnviar && (
        <EnviarLaudoClienteModal laudo={laudoParaEnviar} onClose={() => setLaudoParaEnviar(null)} />
      )}
      {laudoAnexosId && !isCliente && (
        <AnexosVerificacaoModal laudo={laudos.find((l) => l.id === laudoAnexosId) || null} onClose={() => setLaudoAnexosId(null)} />
      )}

      {laudoVisualizandoPdfAssinado && laudoVisualizandoPdfAssinado.laudoAssinadoPdfUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.78)] backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLaudoVisualizandoPdfAssinado(null);
          }}
        >
          <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--line)] bg-[var(--paper)]">
              <div className="min-w-0">
                <h3 className="text-[17px] font-bold truncate">
                  {laudoVisualizandoPdfAssinado.numero} · {laudoVisualizandoPdfAssinado.laudoAssinadoPdfNome || 'Laudo Assinado.pdf'}
                </h3>
                <p className="text-xs text-[var(--muted)] truncate">
                  {laudoVisualizandoPdfAssinado.tipo}
                  {laudoVisualizandoPdfAssinado.artNumero ? ` · ART ${laudoVisualizandoPdfAssinado.artNumero}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {pdfPreviewSrc && (
                  <a
                    href={
                      pdfPreviewSrc.startsWith('blob:')
                        ? pdfPreviewSrc
                        : pdfPreviewSrc.includes('/api/')
                          ? `${pdfPreviewSrc}${pdfPreviewSrc.includes('?') ? '&' : '?'}download=1&nome=${encodeURIComponent(
                              laudoVisualizandoPdfAssinado.laudoAssinadoPdfNome || `${laudoVisualizandoPdfAssinado.numero}-assinado.pdf`
                            )}`
                          : pdfPreviewSrc
                    }
                    download={laudoVisualizandoPdfAssinado.laudoAssinadoPdfNome || `${laudoVisualizandoPdfAssinado.numero}-assinado.pdf`}
                    target={pdfPreviewSrc.startsWith('http') ? '_blank' : undefined}
                    rel={pdfPreviewSrc.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="btn-tech pri sm text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar PDF</span>
                  </a>
                )}
                {!isCliente && (
                  <button
                    type="button"
                    onClick={() => {
                      const alvo = laudoVisualizandoPdfAssinado;
                      setLaudoVisualizandoPdfAssinado(null);
                      setLaudoParaAnexarPdf(alvo);
                      setModalPdfAssinadoAberto(true);
                    }}
                    className="btn-tech sm text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Substituir</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLaudoVisualizandoPdfAssinado(null)}
                  className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
                  aria-label="Fechar visualizador"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-900/10 flex items-center justify-center">
              {pdfPreviewErro ? (
                <div className="p-6 text-center text-sm text-rose-500 font-semibold">
                  {pdfPreviewErro}
                </div>
              ) : pdfPreviewSrc ? (
                <iframe
                  src={pdfPreviewSrc}
                  title={`PDF Assinado ${laudoVisualizandoPdfAssinado.numero}`}
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="p-6 text-sm text-[var(--muted)]">Carregando PDF...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Publicar no site com escolha de foto e título */}
      <PublicarNoSiteModal
        isOpen={Boolean(laudoParaPublicar) && !isCliente}
        laudo={laudoParaPublicar}
        cliente={clientes.find(c => c.id === laudoParaPublicar?.clienteId)}
        publicacaoExistente={laudoParaPublicar ? publicacoesMap[laudoParaPublicar.id] : null}
        onClose={() => setLaudoParaPublicar(null)}
        onConfirm={handleConfirmarPublicarNoSite}
      />
        </>
      )}

    </div>
  );
};
