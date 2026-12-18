import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/i18n';
import { Bouton, Champ, Message } from '../composants';
import { PanneauAuth } from './Connexion';

export default function Inscription() {
  const { inscription, utilisateur } = useAuth();
  const t = useT();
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
      setErreur(t('auth.erreurMdpCourt'));
      return;
    }
    if (password !== confirmation) {
      setErreur(t('auth.erreurMdpDifferents'));
      return;
    }
    setEnCours(true);
    try {
      const res = await inscription(nom.trim(), email.trim(), password);
      navigate(`/verifier-email?email=${encodeURIComponent(email.trim().toLowerCase())}&envoye=${res.emailEnvoye ? '1' : '0'}`, {
        replace: true,
      });
    } catch (err) {
      setErreur((err as Error).message || t('auth.erreurInscription'));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="page-auth">
      <PanneauAuth
        titre={t('auth.titreInscription')}
        texte={t('auth.texteInscription')}
      />
      <div className="auth-zone">
        <form className="auth-formulaire" onSubmit={soumettre}>
          <h1>{t('auth.inscription')}</h1>
          <p className="mene">{t('auth.meneInscription')}</p>
          {erreur && <Message type="erreur">{erreur}</Message>}
          <Champ etiquette={t('auth.nomComplet')}>
            <input type="text" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Christ G. Mayala" required autoComplete="name" />
          </Champ>
          <Champ etiquette={t('auth.email')}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.com" required autoComplete="email" />
          </Champ>
          <div className="grille-2">
            <Champ etiquette={t('auth.motDePasse')} aide={t('auth.minCaracteres')}>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
            </Champ>
            <Champ etiquette={t('auth.confirmer')}>
              <input type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="••••••••" required autoComplete="new-password" />
            </Champ>
          </div>
          <Bouton type="submit" disabled={enCours} style={{ width: '100%' }}>
            {enCours ? t('auth.creationEnCours') : t('auth.creerCompte')}
          </Bouton>
          <p className="auth-pied">
            {t('auth.dejaInscrit')} <Link to="/connexion">{t('auth.connexion')}</Link>
          </p>
          <p className="auth-pied">
            {t('auth.accepterConditions')} <Link to="/legal/mentions-legales">{t('auth.mentionsLegales')}</Link> et notre{' '}
            <Link to="/legal/confidentialite">{t('auth.politiqueConfidentialite')}</Link>.
          </p>
        </form>
      </div>
    </div>
  );
}
