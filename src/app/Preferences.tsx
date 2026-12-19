import { useEffect, useState } from 'react';
import { Download, LogOut, Mail, Save, Upload, UserRound } from 'lucide-react';
import { Carte, Champ, Message } from '../composants';
import { apiMajProfil } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatTaille } from '../lib/format';
import { chargerHistorique, effacerHistorique, importerHistorique, lireHistorique } from '../lib/historique';
import { lireCvs } from '../outils/cv';
import { telechargerTexte } from '../lib/format';
import { lirePreferences } from '../lib/preferences';
import { usePreferences, type Theme } from '../lib/preferences';
import { useT } from '../lib/i18n';

export default function Preferences() {
  const t = useT();
  const { preferences, enregistrer } = usePreferences();
  const { utilisateur, majUtilisateur, deconnexion } = useAuth();
  const [nom, setNom] = useState(utilisateur?.name || '');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [tailleHistorique, setTailleHistorique] = useState(() => lireHistorique().length);
  useEffect(() => { chargerHistorique().then((l) => setTailleHistorique(l.length)); }, []);
  const [messageDonnees, setMessageDonnees] = useState('');
  const [erreurDonnees, setErreurDonnees] = useState('');

  const exporterDonnees = () => {
    const sauvegarde = {
      version: 1,
      date: new Date().toISOString(),
      cvs: lireCvs(),
      historique: lireHistorique(),
      preferences: lirePreferences(),
    };
    telechargerTexte(JSON.stringify(sauvegarde, null, 2), 'fayl-sauvegarde.json', 'application/json');
    setMessageDonnees(t('preferences.donneesExportees'));
    setTimeout(() => setMessageDonnees(''), 2500);
  };

  const importerDonnees = async (fichier: File) => {
    setErreurDonnees('');
    setMessageDonnees('');
    try {
      const data = JSON.parse(await fichier.text());
      if (!data || typeof data !== 'object') throw new Error('invalid');
      if (Array.isArray(data.cvs)) localStorage.setItem('fayl_cv', JSON.stringify(data.cvs));
      if (Array.isArray(data.historique)) importerHistorique(data.historique);
      if (data.preferences && typeof data.preferences === 'object') {
        localStorage.setItem('fayl_preferences', JSON.stringify(data.preferences));
        window.dispatchEvent(new CustomEvent('fayl:preferences'));
      }
      setMessageDonnees(t('preferences.donneesImportees'));
      setTimeout(() => setMessageDonnees(''), 2500);
    } catch {
      setErreurDonnees(t('preferences.donneesInvalides'));
    }
  };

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
      setMessage(t('preferences.profilEnregistre'));
    } catch (e) {
      setErreur((e as Error).message || t('preferences.enregistrementImpossible'));
    } finally {
      setEnCours(false);
    }
  };

  const choixTheme: { id: Theme; libelle: string; description: string }[] = [
    { id: 'clair', libelle: t('preferences.themeClair'), description: t('preferences.themeClairDesc') },
    { id: 'sombre', libelle: t('preferences.themeSombre'), description: t('preferences.themeSombreDesc') },
    { id: 'auto', libelle: t('preferences.themeAuto'), description: t('preferences.themeAutoDesc') },
  ];

  return (
    <>
      <Carte titre={t('preferences.apparence')} sousTitre={t('preferences.apparenceSousTitre')}>
        <div className="grille-3">
          {choixTheme.map((th) => (
            <button
              key={th.id}
              type="button"
              onClick={() => enregistrer({ ...preferences, theme: th.id })}
              className="pipeline-carte"
              style={{
                cursor: 'pointer',
                textAlign: 'left',
                borderColor: preferences.theme === th.id ? 'var(--violet)' : undefined,
                background: preferences.theme === th.id ? 'var(--violet-doux)' : undefined,
              }}
            >
              <strong>{th.libelle}</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--texte-doux)' }}>{th.description}</span>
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
          <span className="champ-etiquette">{t('preferences.reduireAnimations')}</span>
        </label>
        <Champ etiquette={t('preferences.langue')}>
          <select value={preferences.langue} disabled>
            <option value="fr">{t('preferences.francais')}</option>
          </select>
        </Champ>
      </Carte>

      <Carte titre={t('preferences.reglagesOutils')} sousTitre={t('preferences.reglagesSousTitre')}>
        <div className="grille-champs">
          <label className="champ">
            <span className="champ-etiquette">{t('preferences.qualiteImage')}</span>
            <input
              type="number"
              min={20}
              max={95}
              value={reglages['image.qualite'] ?? 72}
              onChange={(e) => majReglage('image.qualite', Number(e.target.value))}
            />
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('preferences.resolutionIdentite')}</span>
            <select value={reglages['identite.dpi'] ?? 300} onChange={(e) => majReglage('identite.dpi', Number(e.target.value))}>
              <option value={300}>300</option>
              <option value={600}>600</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('preferences.tailleTexteLecture')}</span>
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

      <Carte titre={t('preferences.donneesTitre')} sousTitre={t('preferences.donneesSousTitre')}>
        {messageDonnees && <Message type="succes">{messageDonnees}</Message>}
        {erreurDonnees && <Message type="erreur">{erreurDonnees}</Message>}
        <div className="compte-actions" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-primaire" type="button" onClick={exporterDonnees}>
            <Download size={16} />
            {t('preferences.exporterDonnees')}
          </button>
          <label className="btn btn-secondaire" style={{ cursor: 'pointer' }}>
            <Upload size={16} />
            {t('preferences.importerDonnees')}
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) await importerDonnees(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem', marginTop: '0.8rem' }}>
          {t('preferences.restaurerSauvegarde')}
        </p>
      </Carte>

      <Carte titre={t('preferences.historiqueLocal')} sousTitre={`${tailleHistorique} ${t('preferences.actionsEnregistrees')}`}>
        <p style={{ color: 'var(--texte-doux)', fontSize: '0.9rem' }}>
          {t('preferences.historiqueTexte')}
        </p>
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => {
            if (confirm(t('preferences.effacerConfirm'))) effacerHistorique();
          }}
          disabled={!tailleHistorique}
        >
          {t('preferences.effacerHistorique')}
        </button>
      </Carte>

      <Carte titre={t('preferences.monCompte')} sousTitre={t('preferences.monCompteSousTitre')}>
        {message && <Message type="succes">{message}</Message>}
        {erreur && <Message type="erreur">{erreur}</Message>}
        <div className="compte-identite"><span><UserRound size={19} /></span><div><strong>{utilisateur?.name || t('preferences.tonProfil')}</strong><small>{t('preferences.compteFayl')}</small></div></div>
        <Champ etiquette={t('preferences.nomAffiche')}>
          <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} />
        </Champ>
        <label className="champ">
          <span className="champ-etiquette">{t('preferences.adresseEmail')}</span>
          <span className="compte-email"><Mail size={16} /><input type="email" value={utilisateur?.email || ''} readOnly aria-label={t('preferences.ariaAdresseEmail')} /></span>
        </label>
        <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
          {t('preferences.themeSynchronise')}
        </p>
        <div className="compte-actions">
          <button className="btn btn-primaire" onClick={enregistrerCompte} disabled={enCours || !nom.trim()}>
            <Save size={16} />
            {enCours ? t('preferences.enregistrementEnCours') : t('preferences.enregistrerCompte')}
          </button>
          <button className="btn btn-deconnexion" type="button" onClick={() => void deconnexion()}><LogOut size={16} />{t('preferences.seDeconnecter')}</button>
        </div>
      </Carte>
    </>
  );
}
