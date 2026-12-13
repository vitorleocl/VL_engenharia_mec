import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Film, Trash2, Upload, X } from 'lucide-react';
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import { useData } from '../../context/DataContext';
import { Laudo, VideoVerificacao } from '../../types';

/* Vídeos que aparecem na página pública de verificação do laudo (/verificar/<código>, aberta pelo QR code).
   Ficam no Firebase Storage em laudos/{id}/videos e a lista vai no campo videosVerificacao do laudo. */

const LIMITE_MB = 200;
const MAX_VIDEOS = 10;

const formatarTamanho = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const legendaDoNome = (nome: string) => {
  const base = nome.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
  return /^(vid|video|img|pxl|whatsapp|mov|\d)/i.test(base) ? '' : base.slice(0, 140);
};

interface Props {
  laudo: Laudo | null;
  onClose: () => void;
}

export const VideosVerificacaoModal: React.FC<Props> = ({ laudo, onClose }) => {
  const { atualizarLaudo } = useData();
  const [videos, setVideos] = useState<VideoVerificacao[]>([]);
  const [progresso, setProgresso] = useState<{ nome: string; pct: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [alterado, setAlterado] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVideos(laudo?.videosVerificacao ? [...laudo.videosVerificacao] : []);
    setErro(null);
    setAlterado(false);
  }, [laudo?.id]);

  if (!laudo) return null;

  const salvar = (lista: VideoVerificacao[]) => {
    setVideos(lista);
    atualizarLaudo(laudo.id, { videosVerificacao: lista.length ? lista : null });
  };

  const enviar = async (arquivos: FileList | null) => {
    if (!arquivos?.length) return;
    setErro(null);
    if (!storage) { setErro('O armazenamento de arquivos não está disponível. Entre de novo e tente outra vez.'); return; }
    let lista = [...videos];
    for (const arq of Array.from(arquivos)) {
      if (lista.length >= MAX_VIDEOS) { setErro(`Cada laudo aceita até ${MAX_VIDEOS} vídeos.`); break; }
      if (!/^video\//.test(arq.type)) { setErro(`"${arq.name}" não é um vídeo.`); continue; }
      if (arq.size > LIMITE_MB * 1024 * 1024) { setErro(`"${arq.name}" tem ${formatarTamanho(arq.size)}. O limite é ${LIMITE_MB} MB por vídeo.`); continue; }
      const id = `vid-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const caminho = `laudos/${laudo.id}/videos/${id}-${arq.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
      try {
        const destino = storageRef(storage, caminho);
        const tarefa = uploadBytesResumable(destino, arq, { contentType: arq.type });
        setProgresso({ nome: arq.name, pct: 0 });
        await new Promise<void>((ok, falha) => tarefa.on('state_changed',
          (s) => setProgresso({ nome: arq.name, pct: Math.round((s.bytesTransferred / Math.max(1, s.totalBytes)) * 100) }),
          falha, () => ok()));
        const url = await getDownloadURL(destino);
        lista = [...lista, { id, url, caminho, nome: arq.name, legenda: legendaDoNome(arq.name), tamanho: arq.size, tipo: arq.type, enviadoEm: new Date().toISOString() }];
        salvar(lista);
      } catch (e: any) {
        setErro(`Não consegui enviar "${arq.name}" (${e?.code || e?.message || 'erro'}). Verifique a conexão e tente de novo.`);
      }
    }
    setProgresso(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const mudarLegenda = (id: string, legenda: string) => {
    setVideos((v) => v.map((x) => (x.id === id ? { ...x, legenda: legenda.slice(0, 140) } : x)));
    setAlterado(true);
  };

  const remover = async (v: VideoVerificacao) => {
    salvar(videos.filter((x) => x.id !== v.id));
    try { if (storage && v.caminho) await deleteObject(storageRef(storage, v.caminho)); } catch { /* o arquivo já pode ter sido apagado */ }
  };

  const fechar = () => {
    if (alterado) salvar(videos);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(5,14,28,0.7)]" role="dialog" aria-modal="true" aria-labelledby="videos-verif-titulo">
      <div className="bg-[var(--card)] text-[var(--ink)] border-[1.5px] border-[var(--line)] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--line)]">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--blue)]/10 text-[var(--blue)]"><Film className="w-5 h-5" /></div>
            <div>
              <h2 id="videos-verif-titulo" className="text-[18px] font-bold">Vídeos na verificação</h2>
              <p className="text-[var(--muted)] text-[12.5px] mt-0.5">{laudo.numero}</p>
            </div>
          </div>
          <button type="button" onClick={fechar} className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 overflow-y-auto">
          <p className="flex items-start gap-2 text-[12.5px] p-3 rounded-lg border border-amber-500/40 bg-amber-500/10">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>Os vídeos aparecem para qualquer pessoa que ler o QR code do laudo. Envie só o que o cliente pode ver publicamente.</span>
          </p>

          <div>
            <input ref={inputRef} type="file" accept="video/*" multiple className="hidden" id="videos-verif-input"
              onChange={(e) => enviar(e.target.files)} disabled={Boolean(progresso)} />
            <label htmlFor="videos-verif-input"
              className={`btn-tech text-[14px] px-3.5 py-2 inline-flex items-center gap-1.5 ${progresso ? 'opacity-60 pointer-events-none' : 'cursor-pointer'}`}>
              <Upload className="w-4 h-4" />
              <span>{videos.length ? 'Adicionar mais vídeos' : 'Enviar vídeos'}</span>
            </label>
            <span className="block text-[12px] text-[var(--muted)] mt-1.5">MP4 ou MOV, até {LIMITE_MB} MB cada. Vídeos do celular em MP4 abrem em qualquer aparelho.</span>
          </div>

          {progresso && (
            <div role="status" aria-live="polite">
              <span className="block text-[12.5px] text-[var(--muted)] truncate">Enviando {progresso.nome}… {progresso.pct}%</span>
              <div className="h-1.5 rounded bg-[var(--line)] mt-1 overflow-hidden"><div className="h-full bg-[var(--blue)]" style={{ width: `${progresso.pct}%` }} /></div>
            </div>
          )}

          {erro && <p className="text-[12.5px] text-rose-600" role="alert">{erro}</p>}

          {videos.length > 0 ? (
            <ul className="space-y-3">
              {videos.map((v, i) => (
                <li key={v.id} className="rounded-xl border border-[var(--line)] p-3 space-y-2">
                  <video src={v.url} controls playsInline preload="metadata" className="w-full rounded-lg bg-black max-h-56" />
                  <div className="flex items-center gap-2">
                    <input
                      value={v.legenda}
                      onChange={(e) => mudarLegenda(v.id, e.target.value)}
                      onBlur={() => { if (alterado) { salvar(videos); setAlterado(false); } }}
                      placeholder={`Legenda do vídeo ${i + 1} (ex.: Incêndio em andamento, 09/12/2026)`}
                      aria-label={`Legenda do vídeo ${i + 1}`}
                      className="flex-1 min-w-0 px-3 py-2 text-[14px] border border-[var(--line)] rounded-lg bg-[var(--paper)] focus:outline-none focus:border-[var(--blue)]"
                    />
                    <button type="button" onClick={() => remover(v)} className="p-2 rounded-md text-[var(--muted)] hover:text-rose-600 cursor-pointer" aria-label={`Remover o vídeo ${i + 1}`}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="block text-[11.5px] text-[var(--muted)] truncate">{v.nome} · {formatarTamanho(v.tamanho)}</span>
                </li>
              ))}
            </ul>
          ) : (
            !progresso && <p className="text-[13px] text-[var(--muted)]">Nenhum vídeo ainda.</p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[var(--line)] flex justify-end">
          <button type="button" onClick={fechar} className="btn-tech text-[14px] px-4 py-2" disabled={Boolean(progresso)}>Concluir</button>
        </div>
      </div>
    </div>
  );
};
