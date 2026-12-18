import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Langue = 'fr' | 'en';

const DICTIONNAIRES: Record<Langue, Record<string, string>> = {
  fr: {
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