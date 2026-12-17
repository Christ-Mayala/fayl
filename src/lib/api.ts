export const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (import.meta.env.DEV ? 'http://localhost:5000/api/v1/fayl' : '');

export interface Utilisateur {
  _id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  preferences?: {
    langue?: string;
    theme?: 'clair' | 'sombre' | 'auto';
    reglagesDefaut?: Record<string, unknown>;
  };
}

export interface Session {
  token: string;
  refreshToken: string;
  user: Utilisateur;
}

const CLE_SESSION = 'fayl_session';

export const lireSession = (): Session | null => {
  try {
    const brut = localStorage.getItem(CLE_SESSION);
    return brut ? (JSON.parse(brut) as Session) : null;
  } catch {
    return null;
  }
};

export const ecrireSession = (session: Session | null) => {
  if (session) localStorage.setItem(CLE_SESSION, JSON.stringify(session));
  else localStorage.removeItem(CLE_SESSION);
};

export class ErreurApi extends Error {
  statut: number;
  constructor(message: string, statut: number) {
    super(message);
    this.statut = statut;
  }
}

interface ReponseApi<T> {
  success: boolean;
  message: string;
  data: T;
}

const requeteBrute = async (chemin: string, init: RequestInit, token?: string) => {
  const entetes = new Headers(init.headers);
  if (token) entetes.set('Authorization', `Bearer ${token}`);
  if (!(init.body instanceof FormData) && init.body && !entetes.has('Content-Type')) {
    entetes.set('Content-Type', 'application/json');
  }
  let reponse: Response;
  if (!API_URL) {
    throw new ErreurApi('Le service Fayl n’est pas configuré. Ajoute VITE_API_URL avec l’adresse publique de l’API, puis redéploie le site.', 0);
  }
  try {
    reponse = await fetch(`${API_URL}${chemin}`, { ...init, headers: entetes });
  } catch {
    throw new ErreurApi("Impossible de joindre l'API Fayl. Vérifiez votre connexion ou que le serveur est lancé.", 0);
  }
  return reponse;
};

export async function api<T>(
  chemin: string,
  options: { method?: string; body?: unknown; auth?: boolean; brut?: boolean } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true, brut = false } = options;
  const session = lireSession();

  const init: RequestInit = {
    method,
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  };

  let reponse = await requeteBrute(chemin, init, auth ? session?.token : undefined);

  // Jeton expiré : tentative de rafraîchissement puis nouvel essai
  if (reponse.status === 401 && auth && session?.refreshToken && !chemin.startsWith('/auth/')) {
    try {
      const r = await requeteBrute('/auth/rafraichir', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      const json = (await r.json()) as ReponseApi<{ token: string; refreshToken: string }>;
      if (json.success) {
        ecrireSession({ ...session, token: json.data.token, refreshToken: json.data.refreshToken });
        reponse = await requeteBrute(chemin, init, json.data.token);
      }
    } catch {
      // on laisse l'erreur 401 remonter
    }
  }

  if (brut) {
    if (!reponse.ok) {
      let message = 'Le traitement a échoué.';
      try {
        const json = (await reponse.json()) as ReponseApi<unknown>;
        if (json?.message) message = json.message;
      } catch {
        // ignore
      }
      throw new ErreurApi(message, reponse.status);
    }
    return (await reponse.blob()) as unknown as T;
  }

  let json: ReponseApi<T> | null = null;
  try {
    json = (await reponse.json()) as ReponseApi<T>;
  } catch {
    // réponse non JSON
  }

  if (!reponse.ok || !json?.success) {
    if (reponse.status === 401 && auth && !chemin.startsWith('/auth/')) ecrireSession(null);
    throw new ErreurApi(json?.message || `Erreur ${reponse.status}`, reponse.status);
  }
  return json.data;
}

// --- Authentification ---
export const apiInscription = (name: string, email: string, password: string) =>
  api<{ user: Utilisateur; emailEnvoye: boolean }>('/auth/inscription', {
    method: 'POST',
    auth: false,
    body: { name, email, password },
  });

export const apiVerifierEmail = (token: string) =>
  api<Utilisateur>('/auth/verifier-email', { method: 'POST', auth: false, body: { token } });

export const apiRenvoyerVerification = (email: string) =>
  api<{ email: string }>('/auth/renvoyer-verification', { method: 'POST', auth: false, body: { email } });

export const apiMotDePasseOublie = (email: string) =>
  api<{ email: string }>('/auth/mot-de-passe-oublie', { method: 'POST', auth: false, body: { email } });

export const apiReinitialiserMotDePasse = (email: string, code: string, password: string) =>
  api<{ email: string }>('/auth/reinitialiser-mot-de-passe', {
    method: 'POST',
    auth: false,
    body: { email, code, password },
  });

export const apiConnexion = (email: string, password: string) =>
  api<Session>('/auth/connexion', { method: 'POST', auth: false, body: { email, password } });

export const apiMoi = () => api<Utilisateur>('/auth/moi');

export const apiDeconnexion = () => api<null>('/auth/deconnexion', { method: 'POST' });

export const apiMajProfil = (corps: Partial<Pick<Utilisateur, 'name' | 'preferences'>>) =>
  api<Utilisateur>('/utilisateurs/moi', { method: 'PATCH', body: corps });

export const apiEtat = () =>
  api<{ service: string; statut: string; capacites: { officeVersPdf: boolean; pdfVersWord: boolean } }>('/etat', {
    auth: false,
  });

export const apiConvertirOffice = (fichier: File, cible: 'pdf' | 'word') => {
  const form = new FormData();
  form.append('fichier', fichier);
  form.append('cible', cible);
  return api<Blob>('/office/convertir', { method: 'POST', body: form, brut: true });
};
