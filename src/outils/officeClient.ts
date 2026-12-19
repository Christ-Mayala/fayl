// Les bibliothèques lourdes sont chargées à la demande pour réduire le bundle initial.


import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const LARGEUR_PX = 900;

const creerConteneur = () => {
  const conteneur = document.createElement('div');
  conteneur.style.position = 'absolute';
  conteneur.style.left = '-10000px';
  conteneur.style.top = '0';
  conteneur.style.width = `${LARGEUR_PX}px`;
  conteneur.style.background = '#ffffff';
  conteneur.style.padding = '24px';
  document.body.appendChild(conteneur);
  return conteneur;
};

const rendreHtmlEnPdf = async (conteneur: HTMLElement): Promise<Blob> => {
  const [{ default: jsPDF }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);
  const doc = new jsPDF('p', 'mm', 'a4');
  await new Promise<void>((resolve, reject) => {
    try {
      doc.html(conteneur, {
        x: 10,
        y: 10,
        width: 190,
        windowWidth: LARGEUR_PX,
        autoPaging: 'text',
        html2canvas: { scale: 1.5, useCORS: true },
        callback: () => resolve(),
      });
    } catch (e) {
      reject(e);
    }
  });
  return doc.output('blob');
};

export async function docxVersPdf(fichier: File): Promise<Blob> {
  const tampon = await fichier.arrayBuffer();
  const conteneur = creerConteneur();
  try {
    const { renderAsync } = await import('docx-preview');
    await renderAsync(tampon, conteneur, undefined, { className: 'docx', inWrapper: true });
    // laisser le rendu se stabiliser
    await new Promise((r) => setTimeout(r, 200));
    return await rendreHtmlEnPdf(conteneur);
  } finally {
    conteneur.remove();
  }
}

export async function xlsxVersPdf(fichier: File): Promise<Blob> {
  const tampon = await fichier.arrayBuffer();
  const XLSX = await import('xlsx');
  const classeur = XLSX.read(tampon, { type: 'array' });
  const conteneur = creerConteneur();
  try {
    for (const nomFeuille of classeur.SheetNames) {
      const feuille = classeur.Sheets[nomFeuille];
      const section = document.createElement('section');
      section.style.marginBottom = '32px';
      const titre = document.createElement('h2');
      titre.textContent = nomFeuille;
      titre.style.fontSize = '16px';
      titre.style.marginBottom = '8px';
      section.appendChild(titre);
      const tableauHtml = XLSX.utils.sheet_to_html(feuille);
      const enveloppe = document.createElement('div');
      enveloppe.innerHTML = tableauHtml;
      const tableau = enveloppe.querySelector('table');
      if (tableau) {
        tableau.style.borderCollapse = 'collapse';
        tableau.style.width = '100%';
        tableau.style.fontSize = '11px';
        tableau.querySelectorAll('td, th').forEach((cell) => {
          (cell as HTMLElement).style.border = '1px solid #999';
          (cell as HTMLElement).style.padding = '4px';
        });
      }
      section.appendChild(enveloppe);
      conteneur.appendChild(section);
    }
    await new Promise((r) => setTimeout(r, 100));
    return await rendreHtmlEnPdf(conteneur);
  } finally {
    conteneur.remove();
  }
}

export async function pptxVersPdf(fichier: File): Promise<Blob> {
  const { pptxToPdf } = await import('@s8fy/pptx-converter');
  const tampon = await fichier.arrayBuffer();
  const resultat = await pptxToPdf(tampon);
  return new Blob([resultat.data], { type: 'application/pdf' });
}

export async function officeVersPdf(fichier: File): Promise<Blob> {
  const ext = fichier.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'docx') return docxVersPdf(fichier);
  if (ext === 'xlsx' || ext === 'xls') return xlsxVersPdf(fichier);
  if (ext === 'pptx') return pptxVersPdf(fichier);
  throw new Error(`Format non supporté pour la conversion locale : .${ext}`);
}

export async function pdfVersDocx(fichier: File): Promise<Blob> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');

  const bytes = new Uint8Array(await fichier.arrayBuffer());
  const docPdf = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;

  const paragraphes: any[] = [];
  let texteTotal = '';

  for (let n = 1; n <= docPdf.numPages; n++) {
    const page = await docPdf.getPage(n);
    const contenu = await page.getTextContent();
    const items = contenu.items as any[];
    // Regrouper les items par ligne (par coordonnee y)
    const lignes: { y: number; textes: { x: number; str: string; size: number }[] }[] = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      const size = Math.abs(it.transform[0]) || 12;
      let ligne = lignes.find((l) => Math.abs(l.y - y) < 4);
      if (!ligne) { ligne = { y, textes: [] }; lignes.push(ligne); }
      ligne.textes.push({ x: it.transform[4], str: it.str, size });
    }
    lignes.sort((a, b) => b.y - a.y);
    for (const ligne of lignes) {
      ligne.textes.sort((a, b) => a.x - b.x);
      const texte = ligne.textes.map((t) => t.str).join(' ').trim();
      if (!texte) continue;
      texteTotal += texte + '\n';
      const tailleMax = Math.max(...ligne.textes.map((t) => t.size));
      if (tailleMax >= 16) {
        paragraphes.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: texte, bold: true, size: Math.round(tailleMax * 2) })] }));
      } else {
        paragraphes.push(new Paragraph({ children: [new TextRun({ text: texte, size: Math.round(11 * 2) })] }));
      }
    }
    if (n < docPdf.numPages) {
      paragraphes.push(new Paragraph({ pageBreakBefore: true, children: [] }));
    }
  }

  // Si aucun texte extractible, tenter l'OCR
  if (!texteTotal.trim()) {
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('fra+eng');
      for (let n = 1; n <= docPdf.numPages; n++) {
        const page = await docPdf.getPage(n);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        const { data } = await worker.recognize(canvas);
        const texte = data.text.trim();
        if (texte) {
          for (const ligne of texte.split('\n')) {
            if (ligne.trim()) paragraphes.push(new Paragraph({ children: [new TextRun({ text: ligne.trim() })] }));
          }
          paragraphes.push(new Paragraph({ pageBreakBefore: true, children: [] }));
        }
      }
      await worker.terminate();
      await docPdf.destroy().catch(() => {});
    } catch {
      throw new Error('Ce PDF semble scanne. Passe-le d’abord par Scanner et OCR, puis reessaie.');
    }
  }

  await docPdf.destroy().catch(() => {});
  if (paragraphes.length === 0) {
    throw new Error('Aucun texte extractible dans ce PDF.');
  }

  const docWord = new Document({ sections: [{ children: paragraphes }] });
  const blob = await Packer.toBlob(docWord);
  return blob;
}
