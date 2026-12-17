import imageCompression from 'browser-image-compression';
import { chargerBitmap } from '../lib/metadonnees';

export type FormatImage = 'jpeg' | 'png' | 'webp';

export interface ResultatFichier {
  nom: string;
  blob: Blob;
}

const MIME: Record<FormatImage, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const EXT: Record<FormatImage, string> = { jpeg: 'jpg', png: 'png', webp: 'webp' };

export const nomSortie = (nom: string, suffixe: string, ext: string): string =>
  `${nom.replace(/\.[^.]+$/, '') || 'image'}${suffixe}.${ext}`;

const canvasVersBlob = (canvas: HTMLCanvasElement, type: string, qualite = 0.9): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export de l’image impossible'))), type, qualite);
  });

const imageVersCanvas = async (fichier: Blob): Promise<HTMLCanvasElement> => {
  const bitmap = await chargerBitmap(fichier);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  return canvas;
};

/** Allège une image (JPEG/WebP) avec browser-image-compression. */
export async function allegerImage(
  fichier: File,
  options: { qualite?: number; dimensionMax?: number; format?: FormatImage } = {}
): Promise<Blob> {
  const { qualite = 0.72, dimensionMax = 1920, format } = options;
  const bitmap = await chargerBitmap(fichier);
  const maxCote = Math.max(bitmap.width, bitmap.height);
  const maxWidthOrHeight = dimensionMax > 0 && maxCote > dimensionMax ? dimensionMax : undefined;
  try {
    const resultat = await imageCompression(fichier, {
      maxSizeMB: 10,
      maxWidthOrHeight,
      initialQuality: qualite,
      useWebWorker: true,
      fileType: format ? MIME[format] : fichier.type === 'image/png' ? 'image/jpeg' : fichier.type || 'image/jpeg',
    });
    if (resultat.size < fichier.size || maxWidthOrHeight) return resultat;
  } catch {
    // repli canvas ci-dessous
  }
  return convertirImage(fichier, format || 'jpeg', qualite, dimensionMax);
}

/** Convertit une image vers JPEG, PNG ou WebP. */
export async function convertirImage(
  fichier: File,
  format: FormatImage,
  qualite = 0.9,
  dimensionMax = 0
): Promise<Blob> {
  const bitmap = await chargerBitmap(fichier);
  const echelle = dimensionMax > 0 ? Math.min(1, dimensionMax / Math.max(bitmap.width, bitmap.height)) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * echelle));
  canvas.height = Math.max(1, Math.round(bitmap.height * echelle));
  const ctx = canvas.getContext('2d')!;
  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvasVersBlob(canvas, MIME[format], qualite);
}

/** Redimensionne selon une largeur et/ou une hauteur (proportions gardées si une seule valeur). */
export async function redimensionnerImage(
  fichier: File,
  largeur: number,
  hauteur: number,
  format?: FormatImage,
  qualite = 0.92
): Promise<Blob> {
  const bitmap = await chargerBitmap(fichier);
  let l = largeur || Math.round((bitmap.width * hauteur) / bitmap.height);
  let h = hauteur || Math.round((bitmap.height * largeur) / bitmap.width);
  l = Math.max(1, Math.round(l));
  h = Math.max(1, Math.round(h));
  const canvas = document.createElement('canvas');
  canvas.width = l;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const cible: FormatImage = format || (fichier.type === 'image/png' ? 'png' : fichier.type === 'image/webp' ? 'webp' : 'jpeg');
  if (cible === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, l, h);
  }
  ctx.drawImage(bitmap, 0, 0, l, h);
  return canvasVersBlob(canvas, MIME[cible], qualite);
}

export interface Retouche {
  luminosite: number; // -100..100
  contraste: number; // -100..100
  saturation: number; // -100..100
  gris: boolean;
  rotation: 0 | 90 | 180 | 270;
  miroir: boolean;
}

/** Retouche simple : lumière, contraste, saturation, niveaux de gris, rotation, miroir. */
export async function retoucherImage(fichier: File, r: Retouche): Promise<Blob> {
  const bitmap = await chargerBitmap(fichier);
  const tourne = r.rotation === 90 || r.rotation === 270;
  const canvas = document.createElement('canvas');
  canvas.width = tourne ? bitmap.height : bitmap.width;
  canvas.height = tourne ? bitmap.width : bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((r.rotation * Math.PI) / 180);
  if (r.miroir) ctx.scale(-1, 1);
  const filtres = [
    `brightness(${100 + r.luminosite}%)`,
    `contrast(${100 + r.contraste}%)`,
    `saturate(${100 + r.saturation}%)`,
    r.gris ? 'grayscale(100%)' : '',
  ].join(' ');
  ctx.filter = filtres;
  if (fichier.type === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-canvas.width, -canvas.height, canvas.width * 2, canvas.height * 2);
  }
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  const type = fichier.type === 'image/png' ? 'image/png' : fichier.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  return canvasVersBlob(canvas, type, 0.92);
}

export interface Annotation {
  texte: string;
  x: number; // 0..1
  y: number; // 0..1
  taille: number; // % de la largeur
  couleur: string;
  fond: boolean;
}

/** Ajoute du texte annoté sur l'image. */
export async function annoterImage(fichier: File, a: Annotation): Promise<Blob> {
  const canvas = await imageVersCanvas(fichier);
  const ctx = canvas.getContext('2d')!;
  const taille = Math.max(12, Math.round((canvas.width * a.taille) / 100));
  ctx.font = `700 ${taille}px Inter, Arial, sans-serif`;
  const x = a.x * canvas.width;
  const y = a.y * canvas.height;
  const mesure = ctx.measureText(a.texte || 'Texte');
  const largeur = mesure.width;
  if (a.fond) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const pad = taille * 0.3;
    ctx.fillRect(x - pad, y - taille, largeur + pad * 2, taille * 1.45);
  }
  ctx.fillStyle = a.couleur;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(a.texte || 'Texte', x, y);
  return canvasVersBlob(canvas, 'image/png');
}

/** Ajoute un filigrane en diagonale, répété sur l'image. */
export async function filigranerImage(
  fichier: File,
  a: { texte: string; opacite: number; taille: number; couleur: string }
): Promise<Blob> {
  const canvas = await imageVersCanvas(fichier);
  const ctx = canvas.getContext('2d')!;
  const taille = Math.max(14, Math.round((canvas.width * a.taille) / 100));
  ctx.font = `700 ${taille}px Inter, Arial, sans-serif`;
  ctx.fillStyle = a.couleur;
  ctx.globalAlpha = a.opacite;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const texte = a.texte || 'Fayl';
  const largeur = ctx.measureText(texte).width;
  const pasX = largeur + taille * 1.6;
  const pasY = taille * 3.2;
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 6);
  const diagonale = Math.ceil(Math.hypot(canvas.width, canvas.height) / 2);
  for (let y = -diagonale; y <= diagonale; y += pasY) {
    for (let x = -diagonale - (Math.abs(Math.round(y / pasY)) % 2) * (pasX / 2); x <= diagonale; x += pasX) {
      ctx.fillText(texte, x, y);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  return canvasVersBlob(canvas, 'image/png');
}

/** Floute une zone rectangulaire (coordonnées en fraction 0..1 de l'image). */
export async function flouterImage(
  fichier: File,
  zone: { x: number; y: number; largeur: number; hauteur: number; force: number }
): Promise<Blob> {
  const canvas = await imageVersCanvas(fichier);
  const ctx = canvas.getContext('2d')!;
  const x = Math.max(0, Math.round(zone.x * canvas.width));
  const y = Math.max(0, Math.round(zone.y * canvas.height));
  const largeur = Math.min(canvas.width - x, Math.round(zone.largeur * canvas.width));
  const hauteur = Math.min(canvas.height - y, Math.round(zone.hauteur * canvas.height));
  if (largeur > 0 && hauteur > 0) {
    // flou par décalage + filtre, robuste sur tous les navigateurs
    const rayon = Math.max(4, Math.round(zone.force));
    const zoneImg = document.createElement('canvas');
    zoneImg.width = largeur;
    zoneImg.height = hauteur;
    const zctx = zoneImg.getContext('2d')!;
    zctx.filter = `blur(${rayon}px)`;
    zctx.drawImage(canvas, x, y, largeur, hauteur, -rayon, -rayon, largeur + rayon * 2, hauteur + rayon * 2);
    // pixelisation supplémentaire pour rendre le texte illisible
    const bloc = Math.max(6, Math.round(rayon));
    const px = document.createElement('canvas');
    px.width = Math.max(1, Math.ceil(largeur / bloc));
    px.height = Math.max(1, Math.ceil(hauteur / bloc));
    const pctx = px.getContext('2d')!;
    pctx.drawImage(zoneImg, 0, 0, largeur, hauteur, 0, 0, px.width, px.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(px, 0, 0, px.width, px.height, x, y, largeur, hauteur);
    ctx.imageSmoothingEnabled = true;
  }
  const type = fichier.type === 'image/png' ? 'image/png' : 'image/jpeg';
  return canvasVersBlob(canvas, type, 0.92);
}

/** Supprime un arrière-plan uni (couleur des coins) avec une tolérance donnée. */
export async function supprimerArrierePlan(fichier: File, tolerance = 38): Promise<Blob> {
  const canvas = await imageVersCanvas(fichier);
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const d = image.data;
  const coins = [
    [0, 0],
    [(width - 1) * 4, 0],
    [0, (height - 1) * 4],
    [(width - 1) * 4, (height - 1) * 4],
  ];
  const index = (x: number, y: number) => (y * width + x) * 4;
  const distance = (i: number, ref: number[]) =>
    Math.hypot(d[i] - ref[0], d[i + 1] - ref[1], d[i + 2] - ref[2]);
  const ref = coins.slice(0, 3).map(([i]) => [d[i], d[i + 1], d[i + 2]]);
  const seuil = Math.max(4, tolerance) * 2.2;
  const cle = (x: number, y: number) => y * width + x;
  const vu = new Uint8Array(width * height);
  const pile: number[] = [];
  const pousser = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const k = cle(x, y);
    if (vu[k]) return;
    const i = index(x, y);
    if (d[i + 3] === 0) return;
    // proche d'au moins un des coins
    if (!coins.some(([ci]) => distance(i, [d[ci], d[ci + 1], d[ci + 2]]) <= seuil)) return;
    vu[k] = 1;
    pile.push(k);
  };
  for (const [cx, cy] of [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ]) {
    pousser(cx, cy);
  }
  while (pile.length) {
    const k = pile.pop()!;
    const x = k % width;
    const y = (k - x) / width;
    d[k * 4 + 3] = 0;
    pousser(x + 1, y);
    pousser(x - 1, y);
    pousser(x, y + 1);
    pousser(x, y - 1);
  }
  ctx.putImageData(image, 0, 0);
  return canvasVersBlob(canvas, 'image/png');
}

/** Nettoie un scan : couleur renforcée, niveaux de gris ou noir et blanc. */
export async function nettoyerScan(fichier: File, mode: 'couleur' | 'gris' | 'nb', contraste = 25): Promise<Blob> {
  const canvas = await imageVersCanvas(fichier);
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  const c = 1 + contraste / 100; // facteur de contraste
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];
    // étirement léger des blancs pour nettoyer le fond papier
    r = (r - 128) * c + 128;
    g = (g - 128) * c + 128;
    b = (b - 128) * c + 128;
    if (mode === 'couleur') {
      r = r < 20 ? 0 : r;
      g = g < 20 ? 0 : g;
      b = b < 20 ? 0 : b;
    } else {
      const gris = 0.299 * r + 0.587 * g + 0.114 * b;
      if (mode === 'nb') {
        const seuil = gris > 150 ? 255 : gris < 90 ? 0 : gris > 150 ? 255 : 60;
        r = g = b = gris > 145 ? 255 : gris < 70 ? 0 : seuil;
      } else {
        r = g = b = gris;
      }
    }
    d[i] = Math.max(0, Math.min(255, r));
    d[i + 1] = Math.max(0, Math.min(255, g));
    d[i + 2] = Math.max(0, Math.min(255, b));
  }
  ctx.putImageData(img, 0, 0);
  return canvasVersBlob(canvas, 'image/jpeg', 0.9);
}

export { MIME as MIME_IMAGE, EXT as EXT_IMAGE };
