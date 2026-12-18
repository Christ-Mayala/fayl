import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Langue = 'fr' | 'en';

const DICTIONNAIRES: Record<Langue, Record<string, string>> = {
  fr: {
    // Commun
    'commun.retourAccueil': '← Retour à l’accueil',
    'commun.chargement': 'Chargement…',
    // Navigation
    'nav.tableauDeBord': 'Tableau de bord',
    'nav.pipelines': 'Pipelines',
    'nav.images': 'Images',
    'nav.pdf': 'PDF',
    'nav.scanner': 'Scanner et OCR',
    'nav.identite': 'Photo d’identité',
    'nav.floutage': 'Floutage et métadonnées',
    'nav.lecture': 'Lecture',
    'nav.donnees': 'Données',
    'nav.audio': 'Audio',
    'nav.video': 'Vidéo',
    'nav.cv': 'CV',
    'nav.office': 'Documents Office',
    'nav.historique': 'Historique',
    'nav.preferences': 'Préférences',
    'nav.installer': 'Installer l’app',
    'nav.aide': 'Aide',
    'nav.voirSite': 'Voir le site',
    'nav.deconnexion': 'Se déconnecter',
    'nav.menu': 'Ouvrir le menu',
    'nav.fermerMenu': 'Fermer le menu',
    'nav.changerTheme': 'Changer de thème',
    'nav.changerLangue': 'Changer de langue',
    'nav.groupeEspace': 'Espace',
    'nav.groupePreparer': 'Préparer',
    'nav.groupeConsulter': 'Consulter et convertir',
    'nav.groupeCompte': 'Mon compte',
    // Auth
    'auth.connexion': 'Connexion',
    'auth.inscription': 'Créer mon compte',
    'auth.email': 'Email',
    'auth.motDePasse': 'Mot de passe',
    'auth.nomComplet': 'Nom complet',
    'auth.confirmer': 'Confirmer',
    'auth.seConnecter': 'Se connecter',
    'auth.creerCompte': 'Créer mon compte',
    'auth.motDePasseOublie': 'Mot de passe oublié ?',
    'auth.renvoyerVerification': 'Renvoyer l’email de vérification',
    'auth.pasDeCompte': 'Pas encore de compte ?',
    'auth.dejaInscrit': 'Déjà inscrit ?',
    'auth.erreurConnexion': 'Connexion impossible.',
    'auth.erreurInscription': 'Inscription impossible.',
    'auth.connexionEnCours': 'Connexion…',
    'auth.creationEnCours': 'Création…',
    'auth.titreConnexion': 'Content de te revoir.',
    'auth.texteConnexion': 'Retrouve tes outils, ton historique et tes préférences en un instant.',
    'auth.titreInscription': 'Prépare tes fichiers sans effort.',
    'auth.texteInscription': 'Crée ton compte gratuit et retrouve tous les outils Fayl sur ton téléphone et ton ordinateur.',
    'auth.meneConnexion': 'Entre ton email et ton mot de passe pour ouvrir ton espace Fayl.',
    'auth.meneInscription': 'Gratuit, sans publicité. Quelques secondes suffisent.',
    'auth.minCaracteres': '8 caractères minimum',
    'auth.erreurMdpCourt': 'Le mot de passe doit contenir au moins 8 caractères.',
    'auth.erreurMdpDifferents': 'Les deux mots de passe ne correspondent pas.',
    'auth.accepterConditions': 'En créant un compte, tu acceptes nos',
    'auth.mentionsLegales': 'mentions légales',
    'auth.politiqueConfidentialite': 'politique de confidentialité',
    'auth.traitementLocal': 'Traitement local d’abord. Compte sécurisé par JWT. Aucun fichier conservé.',
    'auth.emailNonConfirmePrefix': 'Ton adresse email',
    'auth.emailNonConfirmeSuffix': 'n’est pas encore confirmée.',
    'auth.emailRenvoye': 'Email de vérification renvoyé.',
    'auth.envoiImpossible': 'Envoi impossible.',
    'auth.emailRenvoyeCourt': 'Email renvoyé',
    'auth.renvoyerEmail': 'Renvoyer l’email',
    'nav.connexion': 'Connexion',
    'nav.commencer': 'Commencer',
    'nav.monEspace': 'Mon espace',
    'hero.badge': 'Traitement privé sur ton appareil',
    'hero.titre': 'Prépare tes fichiers.\nGarde la main.',
    'hero.mene': 'Images, PDF, documents, tableaux, audio et vidéo : les outils du quotidien dans un seul espace. La plupart des traitements restent dans ton navigateur.',
    'hero.cta.inscription': 'Créer mon compte gratuit',
    'hero.cta.outils': 'Voir les outils',
    'hero.cta.espace': 'Ouvrir mon espace',
    'hero.gratuit': 'Gratuit, sans publicité. Aucun fichier conservé.',
    'a11y.allerContenu': 'Aller au contenu principal',
  },
  en: {
    'nav.connexion': 'Sign in',
    'nav.commencer': 'Get started',
    'nav.monEspace': 'My space',
    'hero.badge': 'Private processing on your device',
    'hero.titre': 'Prepare your files.\nStay in control.',
    'hero.mene': 'Images, PDF, documents, spreadsheets, audio and video: everyday tools in one place. Most processing stays in your browser.',
    'hero.cta.inscription': 'Create a free account',
    'hero.cta.outils': 'See the tools',
    'hero.cta.espace': 'Open my space',
    'hero.gratuit': 'Free, no ads. No file kept.',
    'a11y.allerContenu': 'Skip to main content',
    // Commun
    'commun.retourAccueil': '← Back to home',
    'commun.chargement': 'Loading…',
    // Navigation
    'nav.tableauDeBord': 'Dashboard',
    'nav.pipelines': 'Pipelines',
    'nav.images': 'Images',
    'nav.pdf': 'PDF',
    'nav.scanner': 'Scanner and OCR',
    'nav.identite': 'ID photo',
    'nav.floutage': 'Blur and metadata',
    'nav.lecture': 'Reader',
    'nav.donnees': 'Data',
    'nav.audio': 'Audio',
    'nav.video': 'Video',
    'nav.cv': 'Resume',
    'nav.office': 'Office documents',
    'nav.historique': 'History',
    'nav.preferences': 'Preferences',
    'nav.installer': 'Install the app',
    'nav.aide': 'Help',
    'nav.voirSite': 'View site',
    'nav.deconnexion': 'Sign out',
    'nav.menu': 'Open menu',
    'nav.fermerMenu': 'Close menu',
    'nav.changerTheme': 'Change theme',
    'nav.changerLangue': 'Change language',
    'nav.groupeEspace': 'Space',
    'nav.groupePreparer': 'Prepare',
    'nav.groupeConsulter': 'View and convert',
    'nav.groupeCompte': 'My account',
    // Auth
    'auth.connexion': 'Sign in',
    'auth.inscription': 'Create account',
    'auth.email': 'Email',
    'auth.motDePasse': 'Password',
    'auth.nomComplet': 'Full name',
    'auth.confirmer': 'Confirm',
    'auth.seConnecter': 'Sign in',
    'auth.creerCompte': 'Create my account',
    'auth.motDePasseOublie': 'Forgot password?',
    'auth.renvoyerVerification': 'Resend verification email',
    'auth.pasDeCompte': 'No account yet?',
    'auth.dejaInscrit': 'Already registered?',
    'auth.erreurConnexion': 'Sign in failed.',
    'auth.erreurInscription': 'Sign up failed.',
    'auth.connexionEnCours': 'Signing in…',
    'auth.creationEnCours': 'Creating…',
    'auth.titreConnexion': 'Welcome back.',
    'auth.texteConnexion': 'Find your tools, history and preferences in an instant.',
    'auth.titreInscription': 'Prepare your files without effort.',
    'auth.texteInscription': 'Create your free account and find all Fayl tools on your phone and computer.',
    'auth.meneConnexion': 'Enter your email and password to open your Fayl space.',
    'auth.meneInscription': 'Free, no ads. Takes a few seconds.',
    'auth.minCaracteres': '8 characters minimum',
    'auth.erreurMdpCourt': 'Password must be at least 8 characters.',
    'auth.erreurMdpDifferents': 'The two passwords do not match.',
    'auth.accepterConditions': 'By creating an account, you accept our',
    'auth.mentionsLegales': 'legal notices',
    'auth.politiqueConfidentialite': 'privacy policy',
    'auth.traitementLocal': 'Local processing first. JWT-secured account. No file kept.',
    'auth.emailNonConfirmePrefix': 'Your email address',
    'auth.emailNonConfirmeSuffix': 'is not confirmed yet.',
    'auth.emailRenvoye': 'Verification email sent.',
    'auth.envoiImpossible': 'Sending failed.',
    'auth.emailRenvoyeCourt': 'Email sent',
    'auth.renvoyerEmail': 'Resend email',
  },
};

interface ContexteI18n {
  langue: Langue;
  setLangue: (l: Langue) => void;
  t: (cle: string) => string;
}

const Contexte = createContext<ContexteI18n | null>(null);

const cleStockage = 'fayl_langue';

export function FournisseurI18n({ children }: { children: ReactNode }) {
  const [langue, setLangueEtat] = useState<Langue>(() => {
    try {
      const v = localStorage.getItem(cleStockage);
      return v === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(cleStockage, langue);
    } catch {
      // ignore
    }
    document.documentElement.lang = langue;
  }, [langue]);

  const setLangue = (l: Langue) => setLangueEtat(l);
  const t = (cle: string) => DICTIONNAIRES[langue][cle] ?? cle;

  return <Contexte.Provider value={{ langue, setLangue, t }}>{children}</Contexte.Provider>;
}

export function useI18n() {
  const ctx = useContext(Contexte);
  if (!ctx) throw new Error('useI18n doit être utilisé dans FournisseurI18n');
  return ctx;
}

export function useT() {
  return useI18n().t;
}