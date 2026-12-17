import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, FileScan, Building2, Zap, FolderOpen, Mic } from 'lucide-react';
import { Bouton, Carte, Dropzone } from '../composants';
import { IconeOutil } from '../composants/icones';
import { CATALOGUE_OUTILS } from '../lib/catalogue';
import { deposerFichier } from '../lib/fichierDepose';
import { formatDate, formatTaille, typeDeFichier } from '../lib/format';
import { lireHistorique, type EntreeHistorique } from '../lib/historique';
import { utiliserInstallation } from '../lib/pwa';
import { useAuth } from '../lib/auth';

// Chaque type de fichier mène à l'outil adapté
const ORIENTATION: Record<string, string> = {
  image: '/app/images',
  pdf: '/app/pdf',
  audio: '/app/audio',
  video: '/app/video',
  office: '/app/office',
  donnees: '/app/donnees',
  lecture: '/app/lecture',
};

export default function Dashboard() {
  const { utilisateur } = useAuth();
  const navigate = useNavigate();
  const { peutInstaller, installer, installe } = utiliserInstallation();
  const [recherche, setRecherche] = useState('');
  const [historique, setHistorique] = useState<EntreeHistorique[]>(() => lireHistorique());
  const photoRef = useRef<HTMLInputElement>(null);
  const [messagePhoto, setMessagePhoto] = useState('');

  useEffect(() => {
    const maj = () => setHistorique(lireHistorique());
    window.addEventListener('fayl:historique', maj);
    return () => window.removeEventListener('fayl:historique', maj);
  }, []);

  const outilsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    if (!q) return CATALOGUE_OUTILS;
    return CATALOGUE_OUTILS.filter(
      (o) => o.nom.toLowerCase().includes(q) || o.description.toLowerCase().includes(q) || o.id.includes(q)
    );
  }, [recherche]);

  const orienter = (fichier: File) => {
    const type = typeDeFichier(fichier);
    const chemin = ORIENTATION[type] || '/app/lecture';
    deposerFichier(fichier);
    navigate(chemin);
  };

  const surPhoto = (fichier: File | undefined) => {
    if (!fichier) return;
    if (!fichier.type.startsWith('image/')) {
      setMessagePhoto('Le fichier choisi n’est pas une image.');
      return;
    }
    deposerFichier(fichier);
    navigate('/app/scanner');
  };

  const prenom = (utilisateur?.name || '').split(' ')[0] || '';
  const recents = historique.slice(0, 5);

  return (
    <>
      <section className="dashboard-hero">
        <div className="dashboard-hero-intro">
          <span className="badge badge-clair"><FolderOpen size={13} /> TON ESPACE FAYL</span>
          <h2>Bonjour {prenom || 'et bienvenue'}.</h2>
          <p>Prépare tes fichiers, retrouve tes outils et reprends là où tu en étais.</p>
          <div className="dashboard-stats">
            <div><strong>{CATALOGUE_OUTILS.length}</strong><span>outils disponibles</span></div>
            <div><strong>{historique.length}</strong><span>actions récentes</span></div>
            <div><strong>Privé</strong><span>traitement local par défaut</span></div>
          </div>
        </div>
        <div className="dashboard-depot">
        <div className="dashboard-depot-titre"><div><h3>Commencer avec un fichier</h3><p>Choisis un fichier, Fayl ouvre l’outil adapté.</p></div><FolderOpen size={20} /></div>
        <Dropzone
          libelle="Dépose ton fichier ici"
          aide="image, PDF, document, audio, vidéo, tableau… ou clique pour choisir"
          onFichiers={(f) => f[0] && orienter(f[0])}
        />
        <div className="depot-actions">
          <button className="btn" onClick={() => photoRef.current?.click()} type="button">
            <Camera size={16} />
            Prendre une photo
          </button>
          <button className="btn" onClick={() => navigate('/app/scanner')} type="button">
            <FileScan size={16} />
            Scanner un document
          </button>
          <button className="btn" onClick={() => navigate('/app/office')} type="button">
            <Building2 size={16} />
            Convertir Office
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              surPhoto(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        {messagePhoto && <p style={{ marginTop: '0.6rem', color: '#ffd9d4' }}>{messagePhoto}</p>}
        </div>
      </section>

      <section className="dashboard-raccourcis">
        <div className="dashboard-section-titre"><div><span className="dashboard-kicker">ACCÈS RAPIDE</span><h3>Qu’est-ce qu’on prépare ?</h3></div><Link to="/app/pipelines" className="btn btn-fantome btn-petit">Parcourir les pipelines</Link></div>
        <div className="dashboard-actions-grid">
          <Link to="/app/cv" className="dashboard-action"><span className="dashboard-action-icon"><FileScan size={19} /></span><strong>Créer un CV</strong><small>Six modèles, aperçu en direct</small></Link>
          <Link to="/app/images" className="dashboard-action"><span className="dashboard-action-icon"><Camera size={19} /></span><strong>Modifier une image</strong><small>Alléger, recadrer, convertir</small></Link>
          <Link to="/app/pdf" className="dashboard-action"><span className="dashboard-action-icon"><FolderOpen size={19} /></span><strong>Préparer un PDF</strong><small>Assembler, compresser, diviser</small></Link>
          <Link to="/app/pipelines" className="dashboard-action"><span className="dashboard-action-icon"><Zap size={19} /></span><strong>Lancer un pipeline</strong><small>Enchaîner plusieurs étapes</small></Link>
        </div>
      </section>

      {!installe && (
        <Carte
          titre="Installer Fayl sur ton appareil"
          sousTitre="Accès plus rapide depuis l’écran d’accueil, même sans connexion pour les outils locaux."
          action={
            <Bouton variante="secondaire" taille="petit" onClick={() => navigate('/app/installer')}>
              Comment installer
            </Bouton>
          }
        >
          {peutInstaller ? (
            <Bouton onClick={() => installer()}>Installer maintenant</Bouton>
          ) : (
            <p style={{ margin: 0, color: 'var(--texte-doux)', fontSize: '0.9rem' }}>
              Utilise le menu de ton navigateur : « Installer l’application » ou « Ajouter à l’écran d’accueil ».
            </p>
          )}
        </Carte>
      )}

      <div className="grille-2">
        <Carte titre="Mes outils" sousTitre="Recherche un outil ou parcours la liste.">
          <input
            type="search"
            placeholder="Rechercher un outil (ex. PDF, image, OCR…)"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            aria-label="Rechercher un outil"
            style={{ marginBottom: '0.8rem' }}
          />
          <div className="grille-outils-petits">
            {outilsFiltres.map((o) => (
              <Link to={o.chemin} key={o.id} className="outil-petit">
                <span className="puce" aria-hidden>
                  <IconeOutil id={o.id} taille={17} />
                </span>
                <span>
                  {o.nom}
                  <small>{o.id === 'office' ? 'Avec ton accord à chaque conversion' : 'Sur cet appareil'}</small>
                </span>
              </Link>
            ))}
            {!outilsFiltres.length && (
              <p style={{ color: 'var(--texte-doux)', fontSize: '0.9rem', margin: 0 }}>
                Aucun outil ne correspond à « {recherche} ».
              </p>
            )}
          </div>
        </Carte>

        <Carte
          titre="Activité récente"
          sousTitre="Identifiants courts, outils et tailles — aucun nom de fichier personnel."
          action={
            <Link to="/app/historique" className="btn btn-fantome btn-petit">
              Tout voir
            </Link>
          }
        >
          {recents.length ? (
            <div className="resultats" style={{ marginTop: 0 }}>
              {recents.map((h) => (
                <div className="resultat" key={h.id}>
                  <span className="fichier-nom">
                    {h.nom}
                  </span>
                  <span className="fichier-taille">
                    {h.outil} · {formatTaille(h.tailleApres)} · {formatDate(h.date)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--texte-doux)', fontSize: '0.9rem', margin: 0 }}>
              Aucune activité pour le moment. Dépose un fichier ci-dessus pour commencer.
            </p>
          )}
        </Carte>
      </div>

      <Carte titre="Pipelines suggérés" sousTitre="Enchaîne plusieurs actions en un geste.">
        <div className="grille-outils-petits">
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><Zap size={17} /></span>
            <span>Photos pour un concours<small>Redimensionner + alléger</small></span>
          </Link>
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><FolderOpen size={17} /></span>
            <span>Dossier administratif en PDF<small>Plusieurs images en un PDF</small></span>
          </Link>
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><Mic size={17} /></span>
            <span>Vocal WhatsApp en MP3<small>OPUS vers MP3</small></span>
          </Link>
        </div>
      </Carte>
    </>
  );
}
