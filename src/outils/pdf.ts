import { PDFDocument, PDFName } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { chargerBitmap } from '../lib/metadonnees';
import { nomSortie, type ResultatFichier } from './images';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const lireBytes = async (fichier: Blob) => new Uint8Array(await fichier.arrayBuffer());

const versBlob = (bytes: Uint8Array) => new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });

/** Fusionne plusieurs PDF en un seul. */
export async function fusionnerPdfs(fichiers: File[]): Promise<Blob> {
  if (fichiers.length < 2) throw new Error('Choisis au moins deux PDF à fusionner.');
  const sortie = await PDFDocument.create();
  for (const fichier of fichiers) {
    const src = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true });
    const pages = await sortie.copyPages(src, src.getPageIndices());
    pages.forEach((p) => sortie.addPage(p));
  }
  return versBlob(await sortie.save());
}

/** Lit une sélection de pages ("1-3, 5, 8") en indices 0-based. */
export const analyserSelection = (selection: string, total: number): number[] => {
  const indices: number[] = [];
  for (const morceau of selection.split(/[,;]/)) {
    const m = morceau.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!m) continue;
    const debut = Math.max(1, parseInt(m[1], 10));
    const fin = Math.min(total, parseInt(m[2] || m[1], 10));
    for (let i = debut; i <= fin; i++) if (!indices.includes(i - 1)) indices.push(i - 1);
  }
  return indices;
};

/** Extrait des pages d'un PDF dans un nouveau PDF. */
export async function extrairePages(fichier: File, selection: string): Promise<Blob> {
  const src = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true });
  const total = src.getPageCount();
  const indices = analyserSelection(selection, total);
  if (!indices.length) throw new Error(`Aucune page valide. Ce PDF contient ${total} page(s).`);
  const sortie = await PDFDocument.create();
  const pages = await sortie.copyPages(src, indices);
  pages.forEach((p) => sortie.addPage(p));
  return versBlob(await sortie.save());
}

/** Sépare un PDF en un fichier par page. */
export async function separerPdfParPages(fichier: File): Promise<ResultatFichier[]> {
  const src = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true });
  const total = src.getPageCount();
  const resultats: ResultatFichier[] = [];
  for (let i = 0; i < total; i++) {
    const sortie = await PDFDocument.create();
    const [page] = await sortie.copyPages(src, [i]);
    sortie.addPage(page);
    resultats.push({
      nom: nomSortie(fichier.name, `-page-${i + 1}`, 'pdf'),
      blob: versBlob(await sortie.save()),
    });
  }
  return resultats;
}

/** Réorganise les pages selon un ordre donné (numéros 1-based séparés par des virgules). */
export async function reordonnerPdf(fichier: File, ordreTexte: string): Promise<Blob> {
  const src = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true });
  const total = src.getPageCount();
  const ordre = ordreTexte
    .split(/[,;\s]+/)
    .map((v) => parseInt(v, 10))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= total)
    .map((n) => n - 1);
  if (!ordre.length) throw new Error(`Donne l'ordre des pages (1 à ${total}), par exemple : 3,1,2.`);
  const sortie = await PDFDocument.create();
  const pages = await sortie.copyPages(src, ordre);
  pages.forEach((p) => sortie.addPage(p));
  return versBlob(await sortie.save());
}

const imageVersJpeg = async (fichier: File): Promise<{ bytes: Uint8Array; type: 'jpg' | 'png'; largeur: number; hauteur: number }> => {
  if (fichier.type === 'image/jpeg' || fichier.type === 'image/png') {
    const bitmap = await chargerBitmap(fichier);
    const bytes = new Uint8Array(await fichier.arrayBuffer());
    return { bytes, type: fichier.type === 'image/png' ? 'png' : 'jpg', largeur: bitmap.width, hauteur: bitmap.height };
  }
  const bitmap = await chargerBitmap(fichier);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Image illisible'))), 'image/jpeg', 0.9));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type: 'jpg', largeur: bitmap.width, hauteur: bitmap.height };
};

/** Rend chaque page d'un PDF en image JPEG (pour l'OCR ou le floutage). */
export async function pdfEnImages(fichier: File, echelle = 2): Promise<File[]> {
  const bytes = await lireBytes(fichier);
  const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
  const base = fichier.name.replace(/\.[^.]+$/, '') || 'document';
  const sorties: File[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: echelle });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error('Rendu du PDF impossible.'))), 'image/jpeg', 0.92)
      );
      sorties.push(new File([blob], `${base}-page-${n}.jpg`, { type: 'image/jpeg' }));
    }
  } finally {
    doc.destroy().catch(() => {});
  }
  return sorties;
}

/** Crée un PDF à partir d'images (une image par page, A4 ou taille d'image). */
export async function imagesEnPdf(fichiers: File[], formatPage: 'a4' | 'auto' = 'a4', diviseur = 1): Promise<Blob> {
  if (!fichiers.length) throw new Error('Choisis au moins une image.');
  const pdf = await PDFDocument.create();
  const A4 = [595.28, 841.89];
  for (const fichier of fichiers) {
    const img = await imageVersJpeg(fichier);
    const integree = img.type === 'png' ? await pdf.embedPng(img.bytes) : await pdf.embedJpg(img.bytes);
    if (formatPage === 'auto') {
      const l = img.largeur / diviseur;
      const h = img.hauteur / diviseur;
      const page = pdf.addPage([l, h]);
      page.drawImage(integree, { x: 0, y: 0, width: l, height: h });
    } else {
      const [pw, ph] = A4;
      const page = pdf.addPage([pw, ph]);
      const marge = 24;
      const echelle = Math.min((pw - marge * 2) / img.largeur, (ph - marge * 2) / img.hauteur);
      const l = img.largeur * echelle;
      const h = img.hauteur * echelle;
      page.drawImage(integree, { x: (pw - l) / 2, y: (ph - h) / 2, width: l, height: h });
    }
  }
  return versBlob(await pdf.save());
}

/** Compression simple : réécrit le PDF en flux compressés (sans perte). */
export async function compresserPdf(fichier: File): Promise<Blob> {
  const pdf = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true, updateMetadata: false });
  return versBlob(await pdf.save({ useObjectStreams: true, addDefaultPage: false }));
}

/** Compression forte : chaque page est rendue en image JPEG puis reconstruite (texte non sélectionnable). */
export async function compresserPdfFort(fichier: File, qualite = 0.62, echelle = 1.4): Promise<Blob> {
  const bytes = await lireBytes(fichier);
  const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
  const sortie = await PDFDocument.create();
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: echelle });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    const jpeg = await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Rendu impossible'))), 'image/jpeg', qualite)
    );
    const img = await sortie.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
    const vp = page.getViewport({ scale: 1 });
    const p = sortie.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
  }
  return versBlob(await sortie.save({ useObjectStreams: true }));
}

/** Retire les infos cachées d'un PDF (métadonnées et XMP). */
export async function retirerInfosPdf(fichier: File): Promise<Blob> {
  const pdf = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true, updateMetadata: false });
  pdf.setTitle('');
  pdf.setAuthor('');
  pdf.setSubject('');
  pdf.setKeywords([]);
  pdf.setCreator('');
  pdf.setProducer('');
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));
  try {
    pdf.catalog.delete(PDFName.of('Metadata'));
  } catch {
    // XMP déjà absent
  }
  return versBlob(await pdf.save({ useObjectStreams: true }));
}

/** Nombre de pages d'un PDF. */
export async function compterPages(fichier: File): Promise<number> {
  const pdf = await PDFDocument.load(await lireBytes(fichier), { ignoreEncryption: true, updateMetadata: false });
  return pdf.getPageCount();
}
