import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Printer,
  ArrowLeft,
  Download,
  CheckCircle2,
  FileText,
  Layers,
  AlertTriangle,
  Loader2,
  X,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { PropostaDocSheets } from './PropostaDocSheets';
import { exportarPropostaParaPdf } from '../../lib/propostaPdfExport';
import { formatarDataBrasileira } from '../../lib/orcamentoTemplatePadrao';

type ModoExportacao = 'executiva' | 'completa';

export const PropostaPrintView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { orcamentos, clientes, ativos } = useData();

  const orcamento = useMemo(() => orcamentos.find((o) => o.id === id), [orcamentos, id]);
  const cliente = useMemo(
    () => clientes.find((c) => c.id === orcamento?.clienteId),
    [clientes, orcamento]
  );
  const ativo = useMemo(
    () => ativos.find((a) => a.id === orcamento?.ativoId),
    [ativos, orcamento]
  );

  const modoInicial = (searchParams.get('modo') as ModoExportacao) || orcamento?.modoExportacaoPdf || 'executiva';
  const [modo, setModo] = useState<ModoExportacao>(modoInicial === 'completa' ? 'completa' : 'executiva');
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState<string | null>(null);
  const [sucessoPdf, setSucessoPdf] = useState<string | null>(null);
  const printContainerRef = useRef<HTMLDivElement>(null);

  const codigo = orcamento?.codigoProposta || orcamento?.id || 'PROP-2026/001';
  const revisao = orcamento?.revisao || '00';
  const clienteNome =
    orcamento?.clienteNome ||
    cliente?.nomeFantasia ||
    cliente?.razaoSocial ||
    'Cliente Contratante';
  const emitidaEm = orcamento?.emitidaEm || formatarDataBrasileira(orcamento?.criadoEm);

  const comCapa = orcamento?.capaApresentacao !== false;
  const totalFolhas = (modo === 'completa' ? 3 : 2) + (comCapa ? 1 : 0);

  useEffect(() => {
    if (!orcamento) return;
    const codigoClean = codigo.replace('/', '-');
    const clienteClean = clienteNome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 40);
    document.title = `Proposta_${codigoClean}_${clienteClean}_Rev${revisao}`;
  }, [codigo, clienteNome, revisao, orcamento]);

  const alterarModo = (novoModo: ModoExportacao) => {
    setModo(novoModo);
    setSearchParams({ modo: novoModo });
  };

  const handleDownloadPdf = useCallback(async () => {
    if (!orcamento || !printContainerRef.current) return;
    setGerandoPdf(true);
    setErroPdf(null);
    setSucessoPdf(null);
    try {
      // Garante que as folhas já estejam renderizadas no modo atual.
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 120)));
      const nomeArquivo = await exportarPropostaParaPdf(printContainerRef.current, {
        codigo,
        clienteNome,
        revisao,
      });
      setSucessoPdf(`PDF "${nomeArquivo}" baixado com sucesso.`);
      setTimeout(() => setSucessoPdf(null), 4000);
    } catch (err: any) {
      console.error('Erro ao gerar PDF da proposta:', err);
      setErroPdf(
        err?.message ||
          'Não foi possível gerar o PDF diretamente. Utilize o botão "Imprimir" do navegador.'
      );
    } finally {
      setGerandoPdf(false);
    }
  }, [orcamento, codigo, clienteNome, revisao]);

  // Se veio com ?auto=pdf, dispara o download automático de forma segura.
  useEffect(() => {
    if (searchParams.get('auto') === 'pdf' && orcamento) {
      const timer = setTimeout(() => handleDownloadPdf(), 600);
      return () => clearTimeout(timer);
    }
  }, [searchParams, orcamento, handleDownloadPdf]);

  const handlePrint = () => {
    setErroPdf(null);
    try {
      window.print();
    } catch {
      setErroPdf(
        'A impressão do navegador foi bloqueada neste ambiente. Utilize "Baixar PDF" para salvar o arquivo.'
      );
    }
  };

  if (!orcamento) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-100 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-600 mb-3" />
        <h2 className="text-xl font-bold text-slate-800">Orçamento não encontrado</h2>
        <p className="text-slate-600 text-sm mt-1 mb-4">
          O código ou identificador informado não existe no sistema.
        </p>
        <Link
          to="/admin/orcamentos"
          className="px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 transition"
        >
          Voltar para lista de orçamentos
        </Link>
      </div>
    );
  }

  return (
    <div className="proposta-print-wrapper bg-slate-200 min-h-screen text-slate-900">
      <style>{`
        @media print {
          .proposta-print-wrapper { background: #fff !important; }
          .proposta-print-wrapper > header, .proposta-print-wrapper > .no-print { display: none !important; }
          .proposta-print-wrapper main { padding: 0 !important; display: block !important; }
        }
      `}</style>

      {/* Barra de ações (não sai na impressão) */}
      <header className="no-print sticky top-0 z-50 bg-[#0B1E3D] text-white px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 border-b border-blue-900/50">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/admin/orcamentos')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Orçamentos
          </button>
          <button
            type="button"
            onClick={() => navigate(`/admin/orcamentos/${orcamento.id}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Editar Proposta
          </button>
          <div className="hidden sm:block">
            <span className="text-xs text-blue-200 block">Proposta Técnica Comercial</span>
            <strong className="text-sm text-white font-mono">
              {codigo} • {clienteNome}
            </strong>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-blue-950/80 p-0.5 rounded-lg border border-blue-800/80 text-xs">
            <button
              type="button"
              onClick={() => alterarModo('completa')}
              className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                modo === 'completa'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Completa
            </button>
            <button
              type="button"
              onClick={() => alterarModo('executiva')}
              className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                modo === 'executiva'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-blue-200 hover:text-white'
              }`}
            >
              Executiva
            </button>
          </div>

          <span className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 text-[11px] font-semibold text-blue-100">
            <Layers className="w-3.5 h-3.5" />
            {totalFolhas} folhas A4 · Rev. {revisao} · {emitidaEm}
          </span>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={gerandoPdf}
            className="flex items-center gap-2 px-4 py-2 bg-[#1565D8] hover:bg-[#1976D2] text-white text-xs font-bold rounded-lg shadow-md transition active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {gerandoPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gerando PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#D4AF37]" />
                <span>Baixar PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
        </div>
      </header>

      {/* Feedback de PDF */}
      {(erroPdf || sucessoPdf) && (
        <div
          className={`no-print px-4 py-2.5 text-xs font-semibold flex items-center justify-between border-b ${
            erroPdf
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {erroPdf ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{erroPdf || sucessoPdf}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setErroPdf(null);
              setSucessoPdf(null);
            }}
            className="p-1 rounded hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Folhas oficiais no modelo novo (mesmo exibido no modal) */}
      <main className="px-3 py-6 sm:py-8 flex justify-center">
        <div ref={printContainerRef} className="w-full max-w-[210mm]">
          <PropostaDocSheets
            orcamento={orcamento}
            cliente={cliente}
            ativo={ativo}
            modo={modo}
            embutidoNoModal={false}
          />
        </div>
      </main>
    </div>
  );
};
