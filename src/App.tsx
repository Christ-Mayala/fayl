import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Vitrine from './pages/Vitrine';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import VerifierEmail from './pages/VerifierEmail';
import MotDePasseOublie from './pages/MotDePasseOublie';
import ReinitialiserMotDePasse from './pages/ReinitialiserMotDePasse';
import Legal from './pages/Legal';
import { LayoutApp } from './composants/Layout';
import { useAuth } from './lib/auth';
import Dashboard from './app/Dashboard';
import Images from './app/Images';
import Pdf from './app/Pdf';
import Lecture from './app/Lecture';
import Cv from './app/Cv';
import Donnees from './app/Donnees';
import Office from './app/Office';
import Scanner from './app/Scanner';
import AudioVideo from './app/AudioVideo';
import Identite from './app/Identite';
import Floutage from './app/Floutage';
import Pipelines from './app/Pipelines';
import Historique from './app/Historique';
import Preferences from './app/Preferences';
import Installer from './app/Installer';
import Aide from './app/Aide';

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

export default function App() {
  return (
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
  );
}
