import { allegerImage, convertirImage, redimensionnerImage } from './images';
import { imagesEnPdf } from './pdf';
import { vocalVersMp3 } from './audioVideo';
import { lireTableau, exporterTableau } from './donnees';

export type OutilEtape = 'images' | 'pdf' | 'audioVideo' | 'donnees';

export interface ParametresEtape {
  action: 'alleger' | 'redimensionner' | 'convertir' | 'imagesEnPdf' | 'vocalMp3' | 'tableau';
  params?: Record<string, unknown>;
}

export interface EtapePipeline {
  outil: OutilEtape;
  action: ParametresEtape['action'];
  params?: Record<string, unknown>;
}

export interface Pipeline {
  id: string;
  nom: string;
  description: string;
  modele?: boolean;
  etapes: EtapePipeline[];
}

export interface ResultatPipeline {
  fichiers: { nom: string; blob: Blob }[];
  journal: string[];
}

const CLE_PIPELINES = 'fayl_pipelines';

export const PIPELINES_MODELES: Pipeline[] = [
  {
    id: 'modele-photos-concours',
    nom: 'Photos pour un concours',
    description: 'Redimensionne et allège chaque photo (JPEG 1600 px, qualité 70 %).',
    modele: true,
    etapes: [
      { outil: 'images', action: 'redimensionner', params: { largeur: 1600, hauteur: 0, format: 'jpeg', qualite: 0.85 } },
      { outil: 'images', action: 'alleger', params: { qualite: 0.7, dimensionMax: 1600 } },
    ],
  },
  {
    id: 'modele-dossier-administratif',
    nom: 'Dossier administratif en PDF',
    description: 'Regroupe toutes les images déposées dans un seul PDF A4.',
    modele: true,
    etapes: [{ outil: 'pdf', action: 'imagesEnPdf', params: { formatPage: 'a4' } }],
  },
  {
    id: 'modele-vocal-whatsapp',
    nom: 'Vocal WhatsApp en MP3',
    description: 'Convertit les vocaux .opus/.ogg en MP3 lisibles partout.',
    modele: true,
    etapes: [{ outil: 'audioVideo', action: 'vocalMp3', params: { debit: '128k' } }],
  },
  {
    id: 'modele-images-web',
    nom: 'Images prêtes pour le web',
    description: 'Redimensionne les images puis les convertit en WebP plus léger.',
    modele: true,
    etapes: [
      { outil: 'images', action: 'redimensionner', params: { largeur: 1600, hauteur: 0, format: 'jpeg', qualite: 0.85 } },
      { outil: 'images', action: 'convertir', params: { format: 'webp', qualite: 0.82 } },
    ],
  },
  {
    id: 'modele-photos-telephone',
    nom: 'Photos légères à partager',
    description: 'Réduit les grandes images et les exporte en JPEG facile à envoyer.',
    modele: true,
    etapes: [{ outil: 'images', action: 'alleger', params: { qualite: 0.68, dimensionMax: 1280, format: 'jpeg' } }],
  },
  {
    id: 'modele-tableau-json',
    nom: 'Tableau en JSON',
    description: 'Convertit un fichier CSV ou Excel en données JSON.',
    modele: true,
    etapes: [{ outil: 'donnees', action: 'tableau', params: { format: 'json' } }],
  },
  {
    id: 'modele-images-png',
    nom: 'Images en PNG',
    description: 'Convertit un lot d’images vers le format PNG.',
    modele: true,
    etapes: [{ outil: 'images', action: 'convertir', params: { format: 'png', qualite: 1 } }],
  },
];

export const lirePipelines = (): Pipeline[] => {
  try {
    const brut = localStorage.getItem(CLE_PIPELINES);
    if (!brut) return PIPELINES_MODELES.map((p) => ({ ...p, etapes: p.etapes.map((e) => ({ ...e })) }));
    const liste = JSON.parse(brut) as Pipeline[];
    if (!Array.isArray(liste)) return PIPELINES_MODELES;
    const idsModeles = new Set(PIPELINES_MODELES.map((p) => p.id));
    return [...PIPELINES_MODELES, ...liste.filter((p) => !idsModeles.has(p.id))];
  } catch {
    return [];
  }
};

export const sauvegarderPipelines = (liste: Pipeline[]) => {
  localStorage.setItem(CLE_PIPELINES, JSON.stringify(liste));
  window.dispatchEvent(new CustomEvent('fayl:pipelines'));
};

export const enregistrerPipeline = (p: Pipeline): Pipeline[] => {
  const liste = lirePipelines();
  const i = liste.findIndex((x) => x.id === p.id);
  if (i >= 0) liste[i] = p;
  else liste.unshift(p);
  sauvegarderPipelines(liste);
  return liste;
};

export const supprimerPipeline = (id: string): Pipeline[] => {
  const liste = lirePipelines().filter((p) => p.id !== id);
  sauvegarderPipelines(liste);
  return liste;
};

export const decrireEtape = (e: EtapePipeline): string => {
  const p = e.params || {};
  switch (e.action) {
    case 'alleger':
      return `Alléger image (qualité ${Math.round(Number(p.qualite ?? 0.72) * 100)} %)`;
    case 'redimensionner':
      return `Redimensionner (${p.largeur || 'auto'}×${p.hauteur || 'auto'})`;
    case 'convertir':
      return `Convertir en ${String(p.format || 'jpeg').toUpperCase()}`;
    case 'imagesEnPdf':
      return `Images en PDF (${String(p.formatPage || 'a4').toUpperCase()})`;
    case 'vocalMp3':
      return 'Vocal en MP3';
    case 'tableau':
      return `Convertir tableau en ${String(p.format || 'json').toUpperCase()}`;
    default:
      return e.action;
  }
};

/** Exécute un pipeline sur les fichiers déposés. Les étapes s'enchaînent dans l'ordre. */
export async function executerPipeline(
  pipeline: Pipeline,
  fichiers: File[],
  onProgress?: (p: number, libelle: string) => void
): Promise<ResultatPipeline> {
  if (!fichiers.length) throw new Error('Dépose au moins un fichier.');
  let courants: { nom: string; blob: Blob }[] = fichiers.map((f) => ({ nom: f.name, blob: f }));
  const journal: string[] = [];
  const total = Math.max(1, pipeline.etapes.length * courants.length);

  for (let ei = 0; ei < pipeline.etapes.length; ei++) {
    const etape = pipeline.etapes[ei];
    const p = etape.params || {};
    onProgress?.(Math.round((ei / pipeline.etapes.length) * 100), decrireEtape(etape));

    if (etape.outil === 'pdf' && etape.action === 'imagesEnPdf') {
      const images = courants
        .map((f) => new File([f.blob], f.nom, { type: f.blob.type }))
        .filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name));
      if (!images.length) throw new Error("L'étape « Images en PDF » demande des images.");
      const blob = await imagesEnPdf(images, (p.formatPage as 'a4' | 'auto') || 'a4');
      courants = [{ nom: 'dossier-fayl.pdf', blob }];
      journal.push(`Images en PDF : ${images.length} image(s) regroupée(s).`);
      continue;
    }

    const suivants: { nom: string; blob: Blob }[] = [];
    for (let i = 0; i < courants.length; i++) {
      const item = courants[i];
      const fichier = new File([item.blob], item.nom, { type: item.blob.type });
      const base = item.nom.replace(/\.[^.]+$/, '') || 'fichier';
      onProgress?.(Math.round(((ei * courants.length + i) / total) * 100), `${decrireEtape(etape)} — ${item.nom}`);

      if (etape.outil === 'images') {
        if (etape.action === 'alleger') {
          const blob = await allegerImage(fichier, {
            qualite: Number(p.qualite ?? 0.72),
            dimensionMax: Number(p.dimensionMax ?? 1920),
            format: (p.format as 'jpeg' | 'png' | 'webp') || 'jpeg',
          });
          suivants.push({ nom: `${base}-allege.jpg`, blob });
        } else if (etape.action === 'redimensionner') {
          const blob = await redimensionnerImage(
            fichier,
            Number(p.largeur ?? 1600),
            Number(p.hauteur ?? 0),
            (p.format as 'jpeg' | 'png' | 'webp') || 'jpeg',
            Number(p.qualite ?? 0.88)
          );
          suivants.push({ nom: `${base}-${p.largeur || 'auto'}px.jpg`, blob });
        } else if (etape.action === 'convertir') {
          const format = (p.format as 'jpeg' | 'png' | 'webp') || 'jpeg';
          const blob = await convertirImage(fichier, format, Number(p.qualite ?? 0.9));
          suivants.push({ nom: `${base}.${format === 'jpeg' ? 'jpg' : format}`, blob });
        } else {
          throw new Error(`Action image inconnue : ${etape.action}`);
        }
      } else if (etape.outil === 'audioVideo') {
        if (etape.action !== 'vocalMp3') throw new Error(`Action audio inconnue : ${etape.action}`);
        const blob = await vocalVersMp3(fichier, undefined, String(p.debit || '128k'));
        suivants.push({ nom: `${base}.mp3`, blob });
      } else if (etape.outil === 'donnees') {
        if (etape.action !== 'tableau') throw new Error(`Action données inconnue : ${etape.action}`);
        const tableau = await lireTableau(fichier);
        const format = (p.format as 'csv' | 'tsv' | 'json' | 'xlsx') || 'json';
        const res = await exporterTableau(tableau, format, item.nom);
        suivants.push({ nom: res.nom, blob: res.blob });
      } else {
        throw new Error(`Outil non reconnu dans le pipeline : ${etape.outil}`);
      }
    }
    journal.push(`Étape « ${decrireEtape(etape)} » : ${suivants.length} fichier(s).`);
    courants = suivants;
  }
  onProgress?.(100, 'Terminé');
  return { fichiers: courants, journal };
}
