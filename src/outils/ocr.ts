import { extensionDe } from '../lib/format';

export type LangueOcr = 'fra' | 'eng';

const CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0';

/** Reconnaît le texte d'une image avec tesseract.js (100 % navigateur). */
export async function reconnaitreTexte(
  image: Blob,
  langue: LangueOcr = 'fra',
  onProgress?: (p: number) => void
): Promise<{ texte: string; confiance: number }> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(langue, 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text' && onProgress) onProgress(Math.round(m.progress * 100));
    },
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
    corePath: CDN,
    langPath: 'https://tessdata.projectnaptha.com/4.0.0',
  });
  try {
    const res = await worker.recognize(image);
    return { texte: (res.data.text || '').trim(), confiance: Math.round(res.data.confidence || 0) };
  } finally {
    await worker.terminate();
  }
}

/** Vérifie qu'un fichier est bien une image scannable. */
export const estImage = (f: File) => f.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'bmp'].includes(extensionDe(f.name));
