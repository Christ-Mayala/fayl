# Fayl — application web (PWA)

Fayl rassemble des outils pour préparer ses fichiers (images, PDF, lecture, données, audio/vidéo, scanner et OCR, photo d’identité, floutage et métadonnées, CV, pipelines). La plupart des traitements se font dans le navigateur. Seules les conversions Office passent par l’API `dryApi` après accord explicite de l’utilisateur, et le fichier temporaire serveur est supprimé immédiatement.

## Lancer le frontend

```bash
cd fayl
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # build de production dans dist/
npm run preview    # aperçu du build sur http://127.0.0.1:4173
```

Variable facultative (`.env.local`) :

```bash
VITE_API_URL=http://localhost:5000/api/v1/fayl
```

## Lancer l’API

L’API Fayl est une application du framework DRY, dans `dryApi/dryApp/Fayl/` :

```bash
cd dryApi
npm install
npm run dev        # http://localhost:5000, routes /api/v1/fayl/*
```

Variables utiles dans `dryApi/.env` :

- `ALLOWED_ORIGINS` / `CORS_ORIGINS` : liste des origines autorisées (séparées par des virgules). En production, ajoutez l’URL Netlify, par exemple `https://fayl.netlify.app`.
- `FAYL_FRONTEND_URL` : URL publique du frontend utilisée dans les liens des emails (par exemple `https://fayl.netlify.app`).
- `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_PROVIDER=brevo` : envoi des emails (déjà configurés dans `dryApi/.env`).

## Authentification et emails (Brevo)

L’API réutilise `dry/services/auth/email.service.js` (Brevo API HTTP) et les gabarits `dry/templates/email/fayl-*.html`.

Routes principales :

- `POST /api/v1/fayl/auth/inscription` — création de compte (nom, email, mot de passe). Envoie un email de vérification avec un lien valable 24 h. La connexion est refusée (403) tant que l’email n’est pas vérifié.
- `POST /api/v1/fayl/auth/verifier-email` — `{ token }` : confirme l’adresse email (le front ouvre `/verifier-email?token=...`).
- `POST /api/v1/fayl/auth/renvoyer-verification` — `{ email }` : renvoie l’email de vérification (réponse générique).
- `POST /api/v1/fayl/auth/mot-de-passe-oublie` — `{ email }` : envoie un code à 6 chiffres valable 15 min (réponse générique).
- `POST /api/v1/fayl/auth/reinitialiser-mot-de-passe` — `{ email, code, password }` : change le mot de passe et envoie un email de confirmation.
- `POST /api/v1/fayl/auth/connexion`, `/rafraichir`, `/deconnexion`, `GET /moi` — session JWT + refresh token.
- `GET/PATCH /api/v1/fayl/utilisateurs/moi` — profil et préférences.
- `GET /api/v1/fayl/etat` — état du service et capacités Office.
- `POST /api/v1/fayl/office/convertir` — conversion Office → PDF ou PDF → Word (multipart `fichier`, `cible=pdf|word`, authentifié).
- `GET /api/v1/fayl/historique` — historique serveur des conversions Office (sans fichier).

Pages frontend : `/verifier-email`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`.

## Conversions Office en production

En production, Netlify sert uniquement le frontend statique. Les conversions Office passent par une instance `dryApi` distincte : définissez `VITE_API_URL` sur son URL HTTPS publique avant le build, et autorisez l’origine du site dans `ALLOWED_ORIGINS` côté API. Sans cette variable, le frontend de production affiche le service comme indisponible avec une explication de configuration au lieu d’essayer l’adresse localhost du visiteur. La conversion Office → PDF requiert LibreOffice (`soffice`) installé dans l’environnement de l’API; PDF → Word requiert `pdf2docx` et Python. Vérifiez les deux capacités avec `/api/v1/fayl/etat` après déploiement.

Les conversions serveur utilisent deux outils installés sur la machine de l’API :

### LibreOffice (Office → PDF)

Télécharger l’installeur MSI officiel puis l’installer en administrateur :

```powershell
# Exemple avec winget (PowerShell administrateur)
winget install --id TheDocumentFoundation.LibreOffice -e

# Ou avec le MSI téléchargé depuis https://www.libreoffice.org/download/
msiexec /i LibreOffice_26.2.7_Win_x86-64.msi /qn /norestart
```

Chemin attendu par défaut : `C:\Program Files\LibreOffice\program\soffice.exe` (ou définir `SOFFICE_PATH`). Vérification : `"/c/Program Files/LibreOffice/program/soffice.exe" --version`.

### pdf2docx (PDF → Word)

```powershell
pip install pdf2docx
```

Le script `pdf2docx` doit être dans le `PATH` (par défaut `%LOCALAPPDATA%\Programs\Python\Python312\Scripts`). Vérification : `pdf2docx --help`.

L’API détecte ces outils au démarrage. `GET /api/v1/fayl/etat` renvoie `capacites.officeVersPdf` et `capacites.pdfVersWord`. Sans outil, l’endpoint répond 503 avec un message clair.

## Déployer le frontend sur Netlify (offre gratuite)

Le fichier `fayl/netlify.toml` est prêt : commande `npm run build`, dossier `dist`, redirection SPA `/* → /index.html` (statut 200), en-têtes pour `sw.js` et le manifest.

1. Créer un compte sur https://app.netlify.com puis « Add new site → Import an existing project » et choisir le dépôt Git (base directory : `fayl`).
2. Dans « Site settings → Environment variables », ajouter `VITE_API_URL` = URL publique de l’API, par exemple `https://dryapi.onrender.com/api/v1/fayl`.
3. Déployer. Noter l’URL Netlify (par exemple `https://fayl-xxxx.netlify.app`).
4. Côté API (`dryApi/.env` en production) : ajouter cette URL dans `ALLOWED_ORIGINS` et `FRONTEND_URL`, et la mettre dans `FAYL_FRONTEND_URL` pour que les liens des emails pointent vers Netlify.

Déploiement en ligne de commande (si la CLI est installée et connectée : `npx netlify-cli login` puis `npx netlify-cli link`) :

```bash
cd fayl
npx netlify-cli deploy --prod --build
```

## Icône et PWA

- Source vectorielle : `public/icone.svg` (icône classique) et `public/icone-maskable.svg` (fond plein, symbole dans la zone sûre).
- Exports : `favicon.ico`, `favicon-32.png`, `icone-180.png` (Apple), `icone-192.png`, `icone-512.png`, `icone-maskable-192.png`, `icone-maskable-512.png`.
- Branchés dans `index.html`, `public/manifest.webmanifest` et `public/sw.js`.

## Structure

- `public/` — icônes, manifest, service worker, robots
- `src/pages/` — vitrine, connexion, inscription, vérification d’email, mot de passe oublié, réinitialisation, pages légales
- `src/app/` — pages de l’espace `/app`
- `src/outils/` — logique pure d’un outil par module
- `src/composants/` — Dropzone, Bouton, Carte, Modal, Layout, Resultats…
- `src/lib/` — API, auth, format, historique, préférences, métadonnées, PWA
- `src/styles/` — feuille de style (violet #65267F, thème clair/sombre)
