import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LayoutApp } from './composants/Layout';
import { ErrorBoundary, Spinner } from './composants/ErrorBoundary';
import { useAuth } from './lib/auth';

const Vitrine = lazy(() => import('./pages/Vitrine'));
const Connexion = lazy(() => import('./pages/Connexion'));
const Inscription = lazy(() => import('./pages/Inscription'));
const VerifierEmail = lazy(() => import('./pages/VerifierEmail'));
const MotDePasseOublie = lazy(() => import('./pages/MotDePasseOublie'));
const ReinitialiserMotDePasse = lazy(() => import('./pages/ReinitialiserMotDePasse'));
const Legal = lazy(() => import('./pages/Legal'));
const Dashboard = lazy(() => import('./app/Dashboard'));
const Images = lazy(() => import('./app/Images'));
const Pdf = lazy(() => import('./app/Pdf'));
const Lecture = lazy(() => import('./app/Lecture'));
const Cv = lazy(() => import('./app/Cv'));
const Donnees = lazy(() => import('./app/Donnees'));
const Office = lazy(() => import('./app/Office'));
const Scanner = lazy(() => import('./app/Scanner'));
const AudioVideo = lazy(() => import('./app/AudioVideo'));
const Identite = lazy(() => import('./app/Identite'));
const Floutage = lazy(() => import('./app/Floutage'));
const Pipelines = lazy(() => import('./app/Pipelines'));
const Historique = lazy(() => import('./app/Historique'));
const Preferences = lazy(() => import('./app/Preferences'));
const Installer = lazy(() => import('./app/Installer'));
const Aide = lazy(() => import('./app/Aide'));

function Protege({ children }: { children: React.ReactNode }) {
  const { utilisateur, chargement } = useAuth();
  const location = useLocation();
  if (chargement) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--texte-doux)' }}>
        Chargement de Fayl…
      </div>
    );
  }
  if (!utilisateur) return <Navigate to="/connexion" state={{ depuis: location.pathname }} replace />;
  return <LayoutApp>{children}</LayoutApp>;
}

function Fallback() {
  return <Spinner libelle="Chargement de Fayl…" />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Fallback />}>
        <Routes>
        <Route path="/" element={<Vitrine />} />
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/inscription" element={<Inscription />} />
        <Route path="/verifier-email" element={<VerifierEmail />} />
        <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
        <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
        <Route path="/legal" element={<Legal />} />
        <Route path="/legal/:section" element={<Legal />} />

        <Route path="/app" element={<Protege><Dashboard /></Protege>} />
        <Route path="/app/images" element={<Protege><Images /></Protege>} />
        <Route path="/app/pdf" element={<Protege><Pdf /></Protege>} />
        <Route path="/app/lecture" element={<Protege><Lecture /></Protege>} />
        <Route path="/app/cv" element={<Protege><Cv /></Protege>} />
        <Route path="/app/donnees" element={<Protege><Donnees /></Protege>} />
        <Route path="/app/office" element={<Protege><Office /></Protege>} />
        <Route path="/app/scanner" element={<Protege><Scanner /></Protege>} />
        <Route path="/app/audio" element={<Protege><AudioVideo mode="audio" /></Protege>} />
        <Route path="/app/video" element={<Protege><AudioVideo mode="video" /></Protege>} />
        <Route path="/app/identite" element={<Protege><Identite /></Protege>} />
        <Route path="/app/floutage" element={<Protege><Floutage /></Protege>} />
        <Route path="/app/pipelines" element={<Protege><Pipelines /></Protege>} />
        <Route path="/app/historique" element={<Protege><Historique /></Protege>} />
        <Route path="/app/preferences" element={<Protege><Preferences /></Protege>} />
        <Route path="/app/installer" element={<Protege><Installer /></Protege>} />
        <Route path="/app/aide" element={<Protege><Aide /></Protege>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}