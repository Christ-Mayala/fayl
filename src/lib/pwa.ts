import { useEffect, useState } from 'react';

interface EvenementInstallation extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let evenementInstallation: EvenementInstallation | null = null;
let dejaEcoute = false;

const ecouter = () => {
  if (dejaEcoute || typeof window === 'undefined') return;
  dejaEcoute = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    evenementInstallation = e as EvenementInstallation;
    window.dispatchEvent(new CustomEvent('fayl:installation-prete'));
  });
  window.addEventListener('appinstalled', () => {
    evenementInstallation = null;
    window.dispatchEvent(new CustomEvent('fayl:installation-prete'));
  });
};

export const enregistrerServiceWorker = () => {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // PWA facultative : l'application fonctionne sans
    });
  });
};

ecouter();

export const utiliserInstallation = () => {
  const [peutInstaller, setPeutInstaller] = useState(Boolean(evenementInstallation));
  const [installe, setInstalle] = useState(
    typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches
  );

  useEffect(() => {
    const maj = () => {
      setPeutInstaller(Boolean(evenementInstallation));
      setInstalle(window.matchMedia?.('(display-mode: standalone)').matches ?? false);
    };
    window.addEventListener('fayl:installation-prete', maj);
    return () => window.removeEventListener('fayl:installation-prete', maj);
  }, []);

  const installer = async () => {
    if (!evenementInstallation) return false;
    await evenementInstallation.prompt();
    const choix = await evenementInstallation.userChoice;
    if (choix.outcome === 'accepted') {
      evenementInstallation = null;
      setPeutInstaller(false);
      setInstalle(true);
      return true;
    }
    return false;
  };

  return { peutInstaller, installe, installer };
};
