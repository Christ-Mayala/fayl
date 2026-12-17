import { chargerBitmap } from '../lib/metadonnees';
import { nomSortie } from './images';

export interface OptionsIdentite {
  largeurMm: number;
  hauteurMm: number;
  dpi: number;
  fond: string;
  zoom: number; // 1 = remplit le cadre
  posX: number; // -1..1
  posY: number; // -1..1
  gris?: boolean;
}

export const mmEnPx = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi);

/** Génère une photo d'identité recadrée au format demandé. */
export async function genererPhotoIdentite(source: Blob, o: OptionsIdentite): Promise<Blob> {
  const bitmap = await chargerBitmap(source);
  const largeur = mmEnPx(o.largeurMm, o.dpi);
  const hauteur = mmEnPx(o.hauteurMm, o.dpi);
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = o.fond || '#ffffff';
  ctx.fillRect(0, 0, largeur, hauteur);
  const base = Math.max(largeur / bitmap.width, hauteur / bitmap.height);
  const echelle = base * Math.max(0.2, o.zoom);
  const l = bitmap.width * echelle;
  const h = bitmap.height * echelle;
  const x = (largeur - l) / 2 + (o.posX * (l - largeur)) / 2;
  const y = (hauteur - h) / 2 + (o.posY * (h - hauteur)) / 2;
  if (o.gris) ctx.filter = 'grayscale(100%)';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, x, y, l, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export impossible'))), 'image/png')
  );
}

export interface OptionsPlanche {
  colonnes: number;
  lignes: number;
  largeurMm: number;
  hauteurMm: number;
  dpi: number;
  margeMm: number;
}

/** Place plusieurs exemplaires de la photo sur une planche A4 prête à imprimer. */
export async function genererPlanche(photo: Blob, o: OptionsPlanche): Promise<Blob> {
  const bitmap = await chargerBitmap(photo);
  const A4l = mmEnPx(210, o.dpi);
  const A4h = mmEnPx(297, o.dpi);
  const canvas = document.createElement('canvas');
  canvas.width = A4l;
  canvas.height = A4h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4l, A4h);
  const pl = mmEnPx(o.largeurMm, o.dpi);
  const ph = mmEnPx(o.hauteurMm, o.dpi);
  const espace = mmEnPx(4, o.dpi);
  const largeurTotale = o.colonnes * pl + (o.colonnes - 1) * espace;
  const hauteurTotale = o.lignes * ph + (o.lignes - 1) * espace;
  const marge = mmEnPx(o.margeMm, o.dpi);
  const departX = Math.max(marge, Math.round((A4l - largeurTotale) / 2));
  const departY = Math.max(marge, Math.round((A4h - hauteurTotale) / 2));
  ctx.strokeStyle = '#b9b0c4';
  ctx.lineWidth = Math.max(1, Math.round(o.dpi / 300));
  for (let r = 0; r < o.lignes; r++) {
    for (let c = 0; c < o.colonnes; c++) {
      const x = departX + c * (pl + espace);
      const y = departY + r * (ph + espace);
      ctx.drawImage(bitmap, x, y, pl, ph);
      ctx.strokeRect(x + 0.5, y + 0.5, pl - 1, ph - 1);
      // repères de coupe
      const repere = mmEnPx(3, o.dpi);
      ctx.beginPath();
      ctx.moveTo(x - repere, y);
      ctx.lineTo(x, y);
      ctx.moveTo(x, y - repere);
      ctx.lineTo(x, y);
      ctx.moveTo(x + pl + repere, y);
      ctx.lineTo(x + pl, y);
      ctx.moveTo(x + pl, y - repere);
      ctx.lineTo(x + pl, y);
      ctx.stroke();
    }
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export impossible'))), 'image/png')
  );
}

export interface VerificationPhoto {
  largeurPx: number;
  hauteurPx: number;
  dpiEffectif: number;
  conforme: boolean;
  messages: string[];
}

/** Vérifie les dimensions de la photo par rapport au format et à la résolution visés. */
export async function verifierPhoto(photo: Blob, o: Pick<OptionsIdentite, 'largeurMm' | 'hauteurMm' | 'dpi'>): Promise<VerificationPhoto> {
  const bitmap = await chargerBitmap(photo);
  const attenduL = mmEnPx(o.largeurMm, o.dpi);
  const attenduH = mmEnPx(o.hauteurMm, o.dpi);
  const messages: string[] = [];
  const ratioAttendu = o.largeurMm / o.hauteurMm;
  const ratioReel = bitmap.width / bitmap.height;
  const ratioOk = Math.abs(ratioAttendu - ratioReel) < 0.03;
  if (!ratioOk) messages.push(`Ratios différents : attendu ${ratioAttendu.toFixed(2)}, obtenu ${ratioReel.toFixed(2)}.`);
  const resolutionOk = bitmap.width >= attenduL - 2 && bitmap.height >= attenduH - 2;
  if (!resolutionOk) messages.push(`Résolution faible : ${bitmap.width}×${bitmap.height} px pour ${attenduL}×${attenduH} px attendus.`);
  const dpiEffectif = Math.round(bitmap.height / (o.hauteurMm / 25.4));
  if (dpiEffectif < 300) messages.push(`Résolution effective : ${dpiEffectif} ppp (300 conseillé).`);
  if (!messages.length) messages.push('Photo conforme au format demandé.');
  return {
    largeurPx: bitmap.width,
    hauteurPx: bitmap.height,
    dpiEffectif,
    conforme: ratioOk && resolutionOk,
    messages,
  };
}

export { nomSortie };
