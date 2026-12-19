import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, FileScan, Building2, Zap, FolderOpen, Mic } from 'lucide-react';
import { Bouton, Carte, Dropzone } from '../composants';
import { IconeOutil } from '../composants/icones';
import { CATALOGUE_OUTILS } from '../lib/catalogue';
import { deposerFichier } from '../lib/fichierDepose';
import { formatDate, formatTaille, typeDeFichier } from '../lib/format';
import { chargerHistorique, lireHistorique, type EntreeHistorique } from '../lib/historique';
import { utiliserInstallation } from '../lib/pwa';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/i18n';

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
  const t = useT();
  const { utilisateur } = useAuth();
  const navigate = useNavigate();
  const { peutInstaller, installer, installe } = utiliserInstallation();
  const [recherche, setRecherche] = useState('');
  const [historique, setHistorique] = useState<EntreeHistorique[]>(() => lireHistorique());
  useEffect(() => { chargerHistorique().then(setHistorique); }, []);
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
      setMessagePhoto(t('dashboard.fichierNonImage'));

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
          <span className="badge badge-clair"><FolderOpen size={13} /> {t('dashboard.badge')}</span>
          <h2>{t('dashboard.bonjour')} {prenom || t('dashboard.etBienvenue')}.</h2>
          <p>{t('dashboard.intro')}</p>
          <div className="dashboard-stats">
            <div><strong>{CATALOGUE_OUTILS.length}</strong><span>{t('dashboard.outilsDisponibles')}</span></div>
            <div><strong>{historique.length}</strong><span>{t('dashboard.actionsRecentes')}</span></div>
            <div><strong>{t('dashboard.prive')}</strong><span>{t('dashboard.traitementLocal')}</span></div>
          </div>
        </div>
        <div className="dashboard-depot">
        <div className="dashboard-depot-titre"><div><h3>{t('dashboard.commencerFichier')}</h3><p>{t('dashboard.choisirFichier')}</p></div><FolderOpen size={20} /></div>
        <Dropzone
          libelle={t('dashboard.deposerFichier')}
          aide={t('dashboard.aideDepot')}
          onFichiers={(f) => f[0] && orienter(f[0])}
        />
        <div className="depot-actions">
          <button className="btn" onClick={() => photoRef.current?.click()} type="button">
            <Camera size={16} />
            {t('dashboard.prendrePhoto')}
          </button>
          <button className="btn" onClick={() => navigate('/app/scanner')} type="button">
            <FileScan size={16} />
            {t('dashboard.scannerDocument')}
          </button>
          <button className="btn" onClick={() => navigate('/app/office')} type="button">
            <Building2 size={16} />
            {t('dashboard.convertirOffice')}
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
        <div className="dashboard-section-titre"><div><span className="dashboard-kicker">{t('dashboard.accesRapide')}</span><h3>{t('dashboard.quEstCe')}</h3></div><Link to="/app/pipelines" className="btn btn-fantome btn-petit">{t('dashboard.parcourirPipelines')}</Link></div>
        <div className="dashboard-actions-grid">
          <Link to="/app/cv" className="dashboard-action"><span className="dashboard-action-icon"><FileScan size={19} /></span><strong>{t('dashboard.creerCv')}</strong><small>{t('dashboard.sixModeles')}</small></Link>
          <Link to="/app/images" className="dashboard-action"><span className="dashboard-action-icon"><Camera size={19} /></span><strong>{t('dashboard.modifierImage')}</strong><small>{t('dashboard.allegerRecadrer')}</small></Link>
          <Link to="/app/pdf" className="dashboard-action"><span className="dashboard-action-icon"><FolderOpen size={19} /></span><strong>{t('dashboard.preparerPdf')}</strong><small>{t('dashboard.assemblerCompresser')}</small></Link>
          <Link to="/app/pipelines" className="dashboard-action"><span className="dashboard-action-icon"><Zap size={19} /></span><strong>{t('dashboard.lancerPipeline')}</strong><small>{t('dashboard.enchainerEtapes')}</small></Link>
        </div>
      </section>

      {!installe && (
        <Carte
          titre={t('dashboard.installerTitre')}
          sousTitre={t('dashboard.installerSousTitre')}
          action={
            <Bouton variante="secondaire" taille="petit" onClick={() => navigate('/app/installer')}>
              {t('dashboard.commentInstaller')}
            </Bouton>
          }
        >
          {peutInstaller ? (
            <Bouton onClick={() => installer()}> {t('dashboard.installerMaintenant')}</Bouton>
          ) : (
            <p style={{ margin: 0, color: 'var(--texte-doux)', fontSize: '0.9rem' }}>
              {t('dashboard.utiliseMenu')}
            </p>
          )}
        </Carte>
      )}

      <div className="grille-2">
        <Carte titre={t('dashboard.mesOutils')} sousTitre={t('dashboard.rechercheOutil')}>
          <input
            type="search"
            placeholder={t('dashboard.placeholderRecherche')}
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            aria-label={t('dashboard.rechercherOutil')}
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
                  <small>                    {o.id === 'office' ? t('dashboard.avecAccord') : t('dashboard.surAppareil')}</small>
                </span>
              </Link>
            ))}
            {!outilsFiltres.length && (
              <p style={{ color: 'var(--texte-doux)', fontSize: '0.9rem', margin: 0 }}>
                {t('dashboard.aucunOutil')} « {recherche} ».
              </p>
            )}
          </div>
        </Carte>

        <Carte
          titre={t('dashboard.activiteRecente')}
          sousTitre={t('dashboard.identifiantsCourts')}
          action={
            <Link to="/app/historique" className="btn btn-fantome btn-petit">
              {t('dashboard.toutVoir')}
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
              {t('dashboard.aucuneActivite')}
            </p>
          )}
        </Carte>
      </div>

      <Carte titre={t('dashboard.pipelinesSuggeres')} sousTitre={t('dashboard.enchainerActions')}>
        <div className="grille-outils-petits">
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><Zap size={17} /></span>
            <span>{t('dashboard.photosConcours')}<small>{t('dashboard.redimensionnerAllegar')}</small></span>
          </Link>
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><FolderOpen size={17} /></span>
            <span>{t('dashboard.dossierAdmin')}<small>{t('dashboard.plusieursImagesPdf')}</small></span>
          </Link>
          <Link to="/app/pipelines" className="outil-petit">
            <span className="puce" aria-hidden><Mic size={17} /></span>
            <span>{t('dashboard.vocalWhatsapp')}<small>{t('dashboard.opusMp3')}</small></span>
          </Link>
        </div>
      </Carte>
    </>
  );
}
