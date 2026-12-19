import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { idbGet, idbSet, migrerCle } from '../lib/stockageIdb';

export interface Experience {
  poste: string;
  entreprise: string;
  periode: string;
  description: string;
}

export interface Formation {
  diplome: string;
  etablissement: string;
  periode: string;
}

export interface Langue {
  langue: string;
  niveau: string;
}

export type ModeleVisuelCv = 'moderne' | 'classique' | 'minimal' | 'elegant' | 'impact' | 'central' | 'studio' | 'editorial';

export type ModeleCv = ModeleVisuelCv | 'executive' | 'corporate' | 'compact' | 'ats' | 'portfolio' | 'academic' | 'timeline' | 'sidebar' | 'card' | 'monochrome' | 'creative' | 'premium';


export interface CvData {
  id: string;
  nom: string;
  titre: string;
  email: string;
  telephone: string;
  ville: string;
  lien: string;
  resume: string;
  experiences: Experience[];
  formations: Formation[];
  competences: string[];
  langues: Langue[];
  centresInteret: string[];
  certifications: string[];
  modele: ModeleCv;
  /** Personnalisation visuelle facultative, rétrocompatible avec les CV historiques. */
  couleur?: string;
  photo?: string;
  creeLe: string;
  modifieLe: string;
}

const CLE = 'fayl_cv';

export const cvVide = (): CvData => ({
  id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  nom: '',
  titre: '',
  email: '',
  telephone: '',
  ville: '',
  lien: '',
  resume: '',
  experiences: [],
  formations: [],
  competences: [],
  langues: [],
  centresInteret: [],
  certifications: [],
  modele: 'moderne',
  couleur: '#642b80',
  photo: '',
  creeLe: new Date().toISOString(),
  modifieLe: new Date().toISOString(),
});

const normaliserCvs = (brut: string | null): CvData[] => {
  try {
    const liste = brut ? (JSON.parse(brut) as CvData[]) : [];
    return Array.isArray(liste) ? liste.map((cv) => ({
      ...cv,
      couleur: /^#[0-9a-f]{6}$/i.test(cv.couleur || '') ? cv.couleur : '#642b80',
      photo: typeof cv.photo === 'string' ? cv.photo : '',
      certifications: Array.isArray(cv.certifications) ? cv.certifications.filter((x) => typeof x === 'string') : [],
      modele: cv.modele === 'central' ? 'central' : cv.modele,
    })) : [];
  } catch {
    return [];
  }
};

export const lireCvs = (): CvData[] => normaliserCvs((() => { try { return localStorage.getItem(CLE); } catch { return null; } })());

export const chargerCvs = async (): Promise<CvData[]> => {
  const brut = await migrerCle(CLE);
  return normaliserCvs(brut);
};

export const sauvegarderCv = async (cv: CvData): Promise<CvData[]> => {
  const liste = await chargerCvs();
  const avecDate = { ...cv, modifieLe: new Date().toISOString() };
  const i = liste.findIndex((c) => c.id === cv.id);
  if (i >= 0) liste[i] = avecDate;
  else liste.unshift(avecDate);
  const serialise = JSON.stringify(liste);
  try { localStorage.setItem(CLE, serialise); } catch { /* ignore */ }
  await idbSet(CLE, serialise);
  return liste;
};

export const supprimerCv = async (id: string): Promise<CvData[]> => {
  const liste = (await chargerCvs()).filter((c) => c.id !== id);
  const serialise = JSON.stringify(liste);
  try { localStorage.setItem(CLE, serialise); } catch { /* ignore */ }
  await idbSet(CLE, serialise);
  return liste;
};

export interface ModeleCvInfo { nom: string; description: string; layout: ModeleVisuelCv; }
export const MODELES_CV: Record<ModeleCv, ModeleCvInfo> = {
  moderne: { nom: 'Moderne', description: 'Bandeau violet, titres marqués, idéal pour les profils dynamiques.', layout: 'moderne' },
  classique: { nom: 'Classique', description: 'Sobre et structuré, parfait pour les dossiers administratifs.', layout: 'classique' },
  minimal: { nom: 'Minimal', description: 'Noir et blanc, une colonne, très lisible.', layout: 'minimal' },
  elegant: { nom: 'Élégant', description: 'Typographie fine, accents dorés, style premium.', layout: 'elegant' },
  impact: { nom: 'Impact', description: 'Contraste fort, titres grands, pour attirer l’œil.', layout: 'impact' },
  central: { nom: 'Central', description: 'Deux colonnes équilibrées, séparées par une barre de couleur.', layout: 'central' },
  studio: { nom: 'Studio', description: 'Colonne latérale contrastée, repères nets et lecture rapide.', layout: 'studio' },
  editorial: { nom: 'Éditorial', description: 'Typographie expressive et composition aérée pour les profils créatifs.', layout: 'editorial' },
  executive: { nom: 'Exécutif', description: 'Bandeau bleu marine, titres forts, pour cadres et managers.', layout: 'impact' },
  corporate: { nom: 'Corporate', description: 'Structure classique bleue, sérieux et rassurant.', layout: 'moderne' },
  compact: { nom: 'Compact', description: 'Dense et lisible, pour un CV d’une page.', layout: 'minimal' },
  ats: { nom: 'ATS', description: 'Mise en page simple, compatible avec les logiciels de recrutement.', layout: 'classique' },
  portfolio: { nom: 'Portfolio', description: 'Typographie expressive, pour les profils créatifs.', layout: 'editorial' },
  academic: { nom: 'Académique', description: 'Style serif, pour chercheurs et enseignants.', layout: 'elegant' },
  timeline: { nom: 'Chronologie', description: 'Expériences présentées sur une ligne de temps.', layout: 'moderne' },
  sidebar: { nom: 'Barre latérale', description: 'Colonne gauche contrastée pour les compétences.', layout: 'studio' },
  card: { nom: 'Cartes', description: 'Sections en cartes, lecture moderne.', layout: 'central' },
  monochrome: { nom: 'Monochrome', description: 'Noir et blanc, très épuré.', layout: 'minimal' },
  creative: { nom: 'Créatif', description: 'Accents colorés, pour les métiers artistiques.', layout: 'moderne' },
  premium: { nom: 'Premium', description: 'Finitions dorées, pour les profils senior.', layout: 'elegant' },
};

// --- Rendu PDF ---
const A4: [number, number] = [595.28, 841.89];
const MARGE = 46;

interface ContextePdf {
  pdf: PDFDocument;
  page: PDFPage;
  y: number;
  police: PDFFont;
  gras: PDFFont;
  couleurTexte: ReturnType<typeof rgb>;
  couleurAccent: ReturnType<typeof rgb>;
}

const hexVersRgb = (hex: string) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const couperTexte = (texte: string, police: PDFFont, taille: number, largeurMax: number): string[] => {
  const mots = String(texte || '').replace(/\r/g, '').replace(/\t/g, '  ').split(/\s+/).filter(Boolean);
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (police.widthOfTextAtSize(essai, taille) <= largeurMax) {
      ligne = essai;
    } else {
      if (ligne) lignes.push(ligne);
      // mot plus long que la ligne : on le coupe
      if (police.widthOfTextAtSize(mot, taille) > largeurMax) {
        let reste = mot;
        while (reste.length) {
          let n = reste.length;
          while (n > 1 && police.widthOfTextAtSize(reste.slice(0, n), taille) > largeurMax) n--;
          lignes.push(reste.slice(0, n));
          reste = reste.slice(n);
        }
        ligne = '';
      } else {
        ligne = mot;
      }
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes.length ? lignes : [''];
};

const nouvellePage = (pdf: PDFDocument, base: Omit<ContextePdf, 'page' | 'y'>): ContextePdf => {
  const page = pdf.addPage(A4);
  return { ...base, page, y: A4[1] - MARGE };
};

const assurerEspace = (ctx: ContextePdf, hauteur: number): ContextePdf => {
  if (ctx.y - hauteur >= MARGE - 6) return ctx;
  return nouvellePage(ctx.pdf, ctx);
};

const ecrireLignes = (
  ctx: ContextePdf,
  texte: string,
  options: { taille: number; police?: PDFFont; couleur?: ReturnType<typeof rgb>; interligne?: number; retrait?: number; largeur?: number }
): ContextePdf => {
  const police = options.police || ctx.police;
  const taille = options.taille;
  const interligne = options.interligne ?? taille * 1.4;
  const retrait = options.retrait ?? 0;
  const largeur = (options.largeur ?? A4[0] - MARGE * 2) - retrait;
  let c = ctx;
  for (const ligne of couperTexte(texte, police, taille, largeur)) {
    c = assurerEspace(c, interligne);
    c.page.drawText(ligne, {
      x: MARGE + retrait,
      y: c.y - taille,
      size: taille,
      font: police,
      color: options.couleur || c.couleurTexte,
    });
    c.y -= interligne;
  }
  return c;
};

const titreSection = (ctx: ContextePdf, titre: string, modele: ModeleCv): ContextePdf => {
  let c = assurerEspace(ctx, 34);
  c.y -= 12;
  c.page.drawText(titre.toUpperCase(), {
    x: MARGE,
    y: c.y - 11,
    size: 10.5,
    font: c.gras,
    color: modele === 'minimal' ? c.couleurTexte : c.couleurAccent,
  });
  c.y -= 16;
  if (modele !== 'minimal') {
    c.page.drawLine({
      start: { x: MARGE, y: c.y + 2 },
      end: { x: A4[0] - MARGE, y: c.y + 2 },
      thickness: 0.8,
      color: modele === 'moderne' ? c.couleurAccent : rgb(0.75, 0.75, 0.75),
    });
  }
  c.y -= 8;
  return c;
};

const dataUrlVersOctets = (source: string): Uint8Array => {
  const encoded = source.slice(source.indexOf(',') + 1);
  const binary = atob(encoded);
  return Uint8Array.from(binary, (caractere) => caractere.charCodeAt(0));
};

async function exporterCvPdfCentral(cv: CvData, studio = false): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const police = await pdf.embedFont(StandardFonts.Helvetica);
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const accent = hexVersRgb(cv.couleur || '#642b80');
  const pages: PDFPage[] = [];
  const obtenirPage = (index: number) => {
    while (pages.length <= index) {
      const page = pdf.addPage(A4);
      pages.push(page);
      if (studio) page.drawRectangle({ x: 0, y: 0, width: 226, height: A4[1] - 118, color: accent });
      if (studio) page.drawRectangle({ x: 0, y: A4[1] - 118, width: A4[0], height: 118, color: accent });
      page.drawLine({ start: { x: 226, y: A4[1] - 118 }, end: { x: 226, y: MARGE }, thickness: 2.2, color: accent });
    }
    return pages[index];
  };
  const page = obtenirPage(0);
  const nom = cv.nom || 'Nom Prénom';
  page.drawRectangle({ x: 0, y: A4[1] - 8, width: A4[0], height: 8, color: accent });
  page.drawText(nom, { x: Math.max(MARGE, (A4[0] - gras.widthOfTextAtSize(nom, 23)) / 2), y: A4[1] - 48, size: 23, font: gras, color: studio ? rgb(1, 1, 1) : rgb(.12, .11, .14) });
  if (cv.titre) page.drawText(cv.titre, { x: Math.max(MARGE, (A4[0] - police.widthOfTextAtSize(cv.titre, 11)) / 2), y: A4[1] - 68, size: 11, font: police, color: studio ? rgb(.92, .88, .96) : accent });
  const photo = cv.photo ? await pdf.embedJpg(dataUrlVersOctets(cv.photo)) : undefined;
  if (photo) page.drawImage(photo, { x: 159, y: A4[1] - 128, width: 48, height: 56 });

  type BlocPdf = { titre: string; lignes: string[] };
  const gauche: BlocPdf[] = [
    { titre: 'Contact', lignes: [cv.email, cv.telephone, cv.ville, cv.lien].filter(Boolean) },
    { titre: 'Compétences', lignes: cv.competences },
    { titre: 'Langues', lignes: cv.langues.filter((l) => l.langue).map((l) => `${l.langue}${l.niveau ? ` · ${l.niveau}` : ''}`) },
    { titre: 'Centres d’intérêt', lignes: cv.centresInteret },
  ].filter((bloc) => bloc.lignes.length);
  const droite: BlocPdf[] = [
    ...(cv.resume ? [{ titre: 'Profil', lignes: [cv.resume] }] : []),
    ...(cv.experiences.length ? [{ titre: 'Expériences', lignes: cv.experiences.flatMap((e) => [[e.poste, e.entreprise].filter(Boolean).join(' — '), e.periode, e.description].filter(Boolean)) }] : []),
    ...(cv.formations.length ? [{ titre: 'Formations', lignes: cv.formations.flatMap((f) => [[f.diplome, f.etablissement].filter(Boolean).join(' — '), f.periode].filter(Boolean)) }] : []),
    ...(cv.certifications.length ? [{ titre: 'Certifications', lignes: cv.certifications }] : []),
  ];

  const dessinerColonne = (blocs: BlocPdf[], x: number, largeur: number, sidebar = false) => {
    let pageIndex = 0;
    let y = A4[1] - 136;
    const ligne = (texte: string, size: number, font: PDFFont, couleur = sidebar ? rgb(1, 1, 1) : rgb(.16, .15, .17)) => {
      for (const morceau of couperTexte(texte, font, size, largeur)) {
        if (y < MARGE + size * 1.8) {
          pageIndex += 1;
          y = A4[1] - MARGE;
          obtenirPage(pageIndex);
        }
        obtenirPage(pageIndex).drawText(morceau, { x, y: y - size, size, font, color: couleur });
        y -= size * 1.45;
      }
    };
    for (const bloc of blocs) {
      y -= 5;
      ligne(bloc.titre.toUpperCase(), 9, gras, sidebar ? rgb(.91, .84, .97) : accent);
      obtenirPage(pageIndex).drawLine({ start: { x, y: y + 2 }, end: { x: x + largeur, y: y + 2 }, thickness: .6, color: sidebar ? rgb(.82, .72, .9) : accent });
      y -= 6;
      for (const texte of bloc.lignes) {
        ligne(texte, 9, police);
        y -= 3;
      }
      y -= 8;
    }
  };
  dessinerColonne(gauche, MARGE, 160, studio);
  dessinerColonne(droite, 250, A4[0] - 250 - MARGE);
  const bytes = await pdf.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}

/** Exporte un CV en PDF A4 (une ou plusieurs pages). */
export async function exporterCvPdf(cv: CvData): Promise<Blob> {
  const modeleVisuel = MODELES_CV[cv.modele].layout;
  if (modeleVisuel === 'central' || modeleVisuel === 'studio') return exporterCvPdfCentral(cv, modeleVisuel === 'studio');
  const pdf = await PDFDocument.create();
  const police = await pdf.embedFont(StandardFonts.Helvetica);
  const gras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const accent = cv.couleur ? hexVersRgb(cv.couleur) :
    modeleVisuel === 'minimal' ? rgb(0.1, 0.1, 0.1) :
    modeleVisuel === 'elegant' ? hexVersRgb('#b8860b') :
    modeleVisuel === 'impact' ? hexVersRgb('#111827') :
    hexVersRgb('#65267F');
  const base: Omit<ContextePdf, 'page' | 'y'> = {
    pdf,
    police,
    gras,
    couleurTexte: rgb(0.13, 0.1, 0.15),
    couleurAccent: accent,
  };
  let ctx: ContextePdf = nouvellePage(pdf, base);
  const photo = cv.photo ? await pdf.embedJpg(dataUrlVersOctets(cv.photo)) : undefined;

  // --- En-tête ---
  if (modeleVisuel === 'moderne') {
    ctx.page.drawRectangle({ x: 0, y: A4[1] - 112, width: A4[0], height: 112, color: accent });
    if (photo) ctx.page.drawImage(photo, { x: A4[0] - MARGE - 58, y: A4[1] - 96, width: 58, height: 68 });
    ctx.page.drawText(cv.nom || 'Nom Prénom', { x: MARGE, y: A4[1] - 56, size: 24, font: gras, color: rgb(1, 1, 1) });
    if (cv.titre) ctx.page.drawText(cv.titre, { x: MARGE, y: A4[1] - 80, size: 12, font: police, color: rgb(0.92, 0.88, 0.96) });
    const contact = [cv.email, cv.telephone, cv.ville, cv.lien].filter(Boolean).join('  •  ');
    if (contact) {
      const lignes = couperTexte(contact, police, 8.8, A4[0] - MARGE * 2);
      ctx.page.drawText(lignes[0], { x: MARGE, y: A4[1] - 98, size: 8.8, font: police, color: rgb(0.95, 0.93, 0.97) });
    }
    ctx.y = A4[1] - 132;
  } else if (modeleVisuel === 'impact') {
    ctx.page.drawRectangle({ x: 0, y: A4[1] - 150, width: A4[0], height: 150, color: accent });
    if (photo) ctx.page.drawImage(photo, { x: A4[0] - MARGE - 68, y: A4[1] - 132, width: 68, height: 82 });
    ctx.page.drawText(cv.nom || 'Nom Prénom', { x: MARGE, y: A4[1] - 60, size: 32, font: gras, color: rgb(1, 1, 1) });
    if (cv.titre) ctx.page.drawText(cv.titre, { x: MARGE, y: A4[1] - 92, size: 14, font: police, color: rgb(0.85, 0.85, 0.85) });
    const contact = [cv.email, cv.telephone, cv.ville, cv.lien].filter(Boolean).join('  •  ');
    if (contact) {
      const lignes = couperTexte(contact, police, 9, A4[0] - MARGE * 2);
      ctx.page.drawText(lignes[0], { x: MARGE, y: A4[1] - 124, size: 9, font: police, color: rgb(0.8, 0.8, 0.8) });
    }
    ctx.y = A4[1] - 170;
  } else if (modeleVisuel === 'elegant' || modeleVisuel === 'editorial') {
    if (photo) ctx.page.drawImage(photo, { x: A4[0] - MARGE - 64, y: A4[1] - 105, width: 64, height: 76 });
    const nomPolice = modeleVisuel === 'editorial' ? await pdf.embedFont(StandardFonts.TimesRomanBold) : gras;
    ctx.page.drawText(cv.nom || 'Nom Prénom', { x: MARGE, y: A4[1] - 48, size: modeleVisuel === 'editorial' ? 30 : 26, font: nomPolice, color: accent });
    ctx.y = A4[1] - 58;
    if (cv.titre) ctx = ecrireLignes(ctx, cv.titre, { taille: 11, couleur: rgb(0.45, 0.42, 0.5), police });
    const contact = [cv.email, cv.telephone, cv.ville, cv.lien].filter(Boolean).join('  •  ');
    if (contact) ctx = ecrireLignes(ctx, contact, { taille: 9.5, couleur: rgb(0.5, 0.47, 0.54) });
    ctx.page.drawLine({ start: { x: MARGE, y: ctx.y - 4 }, end: { x: A4[0] - MARGE, y: ctx.y - 4 }, thickness: 1.2, color: accent });
    ctx.y -= 14;
  } else {
    // classique ou minimal
    ctx.y = A4[1] - MARGE;
    if (photo) ctx.page.drawImage(photo, { x: A4[0] - MARGE - 58, y: A4[1] - 112, width: 58, height: 68 });
    ctx.page.drawText(cv.nom || 'Nom Prénom', { x: MARGE, y: ctx.y - 22, size: modeleVisuel === 'classique' ? 22 : 20, font: gras, color: ctx.couleurTexte });
    ctx.y -= 34;
    if (cv.titre) ctx = ecrireLignes(ctx, cv.titre, { taille: 11.5, couleur: accent, police: gras });
    const contact = [cv.email, cv.telephone, cv.ville, cv.lien].filter(Boolean).join('  •  ');
    if (contact) ctx = ecrireLignes(ctx, contact, { taille: 9.5, couleur: rgb(0.4, 0.36, 0.44) });
    if (modeleVisuel === 'classique') {
      ctx.page.drawLine({ start: { x: MARGE, y: ctx.y - 4 }, end: { x: A4[0] - MARGE, y: ctx.y - 4 }, thickness: 1.2, color: accent });
      ctx.y -= 14;
    } else {
      ctx.y -= 6;
    }
  }

  if (cv.resume) {
    ctx = titreSection(ctx, 'Profil', modeleVisuel as any);
    ctx = ecrireLignes(ctx, cv.resume, { taille: 10 });
    ctx.y -= 4;
  }

  if (cv.experiences.length) {
    ctx = titreSection(ctx, 'Expériences', modeleVisuel as any);
    for (const e of cv.experiences) {
      const entete = [e.poste, e.entreprise].filter(Boolean).join(' — ');
      ctx = ecrireLignes(ctx, entete || 'Expérience', { taille: 10.5, police: gras });
      if (e.periode) ctx = ecrireLignes(ctx, e.periode, { taille: 8.8, couleur: rgb(0.42, 0.38, 0.47) });
      if (e.description) ctx = ecrireLignes(ctx, e.description, { taille: 9.6 });
      ctx.y -= 5;
    }
  }

  if (cv.formations.length) {
    ctx = titreSection(ctx, 'Formations', modeleVisuel as any);
    for (const f of cv.formations) {
      ctx = ecrireLignes(ctx, [f.diplome, f.etablissement].filter(Boolean).join(' — ') || 'Formation', { taille: 10.5, police: gras });
      if (f.periode) ctx = ecrireLignes(ctx, f.periode, { taille: 8.8, couleur: rgb(0.42, 0.38, 0.47) });
      ctx.y -= 4;
    }
  }

  if (cv.competences.length) {
    ctx = titreSection(ctx, 'Compétences', modeleVisuel as any);
    ctx = ecrireLignes(ctx, cv.competences.join('  •  '), { taille: 10 });
    ctx.y -= 4;
  }

  if (cv.langues.length) {
    ctx = titreSection(ctx, 'Langues', modeleVisuel as any);
    ctx = ecrireLignes(ctx, cv.langues.map((l) => `${l.langue}${l.niveau ? ` (${l.niveau})` : ''}`).join('  •  '), { taille: 10 });
    ctx.y -= 4;
  }

  if (cv.centresInteret.length) {
    ctx = titreSection(ctx, "Centres d'intérêt", modeleVisuel as any);
    ctx = ecrireLignes(ctx, cv.centresInteret.join('  •  '), { taille: 10 });
  }

  if (cv.certifications.length) {
    ctx = titreSection(ctx, 'Certifications', modeleVisuel as any);
    ctx = ecrireLignes(ctx, cv.certifications.join('  •  '), { taille: 10 });
  }

  const bytes = await pdf.save();
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
}
