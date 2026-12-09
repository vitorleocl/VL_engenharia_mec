import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  FileText,
  Building2,
  Truck,
  UserCheck,
  Copy,
  Check,
  Phone,
  Mail,
  Clock,
  SearchX,
  ChevronRight,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { VlLogoVector } from '../admin/PropostaViewerModal';

/* Dados públicos do responsável técnico, os mesmos impressos no PDF do laudo. */
const RT = {
  nome: 'Eng. Vitor Leonardo Cordeiro Linhares',
  crea: 'CREA-PE 182229949-0',
  telefone: '(81) 98444-2592',
  telefoneLink: 'tel:+5581984442592',
  email: 'atendimento@vlengenhariamecanica.com.br',
};

/* "2026-11-19" ou ISO completo → "19/11/2026". Outros formatos passam como vieram. */
const formatarData = (v?: string) => {
  if (!v) return '';
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v);
};

const PARECERES: Record<string, { label: string; cls: string; dot: string }> = {
  liberado: { label: 'Liberado para operação', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500' },
  liberado_restricoes: { label: 'Liberado com restrições', cls: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  nao_liberado: { label: 'Não liberado', cls: 'bg-rose-50 text-rose-800 ring-rose-200', dot: 'bg-rose-500' },
};

const Linha: React.FC<{ rotulo: string; valor?: React.ReactNode; mono?: boolean; empilhar?: boolean }> = ({ rotulo, valor, mono, empilhar }) =>
  valor && empilhar ? (
    <div className="py-2.5 border-b border-slate-100 last:border-0">
      <dt className="text-[13px] text-slate-500">{rotulo}</dt>
      <dd className="text-[14px] text-slate-900 font-medium leading-snug mt-0.5 break-words">{valor}</dd>
    </div>
  ) : valor ? (
    <div className="flex items-baseline justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0">
      <dt className="text-[13px] text-slate-500 shrink-0">{rotulo}</dt>
      <dd className={`text-[14px] text-slate-900 text-right font-medium break-words min-w-0 ${mono ? 'font-mono' : ''}`}>{valor}</dd>
    </div>
  ) : null;

const Cartao: React.FC<{ icone: React.ReactNode; titulo: string; children: React.ReactNode }> = ({ icone, titulo, children }) => (
  <section className="bg-white rounded-2xl ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(11,36,71,0.04)] px-4 pt-3.5 pb-1">
    <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-0.5">
      <span className="text-[#1E5BD8]">{icone}</span>
      {titulo}
    </h3>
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

  const isEmitido = laudo?.status === 'finalizado';
  const temArt = Boolean(laudo?.artNumero && laudo?.artNumero !== 'Pendente' && laudo?.artArquivoUrl);
  const isAutentico = Boolean(laudo && isEmitido && temArt);
  const parecer = laudo?.parecer ? PARECERES[laudo.parecer] : undefined;
  const codigoExibido = laudo?.codigoVerificacao || laudo?.numero || codigoNormalizado;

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
    <div className="min-h-[100dvh] bg-[#F4F6FA] text-slate-900 flex flex-col antialiased">
      <header className="bg-white/90 backdrop-blur border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
          <a href="/" aria-label="VL Engenharia Mecânica, página inicial">
            <VlLogoVector className="h-7 w-auto" style={{ width: '132px', height: '26px' }} />
          </a>
          <span className="text-[11px] font-semibold text-[#0B2447] bg-[#0B2447]/[0.06] px-2.5 py-1 rounded-full">
            Verificação de laudo
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 pt-5 pb-8 space-y-3">
        {codigoNormalizado && consultando && !laudo && (
          <div className="bg-white rounded-3xl ring-1 ring-slate-200/80 p-6 animate-pulse" role="status" aria-live="polite">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 mb-4" />
            <div className="h-5 w-2/3 bg-slate-100 rounded mb-2" />
            <div className="h-4 w-1/2 bg-slate-100 rounded" />
            <span className="sr-only">Consultando o registro…</span>
          </div>
        )}

        {codigoNormalizado && laudo && (
          <>
            {/* Resultado */}
            <section
              className={`rounded-3xl p-5 text-white shadow-lg ${
                isAutentico
                  ? 'bg-gradient-to-br from-[#0B2447] to-[#12407A]'
                  : 'bg-gradient-to-br from-[#5A3A0A] to-[#8A5A12]'
              }`}
              aria-live="polite"
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${isAutentico ? 'bg-emerald-400/20 text-emerald-300' : 'bg-amber-300/20 text-amber-200'}`}>
                  {isAutentico ? <ShieldCheck className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${isAutentico ? 'text-emerald-300' : 'text-amber-200'}`}>
                    {isAutentico ? 'Documento autêntico' : 'Documento em emissão'}
                  </p>
                  <h1 className="text-[19px] leading-tight font-bold tracking-tight">
                    {isAutentico ? 'Laudo emitido pela VL Engenharia' : 'Laudo ainda sem emissão final'}
                  </h1>
                </div>
              </div>
              <p className="text-[13.5px] leading-relaxed text-white/80 mt-3">
                {isAutentico
                  ? 'Este laudo consta no registro da VL Engenharia Mecânica, com ART registrada no CREA-PE.'
                  : 'Este laudo está cadastrado, mas ainda não foi finalizado com ART registrada. Ele só tem validade após a emissão final.'}
              </p>

              <button
                type="button"
                onClick={copiarCodigo}
                className="mt-4 w-full flex items-center justify-between gap-3 bg-white/10 hover:bg-white/15 active:bg-white/20 rounded-2xl px-4 py-3 transition text-left"
                aria-label="Copiar código do laudo"
              >
                <span className="min-w-0">
                  <span className="block text-[11px] text-white/60">Código do laudo</span>
                  <span className="block font-mono font-semibold text-[15px] tracking-wide truncate">{codigoExibido}</span>
                </span>
                <span className="flex items-center gap-1 text-[12px] text-white/80 shrink-0">
                  {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiado ? 'Copiado' : 'Copiar'}
                </span>
              </button>
            </section>

            {/* Parecer */}
            {(parecer || laudo.justificativaParecer) && (
              <section className="bg-white rounded-2xl ring-1 ring-slate-200/80 p-4">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 mb-2">Parecer técnico</h2>
                {parecer && (
                  <span className={`inline-flex items-center gap-2 text-[14px] font-semibold px-3 py-1.5 rounded-full ring-1 ${parecer.cls}`}>
                    <span className={`w-2 h-2 rounded-full ${parecer.dot}`} />
                    {parecer.label}
                  </span>
                )}
                {laudo.justificativaParecer && (
                  <p className="text-[14px] leading-relaxed text-slate-700 mt-3">{laudo.justificativaParecer}</p>
                )}
              </section>
            )}

            <Cartao icone={<FileText className="w-4 h-4" />} titulo="Laudo">
              <Linha rotulo="Número" valor={laudo.numero} mono />
              <Linha rotulo="Tipo" valor={laudo.tipo} empilhar />
              <Linha rotulo="Revisão" valor={laudo.revisao || '00'} />
              <Linha rotulo="Vistoria" valor={formatarData(laudo.dataInspecao)} />
              <Linha rotulo="Emissão" valor={formatarData(laudo.emitidoEm) || (isEmitido ? '' : 'Pendente')} />
            </Cartao>

            <Cartao icone={<Building2 className="w-4 h-4" />} titulo="Contratante">
              <Linha rotulo="Empresa" valor={clienteNome} empilhar />
              <Linha rotulo="CNPJ" valor={cnpjCliente} mono />
              <Linha rotulo="Local" valor={laudo.localVistoria} empilhar />
            </Cartao>

            {(ativoTag || fabricanteModelo || laudo.ativoNumeroSerie) && (
              <Cartao icone={<Truck className="w-4 h-4" />} titulo="Equipamento">
                <Linha rotulo="Identificação" valor={ativoTag} mono />
                <Linha rotulo="Fabricante" valor={fabricanteModelo} />
                <Linha rotulo="Nº de série" valor={laudo.ativoNumeroSerie} mono />
              </Cartao>
            )}

            <Cartao icone={<UserCheck className="w-4 h-4" />} titulo="Responsável técnico">
              <Linha rotulo="Engenheiro" valor={RT.nome} empilhar />
              <Linha rotulo="Registro" valor={RT.crea} />
              <Linha rotulo="ART" valor={temArt ? laudo.artNumero : 'Ainda não anexada'} mono={temArt} />
            </Cartao>

            {laudo.hashPdf && (
              <p className="text-[11px] text-slate-400 font-mono break-all px-1">SHA-256 do PDF: {laudo.hashPdf}</p>
            )}
          </>
        )}

        {codigoNormalizado && !laudo && !consultando && (
          <section className="bg-white rounded-3xl ring-1 ring-slate-200/80 p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 grid place-items-center mx-auto mb-3">
              <SearchX className="w-7 h-7" />
            </div>
            <h1 className="text-[18px] font-bold text-slate-900">Laudo não encontrado</h1>
            <p className="text-[14px] leading-relaxed text-slate-600 mt-1.5">
              Não há laudo com o código <span className="font-mono font-semibold text-slate-900 break-all">{codigoNormalizado}</span> no registro da VL Engenharia.
              Confira o código impresso no laudo ou fale com a gente.
            </p>
          </section>
        )}

        {!codigoNormalizado && (
          <section className="text-center pt-6 pb-2">
            <div className="w-16 h-16 rounded-3xl bg-[#0B2447] text-white grid place-items-center mx-auto mb-4 shadow-lg">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-[22px] font-bold tracking-tight text-[#0B2447]">Verifique um laudo</h1>
            <p className="text-[14px] leading-relaxed text-slate-600 mt-1.5 max-w-sm mx-auto">
              Leia o QR code do laudo ou digite o código impresso ao lado da assinatura, na última folha.
            </p>
          </section>
        )}

        {/* Busca */}
        {mostrarBusca ? (
          <form
            onSubmit={(e) => e.preventDefault()}
            className="bg-white rounded-2xl ring-1 ring-slate-200/80 p-3"
            role="search"
          >
            <label htmlFor="codigo-laudo" className="block text-[12px] font-medium text-slate-600 mb-1.5 px-1">
              Código do laudo
            </label>
            <div className="relative">
              <Search className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="codigo-laudo"
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Ex.: VL-LTP-2026-0001"
                className="w-full h-12 pl-11 pr-4 bg-slate-50 rounded-xl ring-1 ring-slate-200 focus:ring-2 focus:ring-[#1E5BD8] focus:bg-white outline-none text-[16px] font-mono uppercase text-slate-900 placeholder:text-slate-400 placeholder:normal-case"
              />
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setBuscaAberta(true)}
            className="w-full h-12 flex items-center justify-between bg-white rounded-2xl ring-1 ring-slate-200/80 px-4 text-[14px] font-medium text-slate-700 active:bg-slate-50"
          >
            <span className="flex items-center gap-2"><Search className="w-4 h-4 text-slate-400" /> Verificar outro código</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}

        {/* Contato */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <a href={RT.telefoneLink} className="h-12 flex items-center justify-center gap-2 rounded-2xl bg-[#0B2447] text-white text-[14px] font-semibold active:opacity-90">
            <Phone className="w-4 h-4" /> Ligar
          </a>
          <a href={`mailto:${RT.email}`} className="h-12 flex items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-slate-200 text-[#0B2447] text-[14px] font-semibold active:bg-slate-50">
            <Mail className="w-4 h-4" /> E-mail
          </a>
        </div>
      </main>

      <footer className="pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 px-4 text-center text-[12px] text-slate-400">
        VL Engenharia Mecânica · Recife / Paulista, PE
      </footer>
    </div>
  );
};
