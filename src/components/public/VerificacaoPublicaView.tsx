import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, Copy, Check, FileText, ExternalLink, Film } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { VlLogoVector } from '../admin/PropostaViewerModal';

/* Dados públicos do responsável técnico, os mesmos impressos no PDF do laudo. */
const RT = {
  nome: 'Eng. Vitor Leonardo Cordeiro Linhares',
  crea: 'CREA-PE 182229949-0',
  telefone: '(81) 98444-2592',
  telefoneLink: 'tel:+5581984442592',
};

/* "2026-11-19" ou ISO completo → "19/11/2026". Outros formatos passam como vieram. */
const formatarData = (v?: string) => {
  if (!v) return '';
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v);
};

const PARECERES: Record<string, { label: string; cor: string }> = {
  liberado: { label: 'Liberado para operação', cor: '#15803D' },
  liberado_restricoes: { label: 'Liberado com restrições', cor: '#B45309' },
  nao_liberado: { label: 'Inapto para operação', cor: '#B91C1C' },
};

const Linha: React.FC<{ rotulo: string; valor?: React.ReactNode; mono?: boolean }> = ({ rotulo, valor, mono }) =>
  valor ? (
    <div className="py-3 border-b border-[var(--line)] last:border-0">
      <dt className="text-[12.5px] text-[var(--muted)]">{rotulo}</dt>
      <dd className={`text-[15px] text-[var(--ink)] font-semibold leading-snug mt-0.5 break-words ${mono ? 'font-mono text-[14px]' : ''}`}>{valor}</dd>
    </div>
  ) : null;

const Bloco: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <section className="pt-6">
    <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] mb-1">{titulo}</h2>
    <dl>{children}</dl>
  </section>
);

export const VerificacaoPublicaView: React.FC = () => {
  const { codigo } = useParams<{ codigo?: string }>();
  const [searchParams] = useSearchParams();
  const { laudos, clientes, ativos } = useData();

  const [codigoInput, setCodigoInput] = useState<string>(codigo || searchParams.get('c') || '');

  useEffect(() => {
    if (codigo) {
      setCodigoInput(codigo);
    }
  }, [codigo]);

  const codigoNormalizado = codigoInput.trim().toUpperCase();

  // Busca o laudo pelo código de verificação ou pelo número do laudo
  const laudoLocal = useMemo(() => {
    if (!codigoNormalizado) return null;
    const normalizar = (val?: string) =>
      (val || '')
        .toUpperCase()
        .replace(/^LAU-/, 'LAR-')
        .replace(/[^A-Z0-9]/g, '');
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

  // Quem escaneia o QR code não está logado: sem laudo local, consulta o servidor.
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
  // ART válida = número informado. O arquivo da ART não é exigido: o laudo assinado é anexado à parte.
  const temArt = Boolean(laudo?.artNumero && String(laudo.artNumero).trim() && laudo.artNumero !== 'Pendente');
  const isAutentico = Boolean(laudo && isEmitido && temArt);
  const parecer = laudo?.parecer ? PARECERES[laudo.parecer] : undefined;
  const codigoExibido = laudo?.codigoVerificacao || laudo?.numero || codigoNormalizado;
  const videos: { url: string; legenda: string; tipo: string }[] = (laudoRemoto?.videos
    || (laudoLocal?.videosVerificacao || []).map((v: any) => ({ url: v.url, legenda: v.legenda || '', tipo: v.tipo || 'video/mp4' })))
    .filter((v: any) => v && typeof v.url === 'string');
  const anexos: { url: string; legenda: string; tipo: string; nome?: string }[] = (laudoRemoto?.anexos
    || (laudoLocal?.anexosVerificacao || []).map((a: any) => ({ url: a.url, legenda: a.legenda || '', tipo: a.tipo || 'pdf', nome: a.nome || '' })))
    .filter((a: any) => a && typeof a.url === 'string');
  const pdfUrl: string = laudoRemoto?.pdfUrl || (laudoLocal as any)?.laudoAssinadoPdfUrl || (laudoLocal as any)?.pdfUrl || '';
  const pdfNome: string = laudoRemoto?.pdfNome || (laudoLocal as any)?.laudoAssinadoPdfNome || 'Laudo técnico (PDF)';

  const [copiado, setCopiado] = useState(false);
  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(codigoExibido);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch { /* sem permissão de área de transferência: ignora */ }
  };

  const [buscaAberta, setBuscaAberta] = useState(!codigo && !searchParams.get('c'));
  const mostrarBusca = buscaAberta || !codigoNormalizado || (!laudo && !consultando);

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--ink)] flex flex-col font-[family-name:var(--b)]">
      <header className="border-b border-[var(--line)] bg-[var(--card)]/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[560px] mx-auto px-4 sm:px-5 h-14 flex items-center justify-between">
          <a href="/" aria-label="VL Engenharia Mecânica, página inicial" className="shrink-0">
            <VlLogoVector className="h-7 w-auto" style={{ width: '128px', height: '25px' }} />
          </a>
          <span className="text-[11px] sm:text-[12.5px] text-[var(--muted)] font-medium tracking-wide">Verificação de laudo</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[560px] mx-auto px-5 pt-8 pb-10">
        {codigoNormalizado && consultando && !laudo && (
          <p className="text-[15px] text-[var(--muted)]" role="status" aria-live="polite">Consultando o registro…</p>
        )}

        {codigoNormalizado && laudo && (
          <article aria-live="polite">
            <p className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: isAutentico ? '#15803D' : '#B45309' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: 'currentColor' }} />
              {isAutentico ? 'Laudo autêntico' : 'Laudo em emissão'}
            </p>
            <h1 className="font-[family-name:var(--d)] text-[28px] leading-[1.15] font-extrabold tracking-tight mt-2">
              {laudo.numero}
            </h1>
            <p className="text-[15px] text-[var(--muted)] mt-2 leading-relaxed">
              {isAutentico
                ? 'Emitido pela VL Engenharia Mecânica, com ART registrada no CREA-PE.'
                : 'Cadastrado pela VL Engenharia Mecânica, mas ainda sem emissão final. Só tem validade depois de emitido com ART.'}
            </p>

            {parecer && (
              <div className="mt-6 rounded-[14px] border-[1.5px] border-[var(--line)] bg-[var(--card)] p-4">
                <span className="block text-[12.5px] text-[var(--muted)]">Conclusão técnica</span>
                <span className="block font-[family-name:var(--d)] text-[19px] font-bold mt-0.5" style={{ color: parecer.cor }}>
                  {parecer.label}
                </span>
                {laudo.justificativaParecer && (
                  <p className="text-[14.5px] leading-relaxed text-[var(--ink)] mt-2">{laudo.justificativaParecer}</p>
                )}
              </div>
            )}

            <Bloco titulo="Laudo">
              <Linha rotulo="Tipo" valor={laudo.tipo} />
              <Linha rotulo="Revisão" valor={laudo.revisao || '00'} />
              <Linha rotulo="Data da vistoria" valor={formatarData(laudo.dataInspecao)} />
              <Linha rotulo="Emissão" valor={formatarData(laudo.emitidoEm) || (isEmitido ? '' : 'Pendente')} />
            </Bloco>

            <Bloco titulo="Contratante e equipamento">
              <Linha rotulo="Empresa" valor={clienteNome} />
              <Linha rotulo="CNPJ" valor={cnpjCliente} mono />
              <Linha rotulo="Local" valor={laudo.localVistoria} />
              <Linha rotulo="Equipamento" valor={ativoTag} />
              <Linha rotulo="Fabricante e modelo" valor={fabricanteModelo} />
              <Linha rotulo={laudo?.ativoChassi || ativo?.chassi ? 'Chassi / Nº de série' : 'Nº de série'} valor={numeroSerieExibido} mono />
            </Bloco>

            {videos.length > 0 && (
              <section className="pt-6">
                <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] mb-3">
                  {videos.length === 1 ? 'Vídeo do registro' : 'Vídeos do registro'}
                </h2>
                <ul className="space-y-4">
                  {videos.map((v, i) => (
                    <li key={v.url}>
                      <video controls playsInline preload="metadata" className="w-full rounded-[12px] bg-black aspect-video"
                        aria-label={v.legenda || `Vídeo ${i + 1} do laudo`}>
                        <source src={v.url} type={v.tipo === 'video/quicktime' ? 'video/mp4' : v.tipo} />
                        <a href={v.url}>Abrir o vídeo {i + 1}</a>
                      </video>
                      <p className="text-[13.5px] text-[var(--ink)] mt-1.5 leading-snug">
                        <span className="text-[var(--muted)]">Vídeo {i + 1}{v.legenda ? ' · ' : ''}</span>{v.legenda}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {anexos.length > 0 && (
              <section className="pt-6">
                <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] mb-3">Anexos</h2>
                <ul className="space-y-2.5">
                  {anexos.map((a, i) => (
                    <li key={a.url + i}>
                      <a
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3.5 text-left active:scale-[0.99] hover:border-[var(--blue)] hover:shadow-sm transition-all touch-manipulation"
                      >
                        <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-[var(--blue)]/10 shrink-0">
                          {a.tipo === 'video' ? (
                            <Film className="w-5 h-5 text-[var(--blue)]" />
                          ) : (
                            <FileText className="w-5 h-5 text-[var(--blue)]" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-[var(--ink)] truncate">{a.legenda || a.nome || (a.tipo === 'video' ? `Vídeo ${i + 1}` : `Documento ${i + 1}`)}</span>
                          <span className="block text-[12px] text-[var(--muted)] mt-0.5">{a.tipo === 'video' ? 'Toque para abrir o vídeo' : 'Toque para abrir o PDF'}</span>
                        </span>
                        <ExternalLink className="w-4 h-4 text-[var(--muted)] shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {pdfUrl && (
              <section className="pt-6">
                <h2 className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[var(--muted)] mb-3">Documento</h2>
                <div className="rounded-[14px] border-[1.5px] border-[var(--line)] bg-[var(--card)] overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[var(--blue)] shrink-0" />
                      <span className="text-[13.5px] font-semibold text-[var(--ink)] truncate">{pdfNome}</span>
                    </div>
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--blue)] hover:underline shrink-0"
                    >
                      Abrir PDF
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <iframe
                    src={pdfUrl}
                    title={`Laudo ${laudo.numero} em PDF`}
                    className="w-full bg-white"
                    style={{ height: 'min(70vh, 720px)' }}
                  />
                </div>
              </section>
            )}

            <Bloco titulo="Responsável técnico">
              <Linha rotulo="Engenheiro" valor={RT.nome} />
              <Linha rotulo="Registro" valor={RT.crea} />
              <Linha rotulo="ART" valor={temArt ? laudo.artNumero : 'Ainda não registrada'} mono={temArt} />
            </Bloco>

            <button
              type="button"
              onClick={copiarCodigo}
              className="mt-6 w-full flex items-center justify-between gap-3 rounded-[12px] border-[1.5px] border-dashed border-[var(--line)] px-4 py-3 text-left cursor-pointer hover:border-[var(--blue)]"
              aria-label="Copiar código do laudo"
            >
              <span className="min-w-0">
                <span className="block text-[12px] text-[var(--muted)]">Código de verificação</span>
                <span className="block font-mono font-semibold text-[14.5px] truncate">{codigoExibido}</span>
              </span>
              <span className="flex items-center gap-1 text-[13px] text-[var(--blue)] shrink-0">
                {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiado ? 'Copiado' : 'Copiar'}
              </span>
            </button>
          </article>
        )}

        {codigoNormalizado && !laudo && !consultando && (
          <div>
            <p className="flex items-center gap-2 text-[13px] font-semibold text-[#B91C1C]">
              <span className="w-2 h-2 rounded-full bg-current" /> Não encontrado
            </p>
            <h1 className="font-[family-name:var(--d)] text-[26px] leading-tight font-extrabold tracking-tight mt-2">
              Nenhum laudo com este código
            </h1>
            <p className="text-[15px] text-[var(--muted)] mt-2 leading-relaxed">
              Confira o código <span className="font-mono text-[var(--ink)] break-all">{codigoNormalizado}</span>, impresso ao lado da assinatura, ou fale com a VL Engenharia.
            </p>
          </div>
        )}

        {!codigoNormalizado && (
          <div>
            <h1 className="font-[family-name:var(--d)] text-[28px] leading-tight font-extrabold tracking-tight">Verifique um laudo</h1>
            <p className="text-[15px] text-[var(--muted)] mt-2 leading-relaxed">
              Leia o QR code do laudo ou digite o código impresso ao lado da assinatura, na última folha.
            </p>
          </div>
        )}

        {mostrarBusca ? (
          <form onSubmit={(e) => e.preventDefault()} className="mt-6" role="search">
            <label htmlFor="codigo-laudo" className="sr-only">Código do laudo</label>
            <div className="relative">
              <Search className="w-[18px] h-[18px] text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="codigo-laudo"
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Código do laudo, ex.: VL-LTP-2026-0001"
                className="w-full h-12 pl-11 pr-4 rounded-[12px] border-[1.5px] border-[var(--line)] bg-[var(--card)] focus:border-[var(--blue)] outline-none text-[16px] font-mono uppercase placeholder:normal-case placeholder:font-[family-name:var(--b)] placeholder:text-[var(--muted)]"
              />
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setBuscaAberta(true)}
            className="mt-4 text-[14px] font-semibold text-[var(--blue)] hover:underline cursor-pointer"
          >
            Verificar outro código
          </button>
        )}
      </main>

      <footer className="border-t border-[var(--line)] py-5 px-5 text-center text-[13px] text-[var(--muted)] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <a href="/" className="font-semibold text-[var(--ink)] hover:text-[var(--blue)]">www.vlengenhariamecanica.com.br</a>
        <span className="block mt-1">
          <a href={RT.telefoneLink} className="hover:text-[var(--blue)]">{RT.telefone}</a> · Recife / Paulista, PE
        </span>
      </footer>
    </div>
  );
};
