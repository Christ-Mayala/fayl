import { useEffect, useState } from 'react';
import { Carte, Dropzone, ListeFichiers, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { apiConvertirOffice, apiEtat } from '../lib/api';
import { consommerFichier } from '../lib/fichierDepose';
import { extensionDe, formatTaille } from '../lib/format';

const EXT_OFFICE = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp'];

export default function Office() {
  const [fichier, setFichier] = useState<File | null>(null);
  const [cible, setCible] = useState<'pdf' | 'word'>('pdf');
  const [accord, setAccord] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const [capacites, setCapacites] = useState<{ officeVersPdf: boolean; pdfVersWord: boolean } | null>(null);
  const [etatApi, setEtatApi] = useState<'chargement' | 'ok' | 'injoignable'>('chargement');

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
      setErreur('Dépose un document.');
      return;
    }
    if (!accord) {
      setErreur('Coche ton accord avant de transmettre le document pour cette conversion.');
      return;
    }
    const ext = extensionDe(fichier.name);
    if (cible === 'pdf' && !EXT_OFFICE.includes(ext)) {
      setErreur('Pour une conversion vers PDF, choisis un document Word, Excel ou PowerPoint.');
      return;
    }
    if (cible === 'word' && ext !== 'pdf') {
      setErreur('Pour PDF vers Word, dépose un fichier PDF.');
      return;
    }
    setErreur('');
    setResultats([]);
    setEnCours(true);
    try {
      const blob = await apiConvertirOffice(fichier, cible);
      const nom = `${fichier.name.replace(/\.[^.]+$/, '')}.${cible === 'pdf' ? 'pdf' : 'docx'}`;
      setResultats([{ nom, blob, tailleAvant: fichier.size }]);
    } catch (e) {
      setErreur((e as Error).message || 'La conversion a échoué.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <Message type={etatApi === 'injoignable' ? 'avertissement' : 'info'}>
        {etatApi === 'chargement' && 'Vérification de l’API Fayl…'}
        {etatApi === 'injoignable' && 'L’API Fayl ne répond pas. Les conversions Office sont indisponibles pour le moment ; les autres outils locaux fonctionnent quand même.'}
        {etatApi === 'ok' && 'Le service de conversion Fayl est disponible. Ton accord sera demandé avant chaque envoi.'}
      </Message>

      <Carte titre="Documents Office" sousTitre="Word, Excel, PowerPoint vers PDF — et PDF vers Word.">
        <div className="onglets" role="tablist">
          <button className={`onglet ${cible === 'pdf' ? 'onglet-actif' : ''}`} onClick={() => { setCible('pdf'); setResultats([]); setErreur(''); }} type="button">
            Office → PDF
          </button>
          <button className={`onglet ${cible === 'word' ? 'onglet-actif' : ''}`} onClick={() => { setCible('word'); setResultats([]); setErreur(''); }} type="button">
            PDF → Word
          </button>
        </div>

        <Dropzone
          accept={accepter}
          libelle={cible === 'pdf' ? 'Dépose un document Word, Excel ou PowerPoint' : 'Dépose un PDF'}
          aide={cible === 'pdf' ? 'DOC, DOCX, XLS, XLSX, PPT, PPTX, ODT, ODS, ODP (25 Mo max)' : 'Fichier PDF (25 Mo max)'}
          onFichiers={(f) => {
            setFichier(f[0] || null);
            setResultats([]);
            setErreur('');
          }}
        />
        {fichier && <ListeFichiers fichiers={[fichier]} onRetirer={() => setFichier(null)} />}

        {capacites && (
          <Message type={cible === 'pdf' ? (capacites.officeVersPdf ? 'succes' : 'avertissement') : capacites.pdfVersWord ? 'succes' : 'avertissement'}>
            {cible === 'pdf'
              ? capacites.officeVersPdf
                ? 'La conversion vers PDF est disponible (LibreOffice prêt).'
                : 'La conversion vers PDF sera disponible après l’installation de LibreOffice sur le service Fayl.'
              : capacites.pdfVersWord
              ? 'La conversion PDF vers Word est disponible.'
              : 'La conversion PDF vers Word sera disponible après l’installation de pdf2docx sur le service Fayl.'}
          </Message>
        )}

        <div className="message message-avertissement" style={{ marginTop: '1rem' }}>
          <strong>Accord de traitement.</strong> Ce document sera transmis temporairement au service Fayl pour la conversion, puis supprimé à la fin du traitement.
          Seules des informations techniques sans contenu de fichier sont ajoutées à ton historique de conversion.
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginTop: '0.6rem', cursor: 'pointer', color: 'inherit' }}>
            <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} style={{ width: 'auto', marginTop: '0.2rem' }} />
            <span>
              J’accepte de transmettre « {fichier ? `${fichier.name} (${formatTaille(fichier.size)})` : 'mon document'} » au service Fayl pour cette conversion, puis sa suppression après traitement.
            </span>
          </label>
        </div>

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichier || !accord || etatApi !== 'ok'}>
          {enCours ? 'Conversion en cours…' : 'Accepter et convertir'}
          </button>
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {resultats.length > 0 && (
        <Carte titre="Résultat">
          <Resultats resultats={resultats} outil={cible === 'pdf' ? 'Office vers PDF' : 'PDF vers Word'} onVider={() => setResultats([])} enregistrerHistorique={false} />
        </Carte>
      )}
    </>
  );
}
