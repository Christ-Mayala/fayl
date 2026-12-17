import { useEffect, useState } from 'react';
import { LogOut, Mail, Save, UserRound } from 'lucide-react';
import { Carte, Champ, Message } from '../composants';
import { apiMajProfil } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatTaille } from '../lib/format';
import { ajouterHistorique, effacerHistorique, lireHistorique } from '../lib/historique';
import { usePreferences, type Theme } from '../lib/preferences';

export default function Preferences() {
  const { preferences, enregistrer } = usePreferences();
  const { utilisateur, majUtilisateur, deconnexion } = useAuth();
  const [nom, setNom] = useState(utilisateur?.name || '');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [tailleHistorique, setTailleHistorique] = useState(() => lireHistorique().length);

  useEffect(() => {
    const maj = () => setTailleHistorique(lireHistorique().length);
    window.addEventListener('fayl:historique', maj);
    return () => window.removeEventListener('fayl:historique', maj);
  }, []);

  const reglages = preferences.reglages as Record<string, number | undefined>;

  const majReglage = (cle: string, valeur: number | undefined) => {
    const nouveaux = { ...preferences.reglages };
    if (valeur === undefined || Number.isNaN(valeur)) delete nouveaux[cle];
    else nouveaux[cle] = valeur;
    enregistrer({ ...preferences, reglages: nouveaux });
  };

  const enregistrerCompte = async () => {
    setErreur('');
    setMessage('');
    setEnCours(true);
    try {
      const maj = await apiMajProfil({
        name: nom.trim(),
        preferences: { theme: preferences.theme, langue: 'fr' },
      });
      majUtilisateur(maj);
      setMessage('Profil et préférences enregistrés sur ton compte.');
    } catch (e) {
      setErreur((e as Error).message || 'Enregistrement impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const choixTheme: { id: Theme; libelle: string; description: string }[] = [
    { id: 'clair', libelle: 'Clair', description: 'Fond lumineux, idéal en plein jour.' },
    { id: 'sombre', libelle: 'Sombre', description: 'Repose les yeux le soir.' },
    { id: 'auto', libelle: 'Auto', description: 'Suit le réglage de ton appareil.' },
  ];

  return (
    <>
      <Carte titre="Apparence" sousTitre="Le thème s’applique tout de suite et reste sur cet appareil.">
        <div className="grille-3">
          {choixTheme.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => enregistrer({ ...preferences, theme: t.id })}
              className="pipeline-carte"
              style={{
                cursor: 'pointer',
                textAlign: 'left',
                borderColor: preferences.theme === t.id ? 'var(--violet)' : undefined,
                background: preferences.theme === t.id ? 'var(--violet-doux)' : undefined,
              }}
            >
              <strong>{t.libelle}</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--texte-doux)' }}>{t.description}</span>
            </button>
          ))}
        </div>
        <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <input
            type="checkbox"
            checked={preferences.animationsReduites}
            onChange={(e) => enregistrer({ ...preferences, animationsReduites: e.target.checked })}
            style={{ width: 'auto' }}
          />
          <span className="champ-etiquette">Réduire les animations</span>
        </label>
        <Champ etiquette="Langue">
          <select value={preferences.langue} disabled>
            <option value="fr">Français</option>
          </select>
        </Champ>
      </Carte>

      <Carte titre="Réglages par défaut des outils" sousTitre="Ces valeurs préremplissent les outils quand tu les ouvres.">
        <div className="grille-champs">
          <label className="champ">
            <span className="champ-etiquette">Qualité image par défaut (%)</span>
            <input
              type="number"
              min={20}
              max={95}
              value={reglages['image.qualite'] ?? 72}
              onChange={(e) => majReglage('image.qualite', Number(e.target.value))}
            />
          </label>
          <label className="champ">
            <span className="champ-etiquette">Résolution photo d’identité (ppp)</span>
            <select value={reglages['identite.dpi'] ?? 300} onChange={(e) => majReglage('identite.dpi', Number(e.target.value))}>
              <option value={300}>300</option>
              <option value={600}>600</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">Taille du texte en lecture (px)</span>
            <input
              type="number"
              min={13}
              max={26}
              value={reglages['lecture.taille'] ?? 16}
              onChange={(e) => majReglage('lecture.taille', Number(e.target.value))}
            />
          </label>
        </div>
      </Carte>

      <Carte titre="Historique local" sousTitre={`${tailleHistorique} action(s) enregistrée(s) sur cet appareil.`}>
        <p style={{ color: 'var(--texte-doux)', fontSize: '0.9rem' }}>
          Les fichiers ne sont jamais conservés ici. L’historique affiche un identifiant court, l’outil utilisé, les tailles et la date.
        </p>
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => {
            if (confirm('Effacer tout l’historique local ?')) effacerHistorique();
          }}
          disabled={!tailleHistorique}
        >
          Effacer l’historique
        </button>
      </Carte>

      <Carte titre="Mon compte" sousTitre="Gère les informations visibles de ton profil et ta session.">
        {message && <Message type="succes">{message}</Message>}
        {erreur && <Message type="erreur">{erreur}</Message>}
        <div className="compte-identite"><span><UserRound size={19} /></span><div><strong>{utilisateur?.name || 'Ton profil Fayl'}</strong><small>Compte Fayl</small></div></div>
        <Champ etiquette="Nom affiché">
          <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} />
        </Champ>
        <label className="champ">
          <span className="champ-etiquette">Adresse email</span>
          <span className="compte-email"><Mail size={16} /><input type="email" value={utilisateur?.email || ''} readOnly aria-label="Adresse email du compte" /></span>
        </label>
        <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
          Le thème choisi peut être synchronisé sur ton compte pour le retrouver sur un autre appareil.
        </p>
        <div className="compte-actions">
          <button className="btn btn-primaire" onClick={enregistrerCompte} disabled={enCours || !nom.trim()}>
            <Save size={16} />
            {enCours ? 'Enregistrement…' : 'Enregistrer sur mon compte'}
          </button>
          <button className="btn btn-deconnexion" type="button" onClick={() => void deconnexion()}><LogOut size={16} />Se déconnecter</button>
        </div>
      </Carte>
    </>
  );
}
