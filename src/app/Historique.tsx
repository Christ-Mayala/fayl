import { useEffect, useMemo, useState } from 'react';
import { Carte, Message } from '../composants';
import { formatDate, formatTaille, telechargerTexte } from '../lib/format';
import { effacerHistorique, importerHistorique, lireHistorique, type EntreeHistorique } from '../lib/historique';

export default function Historique() {
  const [liste, setListe] = useState<EntreeHistorique[]>(() => lireHistorique());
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
        L’historique reste dans ce navigateur. Les noms de fichiers sont remplacés par des identifiants courts; seuls l’outil, les tailles, la date et le statut sont conservés.
      </Message>

      <Carte
        titre={`Dernières actions (${liste.length})`}
          sousTitre="Identifiants courts, sans nom de fichier personnel. Données locales à cet appareil."
        action={
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondaire btn-petit"
              onClick={() => telechargerTexte(JSON.stringify(liste, null, 2), 'fayl-historique.json', 'application/json')}
              disabled={!liste.length}
              type="button"
            >
              Exporter (JSON)
            </button>
            <button
              className="btn btn-danger btn-petit"
              onClick={() => {
                if (confirm('Effacer tout l’historique de cet appareil ?')) {
                  effacerHistorique();
                  setListe([]);
                }
              }}
              disabled={!liste.length}
              type="button"
            >
              Effacer
            </button>
          </div>
        }
      >
        <input
          type="search"
          placeholder="Filtrer par outil ou identifiant court…"
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          style={{ maxWidth: 360, marginBottom: '1rem' }}
        />
        {filtres.length === 0 ? (
          <p style={{ color: 'var(--texte-doux)', margin: 0 }}>Aucune action enregistrée pour le moment.</p>
        ) : (
          <div className="tableau-defilant">
            <table className="tableau-historique">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Outil</th>
                  <th>Identifiant du fichier</th>
                  <th>Avant</th>
                  <th>Après</th>
                  <th>Statut</th>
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
                        {h.statut === 'succes' ? 'Réussi' : 'Échec'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Carte>

      <Carte titre="Réimporter un historique" sousTitre="Utile après avoir changé d’appareil.">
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
              alert('Fichier JSON invalide.');
            }
            e.target.value = '';
          }}
        />
      </Carte>
    </>
  );
}
