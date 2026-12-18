import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/i18n';
import { Bouton, Champ, Message } from '../composants';

export function PanneauAuth({ titre, texte }: { titre: string; texte: string }) {
  const t = useT();
  return (
    <div className="auth-panneau">
      <Link to="/" className="logo">
        <span className="logo-marque">F</span> Fayl
      </Link>
      <div>
        <h2>{titre}</h2>
        <p>{texte}</p>
      </div>
      <p style={{ fontSize: '0.82rem' }}>{t('auth.traitementLocal')}</p>
    </div>
  );
}

export default function Connexion() {
  const { connexion, utilisateur } = useAuth();
  const t = useT();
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
      setErreur((err as Error).message || t('auth.erreurConnexion'));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth titre={t('auth.titreConnexion')} texte={t('auth.texteConnexion')} />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>{t('auth.connexion')}</h1>
          <p className="mene">{t('auth.meneConnexion')}</p>
          {erreur && <Message type="erreur">{erreur}</Message>}
          <Champ etiquette={t('auth.email')}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" required autoComplete="email" />
          </Champ>
          <Champ etiquette={t('auth.motDePasse')}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="current-password" />
          </Champ>
          <p className="auth-pied" style={{ marginTop: '-0.4rem' }}>
            <Link to="/mot-de-passe-oublie">{t('auth.motDePasseOublie')}</Link>
          </p>
          {erreur && /email/i.test(erreur) && (
            <p className="auth-pied">
              <Link to={`/verifier-email?email=${encodeURIComponent(email.trim())}`}>{t('auth.renvoyerVerification')}</Link>
            </p>
          )}
          <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
            {enCours ? t('auth.connexionEnCours') : t('auth.seConnecter')}
          </Bouton>
          <p className="auth-pied">
            {t('auth.pasDeCompte')} <Link to="/inscription">{t('auth.inscription')}</Link>
          </p>
          <p className="auth-pied">
            <Link to="/">{t('commun.retourAccueil')}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
