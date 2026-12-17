export interface OutilCatalogue {
  id: string;
  chemin: string;
  nom: string;
  description: string;
  local: boolean;
}

export const CATALOGUE_OUTILS: OutilCatalogue[] = [
  { id: 'images', chemin: '/app/images', nom: 'Images', description: 'Alléger, convertir, redimensionner, retoucher, annoter, filigrane, arrière-plan, flou.', local: true },
  { id: 'pdf', chemin: '/app/pdf', nom: 'PDF', description: 'Fusionner, diviser, compresser, extraire, réorganiser, images en PDF, infos cachées.', local: true },
  { id: 'lecture', chemin: '/app/lecture', nom: 'Lecture', description: 'Liseur universel : texte, Markdown, code, JSON, Word, Excel, EPUB, ZIP, images, PDF.', local: true },
  { id: 'donnees', chemin: '/app/donnees', nom: 'Données', description: 'Convertir un tableau entre CSV, TSV, JSON et Excel.', local: true },
  { id: 'audio', chemin: '/app/audio', nom: 'Audio', description: 'Convertir ou alléger un audio, vocaux WhatsApp en MP3.', local: true },
  { id: 'video', chemin: '/app/video', nom: 'Vidéo', description: 'Alléger, convertir en MP4 ou WebM, extraire le son en MP3.', local: true },
  { id: 'scanner', chemin: '/app/scanner', nom: 'Scanner et OCR', description: 'Scanner une page, plusieurs pages en PDF, texte extrait, nettoyage.', local: true },
  { id: 'identite', chemin: '/app/identite', nom: 'Photo d’identité', description: 'Recadrage 35 × 45 mm ou personnalisé, fond uni, planche à imprimer.', local: true },
  { id: 'floutage', chemin: '/app/floutage', nom: 'Floutage et métadonnées', description: 'Flouter une zone, voir, effacer ou modifier les métadonnées.', local: true },
  { id: 'cv', chemin: '/app/cv', nom: 'CV', description: 'Mes CV, modèles, export PDF.', local: true },
  { id: 'pipelines', chemin: '/app/pipelines', nom: 'Pipelines', description: 'Enchaîner plusieurs actions en un geste.', local: true },
  { id: 'office', chemin: '/app/office', nom: 'Documents Office', description: 'Convertir des documents Word, Excel ou PowerPoint en PDF, ou un PDF en Word.', local: false },
];
