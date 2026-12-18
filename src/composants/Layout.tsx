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
import { useT, useI18n } from '../lib/i18n';
import { utiliserInstallation } from '../lib/pwa';
import { apiRenvoyerVerification } from '../lib/api';
import { Message } from '.';
import { appliquerPreferences, lirePreferences, usePreferences } from '../lib/preferences';

type Lien = { to: string; icone: LucideIcon; libelle: string; fin?: boolean };

function creerLiens(t: (k: string) => string): { groupe: string; liens: Lien[] }[] {
  return [
  {
    groupe: t('nav.groupeEspace'),
    liens: [
      { to: '/app', icone: LayoutDashboard, libelle: t('nav.tableauDeBord'), fin: true },
      { to: '/app/pipelines', icone: Zap, libelle: t('nav.pipelines') },
    ],
  },
  {
    groupe: t('nav.groupePreparer'),
    liens: [
      { to: '/app/images', icone: Images, libelle: t('nav.images') },
      { to: '/app/pdf', icone: FileText, libelle: t('nav.pdf') },
      { to: '/app/scanner', icone: ScanText, libelle: t('nav.scanner') },
      { to: '/app/identite', icone: Contact, libelle: t('nav.identite') },
      { to: '/app/floutage', icone: EyeOff, libelle: t('nav.floutage') },
    ],
  },
  {
    groupe: t('nav.groupeConsulter'),
    liens: [
      { to: '/app/lecture', icone: BookOpen, libelle: t('nav.lecture') },
      { to: '/app/donnees', icone: Table2, libelle: t('nav.donnees') },
      { to: '/app/audio', icone: Music2, libelle: t('nav.audio') },
      { to: '/app/video', icone: Video, libelle: t('nav.video') },
      { to: '/app/cv', icone: FilePen, libelle: t('nav.cv') },
      { to: '/app/office', icone: Building2, libelle: t('nav.office') },
    ],
  },
  {
    groupe: t('nav.groupeCompte'),
    liens: [
      { to: '/app/historique', icone: History, libelle: t('nav.historique') },
      { to: '/app/preferences', icone: Settings, libelle: t('nav.preferences') },
      { to: '/app/installer', icone: Smartphone, libelle: t('nav.installer') },
      { to: '/app/aide', icone: HelpCircle, libelle: t('nav.aide') },
    ],
  },
  ];
}

const TITRES_KEYS: Record<string, string> = {
  '/app': 'nav.tableauDeBord',
  '/app/images': 'nav.images',
  '/app/pdf': 'nav.pdf',
  '/app/lecture': 'nav.lecture',
  '/app/cv': 'nav.cv',
  '/app/donnees': 'nav.donnees',
  '/app/office': 'nav.office',
  '/app/scanner': 'nav.scanner',
  '/app/audio': 'nav.audio',
  '/app/video': 'nav.video',
  '/app/identite': 'nav.identite',
  '/app/floutage': 'nav.floutage',
  '/app/pipelines': 'nav.pipelines',
  '/app/historique': 'nav.historique',
  '/app/preferences': 'nav.preferences',
  '/app/installer': 'nav.installer',
  '/app/aide': 'nav.aide',
};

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
  const t = useT();
  const { langue, setLangue } = useI18n();
  const LIENS = creerLiens(t);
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

  const cleTitre = TITRES_KEYS[location.pathname];
  const titre = cleTitre ? t(cleTitre) : 'Fayl';
  const initiales = (utilisateur?.name || 'F')
    .split(/\s+/)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('');

  return (
    <div className="app-coquille">
      <a className="skip-link" href="#contenu-principal">{t('a11y.allerContenu')}</a>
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
            aria-label={t('nav.fermerMenu')}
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
            {t('nav.voirSite')}
          </Link>
          <button
            className="btn btn-fantome btn-petit deconnexion-mobile sidebar-signout"
            onClick={deconnexion}
            type="button"
          >
            <LogOut size={15} />
            {t('nav.deconnexion')}
          </button>
        </div>
      </aside>

      <div className="app-principal">
        <header className="app-entete">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              className="btn btn-fantome btn-petit app-burger"
              onClick={() => setMenuOuvert((v) => !v)}
              aria-label={t('nav.menu')}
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
                {t('nav.installer')}
              </button>
            )}
            <button
              className="btn btn-fantome btn-petit bouton-icone"
              onClick={basculerTheme}
              aria-label={t('nav.changerTheme')}
              title={t('nav.changerTheme')}
              type="button"
            >
              {themeEffectif === 'sombre' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              className="btn btn-fantome btn-petit bouton-icone"
              onClick={() => setLangue(langue === 'fr' ? 'en' : 'fr')}
              aria-label={t('nav.changerLangue')}
              title={t('nav.changerLangue')}
              type="button"
            >
              {langue === 'fr' ? 'EN' : 'FR'}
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
                {t('auth.emailNonConfirmePrefix')} ({utilisateur.email}) {t('auth.emailNonConfirmeSuffix')}{' '}
                <button
                  type="button"
                  className="btn btn-secondaire btn-petit"
                  disabled={!!renvoi}
                  onClick={async () => {
                    setRenvoiErreur('');
                    try {
                      await apiRenvoyerVerification(utilisateur.email);
                      setRenvoi(t('auth.emailRenvoye'));
                    } catch (e) {
                      setRenvoiErreur((e as Error).message || t('auth.envoiImpossible'));
                    }
                  }}
                >
                  {renvoi ? t('auth.emailRenvoyeCourt') : t('auth.renvoyerEmail')}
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
