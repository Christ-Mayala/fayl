import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiMotDePasseOublie } from '../lib/api';
import { Bouton, Champ, Message } from '../composants';
import { PanneauAuth } from './Connexion';

export default function MotDePasseOublie() {
  const [email, setEmail] = useState('');
  const [envoye, setEnvoye] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  const soumettre = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    setEnCours(true);
    try {
      const res = await apiMotDePasseOublie(email.trim());
      setMessage(
        `Si un compte Fayl utilise ${res.email}, un email avec un code à 6 chiffres vient d’être envoyé. Le code est valable 15 minutes.`
      );
      setEnvoye(true);
    } catch (err) {
      setErreur((err as Error).message || 'Demande impossible.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth titre="Mot de passe oublié ?" texte="Reçois un code par email et choisis un nouveau mot de passe en quelques secondes." />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>Mot de passe oublié</h1>
          <p className="mene">Entre l’adresse email de ton compte Fayl. Nous t’enverrons un code de réinitialisation.</p>
          {erreur && <Message type="erreur">{erreur}</Message>}
          {envoye ? (
            <>
              <Message type="succes">{message}</Message>
              <Link
                to={`/reinitialiser-mot-de-passe?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                className="btn btn-primaire btn-normal"
                style={{ width: '100%', justifyContent: 'center', marginTop: '0.8rem' }}
              >
                J’ai reçu le code
              </Link>
            </>
          ) : (
            <>
              <Champ etiquette="Email">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="toi@exemple.com"
                  required
                  autoComplete="email"
                />
              </Champ>
              <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
                {enCours ? 'Envoi…' : 'Recevoir le code'}
              </Bouton>
            </>
          )}
          <p className="auth-pied">
            <Link to="/connexion">← Retour à la connexion</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
