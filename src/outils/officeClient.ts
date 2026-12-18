// Les bibliothèques lourdes sont chargées à la demande pour réduire le bundle initial.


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
