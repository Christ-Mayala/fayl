import { useEffect, useState } from 'react';
import { Carte, Dropzone, ListeFichiers, Message } from '../composants';
import { useT } from '../lib/i18n';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { formatTaille, nomSansExtension } from '../lib/format';
import { exporterTableau, lireTableau, type Tableau } from '../outils/donnees';

type FormatSortie = 'csv' | 'tsv' | 'json' | 'xlsx';

export default function Donnees() {
  const t = useT();
  const [fichier, setFichier] = useState<File | null>(null);
  const [tableau, setTableau] = useState<Tableau | null>(null);
  const [format, setFormat] = useState<FormatSortie>('xlsx');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [resultats, setResultats] = useState<FichierResultat[]>([]);

  const lire = async (f: File) => {
    setErreur('');
    setResultats([]);
    setFichier(f);
    try {
      const tb = await lireTableau(f);
      if (!tb.colonnes.length) throw new Error(t('donnees.aucuneColonne'));
      setTableau(tb);
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (ext === 'csv') setFormat('tsv');
      else if (ext === 'tsv' || ext === 'json') setFormat('xlsx');
      else setFormat('csv');
    } catch (e) {
      setTableau(null);
      setErreur((e as Error).message || t('donnees.lectureImpossible'));
    }
  };

  useEffect(() => {
    const f = consommerFichier();
    if (f) lire(f);
  }, []);

  const convertir = async () => {
    if (!fichier || !tableau) return;
    try {
      const res = await exporterTableau(tableau, format, fichier.name);
      setResultats([{ nom: res.nom, blob: res.blob, tailleAvant: fichier.size }]);
    } catch (e) {
      setErreur((e as Error).message || t('donnees.conversionImpossible'));
    }
  };

  const apercu = tableau ? tableau.lignes.slice(0, 50) : [];

  return (
    <>
      <Carte titre={t('donnees.titre')} sousTitre={t('donnees.sousTitre')}>
        <Dropzone
          accept=".csv,.tsv,.json,.xlsx,.xls,.ods,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          libelle={t('donnees.deposerTableau')}
          aide={t('donnees.aideFormats')}
          onFichiers={(f) => f[0] && lire(f[0])}
        />
        {fichier && <ListeFichiers fichiers={[fichier]} />}

        {tableau && (
          <>
            <div className="grille-champs" style={{ marginTop: '1rem' }}>
              <label className="champ">
                <span className="champ-etiquette">{t('donnees.convertirEn')}</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as FormatSortie)}>
                  <option value="csv">CSV</option>
                  <option value="tsv">TSV (tabulations)</option>
                  <option value="json">JSON</option>
                  <option value="xlsx">Excel (XLSX)</option>
                </select>
              </label>
              <div className="champ">
                <span className="champ-etiquette">{t('donnees.contenu')}</span>
                <span style={{ color: 'var(--texte-doux)', fontSize: '0.9rem', paddingTop: '0.5rem' }}>
                  {tableau.lignes.length} {t('donnees.lignes')} · {tableau.colonnes.length} {t('donnees.colonnes')} · {formatTaille(fichier?.size || 0)}
                </span>
              </div>
            </div>
            <div className="zone-action">
              <button className="btn btn-primaire" onClick={convertir} disabled={enCours}>
                {t('donnees.convertir')}
              </button>
            </div>
          </>
        )}
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {tableau && apercu.length > 0 && (
        <Carte titre={t('donnees.apercu')} sousTitre={`${t('donnees.apercuPrefix')} ${Math.min(50, tableau.lignes.length)} ${t('donnees.apercuSuffix')}`}>
          <div className="tableau-defilant">
            <table className="tableau-historique">
              <thead>
                <tr>
                  {tableau.colonnes.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {apercu.map((l, i) => (
                  <tr key={i}>
                    {tableau.colonnes.map((c) => (
                      <td key={c}>{String(l[c] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Carte>
      )}

      {resultats.length > 0 && (
        <Carte titre={t('donnees.resultat')}>
          <Resultats resultats={resultats} outil={`${t('donnees.outil')} — ${nomSansExtension(fichier?.name || 'tableau')} → ${format.toUpperCase()}`} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
