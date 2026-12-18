import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useT } from '../lib/i18n';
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
  const t = useT();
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
      setErreur(t('scanner.choisirImagesOuPdf'));
      return;
    }
    setErreur('');
    const nouvelles: File[] = [...images];
    if (pdfs.length) {
      setEnCours(true);
      setEtat(t('scanner.conversionPdf'));
      try {
        for (const pdf of pdfs) {
          const pagesPdf = await pdfEnImages(pdf, 2);
          nouvelles.push(...pagesPdf);
        }
      } catch (e) {
        setErreur((e as Error).message || t('scanner.lecturePdfImpossible'));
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
      const bitmap = await createImageBitmap(f);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.height;
      canvas.height = bitmap.width;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
      const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error(t('scanner.rotationImpossible')))), 'image/jpeg', 0.92));
      const suivant = [...pages];
      suivant[index] = new File([blob], f.name.replace(/\.\w+$/, '') + '-tourne.jpg', { type: 'image/jpeg' });
      setPages(suivant);
    } catch {
      setErreur(t('scanner.rotationImpossible'));
    } finally {
      setEnCours(false);
    }
  };

  const appliquerNettoyage = async () => {
    if (!pages.length) return;
    setEnCours(true);
    setErreur('');
    setEtat(t('scanner.nettoyagePagesEnCours'));

    try {
      const suivantes: File[] = [];
      for (const p of pages) {
        const blob = await nettoyerScan(new File([p], p.name, { type: p.type || 'image/jpeg' }), mode, contraste);
        const prep = await redimensionnerImage(new File([blob], p.name, { type: 'image/jpeg' }), 1800, 0, 'jpeg', 0.88);
        suivantes.push(new File([prep], `${nomSansExtension(p.name)}-propre.jpg`, { type: 'image/jpeg' }));
      }
      setPages(suivantes);
      setEtat(`${t('scanner.nettoyageApplique')} (${mode === 'couleur' ? t('scanner.couleur') : mode === 'gris' ? t('scanner.gris') : t('scanner.nb')}).`);
    } catch (e) {
      setErreur((e as Error).message || t('scanner.nettoyageImpossible'));
      setEtat('');
    } finally {
      setEnCours(false);
    }
  };

  const creerPdf = async () => {
    if (!pages.length) return;
    setEnCours(true);
    setErreur('');
    setEtat(t('scanner.creationPdf'));
    try {
      const blob = await imagesEnPdf(pages, 'a4');
      const nom = pages.length > 1 ? 'scan-fayl.pdf' : `${nomSansExtension(pages[0].name)}.pdf`;
      setResultats([{ nom, blob, tailleAvant: pages.reduce((s, p) => s + p.size, 0) }]);
      setEtat(`${pages.length} ${t('scanner.pagesRegroupees')}`);
    } catch (e) {
      setErreur((e as Error).message || t('scanner.creationPdfImpossible'));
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
    setEtat(t('scanner.lectureOcr'));
    try {
      const morceaux: string[] = [];
      let somme = 0;
      for (let i = 0; i < pages.length; i++) {
        const res = await reconnaitreTexte(pages[i], langue, (p) => setProgression(Math.round(((i + p / 100) / pages.length) * 100)));
        morceaux.push(pages.length > 1 ? `--- ${t('scanner.page')} ${i + 1} ---\n${res.texte}` : res.texte);
        somme += res.confiance;
      }
      const texte = morceaux.join('\n\n').trim();
      setTexteExtrait(texte || t('scanner.aucunTexte'));
      setConfiance(Math.round(somme / pages.length));
      setProgression(100);
      setEtat(t('scanner.texteExtrait'));
      ajouterHistorique({
        outil: t('scanner.outil'),
        nom: pages[0]?.name || 'scan',
        tailleAvant: pages.reduce((s, p) => s + p.size, 0),
        tailleApres: new Blob([texte]).size,
        statut: 'succes',
      });
    } catch (e) {
      setErreur((e as Error).message || t('scanner.ocrImpossible'));
      setEtat('');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <Carte titre={t('scanner.titre')} sousTitre={t('scanner.sousTitre')}>
        <Dropzone
          accept="image/*,application/pdf,.pdf"
          multiple
          libelle={t('scanner.deposerPhotos')}
          aide={t('scanner.aideDepot')}
          onFichiers={ajouterPages}
        />
        <div className="zone-action">
          <button className="btn btn-secondaire" onClick={() => photoRef.current?.click()} type="button" disabled={enCours}>
            <Camera size={16} />
            {t('scanner.prendrePhoto')}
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
              {t('scanner.toutRetirer')}
            </button>
          )}
        </div>
        {pages.length > 0 && (
          <>
            <ListeFichiers fichiers={pages} onRetirer={(i) => setPages((p) => p.filter((_, idx) => idx !== i))} />
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.8rem' }}>
              {apercus.map((url, i) => (
                <div key={url} style={{ width: 130, textAlign: 'center' }}>
                  <img src={url} alt={`${t('scanner.page')} ${i + 1}`} style={{ width: 130, height: 170, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--bordure)' }} />
                  <button className="btn btn-fantome btn-petit" onClick={() => tourner(i)} type="button" disabled={enCours} title={t('scanner.tourner90')}>
                    {t('scanner.page')} {i + 1} · ↻
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          <label className="champ">
            <span className="champ-etiquette">{t('scanner.nettoyagePages')}</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as Nettoyage)}>
              <option value="couleur">{t('scanner.couleurRenforcee')}</option>
              <option value="gris">{t('scanner.niveauxGris')}</option>
              <option value="nb">{t('scanner.noirEtBlanc')}</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('scanner.contraste')} : +{contraste} %</span>
            <input type="range" min={0} max={80} value={contraste} onChange={(e) => setContraste(Number(e.target.value))} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('scanner.langueOcr')}</span>
            <select value={langue} onChange={(e) => setLangue(e.target.value as LangueOcr)}>
              <option value="fra">{t('scanner.francais')}</option>
              <option value="eng">{t('scanner.anglais')}</option>
            </select>
          </label>
        </div>

        <div className="zone-action">
          <button className="btn btn-secondaire" onClick={appliquerNettoyage} disabled={enCours || !pages.length}>
            {t('scanner.nettoyerPages')}
          </button>
          <button className="btn btn-primaire" onClick={creerPdf} disabled={enCours || !pages.length}>
            {pages.length > 1 ? t('scanner.assemblerPdf') : t('scanner.convertirPdf')}
          </button>
          <button className="btn btn-secondaire" onClick={extraireTexte} disabled={enCours || !pages.length}>
            {t('scanner.extraireTexte')}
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
          titre={t('scanner.texteExtraitTitre')}
          sousTitre={confiance !== null ? `${t('scanner.confianceMoyenne')} : ${confiance} %` : undefined}
          action={
            <button className="btn btn-secondaire btn-petit" onClick={() => telechargerTexte(texteExtrait, `${nomSansExtension(pages[0]?.name || 'scan')}-texte.txt`)} type="button">
              {t('scanner.telechargerTxt')}
            </button>
          }
        >
          <textarea value={texteExtrait} onChange={(e) => setTexteExtrait(e.target.value)} rows={10} style={{ fontFamily: 'var(--mono)', fontSize: '0.86rem' }} />
        </Carte>
      )}

      {resultats.length > 0 && (
        <Carte titre={t('scanner.resultat')}>
          <Resultats resultats={resultats} outil={t('scanner.outil')} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
