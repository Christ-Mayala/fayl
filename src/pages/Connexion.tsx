import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Bouton, Champ, Message } from '../composants';

export function PanneauAuth({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div className="auth-panneau">
      <Link to="/" className="logo">
        <span className="logo-marque">F</span> Fayl
      </Link>
      <div>
        <h2>{titre}</h2>
        <p>{texte}</p>
      </div>
      <p style={{ fontSize: '0.82rem' }}>Traitement local d’abord. Compte sécurisé par JWT. Aucun fichier conservé.</p>
    </div>
  );
}

export default function Connexion() {
  const { connexion, utilisateur } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  if (utilisateur) return <Navigate to="/app" replace />;

  const soumettre = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      await connexion(email.trim(), password);
      const dest = (location.state as { depuis?: string } | null)?.depuis || '/app';
      navigate(dest, { replace: true });
    } catch (err) {
      setErreur((err as Error).message || 'Connexion impossible.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth titre="Content de te revoir." texte="Retrouve tes outils, ton historique et tes préférences en un instant." />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>Connexion</h1>
          <p className="mene">Entre ton email et ton mot de passe pour ouvrir ton espace Fayl.</p>
          {erreur && <Message type="erreur">{erreur}</Message>}
          <Champ etiquette="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" required autoComplete="email" />
          </Champ>
          <Champ etiquette="Mot de passe">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
          </Champ>
          <p className="auth-pied" style={{ marginTop: '-0.4rem' }}>
            <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
          </p>
          {erreur && /email/i.test(erreur) && (
            <p className="auth-pied">
              <Link to={`/verifier-email?email=${encodeURIComponent(email.trim())}`}>Renvoyer l’email de vérification</Link>
            </p>
          )}
          <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
            {enCours ? 'Connexion…' : 'Se connecter'}
          </Bouton>
          <p className="auth-pied">
            Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
          </p>
          <p className="auth-pied">
            <Link to="/">← Retour à l’accueil</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
