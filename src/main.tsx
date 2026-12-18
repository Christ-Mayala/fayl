import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { signalerErreurClient } from './lib/rapportErreur';
import { FournisseurAuth } from './lib/auth';
import { FournisseurI18n } from './lib/i18n';
import { appliquerPreferences, lirePreferences } from './lib/preferences';
import { enregistrerServiceWorker } from './lib/pwa';
import './styles/app.css';

appliquerPreferences(lirePreferences());

// Capture globale des erreurs non interceptées (tout le front).
if (typeof window !== 'undefined') {
  window.addEventListener('error', (e) => {
    signalerErreurClient({
      message: e?.message || 'Erreur globale',
      stack: e?.error?.stack,
      fatal: false,
    });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const raison = e?.reason;
    signalerErreurClient({
      message: (raison && (raison.message || String(raison))) || 'Promise rejetée non gérée',
      stack: raison?.stack,
      fatal: false,
    });
  });
}

enregistrerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <FournisseurI18n>
        <FournisseurAuth>
          <App />
        </FournisseurAuth>
      </FournisseurI18n>
    </BrowserRouter>
  </React.StrictMode>
);
