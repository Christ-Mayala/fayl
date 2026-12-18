import mammoth from 'mammoth';
import JSZip from 'jszip';
import { extensionDe } from '../lib/format';

const echapper = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Word (.docx) vers HTML via mammoth. */
export async function lireWordHtml(fichier: File): Promise<string> {
  const arrayBuffer = await fichier.arrayBuffer();
  const res = await mammoth.convertToHtml({ arrayBuffer });
  return res.value || '<p>Document vide.</p>';
}

/** Word (.docx) vers texte brut. */
export async function lireWordTexte(fichier: File): Promise<string> {
  const arrayBuffer = await fichier.arrayBuffer();
  const res = await mammoth.extractRawText({ arrayBuffer });
  return res.value || '';
}

/** Excel (.xlsx/.xls) vers HTML (une table par feuille). */
export async function lireExcelHtml(fichier: File): Promise<string> {
  const buf = await fichier.arrayBuffer();
  const XLSX = await import('xlsx');
  const classeur = XLSX.read(buf, { type: 'array' });
  return classeur.SheetNames.map((nom) => {
    const feuille = classeur.Sheets[nom];
    const html = XLSX.utils.sheet_to_html(feuille, { id: '', editable: false });
    const propre = html.replace(/<html>|<\/html>|<head>[\s\S]*?<\/head>|<body>|<\/body>/gi, '');
    return `<h3>${echapper(nom)}</h3>${propre}`;
  }).join('\n');
}

/** OpenDocument (.odt/.ods/.odp/.odg) : extrait le texte de content.xml. */
export async function lireOpenDocumentHtml(fichier: File): Promise<string> {
  const zip = await JSZip.loadAsync(fichier);
  const content = zip.file('content.xml');
  if (!content) throw new Error('Document OpenDocument invalide (content.xml manquant).');
  const xml = await content.async('string');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const blocs: string[] = [];
  const paragraphes = doc.getElementsByTagName('text:p');
  for (let i = 0; i < paragraphes.length; i++) {
    const p = paragraphes[i];
    const parent = p.parentElement?.localName || '';
    const texte = p.textContent?.trim();
    if (!texte) continue;
    if (parent === 'h') blocs.push(`<h3>${echapper(texte)}</h3>`);
    else blocs.push(`<p>${echapper(texte)}</p>`);
  }
  return blocs.join('\n') || '<p>Document vide.</p>';
}

/** EPUB vers HTML (chapitres dans l'ordre du spine). */
export async function lireEpubHtml(fichier: File): Promise<{ html: string; titre: string }> {
  const zip = await JSZip.loadAsync(fichier);
  const container = await zip.file('META-INF/container.xml')?.async('string');
  if (!container) throw new Error('EPUB invalide (container.xml manquant).');
  const containerDoc = new DOMParser().parseFromString(container, 'application/xml');
  const rootfile = containerDoc.getElementsByTagName('rootfile')[0]?.getAttribute('full-path');
  if (!rootfile) throw new Error('EPUB invalide (rootfile manquant).');
  const dossier = rootfile.includes('/') ? rootfile.slice(0, rootfile.lastIndexOf('/') + 1) : '';
  const opf = await zip.file(rootfile)?.async('string');
  if (!opf) throw new Error('EPUB invalide (OPF manquant).');
  const opfDoc = new DOMParser().parseFromString(opf, 'application/xml');
  const titre = opfDoc.getElementsByTagName('dc:title')[0]?.textContent || fichier.name;
  const manifest = new Map<string, string>();
  const items = opfDoc.getElementsByTagName('item');
  for (let i = 0; i < items.length; i++) {
    const id = items[i].getAttribute('id');
    const href = items[i].getAttribute('href');
    if (id && href) manifest.set(id, href);
  }
  const spine: string[] = [];
  const itemrefs = opfDoc.getElementsByTagName('itemref');
  for (let i = 0; i < itemrefs.length; i++) {
    const idref = itemrefs[i].getAttribute('idref');
    const href = idref ? manifest.get(idref) : undefined;
    if (href) spine.push(href);
  }
  const morceaux: string[] = [];
  for (const href of spine) {
    const chemin = resolveChemin(dossier, decodeURIComponent(href.split('#')[0]));
    const fichierChapitre = zip.file(chemin) || zip.file(decodeURIComponent(chemin));
    if (!fichierChapitre) continue;
    const brut = await fichierChapitre.async('string');
    const doc = new DOMParser().parseFromString(brut, 'text/html');
    const corps = doc.body;
    if (corps) {
      // images en base64 pour qu'elles restent visibles hors ligne
      const imgs = corps.querySelectorAll('img');
      for (const img of Array.from(imgs)) {
        const src = img.getAttribute('src');
        if (!src || src.startsWith('data:')) continue;
        const imgPath = resolveChemin(chemin, src.split('#')[0]);
        const fImg = zip.file(imgPath) || zip.file(decodeURIComponent(imgPath));
        if (!fImg) continue;
        const base64 = await fImg.async('base64');
        const mime = imgPath.match(/\.png$/i) ? 'image/png' : imgPath.match(/\.gif$/i) ? 'image/gif' : imgPath.match(/\.svg$/i) ? 'image/svg+xml' : 'image/jpeg';
        img.setAttribute('src', `data:${mime};base64,${base64}`);
      }
      morceaux.push(corps.innerHTML);
    }
  }
  return { html: morceaux.join('\n') || '<p>EPUB vide.</p>', titre };
}

const resolveChemin = (base: string, relatif: string): string => {
  const parties = (base + relatif).split('/');
  const sortie: string[] = [];
  for (const p of parties) {
    if (p === '.' || p === '') continue;
    if (p === '..') sortie.pop();
    else sortie.push(p);
  }
  return sortie.join('/');
};
