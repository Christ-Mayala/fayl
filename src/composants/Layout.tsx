import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Images,
  FileText,
  ScanText,
  Contact,
  EyeOff,
  BookOpen,
  Table2,
  Music2,
  Video,
  FilePen,
  Building2,
  History,
  Settings,
  Smartphone,
  HelpCircle,
  Globe,
  Menu,
  X,
  Sun,
  Moon,
  Download,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { utiliserInstallation } from '../lib/pwa';
import { apiRenvoyerVerification } from '../lib/api';
import { Message } from '.';
import { appliquerPreferences, lirePreferences, usePreferences } from '../lib/preferences';

type Lien = { to: string; icone: LucideIcon; libelle: string; fin?: boolean };

const LIENS: { groupe: string; liens: Lien[] }[] = [
  {
    groupe: 'Espace',
    liens: [
      { to: '/app', icone: LayoutDashboard, libelle: 'Tableau de bord', fin: true },
      { to: '/app/pipelines', icone: Zap, libelle: 'Pipelines' },
    ],
  },
  {
    groupe: 'Préparer',
    liens: [
      { to: '/app/images', icone: Images, libelle: 'Images' },
      { to: '/app/pdf', icone: FileText, libelle: 'PDF' },
      { to: '/app/scanner', icone: ScanText, libelle: 'Scanner et OCR' },
      { to: '/app/identite', icone: Contact, libelle: 'Photo d’identité' },
      { to: '/app/floutage', icone: EyeOff, libelle: 'Floutage et métadonnées' },
    ],
  },
  {
    groupe: 'Consulter et convertir',
    liens: [
      { to: '/app/lecture', icone: BookOpen, libelle: 'Lecture' },
      { to: '/app/donnees', icone: Table2, libelle: 'Données' },
      { to: '/app/audio', icone: Music2, libelle: 'Audio' },
      { to: '/app/video', icone: Video, libelle: 'Vidéo' },
      { to: '/app/cv', icone: FilePen, libelle: 'CV' },
      { to: '/app/office', icone: Building2, libelle: 'Documents Office' },
    ],
  },
  {
    groupe: 'Mon compte',
    liens: [
      { to: '/app/historique', icone: History, libelle: 'Historique' },
      { to: '/app/preferences', icone: Settings, libelle: 'Préférences' },
      { to: '/app/installer', icone: Smartphone, libelle: 'Installer l’app' },
      { to: '/app/aide', icone: HelpCircle, libelle: 'Aide' },
    ],
  },
];

const TITRES: Record<string, string> = {
  '/app': 'Tableau de bord',
  '/app/images': 'Images',
  '/app/pdf': 'PDF',
  '/app/lecture': 'Lecture universelle',
  '/app/cv': 'Mes CV',
  '/app/donnees': 'Données',
  '/app/office': 'Documents Office',
  '/app/scanner': 'Scanner et OCR',
  '/app/audio': 'Audio',
  '/app/video': 'Vidéo',
  '/app/identite': 'Photo d’identité',
  '/app/floutage': 'Floutage et métadonnées',
  '/app/pipelines': 'Pipelines',
  '/app/historique': 'Historique',
  '/app/preferences': 'Préférences',
  '/app/installer': 'Installer Fayl',
  '/app/aide': 'Aide',
};

export function LayoutApp({ children }: { children: ReactNode }) {
  const { utilisateur, deconnexion } = useAuth();
  const { preferences, enregistrer } = usePreferences();
  const { peutInstaller, installer } = utiliserInstallation();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [renvoi, setRenvoi] = useState('');
  const [renvoiErreur, setRenvoiErreur] = useState('');
  const location = useLocation();

  useEffect(() => {
    appliquerPreferences(lirePreferences());
  }, []);
  useEffect(() => {
    setMenuOuvert(false);
  }, [location.pathname]);

  const themeEffectif = document.documentElement.dataset.theme === 'sombre' ? 'sombre' : 'clair';
  const basculerTheme = () => {
    enregistrer({ ...preferences, theme: themeEffectif === 'sombre' ? 'clair' : 'sombre' });
  };

  const titre = TITRES[location.pathname] || 'Fayl';
  const initiales = (utilisateur?.name || 'F')
    .split(/\s+/)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('');

  return (
    <div className="app-coquille">
      <a className="skip-link" href="#contenu-principal">Aller au contenu principal</a>
      <div
        className={`menu-mobile-voile ${menuOuvert ? 'affiche' : ''}`}
        onClick={() => setMenuOuvert(false)}
        role="presentation"
      />
      <aside className={`app-laterale ${menuOuvert ? 'ouverte' : ''}`} aria-label="Navigation Fayl">
        <div className="laterale-haut">
          <Link to="/app" className="logo">
            <span className="logo-marque">F</span> Fayl
          </Link>
          <button
            className="btn btn-fantome btn-petit laterale-fermer"
            onClick={() => setMenuOuvert(false)}
            aria-label="Fermer le menu"
            type="button"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="laterale-nav">
          {LIENS.map((groupe) => (
            <div key={groupe.groupe}>
              <div className="laterale-groupe">{groupe.groupe}</div>
              {groupe.liens.map((l) => {
                const Icone = l.icone;
                return (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.fin}
                    className={({ isActive }) => `lien-laterale ${isActive ? 'actif' : ''}`}
                  >
                    <span className="ico" aria-hidden>
                      <Icone size={17} strokeWidth={1.75} />
                    </span>
                    {l.libelle}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="laterale-pied">
          <Link to="/" className="lien-laterale">
            <span className="ico" aria-hidden>
              <Globe size={17} strokeWidth={1.75} />
            </span>
            Voir le site
          </Link>
          <button
            className="btn btn-fantome btn-petit deconnexion-mobile sidebar-signout"
            onClick={deconnexion}
            type="button"
          >
            <LogOut size={15} />
            Se déconnecter
          </button>
        </div>
      </aside>

      <div className="app-principal">
        <header className="app-entete">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              className="btn btn-fantome btn-petit app-burger"
              onClick={() => setMenuOuvert((v) => !v)}
              aria-label="Ouvrir le menu"
              type="button"
            >
              <Menu size={18} />
            </button>
            <h1>{titre}</h1>
          </div>
          <div className="app-entete-actions">
            {peutInstaller && (
              <button className="btn btn-secondaire btn-petit" onClick={() => installer()} type="button">
                <Download size={15} />
                Installer
              </button>
            )}
            <button
              className="btn btn-fantome btn-petit bouton-icone"
              onClick={basculerTheme}
              aria-label="Changer de thème"
              title="Changer de thème"
              type="button"
            >
              {themeEffectif === 'sombre' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link to="/app/preferences" className="avatar" title={utilisateur?.name || 'Mon compte'}>
              {initiales}
            </Link>
          </div>
        </header>
        <main id="contenu-principal" className="app-contenu" tabIndex={-1}>
          {utilisateur?.emailVerified === false && (
            <div style={{ marginBottom: '1rem' }}>
              <Message type="avertissement">
                Ton adresse email ({utilisateur.email}) n’est pas encore confirmée.{' '}
                <button
                  type="button"
                  className="btn btn-secondaire btn-petit"
                  disabled={!!renvoi}
                  onClick={async () => {
                    setRenvoiErreur('');
                    try {
                      await apiRenvoyerVerification(utilisateur.email);
                      setRenvoi('Email de vérification renvoyé.');
                    } catch (e) {
                      setRenvoiErreur((e as Error).message || 'Envoi impossible.');
                    }
                  }}
                >
                  {renvoi ? 'Email renvoyé' : 'Renvoyer l’email'}
                </button>{' '}
                {renvoiErreur && <span>{renvoiErreur}</span>}
              </Message>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
