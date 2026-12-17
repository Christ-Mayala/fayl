import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { Carte, Dropzone, ListeFichiers, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { nomSansExtension, telechargerTexte } from '../lib/format';
import { ajouterHistorique } from '../lib/historique';
import { nettoyerScan, redimensionnerImage } from '../outils/images';
import { imagesEnPdf, pdfEnImages } from '../outils/pdf';
import { reconnaitreTexte, type LangueOcr } from '../outils/ocr';

type Nettoyage = 'couleur' | 'gris' | 'nb';

export default function Scanner() {
  const [pages, setPages] = useState<File[]>([]);
  const [apercus, setApercus] = useState<string[]>([]);
  const [mode, setMode] = useState<Nettoyage>('couleur');
  const [contraste, setContraste] = useState(25);
  const [langue, setLangue] = useState<LangueOcr>('fra');
  const [texteExtrait, setTexteExtrait] = useState('');
  const [confiance, setConfiance] = useState<number | null>(null);
  const [progression, setProgression] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [etat, setEtat] = useState('');
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const photoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const f = consommerFichier();
    if (f) ajouterPages([f]);
  }, []);

  useEffect(() => {
    const urls = pages.map((p) => URL.createObjectURL(p));
    setApercus(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [pages]);

  const estPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

  const ajouterPages = async (fichiers: File[]) => {
    const images = fichiers.filter((f) => f.type.startsWith('image/'));
    const pdfs = fichiers.filter(estPdf);
    if (!images.length && !pdfs.length) {
      setErreur('Choisis des images ou un PDF.');
      return;
    }
    setErreur('');
    const nouvelles: File[] = [...images];
    if (pdfs.length) {
      setEnCours(true);
      setEtat('Conversion des pages du PDF en images…');
      try {
        for (const pdf of pdfs) {
          const pagesPdf = await pdfEnImages(pdf, 2);
          nouvelles.push(...pagesPdf);
        }
      } catch (e) {
        setErreur((e as Error).message || 'Lecture du PDF impossible.');
        setEtat('');
        setEnCours(false);
        return;
      }
      setEnCours(false);
      setEtat('');
    }
    setPages((p) => [...p, ...nouvelles]);
    setResultats([]);
  };

  const tourner = async (index: number) => {
    setEnCours(true);
    setErreur('');
    try {
      const f = pages[index];
      // deux rotations à 90° seulement : on passe par redimensionner puis rotation via nettoyage non destructif
      const bitmap = await createImageBitmap(f);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.height;
      canvas.height = bitmap.width;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
      const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Rotation impossible'))), 'image/jpeg', 0.92));
      const suivant = [...pages];
      suivant[index] = new File([blob], f.name.replace(/\.\w+$/, '') + '-tourne.jpg', { type: 'image/jpeg' });
      setPages(suivant);
    } catch {
      setErreur('Rotation impossible pour cette image.');
    } finally {
      setEnCours(false);
    }
  };

  const appliquerNettoyage = async () => {
    if (!pages.length) return;
    setEnCours(true);
    setErreur('');
    setEtat('Nettoyage des pages…');
    try {
      const suivantes: File[] = [];
      for (const p of pages) {
        const blob = await nettoyerScan(new File([p], p.name, { type: p.type || 'image/jpeg' }), mode, contraste);
        const prep = await redimensionnerImage(new File([blob], p.name, { type: 'image/jpeg' }), 1800, 0, 'jpeg', 0.88);
        suivantes.push(new File([prep], `${nomSansExtension(p.name)}-propre.jpg`, { type: 'image/jpeg' }));
      }
      setPages(suivantes);
      setEtat(`Nettoyage appliqué (${mode === 'couleur' ? 'couleur' : mode === 'gris' ? 'gris' : 'noir et blanc'}).`);
    } catch (e) {
      setErreur((e as Error).message || 'Nettoyage impossible.');
      setEtat('');
    } finally {
      setEnCours(false);
    }
  };

  const creerPdf = async () => {
    if (!pages.length) return;
    setEnCours(true);
    setErreur('');
    setEtat('Création du PDF…');
    try {
      const blob = await imagesEnPdf(pages, 'a4');
      const nom = pages.length > 1 ? 'scan-fayl.pdf' : `${nomSansExtension(pages[0].name)}.pdf`;
      setResultats([{ nom, blob, tailleAvant: pages.reduce((s, p) => s + p.size, 0) }]);
      setEtat(`${pages.length} page(s) regroupée(s) en PDF A4.`);
    } catch (e) {
      setErreur((e as Error).message || 'Création du PDF impossible.');
      setEtat('');
    } finally {
      setEnCours(false);
    }
  };

  const extraireTexte = async () => {
    if (!pages.length) return;
    setEnCours(true);
    setErreur('');
    setProgression(0);
    setTexteExtrait('');
    setConfiance(null);
    setEtat('Lecture OCR en cours (le premier lancement télécharge le modèle de langue)…');
    try {
      const morceaux: string[] = [];
      let somme = 0;
      for (let i = 0; i < pages.length; i++) {
        const res = await reconnaitreTexte(pages[i], langue, (p) => setProgression(Math.round(((i + p / 100) / pages.length) * 100)));
        morceaux.push(pages.length > 1 ? `--- Page ${i + 1} ---\n${res.texte}` : res.texte);
        somme += res.confiance;
      }
      const texte = morceaux.join('\n\n').trim();
      setTexteExtrait(texte || 'Aucun texte reconnu.');
      setConfiance(Math.round(somme / pages.length));
      setProgression(100);
      setEtat('Texte extrait.');
      ajouterHistorique({
        outil: 'Scanner et OCR',
        nom: pages[0]?.name || 'scan',
        tailleAvant: pages.reduce((s, p) => s + p.size, 0),
        tailleApres: new Blob([texte]).size,
        statut: 'succes',
      });
    } catch (e) {
      setErreur((e as Error).message || 'OCR impossible. Vérifie ta connexion (le modèle de langue se télécharge).');
      setEtat('');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <Carte titre="Scanner et OCR" sousTitre="Capture une ou plusieurs pages, nettoie-les, assemble un PDF et extrais le texte.">
        <Dropzone
          accept="image/*,application/pdf,.pdf"
          multiple
          libelle="Dépose tes photos de documents ou un PDF ici"
          aide="Un PDF scanné est converti en pages puis lu par l’OCR. Ou prends une photo ci-dessous."
          onFichiers={ajouterPages}
        />
        <div className="zone-action">
          <button className="btn btn-secondaire" onClick={() => photoRef.current?.click()} type="button" disabled={enCours}>
            <Camera size={16} />
            Prendre une photo
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) ajouterPages([f]);
              e.target.value = '';
            }}
          />
          {pages.length > 0 && (
            <button className="btn btn-fantome btn-petit" onClick={() => { setPages([]); setResultats([]); setTexteExtrait(''); setEtat(''); }} type="button" disabled={enCours}>
              Tout retirer
            </button>
          )}
        </div>
        {pages.length > 0 && (
          <>
            <ListeFichiers fichiers={pages} onRetirer={(i) => setPages((p) => p.filter((_, idx) => idx !== i))} />
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.8rem' }}>
              {apercus.map((url, i) => (
                <div key={url} style={{ width: 130, textAlign: 'center' }}>
                  <img src={url} alt={`Page ${i + 1}`} style={{ width: 130, height: 170, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--bordure)' }} />
                  <button className="btn btn-fantome btn-petit" onClick={() => tourner(i)} type="button" disabled={enCours} title="Tourner de 90°">
                    Page {i + 1} · ↻
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          <label className="champ">
            <span className="champ-etiquette">Nettoyage des pages</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as Nettoyage)}>
              <option value="couleur">Couleur renforcée</option>
              <option value="gris">Niveaux de gris</option>
              <option value="nb">Noir et blanc (texte net)</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">Contraste : +{contraste} %</span>
            <input type="range" min={0} max={80} value={contraste} onChange={(e) => setContraste(Number(e.target.value))} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">Langue du texte (OCR)</span>
            <select value={langue} onChange={(e) => setLangue(e.target.value as LangueOcr)}>
              <option value="fra">Français</option>
              <option value="eng">Anglais</option>
            </select>
          </label>
        </div>

        <div className="zone-action">
          <button className="btn btn-secondaire" onClick={appliquerNettoyage} disabled={enCours || !pages.length}>
            Nettoyer les pages
          </button>
          <button className="btn btn-primaire" onClick={creerPdf} disabled={enCours || !pages.length}>
            {pages.length > 1 ? 'Assembler en PDF' : 'Convertir en PDF'}
          </button>
          <button className="btn btn-secondaire" onClick={extraireTexte} disabled={enCours || !pages.length}>
            Extraire le texte (OCR)
          </button>
        </div>
        {enCours && progression > 0 && progression < 100 && (
          <div className="progression">
            <div className="progression-piste">
              <div className="progression-valeur" style={{ width: `${progression}%` }} />
            </div>
            <span>{progression} %</span>
          </div>
        )}
        {etat && !erreur && <Message type="succes">{etat}</Message>}
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {texteExtrait && (
        <Carte
          titre="Texte extrait"
          sousTitre={confiance !== null ? `Confiance moyenne : ${confiance} %` : undefined}
          action={
            <button className="btn btn-secondaire btn-petit" onClick={() => telechargerTexte(texteExtrait, `${nomSansExtension(pages[0]?.name || 'scan')}-texte.txt`)} type="button">
              Télécharger .txt
            </button>
          }
        >
          <textarea value={texteExtrait} onChange={(e) => setTexteExtrait(e.target.value)} rows={10} style={{ fontFamily: 'var(--mono)', fontSize: '0.86rem' }} />
        </Carte>
      )}

      {resultats.length > 0 && (
        <Carte titre="Résultat">
          <Resultats resultats={resultats} outil="Scanner — PDF" onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
