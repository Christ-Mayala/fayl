import { useEffect, useState } from 'react';
import { BarreProgression, Carte, Dropzone, ListeFichiers, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { apiConvertirOffice, apiEtat } from '../lib/api';
import { consommerFichier } from '../lib/fichierDepose';
import { extensionDe, formatTaille } from '../lib/format';
import { useT } from '../lib/i18n';
// officeVersPdf est chargé à la demande pour éviter de charger les bibliothèques lourdes.


const EXT_OFFICE = ['docx', 'xlsx', 'xls', 'pptx'];

export default function Office() {
  const t = useT();
  const [fichier, setFichier] = useState<File | null>(null);
  const [cible, setCible] = useState<'pdf' | 'word'>('pdf');
  const [mode, setMode] = useState<'simple' | 'avance'>('simple');
  const [accord, setAccord] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const [capacites, setCapacites] = useState<{ officeVersPdf: boolean; pdfVersWord: boolean } | null>(null);
  const [etatApi, setEtatApi] = useState<'chargement' | 'ok' | 'injoignable'>('chargement');
  const [progression, setProgression] = useState(0);

  useEffect(() => {
    const f = consommerFichier();
    if (f) {
      const ext = extensionDe(f.name);
      if (ext === 'pdf') setCible('word');
      else if (EXT_OFFICE.includes(ext)) setCible('pdf');
      setFichier(f);
    }
    apiEtat()
      .then((r) => {
        setCapacites(r.capacites);
        setEtatApi('ok');
      })
      .catch(() => setEtatApi('injoignable'));
  }, []);

  const accepter = cible === 'pdf' ? EXT_OFFICE.map((e) => `.${e}`).join(',') : '.pdf';

  const lancer = async () => {
    if (!fichier) {
      setErreur(t('office.deposerDocument'));
      return;
    }
    if (cible === 'word' && !accord) {
      setErreur(t('office.accordRequis'));
      return;
    }
    const ext = extensionDe(fichier.name);
          if (cible === 'pdf' && !EXT_OFFICE.includes(ext)) {
      setErreur(t('office.choisirDocxXlsxPptx'));
      return;
    }
    if (cible === 'word' && ext !== 'pdf') {
      setErreur(t('office.deposerPdf'));
      return;
    }
    setErreur('');
    setResultats([]);
    setEnCours(true);
    setProgression(5);
    const timer = setInterval(() => {
      setProgression((p) => (p < 85 ? p + Math.random() * 8 : p));
    }, 300);
    try {
      let blob: Blob;
      let nom: string;
      if (cible === 'pdf') {
        const { officeVersPdf } = await import('../outils/officeClient');
        blob = await officeVersPdf(fichier);
        nom = `${fichier.name.replace(/\.[^.]+$/, '')}.pdf`;
      } else {
        blob = await apiConvertirOffice(fichier, cible);
        nom = `${fichier.name.replace(/\.[^.]+$/, '')}.docx`;
      }
      setResultats([{ nom, blob, tailleAvant: fichier.size }]);
    } catch (e) {
      setErreur((e as Error).message || t('office.conversionEchouee'));
    } finally {
      clearInterval(timer);
      setProgression(100);
      setTimeout(() => setProgression(0), 600);
      setEnCours(false);
    }
  };

  const peutLancer =
    !!fichier && !enCours && (cible === 'pdf' || (cible === 'word' && accord && etatApi === 'ok' && !!capacites?.pdfVersWord));

  return (
    <>
      {cible === 'word' && (
        <Message type={etatApi === 'injoignable' ? 'avertissement' : 'info'}>
          {etatApi === 'chargement' && t('office.verificationApi')}
          {etatApi === 'injoignable' && t('office.apiIndisponible')}
          {etatApi === 'ok' && t('office.serviceDisponible')}
        </Message>
      )}

      <Carte titre={t('office.titre')} sousTitre={t('office.sousTitre')}>
        <div className="onglets" role="tablist">
          <button className={`onglet ${cible === 'pdf' ? 'onglet-actif' : ''}`} onClick={() => { setCible('pdf'); setResultats([]); setErreur(''); }} type="button">
            {t('office.ongletPdf')}
          </button>
          <button className={`onglet ${cible === 'word' ? 'onglet-actif' : ''}`} onClick={() => { setCible('word'); setResultats([]); setErreur(''); }} type="button">
            {t('office.ongletWord')}
          </button>
        </div>

        <Dropzone
          accept={accepter}
          libelle={cible === 'pdf' ? t('office.deposerOffice') : t('office.deposerPdfDrop')}
          aide={cible === 'pdf' ? t('office.aideOffice') : t('office.aidePdf')}
          onFichiers={(f) => {
            setFichier(f[0] || null);
            setResultats([]);
            setErreur('');
          }}
        />
        {fichier && <ListeFichiers fichiers={[fichier]} onRetirer={() => setFichier(null)} />}

        {cible === 'pdf' && (
          <>
            <Message type="succes">
              {t('office.conversionLocale')}
            </Message>
            <Message type="avertissement">
              {t('office.fidelite')}
            </Message>
            <div className="grille-champs" style={{ marginTop: '0.6rem' }}>
              <label className="champ">
                <span className="champ-etiquette">{t('office.mode')}</span>
                <select value={mode} onChange={(e) => setMode(e.target.value as 'simple' | 'avance')}>
                  <option value="simple">{t('office.modeSimple')}</option>
                  <option value="avance">{t('office.modeAvance')}</option>
                </select>
              </label>
            </div>
            {mode === 'avance' && (
              <Message type="info">{t('office.fidelite')}</Message>
            )}
          </>
        )}

        {cible === 'word' && capacites && (
          <Message type={capacites.pdfVersWord ? 'succes' : 'avertissement'}>
            {capacites.pdfVersWord
              ? t('office.conversionDisponible')
              : t('office.conversionIndisponible')}
          </Message>
        )}

        {cible === 'word' && (
          <div className="message message-avertissement" style={{ marginTop: '1rem' }}>
            <strong>{t('office.accordTitre')}</strong> {t('office.accordTexte')}
            {t('office.infosTechniques')}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginTop: '0.6rem', cursor: 'pointer', color: 'inherit' }}>
              <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} style={{ width: 'auto', marginTop: '0.2rem' }} />
              <span>
                {t('office.accordCheckboxPrefix')} « {fichier ? `${fichier.name} (${formatTaille(fichier.size)})` : t('office.monDocument')} » {t('office.accordCheckboxSuffix')}
              </span>
            </label>
          </div>
        )}

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={!peutLancer}>
            {enCours ? t('office.conversionEnCours') : t('office.convertir')}
          </button>
        </div>
        {enCours && progression > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <BarreProgression valeur={progression} libelle={t('office.conversionEnCours')} />
          </div>
        )}
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {resultats.length > 0 && (
        <Carte titre={t('office.resultat')}>
          <Resultats resultats={resultats} outil={cible === 'pdf' ? t('office.outilPdf') : t('office.outilWord')} onVider={() => setResultats([])} enregistrerHistorique={false} />
        </Carte>
      )}
    </>
  );
}
