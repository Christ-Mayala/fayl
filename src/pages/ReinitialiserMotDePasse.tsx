import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiReinitialiserMotDePasse } from '../lib/api';
import { Bouton, Champ, Message } from '../composants';
import { PanneauAuth } from './Connexion';

export default function ReinitialiserMotDePasse() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') || '');
  const [code, setCode] = useState(params.get('code') || '');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [termine, setTermine] = useState(false);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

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
      await apiReinitialiserMotDePasse(email.trim().toLowerCase(), code.trim(), password);
      setTermine(true);
    } catch (err) {
      setErreur((err as Error).message || 'Réinitialisation impossible.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth titre="Nouveau mot de passe." texte="Entre le code reçu par email puis choisis ton nouveau mot de passe Fayl." />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>Réinitialiser le mot de passe</h1>
          {termine ? (
            <>
              <Message type="succes">Ton mot de passe est modifié. Tu peux maintenant te connecter avec le nouveau.</Message>
              <Link to="/connexion" className="btn btn-primaire btn-normal" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                Se connecter
              </Link>
            </>
          ) : (
            <>
              <p className="mene">Le code contient 6 chiffres et expire au bout de 15 minutes.</p>
              {erreur && <Message type="erreur">{erreur}</Message>}
              <Champ etiquette="Email">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" required autoComplete="email" />
              </Champ>
              <Champ etiquette="Code reçu par email">
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  required
                  autoComplete="one-time-code"
                  style={{ letterSpacing: '0.35em', fontWeight: 700 }}
                />
              </Champ>
              <div className="grille-2">
                <Champ etiquette="Nouveau mot de passe" aide="8 caractères minimum">
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
                </Champ>
                <Champ etiquette="Confirmer">
                  <input type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
                </Champ>
              </div>
              <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
                {enCours ? 'Enregistrement…' : 'Changer mon mot de passe'}
              </Bouton>
            </>
          )}
          <p className="auth-pied">
            <Link to="/mot-de-passe-oublie">Recevoir un nouveau code</Link> · <Link to="/connexion">Connexion</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
