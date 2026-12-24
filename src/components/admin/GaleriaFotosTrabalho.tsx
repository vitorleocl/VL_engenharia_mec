import React from 'react';
import { Star, X } from 'lucide-react';

export interface FotoSelecionada {
  url: string;
  nomeArquivo: string;
}

interface Props {
  fotos: FotoSelecionada[];
  desabilitado: boolean;
  onDefinirCapa: (indice: number) => void;
  onRemover: (indice: number) => void;
}

/** Fotos escolhidas para uma publicação do site, na ordem do slide; a primeira é a capa. */
export const GaleriaFotosTrabalho: React.FC<Props> = ({ fotos, desabilitado, onDefinirCapa, onRemover }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
    {fotos.map((foto, i) => (
      <div key={`${foto.url.slice(0, 60)}-${i}`} className="group/foto relative aspect-[16/10] rounded-lg border border-[var(--line)] bg-[var(--paper)] overflow-hidden">
        <img src={foto.url} alt={foto.nomeArquivo || `Foto ${i + 1}`} title={foto.nomeArquivo} className="w-full h-full object-cover" />
        {i === 0 && (
          <span className="absolute left-1.5 bottom-1.5 rounded bg-[rgba(5,14,28,0.7)] px-1.5 py-0.5 text-[10px] font-bold text-white">Capa</span>
        )}
        <div className="absolute right-1 top-1 flex gap-1">
          {i > 0 && (
            <button
              type="button"
              onClick={() => onDefinirCapa(i)}
              disabled={desabilitado}
              title="Definir como capa"
              aria-label={`Definir foto ${i + 1} como capa`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[rgba(5,14,28,0.7)] text-white hover:bg-[rgba(5,14,28,0.95)]"
            >
              <Star className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRemover(i)}
            disabled={desabilitado}
            title="Remover imagem"
            aria-label={`Remover foto ${i + 1}`}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[rgba(5,14,28,0.7)] text-white hover:bg-rose-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    ))}
  </div>
);
