import { useEffect, useState } from 'react';

export type Theme = 'clair' | 'sombre' | 'auto';

export interface Preferences {
  theme: Theme;
  animationsReduites: boolean;
  langue: 'fr';
  reglages: Record<string, unknown>;
}

const CLE = 'fayl_preferences';
const DEFAUT: Preferences = { theme: 'sombre', animationsReduites: false, langue: 'fr', reglages: {} };

export const lirePreferences = (): Preferences => {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return { ...DEFAUT };
    const p = JSON.parse(brut) as Partial<Preferences>;
    return {
      theme: p.theme === 'clair' || p.theme === 'sombre' || p.theme === 'auto' ? p.theme : 'sombre',
      animationsReduites: Boolean(p.animationsReduites),
      langue: 'fr',
      reglages: p.reglages && typeof p.reglages === 'object' ? p.reglages : {},
    };
  } catch {
    return { ...DEFAUT };
  }
};

export const appliquerPreferences = (p: Preferences) => {
  const racine = document.documentElement;
  const sombreSysteme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const effectif = p.theme === 'auto' ? (sombreSysteme ? 'sombre' : 'clair') : p.theme;
  racine.dataset.theme = effectif;
  racine.dataset.themeChoisi = p.theme;
  racine.classList.toggle('animations-reduites', p.animationsReduites);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectif === 'sombre' ? '#1a1020' : '#65267F');
};

export const ecrirePreferences = (p: Preferences) => {
  try {
    localStorage.setItem(CLE, JSON.stringify(p));
  } catch {
    // ignore
  }
  appliquerPreferences(p);
  window.dispatchEvent(new CustomEvent('fayl:preferences'));
};

export const usePreferences = () => {
  const [preferences, setPreferences] = useState<Preferences>(() => lirePreferences());

  useEffect(() => {
    const maj = () => setPreferences(lirePreferences());
    window.addEventListener('fayl:preferences', maj);
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const majSysteme = () => appliquerPreferences(lirePreferences());
    media?.addEventListener?.('change', majSysteme);
    return () => {
      window.removeEventListener('fayl:preferences', maj);
      media?.removeEventListener?.('change', majSysteme);
    };
  }, []);

  const enregistrer = (p: Preferences) => {
    ecrirePreferences(p);
    setPreferences(p);
  };

  return { preferences, enregistrer };
};

export const reglageDefaut = <T,>(cle: string, fallback: T): T => {
  const p = lirePreferences();
  return (p.reglages[cle] as T | undefined) ?? fallback;
};

export const enregistrerReglageDefaut = (cle: string, valeur: unknown) => {
  const p = lirePreferences();
  ecrirePreferences({ ...p, reglages: { ...p.reglages, [cle]: valeur } });
};
