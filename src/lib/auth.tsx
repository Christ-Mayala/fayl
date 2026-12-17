import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  apiConnexion,
  apiDeconnexion,
  apiInscription,
  apiMoi,
  ecrireSession,
  lireSession,
  type Session,
  type Utilisateur,
} from './api';

interface AuthContexte {
  utilisateur: Utilisateur | null;
  chargement: boolean;
  connexion: (email: string, password: string) => Promise<void>;
  inscription: (nom: string, email: string, password: string) => Promise<{ emailEnvoye: boolean }>;
  deconnexion: () => Promise<void>;
  majUtilisateur: (u: Utilisateur) => void;
}

const Contexte = createContext<AuthContexte | null>(null);

export function FournisseurAuth({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const session = lireSession();
    if (!session) {
      setChargement(false);
      return;
    }
    setUtilisateur(session.user);
    apiMoi()
      .then((u) => {
        setUtilisateur(u);
        ecrireSession({ ...session, user: u });
      })
      .catch(() => {
        ecrireSession(null);
        setUtilisateur(null);
      })
      .finally(() => setChargement(false));
  }, []);

  const enregistrer = useCallback((session: Session) => {
    ecrireSession(session);
    setUtilisateur(session.user);
  }, []);

  const connexion = useCallback(
    async (email: string, password: string) => {
      enregistrer(await apiConnexion(email, password));
    },
    [enregistrer]
  );

  const inscription = useCallback(async (nom: string, email: string, password: string) => {
    // Pas de session avant la verification de l'email : l'utilisateur se connecte apres.
    const res = await apiInscription(nom, email, password);
    return { emailEnvoye: !!res.emailEnvoye };
  }, []);

  const deconnexion = useCallback(async () => {
    try {
      await apiDeconnexion();
    } catch {
      // on efface quand même la session locale
    }
    ecrireSession(null);
    setUtilisateur(null);
  }, []);

  const majUtilisateur = useCallback((u: Utilisateur) => {
    setUtilisateur(u);
    const session = lireSession();
    if (session) ecrireSession({ ...session, user: u });
  }, []);

  const valeur = useMemo(
    () => ({ utilisateur, chargement, connexion, inscription, deconnexion, majUtilisateur }),
    [utilisateur, chargement, connexion, inscription, deconnexion, majUtilisateur]
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(Contexte);
  if (!ctx) throw new Error('useAuth doit être utilisé dans FournisseurAuth');
  return ctx;
};
