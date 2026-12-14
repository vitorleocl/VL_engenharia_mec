import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export interface ExportarPropostaPdfOptions {
  codigo?: string;
  clienteNome?: string;
  revisao?: string;
}

/** Conta pixels visíveis para detectar canvas totalmente branco (captura falhou). */
function contarPixelsVisiveis(canvas: HTMLCanvasElement): number {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return -1;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let total = 0;
    // Amostragem (1 a cada 4 pixels) suficiente para detectar folha em branco.
    for (let i = 0; i < data.length; i += 16) {
      if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) total++;
    }
    return total;
  } catch {
    // Canvas "tainted" (imagem externa sem CORS): não é possível auditar, segue o fluxo.
    return -1;
  }
}

/** Aguarda as imagens do clone carregarem antes de fotografar as folhas. */
async function aguardarImagens(root: ParentNode): Promise<void> {
  const imagens = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imagens.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const finalizar = () => resolve();
        img.addEventListener('load', finalizar, { once: true });
        img.addEventListener('error', finalizar, { once: true });
        setTimeout(finalizar, 4000);
      });
    })
  );
}

/**
 * Clona as folhas para um palco isolado, filho direto do <body>.
 * Evita que transform/backdrop-filter/overflow de modais e overlays interfiram
 * na captura (causa comum de PDF em branco).
 */
function criarPalcoDeCaptura(container: HTMLElement): { palco: HTMLDivElement; raiz: HTMLElement } | null {
  const wrapper = container.querySelector<HTMLElement>('.proposta-print-page') || container;
  if (!wrapper) return null;

  const palco = document.createElement('div');
  palco.setAttribute('data-proposta-pdf-staging', 'true');
  palco.style.cssText =
    'position:fixed;left:-20000px;top:0;width:210mm;background:#ffffff;' +
    'z-index:-2147483647;pointer-events:none;';

  const clone = wrapper.cloneNode(true) as HTMLElement;
  palco.appendChild(clone);
  document.body.appendChild(palco);

  return { palco, raiz: clone };
}

/**
 * Compila todas as folhas A4 (.sheet) dentro de um container DOM em um arquivo PDF multi-página
 * sem depender de window.open() ou popups externos (compatível com iframes e desktop/mobile).
 */
export async function exportarPropostaParaPdf(
  container: HTMLElement,
  options: ExportarPropostaPdfOptions = {}
): Promise<string> {
  const folhasOriginais = Array.from(container.querySelectorAll<HTMLElement>('.sheet'));
  if (folhasOriginais.length === 0) {
    throw new Error('Nenhuma folha A4 encontrada para exportação em PDF.');
  }

  // Aguarda fontes carregarem com limite de segurança para nunca travar
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }
  } catch {
    // Segue mesmo se a API de fontes não responder
  }

  // Palco isolado: garante que o modal/overlay não interfira na captura.
  let palco: HTMLDivElement | null = null;
  let raiz: ParentNode = container;
  try {
    const montado = criarPalcoDeCaptura(container);
    if (montado) {
      palco = montado.palco;
      raiz = montado.raiz;
      await aguardarImagens(raiz);
    }
  } catch {
    // Se o clone falhar, captura direto do container original.
    palco?.remove();
    palco = null;
    raiz = container;
  }

  const folhas = Array.from(raiz.querySelectorAll<HTMLElement>('.sheet'));
  const alvoFolhas = folhas.length > 0 ? folhas : folhasOriginais;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  try {
    for (let i = 0; i < alvoFolhas.length; i++) {
      if (i > 0) {
        pdf.addPage('a4', 'p');
      }

      const sheetEl = alvoFolhas[i];
      const opcoesCaptura = {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 794,
        onclone: (clonedDoc: Document) => {
          clonedDoc.documentElement.classList.remove('dark');
          clonedDoc.documentElement.removeAttribute('data-theme');
          clonedDoc.body.classList.remove('dark');
        },
      };

      let canvas = await html2canvas(sheetEl, opcoesCaptura);

      // Fallback: se a captura saiu em branco, tenta novamente a folha original.
      if (contarPixelsVisiveis(canvas) < 50 && folhasOriginais[i] && folhasOriginais[i] !== sheetEl) {
        canvas = await html2canvas(folhasOriginais[i], opcoesCaptura);
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }
  } finally {
    palco?.remove();
  }

  const codigoClean = (options.codigo || 'PROP').replace(/[^a-zA-Z0-9_-]/g, '-');
  const clienteClean = (options.clienteNome || 'Cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 30) || 'Cliente';
  const revisao = (options.revisao || '00').replace(/[^a-zA-Z0-9_-]/g, '');

  const nomeArquivo = `Proposta_${codigoClean}_${clienteClean}_Rev${revisao}.pdf`;
  pdf.save(nomeArquivo);
  return nomeArquivo;
}
