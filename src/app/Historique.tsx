import { useEffect, useMemo, useState } from 'react';
import { Carte, Message } from '../composants';
import { useT } from '../lib/i18n';
import { formatDate, formatTaille, telechargerTexte } from '../lib/format';
import { chargerHistorique, effacerHistorique, importerHistorique, lireHistorique, type EntreeHistorique } from '../lib/historique';

export default function Historique() {
  const t = useT();
  const [liste, setListe] = useState<EntreeHistorique[]>(() => lireHistorique());
  useEffect(() => { chargerHistorique().then(setListe); }, []);
  const [filtre, setFiltre] = useState('');

  useEffect(() => {
    const maj = () => setListe(lireHistorique());
    window.addEventListener('fayl:historique', maj);
    return () => window.removeEventListener('fayl:historique', maj);
  }, []);

  const filtres = useMemo(() => {
    const q = filtre.trim().toLowerCase();
    if (!q) return liste;
    return liste.filter((h) => h.outil.toLowerCase().includes(q) || h.nom.toLowerCase().includes(q));
  }, [liste, filtre]);

  return (
    <>
      <Message type="info">
        {t('historique.info')}
      </Message>

      <Carte
        titre={`${t('historique.titrePrefix')} (${liste.length})`}
          sousTitre={t('historique.sousTitre')}
        action={
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondaire btn-petit"
              onClick={() => telechargerTexte(JSON.stringify(liste, null, 2), 'fayl-historique.json', 'application/json')}
              disabled={!liste.length}
              type="button"
            >
              {t('historique.exporter')}
            </button>
            <button
              className="btn btn-danger btn-petit"
              onClick={() => {
                if (confirm(t('historique.effacerConfirm'))) {
                  effacerHistorique();
                  setListe([]);
                }
              }}
              disabled={!liste.length}
              type="button"
            >
              {t('historique.effacer')}
            </button>
          </div>
        }
      >
        <input
          type="search"
          placeholder={t('historique.filtrer')}
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          style={{ maxWidth: 360, marginBottom: '1rem' }}
        />
        {filtres.length === 0 ? (
          <p style={{ color: 'var(--texte-doux)', margin: 0 }}>{t('historique.aucuneAction')}</p>
        ) : (
          <div className="tableau-defilant">
            <table className="tableau-historique">
              <thead>
                <tr>
                  <th>{t('historique.date')}</th>
                  <th>{t('historique.outil')}</th>
                  <th>{t('historique.identifiant')}</th>
                  <th>{t('historique.avant')}</th>
                  <th>{t('historique.apres')}</th>
                  <th>{t('historique.statut')}</th>
                </tr>
              </thead>
              <tbody>
                {filtres.map((h) => (
                  <tr key={h.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(h.date)}</td>
                    <td>{h.outil}</td>
                    <td><code className="historique-id">{h.nom}</code></td>
                    <td>{formatTaille(h.tailleAvant)}</td>
                    <td>{formatTaille(h.tailleApres)}</td>
                    <td>
                      <span style={{ color: h.statut === 'succes' ? 'var(--succes)' : 'var(--erreur)', fontWeight: 600 }}>
                        {h.statut === 'succes' ? t('historique.reussi') : t('historique.echec')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Carte>

      <Carte titre={t('historique.reimporter')} sousTitre={t('historique.reimporterSousTitre')}>
        <input
          type="file"
          accept="application/json,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const data = JSON.parse(await f.text()) as EntreeHistorique[];
              if (!Array.isArray(data)) throw new Error('Format invalide');
              const propre = data
                .filter((x) => x && typeof x.outil === 'string' && typeof x.nom === 'string')
                .map((x) => ({
                  id: String(x.id || `${Date.now()}-${Math.random()}`),
                  outil: x.outil,
                  nom: x.nom,
                  tailleAvant: Number(x.tailleAvant) || 0,
                  tailleApres: Number(x.tailleApres) || 0,
                  date: String(x.date || new Date().toISOString()),
                  statut: x.statut === 'echec' ? ('echec' as const) : ('succes' as const),
                }));
              importerHistorique(propre);
              setListe(lireHistorique());
            } catch {
              alert(t('historique.fichierInvalide'));
            }
            e.target.value = '';
          }}
        />
      </Carte>
    </>
  );
}
