import { Link } from 'react-router-dom';
import { Carte, Message } from '../composants';
import { IconeOutil } from '../composants/icones';

const AIDES: { id: string; titre: string; chemin: string; astuces: string[] }[] = [
  {
    id: 'images',
    titre: 'Images',
    chemin: '/app/images',
    astuces: [
      '« Alléger » réduit le poids pour envoyer par email ou WhatsApp.',
      'Plusieurs photos peuvent être traitées d’un coup, puis téléchargées en ZIP.',
      '« Supprimer l’arrière-plan » marche mieux sur un fond uni (mur, papier, ciel).',
    ],
  },
  {
    id: 'pdf',
    titre: 'PDF',
    chemin: '/app/pdf',
    astuces: [
      'Fusionne plusieurs PDF en un seul dossier.',
      '« Compresser fort » transforme les pages en images : le texte n’est plus sélectionnable.',
      '« Retirer les infos cachées » efface titre, auteur, mots-clés et dates internes.',
    ],
  },
  {
    id: 'lecture',
    titre: 'Lecture',
    chemin: '/app/lecture',
    astuces: [
      'Dépose un EPUB, un Word, un Excel, un ZIP ou un PDF pour le lire sans installer d’application.',
      'Utilise le plan pour naviguer dans les longs documents.',
      'La taille du texte et le thème sont gardés pour la prochaine lecture.',
    ],
  },
  {
    id: 'donnees',
    titre: 'Données',
    chemin: '/app/donnees',
    astuces: [
      'Dépose un CSV, TSV, JSON ou Excel et choisis le format de sortie.',
      'Un JSON contenant un tableau d’objets est converti automatiquement en tableau.',
    ],
  },
  {
    id: 'scanner',
    titre: 'Scanner et OCR',
    chemin: '/app/scanner',
    astuces: [
      'Prends plusieurs photos de pages, tourne-les si besoin, nettoie-les, puis assemble en PDF.',
      'Le nettoyage « Noir et blanc » donne un texte plus net sur papier blanc.',
      'L’OCR extrait le texte en français ou en anglais : le premier lancement télécharge le modèle.',
    ],
  },
  {
    id: 'identite',
    titre: 'Photo d’identité',
    chemin: '/app/identite',
    astuces: [
      'Choisis 35 × 45 mm pour un passeport ou une CNI, 50 × 50 mm pour un format carré.',
      'Ajuste le zoom et le centrage pour que la tête reste bien cadrée.',
      'La planche A4 avec repères de coupe est prête à imprimer chez un imprimeur.',
    ],
  },
  {
    id: 'audio',
    titre: 'Audio et vidéo',
    chemin: '/app/audio',
    astuces: [
      '« Vocal WhatsApp → MP3 » transforme les fichiers .opus en MP3 lisibles partout.',
      'Allège une vidéo en 720p pour la partager plus facilement.',
      'Le premier lancement télécharge ffmpeg (~30 Mo) ; ensuite le moteur est réutilisé.',
    ],
  },
  {
    id: 'office',
    titre: 'Office',
    chemin: '/app/office',
    astuces: [
      'Word, Excel et PowerPoint vers PDF, et PDF vers Word : ton accord est demandé avant chaque transmission au service Fayl.',
      'Tu dois cocher l’accord à chaque fichier : le document est supprimé aussitôt après la conversion.',
      'La disponibilité des conversions dépend de LibreOffice et de pdf2docx configurés pour le service Fayl.',
    ],
  },
  {
    id: 'pipelines',
    titre: 'Pipelines',
    chemin: '/app/pipelines',
    astuces: [
      'Les modèles prêts : photos pour un concours, dossier administratif en PDF, vocal WhatsApp en MP3.',
      'Crée ton propre enchaînement en choisissant les étapes dans l’ordre.',
      'Les pipelines restent sur cet appareil.',
    ],
  },
  {
    id: 'floutage',
    titre: 'Floutage et métadonnées',
    chemin: '/app/floutage',
    astuces: [
      'Trace un rectangle sur la photo pour masquer un visage, un numéro ou une adresse.',
      'Analyse les métadonnées EXIF d’une photo avant de la partager.',
      'Efface ou modifie les métadonnées d’une image ou d’un PDF en un clic.',
    ],
  },
];

export default function Aide() {
  return (
    <>
      <Message type="info">
        Besoin d’aide sur un outil ? Chaque fiche ci-dessous rappelle les gestes essentiels. Tu peux aussi tout retrouver depuis le tableau de bord.
      </Message>
      <div className="grille-2">
        {AIDES.map((a) => (
          <Carte
            key={a.titre}
            titre={
              <span className="titre-avec-icone">
                <span className="puce puce-petite" aria-hidden>
                  <IconeOutil id={a.id} taille={16} />
                </span>
                {a.titre}
              </span>
            }
            action={<Link to={a.chemin} className="btn btn-secondaire btn-petit">Ouvrir</Link>}
          >
            <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--texte-doux)', fontSize: '0.9rem', lineHeight: 1.7 }}>
              {a.astuces.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Carte>
        ))}
      </div>
      <Carte titre="Confidentialité" sousTitre="Le rappel essentiel.">
        <p style={{ margin: 0, color: 'var(--texte-doux)', fontSize: '0.92rem' }}>
          Tous les outils locaux traitent tes fichiers dans ton navigateur : rien n’est envoyé. Seules les conversions Office
          passent par l’API Fayl, après ton accord explicite, puis le fichier est supprimé immédiatement. L’historique et les
          pipelines restent dans le stockage de ton appareil et ne contiennent jamais le fichier.
        </p>
      </Carte>
    </>
  );
}
