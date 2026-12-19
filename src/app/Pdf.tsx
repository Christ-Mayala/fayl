import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n';
import { Carte, Dropzone, ListeFichiers, Message, Onglets } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { formatTaille } from '../lib/format';
import {
  compterPages,
  compresserPdf,
  compresserPdfFort,
  extrairePages,
  fusionnerPdfs,
  imagesEnPdf,
  reordonnerPdf,
  retirerInfosPdf,
  separerPdfParPages,
} from '../outils/pdf';

type Onglet = 'fusionner' | 'diviser' | 'extraire' | 'compresser' | 'reorganiser' | 'images' | 'infos';

function creerOnglets(t: (k: string) => string): { id: Onglet; libelle: string }[] {
  return [
    { id: 'fusionner', libelle: t('pdf.ongletFusionner') },
    { id: 'diviser', libelle: t('pdf.ongletDiviser') },
    { id: 'extraire', libelle: t('pdf.ongletExtraire') },
    { id: 'compresser', libelle: t('pdf.ongletCompresser') },
    { id: 'reorganiser', libelle: t('pdf.ongletReorganiser') },
    { id: 'images', libelle: t('pdf.ongletImages') },
    { id: 'infos', libelle: t('pdf.ongletInfos') },
  ];
}

export default function Pdf() {
  const t = useT();
  const ONGLETS = creerOnglets(t);
  const [onglet, setOnglet] = useState<Onglet>('fusionner');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [selection, setSelection] = useState('1-2');
  const [ordre, setOrdre] = useState('');
  const [niveau, setNiveau] = useState<'leger' | 'fort'>('leger');
  const [formatPage, setFormatPage] = useState<'a4' | 'auto'>('a4');
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);

  const accept = onglet === 'images' ? 'image/*' : 'application/pdf,.pdf';
  const multiple = onglet === 'fusionner' || onglet === 'images';

  useEffect(() => {
    const f = consommerFichier();
    if (!f) return;
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      setOnglet('compresser');
      setFichiers([f]);
    } else if (f.type.startsWith('image/')) {
      setOnglet('images');
      setFichiers([f]);
    }
  }, []);

  useEffect(() => {
    setResultats([]);
    setErreur('');
    setTotalPages(null);
    if (!multiple && fichiers.length > 1) setFichiers(fichiers.slice(0, 1));
    const f = fichiers[0];
    if (f && onglet !== 'images' && onglet !== 'fusionner' && /\.pdf$/i.test(f.name)) {
      compterPages(f)
        .then((n) => {
          setTotalPages(n);
          setOrdre(Array.from({ length: n }, (_, i) => i + 1).join(', '));
          if (onglet === 'extraire') setSelection(n > 1 ? `1-${Math.min(n, 2)}` : '1');
        })
        .catch(() => setTotalPages(null));
    }
  }, [fichiers, onglet]);

  const lancer = async () => {
    if (!fichiers.length) {
      setErreur(t('pdf.deposerAuMoinsUn'));
      return;
    }
    setErreur('');
    setResultats([]);
    setEnCours(true);
    try {
      const produits: FichierResultat[] = [];
      const f = fichiers[0];
      const tailleAvant = fichiers.reduce((s, x) => s + x.size, 0);
      switch (onglet) {
        case 'fusionner': {
          const blob = await fusionnerPdfs(fichiers);
          produits.push({ nom: 'fusion-fayl.pdf', blob, tailleAvant });
          break;
        }
        case 'diviser': {
          const morceaux = await separerPdfParPages(f);
          morceaux.forEach((m, i) => produits.push({ ...m, tailleAvant: Math.round(f.size / morceaux.length) }));
          break;
        }
        case 'extraire': {
          const blob = await extrairePages(f, selection);
          produits.push({ nom: `${f.name.replace(/\.pdf$/i, '')}-pages.pdf`, blob, tailleAvant: f.size });
          break;
        }
        case 'compresser': {
          const blob = niveau === 'fort' ? await compresserPdfFort(f) : await compresserPdf(f);
          produits.push({ nom: `${f.name.replace(/\.pdf$/i, '')}-compresse.pdf`, blob, tailleAvant: f.size });
          break;
        }
        case 'reorganiser': {
          const blob = await reordonnerPdf(f, ordre || selection);
          produits.push({ nom: `${f.name.replace(/\.pdf$/i, '')}-reorganise.pdf`, blob, tailleAvant: f.size });
          break;
        }
        case 'images': {
          const images = fichiers.filter((x) => x.type.startsWith('image/'));
          if (!images.length) throw new Error(t('pdf.deposerAuMoinsUneImage'));
          const blob = await imagesEnPdf(images, formatPage);
          produits.push({ nom: 'images-fayl.pdf', blob, tailleAvant });
          break;
        }
        case 'infos': {
          const blob = await retirerInfosPdf(f);
          produits.push({ nom: `${f.name.replace(/\.pdf$/i, '')}-sans-infos.pdf`, blob, tailleAvant: f.size });
          break;
        }
      }
      setResultats(produits);
    } catch (e) {
      setErreur((e as Error).message || t('pdf.traitementEchoue'));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <Carte titre={t('pdf.titre')} sousTitre={t('pdf.sousTitre')}>
        <Onglets onglets={ONGLETS} actif={onglet} onChange={setOnglet} />
        <Message type="info">{t('pdf.fidelite')}</Message>
        <Dropzone
          accept={accept}
          multiple={multiple}
          libelle={onglet === 'images' ? t('pdf.deposerImages') : onglet === 'fusionner' ? t('pdf.deposerPlusieursPdf') : t('pdf.deposerPdf')}
          aide={onglet === 'images' ? t('pdf.uneImageParPage') : t('pdf.fichiersPdf')}
          onFichiers={(f) => {
            const bons = onglet === 'images' ? f.filter((x) => x.type.startsWith('image/')) : f.filter((x) => x.type === 'application/pdf' || /\.pdf$/i.test(x.name));
            if (!bons.length) setErreur(onglet === 'images' ? t('pdf.aucuneImageReconnue') : t('pdf.aucunPdfReconnu'));
            setFichiers((prev) => (multiple ? [...prev, ...bons] : bons.slice(0, 1)));
            setResultats([]);
          }}
        />
        <ListeFichiers fichiers={fichiers} onRetirer={(i) => setFichiers((f) => f.filter((_, idx) => idx !== i))} />

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          {totalPages !== null && onglet !== 'images' && onglet !== 'fusionner' && (
            <Message type="info">{t('pdf.contientPagesPrefix')} {totalPages} {t('pdf.contientPagesSuffix')}</Message>
          )}
          {onglet === 'extraire' && (
            <label className="champ">
              <span className="champ-etiquette">{t('pdf.pagesAGarder')}</span>
              <input type="text" value={selection} onChange={(e) => setSelection(e.target.value)} placeholder={t('pdf.placeholderPages')} />
              <span className="champ-aide">{t('pdf.aidePages')}</span>
            </label>
          )}
          {onglet === 'compresser' && (
            <label className="champ">
              <span className="champ-etiquette">{t('pdf.niveauCompression')}</span>
              <select value={niveau} onChange={(e) => setNiveau(e.target.value as 'leger' | 'fort')}>
                <option value="leger">{t('pdf.leger')}</option>
                <option value="fort">{t('pdf.fort')}</option>
              </select>
            </label>
          )}
          {onglet === 'reorganiser' && (
            <label className="champ">
              <span className="champ-etiquette">{t('pdf.nouvelOrdre')}</span>
              <input type="text" value={ordre} onChange={(e) => setOrdre(e.target.value)} placeholder={t('pdf.placeholderOrdre')} />
              <span className="champ-aide">{t('pdf.aideOrdre')}</span>
            </label>
          )}
          {onglet === 'images' && (
            <label className="champ">
              <span className="champ-etiquette">{t('pdf.formatPage')}</span>
              <select value={formatPage} onChange={(e) => setFormatPage(e.target.value as 'a4' | 'auto')}>
                <option value="a4">{t('pdf.a4')}</option>
                <option value="auto">{t('pdf.tailleImage')}</option>
              </select>
            </label>
          )}
        </div>

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichiers.length}>
            {enCours ? t('pdf.traitement') : t('pdf.lancerTraitement')}
          </button>
          <Link to="/app/lecture" className="btn btn-fantome btn-petit">
            {t('pdf.lirePdf')}
          </Link>
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {resultats.length > 0 && (
        <Carte titre={t('pdf.resultat')}>
          <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
            {resultats.map((r) => `${r.nom} : ${formatTaille(r.tailleAvant || 0)} → ${formatTaille(r.blob.size)}`).join(' · ')}
          </p>
          <Resultats resultats={resultats} outil={`${t('pdf.outil')} — ${ONGLETS.find((o) => o.id === onglet)?.libelle}`} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
