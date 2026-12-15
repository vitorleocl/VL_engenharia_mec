import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, Copy, Check, FileText, ExternalLink, Film, ShieldCheck, AlertTriangle } from 'lucide-react';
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

  const toneColors = {
    ok: { bg: '#ECFDF5', border: '#A7F3D0', text: '#065F46', dot: '#059669' },
    warn: { bg: '#FFFBEB', border: '#FDE68A', text: '#92400E', dot: '#D97706' },
    bad: { bg: '#FEF2F2', border: '#FECACA', text: '#991B1B', dot: '#DC2626' },
  };

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ backgroundColor: '#F7F6F2', color: '#111827', fontFamily: "var(--b), system-ui, sans-serif" }}>
      {/* Header */}
      <header className="sticky top-0 z-20 border-b" style={{ borderColor: '#E7E5E4', backgroundColor: 'rgba(247,246,242,0.92)', backdropFilter: 'blur(8px)' }}>
        <div className="max-w-[640px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <a href="/" aria-label="VL Engenharia Mecânica, página inicial" className="shrink-0">
            <VlLogoVector className="h-6 sm:h-7 w-auto" style={{ width: '120px', height: '24px' }} />
          </a>
          <span className="text-[11px] sm:text-[12px] font-semibold tracking-[0.08em] uppercase" style={{ color: '#6B7280' }}>Verificação</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[640px] mx-auto px-4 sm:px-6 pt-6 pb-12">
        {codigoNormalizado && consultando && !laudo && (
          <div className="flex items-center gap-3 py-12 justify-center" role="status" aria-live="polite">
            <div className="w-5 h-5 border-2 border-[#0F766E] border-t-transparent rounded-full animate-spin" />
            <p className="text-[15px]" style={{ color: '#6B7280' }}>Consultando registro…</p>
          </div>
        )}

        {codigoNormalizado && laudo && (
          <>
            {/* Hero status card */}
            <div className="rounded-2xl overflow-hidden border" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.14em] uppercase" style={{ color: '#6B7280' }}>Laudo técnico</p>
                    <h1 className="mt-1 text-[26px] sm:text-[32px] leading-[1.1] font-extrabold tracking-tight" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#111827' }}>
                      {laudo.numero}
                    </h1>
                    <p className="mt-2 text-[14px] sm:text-[15px] leading-relaxed" style={{ color: '#4B5563' }}>{laudo.tipo}</p>
                  </div>
                  <div className="shrink-0">
                    {isAutentico ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold" style={{ backgroundColor: '#ECFDF5', color: '#065F46', border: '1px solid #A7F3D0' }}>
                        <ShieldCheck className="w-4 h-4" /> Autêntico
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold" style={{ backgroundColor: '#FFFBEB', color: '#92400E', border: '1px solid #FDE68A' }}>
                        <AlertTriangle className="w-4 h-4" /> Em emissão
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-4 text-[13.5px] leading-relaxed" style={{ color: '#6B7280' }}>
                  {isAutentico
                    ? 'Emitido pela VL Engenharia Mecânica, com ART registrada no CREA-PE.'
                    : 'Cadastrado pela VL Engenharia Mecânica, ainda sem emissão final com ART.'}
                </p>
              </div>

              {parecer && (
                <div className="px-5 sm:px-6 py-4 border-t" style={{ borderColor: '#E7E5E4', backgroundColor: toneColors[parecer.tone].bg }}>
                  <p className="text-[11px] font-bold tracking-[0.12em] uppercase" style={{ color: toneColors[parecer.tone].text }}>Conclusão técnica</p>
                  <p className="mt-1 text-[17px] sm:text-[18px] font-bold" style={{ color: toneColors[parecer.tone].text }}>{parecer.label}</p>
                  {laudo.justificativaParecer && (
                    <p className="mt-2 text-[14px] leading-relaxed" style={{ color: '#374151' }}>{laudo.justificativaParecer}</p>
                  )}
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="mt-6 flex gap-1 p-1 rounded-xl" style={{ backgroundColor: '#EDEDE9' }} role="tablist" aria-label="Seções do laudo">
              {([
                { key: 'resumo' as TabKey, label: 'Visão geral' },
                { key: 'documentos' as TabKey, label: `Documentos${pdfUrl || pdfDocs.length ? ` (${1 + pdfDocs.length})` : ''}` },
                { key: 'videos' as TabKey, label: `Vídeos${videoDocs.length ? ` (${videoDocs.length})` : ''}` },
              ]).map(t => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className="flex-1 px-3 py-2.5 rounded-lg text-[13px] sm:text-[14px] font-semibold transition-all"
                  style={tab === t.key
                    ? { backgroundColor: '#FFFFFF', color: '#111827', boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }
                    : { color: '#6B7280' }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab: Resumo */}
            {tab === 'resumo' && (
              <div className="mt-6 space-y-6">
                <section className="rounded-xl border p-5" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-4" style={{ color: '#6B7280' }}>Dados do laudo</h2>
                  <dl className="space-y-4">
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Tipo</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{laudo.tipo || '—'}</dd></div>
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Revisão</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{laudo.revisao || '00'}</dd></div>
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Data da vistoria</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{formatarData(laudo.dataInspecao) || '—'}</dd></div>
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Emissão</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{formatarData(laudo.emitidoEm) || (isEmitido ? '—' : 'Pendente')}</dd></div>
                  </dl>
                </section>

                <section className="rounded-xl border p-5" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-4" style={{ color: '#6B7280' }}>Contratante e equipamento</h2>
                  <dl className="space-y-4">
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Empresa</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{clienteNome || '—'}</dd></div>
                    {cnpjCliente && <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>CNPJ/CPF</dt><dd className="text-[14px] font-mono mt-0.5" style={{ color: '#111827' }}>{cnpjCliente}</dd></div>}
                    {laudo.localVistoria && <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Local</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{laudo.localVistoria}</dd></div>}
                    {ativoTag && <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Equipamento</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{ativoTag}</dd></div>}
                    {fabricanteModelo && <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Fabricante / Modelo</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{fabricanteModelo}</dd></div>}
                    {numeroSerieExibido && <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Nº de série / Chassi</dt><dd className="text-[14px] font-mono mt-0.5" style={{ color: '#111827' }}>{numeroSerieExibido}</dd></div>}
                  </dl>
                </section>

                <section className="rounded-xl border p-5" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                  <h2 className="text-[11px] font-bold tracking-[0.14em] uppercase mb-4" style={{ color: '#6B7280' }}>Responsável técnico</h2>
                  <dl className="space-y-4">
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Engenheiro</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{RT.nome}</dd></div>
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>Registro</dt><dd className="text-[15px] font-semibold mt-0.5" style={{ color: '#111827' }}>{RT.crea}</dd></div>
                    <div><dt className="text-[12px]" style={{ color: '#6B7280' }}>ART</dt><dd className="text-[14px] font-mono mt-0.5" style={{ color: '#111827' }}>{temArt ? laudo.artNumero : 'Ainda não registrada'}</dd></div>
                  </dl>
                </section>

                <button
                  type="button"
                  onClick={copiarCodigo}
                  className="w-full flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-left transition-colors"
                  style={{ borderColor: '#D1D5DB' }}
                  aria-label="Copiar código do laudo"
                >
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold tracking-[0.1em] uppercase" style={{ color: '#6B7280' }}>Código de verificação</span>
                    <span className="block font-mono font-semibold text-[15px] mt-1 truncate" style={{ color: '#111827' }}>{codigoExibido}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold shrink-0" style={{ color: '#0F766E' }}>
                    {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiado ? 'Copiado' : 'Copiar'}
                  </span>
                </button>
              </div>
            )}

            {/* Tab: Documentos */}
            {tab === 'documentos' && (
              <div className="mt-6 space-y-4">
                {pdfUrl ? (
                  <div className="rounded-xl border overflow-hidden" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                    <div className="flex items-center justify-between gap-3 px-4 py-4 border-b" style={{ borderColor: '#E7E5E4' }}>
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg" style={{ backgroundColor: '#F0FDFA' }}>
                          <FileText className="w-5 h-5" style={{ color: '#0F766E' }} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold truncate" style={{ color: '#111827' }}>{pdfNome}</p>
                          <p className="text-[12px]" style={{ color: '#6B7280' }}>Laudo assinado (PDF)</p>
                        </div>
                      </div>
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold shrink-0"
                        style={{ backgroundColor: '#0F766E', color: '#FFFFFF' }}
                      >
                        Abrir <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                    {/* Hide iframe on very small screens, show link only — better mobile UX */}
                    <div className="hidden sm:block">
                      <iframe
                        src={pdfUrl}
                        title={`Laudo ${laudo.numero} em PDF`}
                        className="w-full bg-white"
                        style={{ height: 'min(70vh, 720px)' }}
                      />
                    </div>
                    <div className="sm:hidden px-4 py-4" style={{ backgroundColor: '#F9FAFB' }}>
                      <p className="text-[13px]" style={{ color: '#6B7280' }}>Toque em “Abrir” para visualizar o PDF no seu dispositivo.</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border p-6 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                    <FileText className="w-10 h-10 mx-auto mb-3" style={{ color: '#9CA3AF' }} />
                    <p className="text-[14px]" style={{ color: '#6B7280' }}>Nenhum PDF do laudo anexado.</p>
                  </div>
                )}

                {pdfDocs.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold tracking-[0.14em] uppercase px-1" style={{ color: '#6B7280' }}>Outros documentos</p>
                    {pdfDocs.map((a, i) => (
                      <a
                        key={a.url + i}
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-xl border p-4 transition-colors"
                        style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}
                      >
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg" style={{ backgroundColor: '#F0FDFA' }}>
                          <FileText className="w-5 h-5" style={{ color: '#0F766E' }} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold truncate" style={{ color: '#111827' }}>{a.legenda || a.nome || `Documento ${i + 1}`}</span>
                          <span className="block text-[12px]" style={{ color: '#6B7280' }}>PDF · Abrir</span>
                        </span>
                        <ExternalLink className="w-4 h-4 shrink-0" style={{ color: '#9CA3AF' }} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Videos */}
            {tab === 'videos' && (
              <div className="mt-6 space-y-4">
                {videoDocs.length > 0 ? (
                  videoDocs.map((v, i) => (
                    <div key={v.url + i} className="rounded-xl border overflow-hidden" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                      <video controls playsInline preload="metadata" className="w-full bg-black aspect-video" aria-label={v.legenda || `Vídeo ${i + 1}`}>
                        <source src={v.url} />
                        <a href={v.url}>Abrir vídeo</a>
                      </video>
                      <div className="p-4">
                        <p className="text-[14px] font-semibold" style={{ color: '#111827' }}>{v.legenda || `Vídeo ${i + 1}`}</p>
                        <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-[13px] font-semibold" style={{ color: '#0F766E' }}>
                          Abrir em nova aba <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border p-6 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
                    <Film className="w-10 h-10 mx-auto mb-3" style={{ color: '#9CA3AF' }} />
                    <p className="text-[14px]" style={{ color: '#6B7280' }}>Nenhum vídeo anexado.</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Not found / empty state */}
        {codigoNormalizado && !laudo && !consultando && (
          <div className="rounded-2xl border p-6 sm:p-8 text-center" style={{ borderColor: '#E7E5E4', backgroundColor: '#FFFFFF' }}>
            <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center mb-4" style={{ backgroundColor: '#FEF2F2' }}>
              <AlertTriangle className="w-6 h-6" style={{ color: '#DC2626' }} />
            </div>
            <h2 className="text-[20px] font-bold" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#111827' }}>Laudo não encontrado</h2>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: '#6B7280' }}>
              Confira o código <span className="font-mono font-semibold" style={{ color: '#111827' }}>{codigoNormalizado}</span> ou entre em contato com a VL Engenharia.
            </p>
          </div>
        )}

        {!codigoNormalizado && (
          <div className="pt-4">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase mb-2" style={{ color: '#6B7280' }}>Verificação pública</p>
            <h1 className="text-[28px] sm:text-[36px] leading-[1.1] font-extrabold tracking-tight" style={{ fontFamily: "var(--d), system-ui, sans-serif", color: '#111827' }}>
              Verifique um laudo
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed max-w-md" style={{ color: '#4B5563' }}>
              Leia o QR code do documento ou digite o código impresso ao lado da assinatura.
            </p>
          </div>
        )}

        {/* Search */}
        {mostrarBusca && (
          <form onSubmit={(e) => e.preventDefault()} className="mt-8" role="search">
            <label htmlFor="codigo-laudo" className="sr-only">Código do laudo</label>
            <div className="relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#9CA3AF' }} />
              <input
                id="codigo-laudo"
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Código, ex.: VL-LTP-2026-0004"
                className="w-full h-14 pl-12 pr-4 rounded-xl border text-[16px] font-mono uppercase outline-none transition-colors"
                style={{ borderColor: '#D1D5DB', backgroundColor: '#FFFFFF', color: '#111827' }}
              />
            </div>
          </form>
        )}
        {!mostrarBusca && codigoNormalizado && (
          <button
            type="button"
            onClick={() => setBuscaAberta(true)}
            className="mt-6 text-[14px] font-semibold underline-offset-4 hover:underline"
            style={{ color: '#0F766E' }}
          >
            Verificar outro código
          </button>
        )}
      </main>

      <footer className="border-t py-6 px-4 text-center" style={{ borderColor: '#E7E5E4' }}>
        <a href="/" className="text-[14px] font-semibold" style={{ color: '#111827' }}>www.vlengenhariamecanica.com.br</a>
        <p className="mt-1.5 text-[13px]" style={{ color: '#6B7280' }}>
          <a href={RT.telefoneLink} style={{ color: '#6B7280' }}>{RT.telefone}</a> · Recife / Paulista, PE
        </p>
      </footer>
    </div>
  );
};
