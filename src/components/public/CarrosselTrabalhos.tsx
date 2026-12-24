import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GaleriaFotosTrabalho } from './GaleriaFotosTrabalho';

export interface TrabalhoCarrosselItem {
  id: string;
  titulo: string;
  badge: string;
  norma: string;
  foto: string;
  fotos?: string[];
  fotoFallback?: string;
}

interface Props {
  trabalhos: TrabalhoCarrosselItem[];
  /** Intervalo lento entre os avanços do carrossel de trabalhos (ms). */
  intervaloMs?: number;
  onAbrir: (trabalho: TrabalhoCarrosselItem, index: number) => void;
}

const visiveisParaLargura = (largura: number) =>
  largura >= 1024 ? 3 : largura >= 640 ? 2 : 1;

/** Carrossel lento dos trabalhos publicados: avança sozinho e para ao passar o mouse. */
export const CarrosselTrabalhos: React.FC<Props> = ({
  trabalhos,
  intervaloMs = 7000,
  onAbrir,
}) => {
  const [visiveis, setVisiveis] = useState(() =>
    typeof window === 'undefined' ? 3 : visiveisParaLargura(window.innerWidth)
  );
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [reducaoMovimento, setReducaoMovimento] = useState(false);

  useEffect(() => {
    const aoRedimensionar = () => setVisiveis(visiveisParaLargura(window.innerWidth));
    window.addEventListener('resize', aoRedimensionar);
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) setReducaoMovimento(mq.matches);
    return () => window.removeEventListener('resize', aoRedimensionar);
  }, []);

  const maxIndice = Math.max(0, trabalhos.length - visiveis);
  const atual = Math.min(indice, maxIndice);

  useEffect(() => {
    if (maxIndice === 0 || pausado || reducaoMovimento) return;
    const timer = window.setInterval(() => {
      setIndice((i) => (i + 1 > maxIndice ? 0 : i + 1));
    }, intervaloMs);
    return () => window.clearInterval(timer);
  }, [maxIndice, atual, pausado, reducaoMovimento, intervaloMs]);

  const irPara = (posicao: number) => {
    if (maxIndice <= 0) return;
    setIndice(((posicao % (maxIndice + 1)) + (maxIndice + 1)) % (maxIndice + 1));
  };

  const larguraSlide = 100 / visiveis;
  const fotosDoItem = (work: TrabalhoCarrosselItem) =>
    work.fotos && work.fotos.length > 0 ? work.fotos : [work.foto];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPausado(false);
      }}
    >
      {maxIndice > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted)]">
            {pausado ? 'Carrossel pausado' : 'Passe o mouse para pausar'}
          </span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Selecionar conjunto de trabalhos">
              {Array.from({ length: maxIndice + 1 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => irPara(i)}
                  aria-label={`Ver trabalhos ${i + 1} a ${Math.min(i + visiveis, trabalhos.length)}`}
                  aria-current={i === atual ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-[var(--blue)] ${
                    i === atual ? 'w-6 bg-[var(--blue)]' : 'w-2 bg-[var(--line)] hover:bg-[var(--muted)]'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => irPara(atual - 1)}
                aria-label="Trabalho anterior"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:border-[var(--blue)] hover:text-[var(--blue)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => irPara(atual + 1)}
                aria-label="Próximo trabalho"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:border-[var(--blue)] hover:text-[var(--blue)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="-mx-3 overflow-hidden">
        <div
          className="flex transition-transform duration-1000 ease-in-out"
          style={{ transform: `translateX(-${atual * larguraSlide}%)` }}
        >
          {trabalhos.map((work, idx) => (
            <div key={work.id || idx} className="shrink-0 px-3" style={{ width: `${larguraSlide}%` }}>
              <article className="group h-full text-left bg-[var(--card)] border border-[var(--line)] rounded-[14px] overflow-hidden hover:border-[var(--blue)] transition-colors">
                <GaleriaFotosTrabalho
                  fotos={fotosDoItem(work)}
                  titulo={work.titulo}
                  fotoFallback={work.fotoFallback}
                  onAbrir={() => onAbrir(work, idx)}
                  className="aspect-[16/10]"
                  imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  type="button"
                  onClick={() => onAbrir(work, idx)}
                  className="block w-full text-left p-5"
                >
                  <p className="text-[13.5px] font-semibold text-[var(--green)] mb-1">{work.badge}</p>
                  <h3 className="text-[18px] font-bold leading-snug line-clamp-3">{work.titulo}</h3>
                  <p className="text-[14px] text-[var(--muted)] mt-2">{work.norma}</p>
                </button>
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
