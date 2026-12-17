import { PDFDocument } from 'pdf-lib';

export interface MetaTrouvee {
  etiquette: string;
  valeur: string;
}

const texte = (bytes: Uint8Array, debut: number, fin: number) =>
  new TextDecoder('latin1').decode(bytes.slice(debut, fin));

/** Analyse grossière des métadonnées lisibles dans un fichier (sans l'envoyer). */
export const analyserMetadonnees = async (fichier: File): Promise<{ type: string; elements: MetaTrouvee[] }> => {
  const elements: MetaTrouvee[] = [];
  const ext = (fichier.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();

  if (ext === 'pdf') {
    const bytes = new Uint8Array(await fichier.arrayBuffer());
    try {
      const pdf = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
      const champs: Array<[string, string | undefined]> = [
        ['Titre', pdf.getTitle()],
        ['Auteur', pdf.getAuthor()],
        ['Sujet', pdf.getSubject()],
        ['Mots-clés', pdf.getKeywords()],
        ['Créateur', pdf.getCreator()],
        ['Producteur', pdf.getProducer()],
        ['Créé le', pdf.getCreationDate()?.toISOString()],
        ['Modifié le', pdf.getModificationDate()?.toISOString()],
      ];
      for (const [etiquette, valeur] of champs) {
        if (valeur) elements.push({ etiquette, valeur });
      }
    } catch {
      elements.push({ etiquette: 'Info', valeur: 'PDF non analysable (chiffré ou corrompu)' });
    }
    return { type: 'PDF', elements };
  }

  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    const bytes = new Uint8Array(await fichier.arrayBuffer());
    if (ext === 'jpg' || ext === 'jpeg') {
      // Chercher les segments APP1 (EXIF/XMP), APP13 (IPTC), COM
      let pos = 2;
      while (pos + 4 < bytes.length) {
        if (bytes[pos] !== 0xff) break;
        const marqueur = bytes[pos + 1];
        if (marqueur === 0xda || marqueur === 0xd9) break;
        const longueur = (bytes[pos + 2] << 8) | bytes[pos + 3];
        if (longueur < 2) break;
        const contenu = bytes.slice(pos + 4, pos + 2 + longueur);
        if (marqueur === 0xe1) {
          const entete = texte(contenu, 0, Math.min(32, contenu.length));
          if (entete.startsWith('Exif')) {
            elements.push({ etiquette: 'EXIF', valeur: `Données EXIF présentes (${contenu.length} octets) : appareil, date, GPS possibles` });
            const brut = texte(contenu, 0, contenu.length);
            const modele = brut.match(/(?:Nikon|Canon|Apple|Samsung|Xiaomi|Huawei|Pixel|iPhone|Redmi|Tecno|Infinix)[\w\s.-]{0,30}/i);
            if (modele) elements.push({ etiquette: 'Appareil (probable)', valeur: modele[0].trim() });
            const date = brut.match(/20\d{2}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/);
            if (date) elements.push({ etiquette: 'Date de prise (probable)', valeur: date[0] });
          } else if (entete.includes('http://ns.adobe.com/xap')) {
            elements.push({ etiquette: 'XMP', valeur: `Métadonnées XMP présentes (${contenu.length} octets)` });
          }
        } else if (marqueur === 0xed) {
          elements.push({ etiquette: 'IPTC/Photoshop', valeur: 'Bloc IPTC présent' });
        } else if (marqueur === 0xfe) {
          elements.push({ etiquette: 'Commentaire', valeur: texte(contenu, 0, Math.min(120, contenu.length)) });
        }
        pos += 2 + longueur;
      }
      if (!elements.length) elements.push({ etiquette: 'EXIF', valeur: 'Aucune métadonnée détectée' });
    } else if (ext === 'png') {
      const brut = texte(bytes, 0, Math.min(bytes.length, 200000));
      for (const bloc of ['tEXt', 'iTXt', 'zTXt', 'eXIf']) {
        if (brut.includes(bloc)) elements.push({ etiquette: bloc, valeur: 'Bloc de métadonnées présent' });
      }
      if (!elements.length) elements.push({ etiquette: 'PNG', valeur: 'Aucune métadonnée texte détectée' });
    } else {
      elements.push({ etiquette: 'WebP', valeur: 'Métadonnées possibles dans les blocs EXIF/XMP' });
    }
    return { type: 'Image', elements };
  }

  elements.push({ etiquette: 'Fichier', valeur: 'Analyse des métadonnées non disponible pour ce format' });
  return { type: 'Autre', elements };
};

/** Efface les métadonnées d'un PDF (Titre, Auteur, Sujet, Mots-clés, Créateur, Producteur, dates). */
export const effacerMetadonneesPdf = async (fichier: File): Promise<Blob> => {
  const bytes = await fichier.arrayBuffer();
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  pdf.setTitle('');
  pdf.setAuthor('');
  pdf.setSubject('');
  pdf.setKeywords([]);
  pdf.setCreator('');
  pdf.setProducer('');
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));
  const sortie = await pdf.save({ useObjectStreams: true });
  return new Blob([sortie.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
};

/** Modifie les métadonnées principales d'un PDF. */
export const modifierMetadonneesPdf = async (
  fichier: File,
  champs: { titre?: string; auteur?: string; sujet?: string; motsCles?: string }
): Promise<Blob> => {
  const bytes = await fichier.arrayBuffer();
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  pdf.setTitle(champs.titre || '');
  pdf.setAuthor(champs.auteur || '');
  pdf.setSubject(champs.sujet || '');
  pdf.setKeywords(
    (champs.motsCles || '')
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean)
  );
  pdf.setModificationDate(new Date());
  const sortie = await pdf.save({ useObjectStreams: true });
  return new Blob([sortie.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
};

/** Re-encode une image via canvas pour retirer EXIF/XMP/IPTC. */
export const effacerMetadonneesImage = async (fichier: File): Promise<Blob> => {
  const bitmap = await chargerBitmap(fichier);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  const type = fichier.type === 'image/png' ? 'image/png' : fichier.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Échec de l’effacement'))), type, 0.92)
  );
};

export const chargerBitmap = async (source: Blob): Promise<ImageBitmap> => {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(source);
    } catch {
      // repli ci-dessous
    }
  }
  const url = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image illisible'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return await createImageBitmap(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
};
