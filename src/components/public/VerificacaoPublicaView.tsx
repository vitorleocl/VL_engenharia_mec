import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, Copy, Check, FileText, ExternalLink, Film, ShieldCheck, AlertTriangle, Download } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { VlLogoVector } from '../admin/PropostaViewerModal';

const RT = {
  nome: 'Eng. Vitor Leonardo Cordeiro Linhares',
  crea: 'CREA-PE 182229949-0',
  telefone: '(81) 98444-2592',
  telefoneLink: 'tel:+5581984442592',
};

const formatarData = (v?: string) => {
  if (!v) return '';
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v);
};

const PARECERES: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' }> = {
  liberado: { label: 'Liberado para operação', tone: 'ok' },
  liberado_restricoes: { label: 'Liberado com restrições', tone: 'warn' },
  nao_liberado: { label: 'Inapto para operação', tone: 'bad' },
};

type TabKey = 'resumo' | 'documentos' | 'videos';

export const VerificacaoPublicaView: React.FC = () => {
  const { codigo } = useParams<{ codigo?: string }>();
  const [searchParams] = useSearchParams();
  const { laudos, clientes, ativos } = useData();

  const [codigoInput, setCodigoInput] = useState<string>(codigo || searchParams.get('c') || '');
  const [tab, setTab] = useState<TabKey>('resumo');

  useEffect(() => {
    if (codigo) setCodigoInput(codigo);
  }, [codigo]);

  const codigoNormalizado = codigoInput.trim().toUpperCase();

  const laudoLocal = useMemo(() => {
    if (!codigoNormalizado) return null;
    const normalizar = (val?: string) =>
      (val || '').toUpperCase().replace(/^LAU-/, 'LAR-').replace(/[^A-Z0-9]/g, '');
    const alvoNorm = normalizar(codigoNormalizado);
    return laudos.find(l => {
      const matchVerif = l.codigoVerificacao?.toUpperCase() === codigoNormalizado;
      const matchNum = l.numero?.toUpperCase() === codigoNormalizado;
      const matchId = l.id?.toUpperCase() === codigoNormalizado;
      const matchNormVerif = normalizar(l.codigoVerificacao) === alvoNorm;
      const matchNormNum = normalizar(l.numero) === alvoNorm;
      return matchVerif || matchNum || matchId || matchNormVerif || matchNormNum;
    });
  }, [laudos, codigoNormalizado]);

  const [laudoRemoto, setLaudoRemoto] = useState<any | null>(null);
  const [consultando, setConsultando] = useState(false);
  useEffect(() => {
    setLaudoRemoto(null);
    if (!codigoNormalizado || laudoLocal) return;
    let ativoReq = true;
    const t = setTimeout(async () => {
      setConsultando(true);
      try {
        const r = await fetch('/api/verificar?codigo=' + encodeURIComponent(codigoNormalizado));
        const j = r.ok ? await r.json() : null;
        if (ativoReq) setLaudoRemoto(j?.encontrado ? j.laudo : null);
      } catch {
        if (ativoReq) setLaudoRemoto(null);
      } finally {
        if (ativoReq) setConsultando(false);
      }
    }, 350);
    return () => { ativoReq = false; clearTimeout(t); };
  }, [codigoNormalizado, laudoLocal]);

  const laudo: any = laudoLocal || laudoRemoto;

  const cliente = useMemo(() => {
    if (!laudo) return null;
    return clientes.find(c => c.id === laudo.clienteId || c.razaoSocial === laudo.clienteNome);
  }, [clientes, laudo]);

  const ativo = useMemo(() => {
    if (!laudo) return null;
    return ativos.find(a => a.id === laudo.ativoId || a.identificacao === laudo.ativoIdentificacao);
  }, [ativos, laudo]);

  const clienteNome = laudo?.clienteNome || cliente?.razaoSocial || '';
  const cnpjCliente = laudo?.clienteCnpj || cliente?.cpfCnpj || cliente?.cnpj || '';
  const ativoTag = laudo?.ativoIdentificacao || ativo?.identificacao || '';
  const fabricanteModelo = [laudo?.ativoFabricante || ativo?.fabricante, laudo?.ativoModelo || ativo?.modelo].filter(Boolean).join(' · ');
  const numeroSerieExibido = laudo?.ativoChassi || ativo?.chassi || laudo?.ativoNumeroSerie || ativo?.numeroSerie || '';

  const isEmitido = laudo?.status === 'finalizado';
  const temArt = Boolean(laudo?.artNumero && String(laudo.artNumero).trim() && laudo.artNumero !== 'Pendente');
  const isAutentico = Boolean(laudo && isEmitido && temArt);
  const parecer = laudo?.parecer ? PARECERES[laudo.parecer] : undefined;
  const codigoExibido = laudo?.codigoVerificacao || laudo?.numero || codigoNormalizado;

  const anexosFromApi: { url: string; legenda: string; tipo: string; nome?: string }[] = (laudoRemoto?.anexos
    || (laudoLocal?.anexosVerificacao || []).map((a: any) => ({ url: a.url, legenda: a.legenda || '', tipo: a.tipo || 'pdf', nome: a.nome || '' })))
    .filter((a: any) => a && typeof a.url === 'string');
  const videosLegacy: { url: string; legenda: string; tipo: string }[] = (laudoRemoto?.videos
    || (laudoLocal?.videosVerificacao || []).map((v: any) => ({ url: v.url, legenda: v.legenda || '', tipo: v.tipo || 'video/mp4' })))
    .filter((v: any) => v && typeof v.url === 'string');
  const anexosAll = [
    ...anexosFromApi,
    ...videosLegacy.map((v) => ({ url: v.url, legenda: v.legenda, tipo: 'video', nome: '' }))
  ];
  const pdfDocs = anexosAll.filter(a => a.tipo === 'pdf');
  const videoDocs = anexosAll.filter(a => a.tipo === 'video');
  const pdfUrl: string = laudoRemoto?.pdfUrl || (laudoLocal as any)?.laudoAssinadoPdfUrl || (laudoLocal as any)?.pdfUrl || '';
  const pdfNome: string = laudoRemoto?.pdfNome || (laudoLocal as any)?.laudoAssinadoPdfNome || 'Laudo técnico (PDF)';

  const [copiado, setCopiado] = useState(false);
  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(codigoExibido);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch { /* ignore */ }
  };

  const [buscaAberta, setBuscaAberta] = useState(!codigo && !searchParams.get('c'));
  const mostrarBusca = buscaAberta || !codigoNormalizado || (!laudo && !consultando);

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ background: 'linear-gradient(180deg, #F3F4F6 0%, #F8F7F4 40%, #F8F7F4 100%)', color: '#1c1c1a', fontFamily: "var(--b), system-ui, sans-serif" }}>
      {/* Header */}
      <header className="sticky top-0 z-20 border-b" style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)', boxShadow: '0 1px 0 rgba(0,0,0,0.04)' }}>
        <div className="max-w-[720px] mx-auto px-5 sm:px-8 h-[60px] flex items-center justify-between">
          <a href="/" aria-label="VL Engenharia Mecânica, página inicial" className="shrink-0">
            <VlLogoVector className="h-6 sm:h-7 w-auto" style={{ width: '120px', height: '24px' }} />
          </a>
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: '#6b7280' }}>
            Verificação
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[680px] mx-auto px-4 sm:px-6 pt-8 pb-16">
        {codigoNormalizado && consultando && !laudo && (
          <div className="flex flex-col items-center gap-4 py-20" role="status" aria-live="polite">
            <div className="w-8 h-8 border-2 border-[#0F5B4F] border-t-transparent rounded-full animate-spin" />
            <p className="text-[15px]" style={{ color: '#78716C' }}>Consultando registro…</p>
          </div>
        )}

        {codigoNormalizado && laudo && (
          <>
            {/* Hero */}
            <div className="mb-8">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {isAutentico ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold" style={{ backgroundColor: '#ECFDF5', color: '#065F46', border: '1px solid #A7F3D0' }}>
                    <ShieldCheck className="w-4 h-4" /> Laudo autêntico
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold" style={{ backgroundColor: '#FFFBEB', color: '#92400E', border: '1px solid #FDE68A' }}>
                    <AlertTriangle className="w-4 h-4" /> Em emissão
                  </span>
                )}
                {parecer && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold"
                    style={parecer.tone === 'ok' ? { backgroundColor: '#ECFDF5', color: '#065F46' } : parecer.tone === 'warn' ? { backgroundColor: '#FFFBEB', color: '#92400E' } : { backgroundColor: '#FEF2F2', color: '#991B1B' }}>
                    {parecer.label}
                  </span>
                )}
              </div>
              <p className="text-[12px] font-semibold tracking-[0.12em] uppercase mb-2" style={{ color: '#A8A29E' }}>Laudo técnico</p>
              <h1 className="text-[32px] sm:text-[44px] leading-[1.05] font-extrabold tracking-tight" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#1C1917' }}>
                {laudo.numero}
              </h1>
              <p className="mt-3 text-[16px] sm:text-[17px] leading-relaxed max-w-xl" style={{ color: '#44403C' }}>{laudo.tipo}</p>
              <p className="mt-4 text-[14px] leading-relaxed" style={{ color: '#78716C' }}>
                {isAutentico ? 'Emitido pela VL Engenharia Mecânica com ART registrada no CREA-PE.' : 'Cadastrado pela VL Engenharia Mecânica, aguardando emissão final com ART.'}
              </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b mb-8" style={{ borderColor: '#E7E5E4' }} role="tablist">
              {([
                { key: 'resumo' as TabKey, label: 'Visão geral' },
                { key: 'documentos' as TabKey, label: 'Documentos' },
                { key: 'videos' as TabKey, label: 'Vídeos' },
              ]).map(t => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className="px-4 sm:px-5 py-3 text-[13px] sm:text-[14px] font-semibold border-b-2 -mb-px transition-colors"
                  style={tab === t.key
                    ? { borderColor: '#0F5B4F', color: '#0F5B4F' }
                    : { borderColor: 'transparent', color: '#78716C' }}
                >
                  {t.label}
                  {t.key === 'documentos' && (pdfUrl || pdfDocs.length > 0) && <span className="ml-1.5 text-[11px] opacity-70">({(pdfUrl ? 1 : 0) + pdfDocs.length})</span>}
                  {t.key === 'videos' && videoDocs.length > 0 && <span className="ml-1.5 text-[11px] opacity-70">({videoDocs.length})</span>}
                </button>
              ))}
            </div>

            {/* Tab: Resumo */}
            {tab === 'resumo' && (
              <div className="grid gap-6">
                <div className="rounded-2xl border p-5 sm:p-6" style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-5" style={{ color: '#A8A29E' }}>Dados do laudo</h2>
                  <div className="grid sm:grid-cols-2 gap-5">
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Tipo</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{laudo.tipo || '—'}</p></div>
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Revisão</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{laudo.revisao || '00'}</p></div>
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Data da vistoria</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{formatarData(laudo.dataInspecao) || '—'}</p></div>
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Data de emissão</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{formatarData(laudo.emitidoEm) || (isEmitido ? '—' : 'Pendente')}</p></div>
                  </div>
                </div>

                <div className="rounded-2xl border p-5 sm:p-6" style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-5" style={{ color: '#A8A29E' }}>Contratante e equipamento</h2>
                  <div className="space-y-4">
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Empresa</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{clienteNome || '—'}</p></div>
                    {cnpjCliente && <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>CNPJ/CPF</p><p className="text-[14px] font-mono" style={{ color: '#1C1917' }}>{cnpjCliente}</p></div>}
                    {laudo.localVistoria && <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Local</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{laudo.localVistoria}</p></div>}
                    {ativoTag && <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Equipamento</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{ativoTag}</p></div>}
                    {fabricanteModelo && <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Fabricante / Modelo</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{fabricanteModelo}</p></div>}
                    {numeroSerieExibido && <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Nº de série / Chassi</p><p className="text-[14px] font-mono" style={{ color: '#1C1917' }}>{numeroSerieExibido}</p></div>}
                  </div>
                </div>

                <div className="rounded-2xl border p-5 sm:p-6" style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-5" style={{ color: '#A8A29E' }}>Responsável técnico</h2>
                  <div className="grid sm:grid-cols-3 gap-5">
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Engenheiro</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{RT.nome}</p></div>
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>Registro</p><p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{RT.crea}</p></div>
                    <div><p className="text-[12px] mb-1" style={{ color: '#78716C' }}>ART</p><p className="text-[14px] font-mono font-semibold" style={{ color: '#1C1917' }}>{temArt ? laudo.artNumero : 'Pendente'}</p></div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={copiarCodigo}
                  className="w-full flex items-center justify-between gap-4 rounded-2xl border-2 border-dashed px-5 py-5 text-left transition-colors hover:border-[#0D9488]"
                  style={{ borderColor: '#D6D3D1', backgroundColor: '#FFFFFF' }}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.12em] uppercase" style={{ color: '#A8A29E' }}>Código de verificação</p>
                    <p className="mt-1 font-mono text-[16px] sm:text-[18px] font-semibold truncate" style={{ color: '#1C1917' }}>{codigoExibido}</p>
                  </div>
                  <span className="flex items-center gap-2 text-[13px] font-semibold shrink-0 px-3 py-2 rounded-lg" style={{ color: '#0F766E', backgroundColor: '#F0FDFA' }}>
                    {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiado ? 'Copiado' : 'Copiar'}
                  </span>
                </button>
              </div>
            )}

            {/* Tab: Documentos */}
            {tab === 'documentos' && (
              <div className="space-y-4">
                {pdfUrl ? (
                  <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#FFFFFF', boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.03)' }}>
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <span className="flex items-center justify-center w-12 h-12 rounded-xl shrink-0" style={{ backgroundColor: '#eef5f3' }}>
                            <FileText className="w-6 h-6" style={{ color: '#0F5B4F' }} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[16px] font-semibold" style={{ color: '#1C1917' }}>{pdfNome}</p>
                            <p className="text-[13px] mt-1" style={{ color: '#78716C' }}>Laudo assinado em PDF</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-semibold"
                            style={{ backgroundColor: '#0F5B4F', color: '#FFFFFF' }}
                          >
                            Abrir <ExternalLink className="w-4 h-4" />
                          </a>
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-semibold border"
                            style={{ borderColor: '#d6d3d1', color: '#44403c', backgroundColor: '#FFFFFF' }}
                          >
                            Baixar <Download className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    </div>
                    <div className="hidden sm:block border-t" style={{ borderColor: '#E7E5E4' }}>
                      <iframe src={pdfUrl} title={`Laudo ${laudo.numero} em PDF`} className="w-full bg-white" style={{ height: 'min(70vh, 720px)' }} />
                    </div>
                    <div className="sm:hidden px-5 pb-5">
                      <p className="text-[13px] rounded-lg p-3" style={{ backgroundColor: '#F5F5F4', color: '#57534E' }}>No celular, use <strong>Abrir</strong> ou <strong>Baixar</strong> para visualizar o documento.</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border p-10 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                    <FileText className="w-12 h-12 mx-auto mb-4" style={{ color: '#D6D3D1' }} />
                    <p className="text-[15px]" style={{ color: '#78716C' }}>Nenhum PDF do laudo anexado.</p>
                  </div>
                )}

                {pdfDocs.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] font-bold tracking-[0.14em] uppercase px-1" style={{ color: '#A8A29E' }}>Outros documentos</p>
                    {pdfDocs.map((a, i) => (
                      <div key={a.url + i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 sm:p-5" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex items-center justify-center w-10 h-10 rounded-lg shrink-0" style={{ backgroundColor: '#eef5f3' }}>
                            <FileText className="w-5 h-5" style={{ color: '#0F5B4F' }} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold truncate" style={{ color: '#1C1917' }}>{a.legenda || a.nome || `Documento ${i + 1}`}</p>
                            <p className="text-[12px]" style={{ color: '#78716C' }}>PDF</p>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold" style={{ backgroundColor: '#0F5B4F', color: '#FFFFFF' }}>
                            Abrir <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold border" style={{ borderColor: '#d6d3d1', color: '#44403c', backgroundColor: '#FFFFFF' }}>
                            Baixar <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Videos */}
            {tab === 'videos' && (
              <div className="space-y-4">
                {videoDocs.length > 0 ? (
                  videoDocs.map((v, i) => (
                    <div key={v.url + i} className="rounded-2xl border overflow-hidden" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                      <video controls playsInline preload="metadata" className="w-full bg-black aspect-video" aria-label={v.legenda || `Vídeo ${i + 1}`}>
                        <source src={v.url} />
                        <a href={v.url}>Abrir vídeo</a>
                      </video>
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <p className="text-[15px] font-semibold" style={{ color: '#1C1917' }}>{v.legenda || `Vídeo ${i + 1}`}</p>
                        <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold w-fit" style={{ color: '#0F5B4F' }}>
                          Abrir em nova aba <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border p-10 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                    <Film className="w-12 h-12 mx-auto mb-4" style={{ color: '#D6D3D1' }} />
                    <p className="text-[15px]" style={{ color: '#78716C' }}>Nenhum vídeo anexado.</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Not found */}
        {codigoNormalizado && !laudo && !consultando && (
          <div className="rounded-2xl border p-8 sm:p-12 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
            <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center mb-5" style={{ backgroundColor: '#FEF2F2' }}>
              <AlertTriangle className="w-7 h-7" style={{ color: '#DC2626' }} />
            </div>
            <h2 className="text-[22px] sm:text-[26px] font-bold" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#1C1917' }}>Laudo não encontrado</h2>
            <p className="mt-3 text-[15px] leading-relaxed max-w-md mx-auto" style={{ color: '#78716C' }}>
              Confira o código <span className="font-mono font-semibold" style={{ color: '#1C1917' }}>{codigoNormalizado}</span> ou entre em contato com a VL Engenharia.
            </p>
          </div>
        )}

        {!codigoNormalizado && (
          <div className="pt-8 sm:pt-12">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase mb-3" style={{ color: '#A8A29E' }}>Verificação pública</p>
            <h1 className="text-[36px] sm:text-[48px] leading-[1.05] font-extrabold tracking-tight" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#1C1917' }}>
              Verifique<br className="hidden sm:block" /> um laudo
            </h1>
            <p className="mt-5 text-[16px] sm:text-[17px] leading-relaxed max-w-lg" style={{ color: '#57534E' }}>
              Leia o QR code do documento ou digite o código impresso ao lado da assinatura para confirmar a autenticidade.
            </p>
          </div>
        )}

        {mostrarBusca && (
          <form onSubmit={(e) => e.preventDefault()} className="mt-10" role="search">
            <label htmlFor="codigo-laudo" className="block text-[12px] font-semibold tracking-wide uppercase mb-2" style={{ color: '#78716C' }}>Código do laudo</label>
            <div className="relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#A8A29E' }} />
              <input
                id="codigo-laudo"
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Ex.: VL-LTP-2026-0004"
                className="w-full h-14 pl-12 pr-4 rounded-xl border text-[16px] font-mono uppercase outline-none transition-colors focus:ring-2 focus:ring-[#0F5B4F]/20"
                style={{ borderColor: '#d6d3d1', backgroundColor: '#FFFFFF', color: '#1c1c1a' }}
              />
            </div>
          </form>
        )}
        {!mostrarBusca && codigoNormalizado && (
          <button
            type="button"
            onClick={() => setBuscaAberta(true)}
            className="mt-8 text-[14px] font-semibold underline-offset-4 hover:underline"
            style={{ color: '#0F5B4F' }}
          >
            Verificar outro código
          </button>
        )}
      </main>

      <footer className="border-t py-8 px-4" style={{ borderColor: '#E7E5E4' }}>
        <div className="max-w-[680px] mx-auto text-center">
          <a href="/" className="text-[14px] font-semibold" style={{ color: '#1C1917' }}>www.vlengenhariamecanica.com.br</a>
          <p className="mt-2 text-[13px]" style={{ color: '#78716C' }}>
            <a href={RT.telefoneLink} style={{ color: '#78716C' }}>{RT.telefone}</a> · Recife / Paulista, PE
          </p>
        </div>
      </footer>
    </div>
  );
};
