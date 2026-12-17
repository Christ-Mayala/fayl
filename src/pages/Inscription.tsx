import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Bouton, Champ, Message } from '../composants';
import { PanneauAuth } from './Connexion';

export default function Inscription() {
  const { inscription, utilisateur } = useAuth();
  const navigate = useNavigate();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  if (utilisateur) return <Navigate to="/app" replace />;

  const soumettre = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    if (password.length < 8) {
      setErreur('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setEnCours(true);
    try {
      const res = await inscription(nom.trim(), email.trim(), password);
      navigate(`/verifier-email?email=${encodeURIComponent(email.trim().toLowerCase())}&envoye=${res.emailEnvoye ? '1' : '0'}`, {
        replace: true,
      });
    } catch (err) {
      setErreur((err as Error).message || 'Inscription impossible.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth
        titre="Prépare tes fichiers sans effort."
        texte="Crée ton compte gratuit et retrouve tous les outils Fayl sur ton téléphone et ton ordinateur."
      />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>Créer mon compte</h1>
          <p className="mene">Gratuit, sans publicité. Quelques secondes suffisent.</p>
          {erreur && <Message type="erreur">{erreur}</Message>}
          <Champ etiquette="Nom complet">
            <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Christ G. Mayala" required autoComplete="name" />
          </Champ>
          <Champ etiquette="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" required autoComplete="email" />
          </Champ>
          <div className="grille-2">
            <Champ etiquette="Mot de passe" aide="8 caractères minimum">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
            </Champ>
            <Champ etiquette="Confirmer">
              <input type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
            </Champ>
          </div>
          <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
            {enCours ? 'Création…' : 'Créer mon compte'}
          </Bouton>
          <p className="auth-pied">
            Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
          </p>
          <p className="auth-pied">
            En créant un compte, tu acceptes nos <Link to="/legal/mentions-legales">mentions légales</Link> et notre{' '}
            <Link to="/legal/confidentialite">politique de confidentialité</Link>.
          </p>
        </form>
      </div>
    </div>
  );
}
