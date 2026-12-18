import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import App from './App';
import { FournisseurAuth } from './lib/auth';
import { FournisseurI18n } from './lib/i18n';
import { appliquerPreferences, lirePreferences } from './lib/preferences';
import { enregistrerServiceWorker } from './lib/pwa';
import './styles/app.css';

appliquerPreferences(lirePreferences());

const dsn = import.meta.env.VITE_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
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
