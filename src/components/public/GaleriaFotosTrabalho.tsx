import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

interface Props {
  fotos: string[];
  titulo: string;
  /** Ao informar, clicar na foto abre o detalhe do trabalho. */
  onAbrir?: () => void;
  /** Ativa setas do teclado (usado no modal de detalhe). */
  ativarTeclado?: boolean;
  intervaloMs?: number;
  className?: string;
  imgClassName?: string;
}

/** Slideshow de fotos de um trabalho: avança automaticamente e permite escolher cada foto. */
export const GaleriaFotosTrabalho: React.FC<Props> = ({
  fotos: fotosRecebidas,
  titulo,
  onAbrir,
  ativarTeclado = false,
  intervaloMs = 4800,
  className = '',
  imgClassName = 'w-full h-full object-cover',
}) => {
  // Foto que não abre sai do slide; nenhuma imagem ilustrativa entra no lugar dela.
  const [comErro, setComErro] = useState<string[]>([]);
  const fotos = fotosRecebidas.filter((f) => f && !comErro.includes(f));
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [reducaoMovimento, setReducaoMovimento] = useState(false);
  const total = fotos.length;
  const atual = total > 0 ? Math.min(indice, total - 1) : 0;

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) setReducaoMovimento(mq.matches);
  }, []);

  const irPara = (posicao: number) => {
    if (total < 2) return;
    setIndice(((posicao % total) + total) % total);
  };

  useEffect(() => {
    if (total < 2 || pausado || reducaoMovimento) return;
    const timer = window.setInterval(() => {
      setIndice((i) => (i + 1) % total);
    }, intervaloMs);
    return () => window.clearInterval(timer);
  }, [total, atual, pausado, reducaoMovimento, intervaloMs]);

  useEffect(() => {
    if (!ativarTeclado || total < 2) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        irPara(atual - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        irPara(atual + 1);
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [ativarTeclado, total, atual]);

  const imagem = total === 0 ? (
    <div className="flex h-full w-full items-center justify-center text-[#5B7390]">
      <ImageIcon className="w-8 h-8" aria-hidden="true" />
    </div>
  ) : (
    <div
      className="flex h-full w-full transition-transform duration-700 ease-out"
      style={{ transform: `translateX(-${atual * 100}%)` }}
    >
      {fotos.map((foto, i) => (
        <div key={`${foto.slice(0, 60)}-${i}`} className="h-full w-full shrink-0">
          <img
            src={foto}
            alt={`${titulo} — foto ${i + 1} de ${total}`}
            decoding="async"
            onError={() => setComErro((prev) => (prev.includes(foto) ? prev : [...prev, foto]))}
            className={imgClassName}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={`relative overflow-hidden bg-[#DCE6F2] ${className}`}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPausado(false);
      }}
    >
      {onAbrir ? (
        <button
          type="button"
          onClick={onAbrir}
          aria-label={`Ver detalhes de ${titulo}`}
          className="block w-full h-full cursor-pointer"
        >
          {imagem}
        </button>
      ) : (
        imagem
      )}

      {total > 1 && (
        <>
          <span className="pointer-events-none absolute right-2.5 top-2.5 z-10 rounded-full bg-[rgba(5,14,28,0.6)] px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
            {atual + 1} / {total}
          </span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); irPara(atual - 1); }}
            aria-label="Foto anterior"
            className="absolute left-2 top-1/2 z-10 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(5,14,28,0.55)] text-white transition-colors hover:bg-[rgba(5,14,28,0.85)] focus:outline-none focus:ring-2 focus:ring-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); irPara(atual + 1); }}
            aria-label="Próxima foto"
            className="absolute right-2 top-1/2 z-10 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(5,14,28,0.55)] text-white transition-colors hover:bg-[rgba(5,14,28,0.85)] focus:outline-none focus:ring-2 focus:ring-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div
            className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[rgba(5,14,28,0.5)] px-2.5 py-1.5 backdrop-blur-xs"
            role="group"
            aria-label={`Selecionar foto de ${titulo}`}
          >
            {fotos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => { e.stopPropagation(); irPara(i); }}
                aria-label={`Ver foto ${i + 1} de ${total}`}
                aria-current={i === atual ? 'true' : undefined}
                className={`h-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-white ${
                  i === atual ? 'w-5 bg-white' : 'w-2 bg-white/55 hover:bg-white/85'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
