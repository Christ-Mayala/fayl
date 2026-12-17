import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRenvoyerVerification, apiVerifierEmail } from '../lib/api';
import { Bouton, Champ, Message } from '../composants';
import { PanneauAuth } from './Connexion';

type Etat = 'attente' | 'verification' | 'verifie' | 'erreur';

export default function VerifierEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [email, setEmail] = useState(params.get('email') || '');
  const [envoye, setEnvoye] = useState(params.get('envoye') !== '0');
  const [etat, setEtat] = useState<Etat>(token ? 'verification' : 'attente');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const lance = useRef(false);

  useEffect(() => {
    if (!token || lance.current) return;
    lance.current = true;
    apiVerifierEmail(token)
      .then((u) => {
        setEtat('verifie');
        setMessage('Ton adresse email est confirmée' + (u?.email ? ` (${u.email})` : '') + '. Tu peux te connecter.');
      })
      .catch((e) => {
        setEtat('erreur');
        setErreur((e as Error).message || 'Lien de vérification invalide ou expiré.');
      });
  }, [token]);

  const renvoyer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur('');
    setMessage('');
    if (!email.trim()) {
      setErreur('Entre ton adresse email.');
      return;
    }
    setEnCours(true);
    try {
      const res = await apiRenvoyerVerification(email.trim());
      setEnvoye(true);
      setMessage(`Un nouvel email de vérification a été envoyé à ${res.email}. Pense à regarder les spams.`);
    } catch (err) {
      setErreur((err as Error).message || 'Envoi impossible.');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth titre="Une dernière étape." texte="Confirme ton adresse email pour activer la connexion à ton espace Fayl." />
      <div className="auth-zone">
        <div className="auth-formulaire">
          <h1>Vérification de l’email</h1>
          {etat === 'verification' && (
            <Message type="info">Vérification de ton lien en cours…</Message>
          )}
          {etat === 'verifie' && (
            <>
              <Message type="succes">{message}</Message>
              <Link to="/connexion" className="btn btn-primaire btn-normal" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
                Se connecter
              </Link>
            </>
          )}
          {(etat === 'attente' || etat === 'erreur') && (
            <>
              <p className="mene">
                {etat === 'attente' && envoye
                  ? 'Un email avec un lien de confirmation vient de t’être envoyé. Ouvre-le pour activer ton compte.'
                  : 'Demande un nouveau lien de confirmation pour l’adresse utilisée à l’inscription.'}
              </p>
              {message && <Message type="succes">{message}</Message>}
              {erreur && <Message type="erreur">{erreur}</Message>}
              <form onSubmit={renvoyer}>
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
                  {enCours ? 'Envoi…' : 'Renvoyer l’email de vérification'}
                </Bouton>
              </form>
              <p className="auth-pied">
                Déjà vérifié ? <Link to="/connexion">Se connecter</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
