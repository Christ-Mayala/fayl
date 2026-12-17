import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { FournisseurAuth } from './lib/auth';
import { appliquerPreferences, lirePreferences } from './lib/preferences';
import { enregistrerServiceWorker } from './lib/pwa';
import './styles/app.css';

appliquerPreferences(lirePreferences());
enregistrerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <FournisseurAuth>
        <App />
      </FournisseurAuth>
    </BrowserRouter>
  </React.StrictMode>
);
