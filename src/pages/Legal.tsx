import { Link, Navigate, useParams } from 'react-router-dom';

export default function Legal() {
  const { section } = useParams();
  if (section === 'confidentialite') return <Confidentialite />;
  if (section === 'mentions-legales') return <Mentions />;
  if (section) return <Navigate to="/legal" replace />;
  return <Informations />;
}

function Coquille({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="vitrine-entete">
        <div className="vitrine-barre">
          <Link to="/" className="logo">
            <span className="logo-marque">F</span> Fayl
          </Link>
          <nav className="vitrine-nav">
            <Link to="/legal">Informations légales</Link>
            <Link to="/legal/confidentialite">Confidentialité</Link>
            <Link to="/legal/mentions-legales">Mentions légales</Link>
            <Link to="/" className="btn btn-secondaire btn-petit">
              Accueil
            </Link>
          </nav>
        </div>
      </header>
      <main className="conteneur" style={{ padding: '2.5rem 0', maxWidth: 820, flex: 1 }}>
        <h1 style={{ fontSize: '2rem' }}>{titre}</h1>
        <div style={{ color: 'var(--texte-doux)', lineHeight: 1.75 }}>{children}</div>
      </main>
      <footer className="pied">
        <div className="conteneur">© {new Date().getFullYear()} Fayl — conçu à Brazzaville, Congo.</div>
      </footer>
    </div>
  );
}

function Informations() {
  return (
    <Coquille titre="Informations légales">
      <p>Fayl est une plateforme d’outils pour préparer vos fichiers. Elle est éditée par Christ Gottlib MAYALA, développeur à Brazzaville (Congo).</p>
      <p>Cette page rassemble les documents qui encadrent l’utilisation du service :</p>
      <ul>
        <li><Link to="/legal/confidentialite">Politique de confidentialité</Link> : quelles données sont traitées, où elles restent et comment les effacer.</li>
        <li><Link to="/legal/mentions-legales">Mentions légales</Link> : édition, hébergement et responsabilités.</li>
      </ul>
    </Coquille>
  );
}

function Confidentialite() {
  return (
    <Coquille titre="Politique de confidentialité">
      <p><strong>Principe :</strong> vos fichiers restent sur votre appareil. Les outils de Fayl (images, PDF, lecture, données, audio, vidéo, scanner, identité, floutage, CV, pipelines) s’exécutent dans votre navigateur. Aucun de ces fichiers n’est envoyé ni conservé par nos serveurs.</p>
      <h2>Données de compte</h2>
      <p>Pour créer un compte, nous enregistrons votre nom, votre email et un mot de passe haché (bcrypt). Un jeton de session (JWT) permet de vous connecter. Vos préférences (thème, langue, réglages) peuvent aussi être enregistrées sur votre compte.</p>
      <h2>Historique et pipelines</h2>
      <p>L’historique (identifiant court du fichier, outil, tailles, date, statut) et les pipelines restent dans le stockage local de votre navigateur. Ils ne contiennent jamais le fichier lui-même et ne sont pas envoyés sur le serveur. Vous pouvez les effacer dans Préférences.</p>
      <h2>Conversions Office</h2>
      <p>Les conversions Word, Excel ou PowerPoint vers PDF, et PDF vers Word, se font via le service Fayl uniquement après votre accord explicite à chaque envoi. Le fichier est utilisé pour la conversion puis supprimé immédiatement. Seules des informations de journalisation sans le contenu (outil, identifiant court, tailles, date, statut) sont conservées pour le suivi des conversions.</p>
      <h2>Publicité et traçage</h2>
      <p>Aucune publicité. Aucun revendeur de données. Aucun profilage publicitaire.</p>
      <h2>Vos droits</h2>
      <p>Vous pouvez demander la consultation, la correction ou la suppression de votre compte et des données associées. Écrivez à l’éditeur via les coordonnées des mentions légales.</p>
    </Coquille>
  );
}

function Mentions() {
  return (
    <Coquille titre="Mentions légales">
      <h2>Éditeur</h2>
      <p>Fayl est édité par Christ Gottlib MAYALA, développeur indépendant établi à Brazzaville, République du Congo.</p>
      <h2>Hébergement</h2>
      <p>Le frontend est destiné à être hébergé sur une plateforme d’hébergement statique (Netlify ou Vercel). L’API est destinée à être hébergée sur un service d’hébergement applicatif (Render ou Railway), avec une base de données MongoDB.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Le nom « Fayl », l’interface et les contenus propres à la plateforme sont protégés. Les bibliothèques utilisées (React, Vite, pdf-lib, pdf.js, ffmpeg.wasm, tesseract.js, mammoth, xlsx, jszip, papaparse, marked, browser-image-compression) appartiennent à leurs auteurs respectifs et sont utilisées selon leurs licences.</p>
      <h2>Responsabilité</h2>
      <p>Les outils sont fournis tels quels. Vérifiez toujours le résultat d’un traitement avant de l’utiliser dans un cadre officiel (dossier administratif, concours, pièce d’identité).</p>
      <h2>Contact</h2>
      <p>Pour toute question, utilisez les coordonnées communiquées par l’éditeur lors de la mise en ligne.</p>
    </Coquille>
  );
}
