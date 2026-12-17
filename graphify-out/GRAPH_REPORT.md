# Graph Report - fayl  (2026-12-17)

## Corpus Check
- 55 files · ~36,817 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: .example 1, .toml 1, .ico 1)

## Summary
- 433 nodes · 1319 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App.tsx
- Images.tsx
- images.ts
- Floutage.tsx
- Cv.tsx
- api.ts
- format.ts
- dependencies
- package.json
- compilerOptions
- audioVideo.ts
- Lecture.tsx
- documents.ts
- Fayl — application web (PWA)
- Legal.tsx
- scripts
- AGENTS.md
- papaparse
- sw.js

## God Nodes (most connected - your core abstractions)
1. `Message()` - 43 edges
2. `Carte()` - 33 edges
3. `react` - 29 edges
4. `formatTaille()` - 28 edges
5. `App()` - 26 edges
6. `Resultats()` - 25 edges
7. `Dropzone()` - 25 edges
8. `Floutage()` - 21 edges
9. `nomSansExtension()` - 21 edges
10. `consommerFichier()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `AudioVideo()`  [EXTRACTED]
  src/App.tsx → src/app/AudioVideo.tsx
- `App()` --calls--> `Cv()`  [EXTRACTED]
  src/App.tsx → src/app/Cv.tsx
- `App()` --calls--> `Dashboard()`  [EXTRACTED]
  src/App.tsx → src/app/Dashboard.tsx
- `App()` --calls--> `Donnees()`  [EXTRACTED]
  src/App.tsx → src/app/Donnees.tsx
- `App()` --calls--> `Floutage()`  [EXTRACTED]
  src/App.tsx → src/app/Floutage.tsx

## Import Cycles
- None detected.

## Communities (19 total, 3 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.10
Nodes (43): lucide-react, react, react-router-dom, Aide(), AIDES, App(), Installer(), Preferences() (+35 more)

### Community 1 - "Images.tsx"
Cohesion: 0.11
Nodes (41): AudioVideo(), estVocal(), OngletAudio, OngletVideo, Donnees(), lire(), FormatSortie, Identite() (+33 more)

### Community 2 - "images.ts"
Cohesion: 0.08
Nodes (50): convertir(), fairePlanche(), generer(), ACTIONS_PREDEFINIES, Pipelines(), creer(), lancer(), appliquerNettoyage() (+42 more)

### Community 3 - "Floutage.tsx"
Cohesion: 0.10
Nodes (35): Floutage(), analyser(), appliquerFlou(), chargerPourFlou(), debutSelection(), effacerMeta(), modifierMeta(), pendantSelection() (+27 more)

### Community 4 - "Cv.tsx"
Cohesion: 0.14
Nodes (25): ApercuCv(), Cv(), enregistrer(), exporter(), listeVersTexte(), texteVersListe(), A4, assurerEspace() (+17 more)

### Community 5 - "api.ts"
Cohesion: 0.14
Nodes (27): enregistrerCompte(), api(), API_URL, apiConnexion(), apiConvertirOffice(), apiDeconnexion(), apiEtat(), apiInscription() (+19 more)

### Community 6 - "format.ts"
Cohesion: 0.16
Nodes (18): Dashboard(), orienter(), surPhoto(), ORIENTATION, Historique(), telecharger(), CATALOGUE_OUTILS, OutilCatalogue (+10 more)

### Community 7 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, browser-image-compression@^2.0.2, fflate@^0.8.2, @ffmpeg/ffmpeg@^0.12.15, @ffmpeg/util@^0.12.2, lucide-react@^1.94.0, pdf-lib@^1.17.1, pdfjs-dist@^4.7.76 (+12 more)

### Community 8 - "package.json"
Cohesion: 0.15
Nodes (17): devDependencies, @types/papaparse@^5.3.15, @types/react@^18.3.10, @types/react-dom@^18.3.0, typescript@^5.6.2, vite@^5.4.8, @vitejs/plugin-react@^4.3.2, name (+9 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+10 more)

### Community 10 - "audioVideo.ts"
Cohesion: 0.25
Nodes (14): lancer(), allegerAudio(), allegerVideo(), chargerFFmpeg(), CODECS_AUDIO, convertirAudio(), convertirVideo(), executer() (+6 more)

### Community 11 - "Lecture.tsx"
Cohesion: 0.20
Nodes (13): marked@^14.1.3, marked, CODES, echapper(), IMAGES, charger(), chargerHtml(), nettoyerHtml() (+5 more)

### Community 12 - "documents.ts"
Cohesion: 0.19
Nodes (11): jszip@^3.10.1, mammoth@^1.8.0, xlsx@^0.18.5, jszip, mammoth, xlsx, echapper(), lireEpubHtml() (+3 more)

### Community 13 - "Fayl — application web (PWA)"
Cohesion: 0.18
Nodes (10): Authentification et emails (Brevo), Conversions Office (serveur Windows), Déployer le frontend sur Netlify (offre gratuite), Fayl — application web (PWA), Icône et PWA, Lancer l’API, Lancer le frontend, LibreOffice (Office → PDF) (+2 more)

### Community 14 - "Legal.tsx"
Cohesion: 0.73
Nodes (5): Confidentialite(), Coquille(), Informations(), Legal(), Mentions()

### Community 15 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `Images.tsx`, `images.ts`, `Floutage.tsx`, `Cv.tsx`, `api.ts`, `format.ts`, `dependencies`, `package.json`, `Lecture.tsx`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09745390693590869 - nodes in this community are weakly interconnected._
- **Why does `Message()` connect `App.tsx` to `Images.tsx`, `images.ts`, `Floutage.tsx`, `Cv.tsx`, `format.ts`, `Lecture.tsx`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Images.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11493506493506493 - nodes in this community are weakly interconnected._
- **Why does `Floutage()` connect `Floutage.tsx` to `App.tsx`, `Images.tsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `images.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07617051013277429 - nodes in this community are weakly interconnected._
- **Should `Floutage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10336817653890824 - nodes in this community are weakly interconnected._