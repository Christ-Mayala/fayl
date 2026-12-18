import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { marked } from 'marked';
import Papa from 'papaparse';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Carte, Dropzone, Message } from '../composants';
import { useT } from '../lib/i18n';
import { consommerFichier } from '../lib/fichierDepose';
import { extensionDe, formatTaille, lireDataUrl } from '../lib/format';
import { reglageDefaut, enregistrerReglageDefaut } from '../lib/preferences';
import { lireEpubHtml, lireExcelHtml, lireOpenDocumentHtml, lireWordHtml } from '../outils/documents';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

const CODES = ['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'php', 'rb', 'swift', 'kt', 'css', 'scss', 'sql', 'sh', 'bash', 'yml', 'yaml', 'toml', 'ini', 'env', 'gitignore', 'dockerfile'];
const TEXTE_SIMPLE = ['txt', 'log', 'md', 'markdown', 'json', 'xml', 'csv', 'tsv', 'html', 'htm'];
const IMAGES = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'avif'];

const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const nettoyerHtml = (brut: string): string => {
  const doc = new DOMParser().parseFromString(brut, 'text/html');
  doc.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (/^on/i.test(attr.name) || (/^(href|src)$/i.test(attr.name) && /^javascript:/i.test(attr.value.trim()))) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML || '<p>Document vide.</p>';
};

const tableauVersHtml = (texte: string, ext: string): string => {
  const delim = ext === 'tsv' ? '\t' : undefined;
  const res = Papa.parse<string[]>(texte, { delimiter: delim, skipEmptyLines: 'greedy' });
  const lignes = res.data.filter((l) => l.some((c) => String(c).trim() !== ''));
  if (!lignes.length) return '<p>Tableau vide.</p>';
  const [entete, ...corps] = lignes;
  return `<table><thead><tr>${entete.map((c) => `<th>${echapper(String(c))}</th>`).join('')}</tr></thead><tbody>${corps
    .map((l) => `<tr>${l.map((c) => `<td>${echapper(String(c))}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
};

export default function Lecture() {
  const t = useT();
  const [fichier, setFichier] = useState<File | null>(null);
  const [html, setHtml] = useState('');
  const [texteBrut, setTexteBrut] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [estPdf, setEstPdf] = useState(false);
  const [zipEntrees, setZipEntrees] = useState<{ nom: string; taille: number }[]>([]);
  const [zipFichier, setZipFichier] = useState<JSZip | null>(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [recherche, setRecherche] = useState('');
  const [taille, setTaille] = useState<number>(() => Number(reglageDefaut('lecture.taille', 16)));
  const [theme, setTheme] = useState<'clair' | 'sombre' | 'sepia'>('clair');
  const [pagesPdf, setPagesPdf] = useState(0);
  const zonePdf = useRef<HTMLDivElement>(null);
  const zoneLecture = useRef<HTMLDivElement>(null);

  const chargerHtml = async (f: File | Blob, nom: string) => {
    const ext = extensionDe(nom);
    setImageUrl('');
    setEstPdf(false);
    setZipEntrees([]);
    setHtml('');
    setTexteBrut('');

    if (IMAGES.includes(ext)) {
      const url = await lireDataUrl(f);
      setImageUrl(url);
      return;
    }
    if (ext === 'pdf') {
      setEstPdf(true);
      return;
    }
    if (ext === 'docx') {
      setHtml(nettoyerHtml(await lireWordHtml(new File([f], nom))));
      return;
    }
    if (ext === 'xlsx' || ext === 'xls') {
      setHtml(nettoyerHtml(await lireExcelHtml(new File([f], nom))));
      return;
    }
    if (['odt', 'odp', 'ods'].includes(ext)) {
      setHtml(nettoyerHtml(await lireOpenDocumentHtml(new File([f], nom))));
      return;
    }
    if (ext === 'epub') {
      const { html: h } = await lireEpubHtml(new File([f], nom));
      setHtml(nettoyerHtml(h));
      return;
    }
    if (ext === 'zip') {
      const zip = await JSZip.loadAsync(f);
      setZipFichier(zip);
      const entrees = Object.values(zip.files)
        .filter((e) => !e.dir)
        .map((e) => ({ nom: e.name, taille: (e as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize || 0 }));
      setZipEntrees(entrees);
      setHtml(`<p>Archive ZIP : <strong>${entrees.length}</strong> ${t('lecture.fichierS')}. ${t('lecture.choisirFichierZip')}.</p>`);
      return;
    }
    const texte = await f.text();
    if (ext === 'md' || ext === 'markdown') {
      const rendu = await marked.parse(texte, { gfm: true, breaks: true });
      setHtml(nettoyerHtml(String(rendu)));
    } else if (ext === 'json') {
      try {
        const j = JSON.parse(texte);
        setHtml(`<pre>${echapper(JSON.stringify(j, null, 2))}</pre>`);
      } catch {
        setHtml(`<pre>${echapper(texte)}</pre>`);
      }
    } else if (ext === 'xml') {
      setHtml(`<pre>${echapper(texte)}</pre>`);
    } else if (ext === 'csv' || ext === 'tsv') {
      setHtml(tableauVersHtml(texte, ext));
    } else if (ext === 'html' || ext === 'htm') {
      setHtml(nettoyerHtml(texte));
    } else if (CODES.includes(ext)) {
      setTexteBrut(texte);
      setHtml(`<pre><code>${echapper(texte)}</code></pre>`);
    } else {
      setTexteBrut(texte);
      setHtml(`<pre>${echapper(texte)}</pre>`);
    }
  };

  const charger = async (f: File) => {
    setErreur('');
    setChargement(true);
    setFichier(f);
    setRecherche('');
    try {
      await chargerHtml(f, f.name);
    } catch (e) {
      setErreur((e as Error).message || t('lecture.lectureFichierImpossible'));

      setHtml('');
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => {
    const f = consommerFichier();
    if (f) charger(f);
  }, []);

  // Rendu PDF page par page avec pdf.js
  useEffect(() => {
    if (!estPdf || !fichier) return;
    let annule = false;
    (async () => {
      setChargement(true);
      setErreur('');
      try {
        const bytes = new Uint8Array(await fichier.arrayBuffer());
        const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
        if (annule) return;
        setPagesPdf(doc.numPages);
        const conteneur = zonePdf.current;
        if (!conteneur) return;
        conteneur.innerHTML = '';
        const echelle = Math.min(1.6, (Math.min(window.innerWidth - 80, 820)) / 595);
        for (let n = 1; n <= doc.numPages; n++) {
          if (annule) break;
          const page = await doc.getPage(n);
          const viewport = page.getViewport({ scale: echelle });
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          canvas.style.marginBottom = '12px';
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          conteneur.appendChild(canvas);
          await page.render({ canvasContext: ctx, viewport }).promise;
        }
      } catch (e) {
        if (!annule) setErreur(t('lecture.pdfNonAffichable'));

      } finally {
        if (!annule) setChargement(false);
      }
    })();
    return () => {
      annule = true;
    };
  }, [estPdf, fichier]);

  // Plan (titres) + ancres
  const { htmlPrepare, plan } = useMemo(() => {
    const element = document.createElement('div');
    element.innerHTML = html;
    const titres = Array.from(element.querySelectorAll('h1, h2, h3'));
    const entrees = titres.map((t, i) => {
      const id = `titre-${i}`;
      t.id = id;
      return { id, niveau: Number(t.tagName[1]), texte: t.textContent || '' };
    });
    return { htmlPrepare: element.innerHTML, plan: entrees };
  }, [html]);

  const htmlRecherche = useMemo(() => {
    const q = recherche.trim();
    if (q.length < 2 || estPdf || imageUrl) return htmlPrepare;
    const element = document.createElement('div');
    element.innerHTML = htmlPrepare;
    const motif = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const parcourir = (noeud: Node) => {
      if (noeud.nodeType === Node.TEXT_NODE) {
        const texte = noeud.nodeValue || '';
        if (!motif.test(texte)) return;
        motif.lastIndex = 0;
        const span = document.createElement('span');
        span.innerHTML = echapper(texte).replace(new RegExp(echapper(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
        const frag = document.createDocumentFragment();
        while (span.firstChild) frag.appendChild(span.firstChild);
        noeud.parentNode?.replaceChild(frag, noeud);
      } else if (noeud.nodeType === Node.ELEMENT_NODE && !['PRE', 'CODE', 'MARK', 'SCRIPT', 'STYLE'].includes((noeud as Element).tagName)) {
        Array.from(noeud.childNodes).forEach(parcourir);
      }
    };
    parcourir(element);
    return element.innerHTML;
  }, [htmlPrepare, recherche, estPdf, imageUrl]);

  const fondTheme = theme === 'sombre' ? '#1f1627' : theme === 'sepia' ? '#f6eedd' : 'var(--surface)';
  const texteTheme = theme === 'sombre' ? '#f2eaf7' : theme === 'sepia' ? '#3a2f20' : 'var(--texte)';

  return (
    <>
      <Carte titre={t('lecture.titre')} sousTitre={t('lecture.sousTitre')}>
        <Dropzone
          libelle={t('lecture.deposerFichier')}
          aide={t('lecture.aideFormats')}
          onFichiers={(f) => f[0] && charger(f[0])}
        />
        {fichier && (
          <p style={{ margin: '0.8rem 0 0', color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
            <strong>{fichier.name}</strong> · {formatTaille(fichier.size)}
          </p>
        )}
        {erreur && <Message type="erreur">{erreur}</Message>}
        {chargement && <Message type="info">{t('lecture.chargementDocument')}</Message>}
      </Carte>

      {fichier && !erreur && (html || imageUrl || estPdf || zipEntrees.length > 0) && (
        <>
          <Carte>
            <div className="lecture-barre">
              <label>
{t('lecture.tailleTexte')}
                <input
                  type="range"
                  min={13}
                  max={26}
                  value={taille}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTaille(v);
                    enregistrerReglageDefaut('lecture.taille', v);
                  }}
                />
                <span>{taille} px</span>
              </label>
              <label>
{t('lecture.theme')}
                <select value={theme} onChange={(e) => setTheme(e.target.value as 'clair' | 'sombre' | 'sepia')}>
                  <option value="clair">{t('lecture.clair')}</option>
                  <option value="sepia">{t('lecture.sepia')}</option>
                  <option value="sombre">{t('lecture.sombre')}</option>
                </select>
              </label>
              {!estPdf && !imageUrl && (
                <label style={{ flex: 1, minWidth: 180 }}>
{t('lecture.rechercher')}
                  <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder={t('lecture.placeholderRecherche')} />
                </label>
              )}
              {estPdf && <span style={{ color: 'var(--texte-doux)' }}>{pagesPdf} {t('lecture.pages')}</span>}
            </div>

            {zipEntrees.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <strong>{t('lecture.fichiersZip')}</strong>
                <ul className="sommaire" style={{ maxHeight: 200, marginTop: '0.5rem' }}>
                  {zipEntrees.map((e) => (
                    <li key={e.nom}>
                      <a
                        href="#lire-zip"
                        onClick={async (ev) => {
                          ev.preventDefault();
                          if (!zipFichier) return;
                          const f = zipFichier.file(e.nom);
                          if (!f) return;
                          const ext = extensionDe(e.nom);
                          if (TEXTE_SIMPLE.includes(ext) || CODES.includes(ext) || ext === '') {
                            setChargement(true);
                            try {
                              const contenu = await f.async('blob');
                              await chargerHtml(new File([contenu], e.nom), e.nom);
                            } catch {
                              setErreur(t('lecture.lectureImpossible'));

                            } finally {
                              setChargement(false);
                            }
                          } else if (IMAGES.includes(ext) || ext === 'pdf') {
                            const blob = await f.async('blob');
                            setChargement(true);
                            try {
                              await chargerHtml(blob, e.nom);
                            } finally {
                              setChargement(false);
                            }
                          } else {
                            setErreur(`${t('lecture.formatNonLisible')} .${ext || '?'} ${t('lecture.dansZip')}`);

                          }
                        }}
                      >
                        {e.nom} {e.taille ? `(${formatTaille(e.taille)})` : ''}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {imageUrl && <img src={imageUrl} alt={fichier.name} style={{ maxWidth: '100%', borderRadius: 12 }} />}
            {estPdf && <div ref={zonePdf} style={{ overflowX: 'auto' }} />}
            {!estPdf && !imageUrl && (
              <div
                ref={zoneLecture}
                className="visionneuse"
                style={{ fontSize: taille, background: fondTheme, color: texteTheme }}
                dangerouslySetInnerHTML={{ __html: htmlRecherche }}
              />
            )}
          </Carte>

          {plan.length > 1 && !estPdf && !imageUrl && (
                          <Carte titre={t('lecture.plan')} sousTitre={t('lecture.cliqueTitre')}>
              <ul className="sommaire">
                {plan.map((p) => (
                  <li key={p.id}>
                    <a
                      href={`#${p.id}`}
                      className={`niveau-${p.niveau}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(p.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      {p.texte || t('lecture.sansTitre')}
                    </a>
                  </li>
                ))}
              </ul>
            </Carte>
          )}
        </>
      )}
    </>
  );
}

// Import gardé pour usage externe éventuel (PDF brut)
export const _pdfLib = PDFDocument;
