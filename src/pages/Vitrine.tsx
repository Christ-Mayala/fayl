import { Link } from 'react-router-dom';
import { Lock, Zap, Smartphone, Wrench, Sun, Moon, Images, FileText, Music2, Contact, type LucideIcon } from 'lucide-react';
import { CATALOGUE_OUTILS } from '../lib/catalogue';
import { IconeOutil } from '../composants/icones';
import { useAuth } from '../lib/auth';
import { useI18n, useT } from '../lib/i18n';
import { appliquerPreferences, lirePreferences, usePreferences } from '../lib/preferences';
import { useEffect } from 'react';

const ETAPES = [
  { titre: 'Dépose ton fichier', texte: 'Depuis l’accueil de l’app, dépose un fichier ou prends une photo. Fayl reconnaît le type et ouvre le bon outil.' },
  { titre: 'Ajuste en quelques clics', texte: 'Choisis les réglages (qualité, format, pages…). Le traitement se fait dans ton navigateur, sans envoi.' },
  { titre: 'Télécharge le résultat', texte: 'Récupère ton fichier prêt. L’historique garde un identifiant court et les tailles, jamais le contenu.' },
];

const FAQ = [
  { q: 'Mes fichiers sont-ils envoyés sur un serveur ?', r: 'Non. Tous les outils d’images, PDF, lecture, données, audio, vidéo, scanner, identité, floutage, CV et pipelines travaillent dans ton navigateur. Seules les conversions Office demandent ton accord avant l’envoi, puis le fichier est supprimé aussitôt.' },
  { q: 'Fayl fonctionne-t-il sans connexion ?', r: 'Oui pour les outils locaux une fois l’application installée. Les conversions Office et la création de compte demandent une connexion internet.' },
  { q: 'Que garde l’historique ?', r: 'Un identifiant court à la place du nom du fichier, l’outil utilisé, les tailles avant et après, la date et le résultat. Jamais le fichier lui-même. Tu peux l’effacer à tout moment dans Préférences.' },
  { q: 'Puis-je installer Fayl comme une application ?', r: 'Oui. Fayl est une PWA : depuis le navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».' },
  { q: 'À qui s’adresse Fayl ?', r: 'Aux étudiants, agents administratifs, créateurs et entrepreneurs qui préparent des dossiers, des photos ou des documents au quotidien, notamment avec un téléphone.' },
];

const HERO_CARTES: { icone: LucideIcon; titre: string; texte: string }[] = [
  { icone: Images, titre: 'Photo allégée', texte: '3,8 Mo → 420 Ko, sans perte visible' },
  { icone: FileText, titre: '3 PDF fusionnés', texte: 'Dossier administratif en un seul fichier' },
  { icone: Music2, titre: 'Vocal WhatsApp en MP3', texte: 'Lisible sur tous les appareils' },
  { icone: Contact, titre: 'Photo d’identité 35 × 45 mm', texte: 'Planche prête à imprimer' },
];

const POURQUOI: { icone: LucideIcon; t: string; d: string }[] = [
  { icone: Lock, t: 'Privé par défaut', d: 'Les outils locaux ne quittent jamais ton appareil. Aucun stockage, aucune publicité, aucun pistage.' },
  { icone: Zap, t: 'Rapide, même en ligne lente', d: 'Le traitement se fait sur ton téléphone ou ton PC. Seules les librairies utiles se chargent.' },
  { icone: Smartphone, t: 'Pensé mobile et ordinateur', d: 'Une interface claire, installable comme application, qui marche aussi hors ligne.' },
  { icone: Wrench, t: 'Du dépôt à l’outil', d: 'Dépose un fichier : Fayl reconnaît le type et t’oriente vers l’outil adapté.' },
];

export default function Vitrine() {
  const t = useT();
  const { langue, setLangue } = useI18n();
  const { utilisateur } = useAuth();
  const { preferences, enregistrer } = usePreferences();
  useEffect(() => {
    appliquerPreferences(lirePreferences());
  }, []);
  const sombre = document.documentElement.dataset.theme === 'sombre';

  return (
    <div className="vitrine">
      <header className="vitrine-entete">
        <div className="vitrine-barre">
          <Link to="/" className="logo">
            <span className="logo-marque">F</span> Fayl
          </Link>
          <nav className="vitrine-nav">
            <a href="#outils">Outils</a>
            <a href="#pourquoi" className="masquer-mobile">Pourquoi</a>
            <a href="#etapes" className="masquer-mobile">Comment ça marche</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#faq" className="masquer-mobile">FAQ</a>
            <button
              className="btn btn-fantome btn-petit"
              onClick={() => setLangue(langue === 'fr' ? 'en' : 'fr')}
              type="button"
              aria-label="Changer de langue"
            >
              {langue === 'fr' ? 'EN' : 'FR'}
            </button>
            <button
              className="btn btn-fantome btn-petit bouton-icone"
              onClick={() => enregistrer({ ...preferences, theme: sombre ? 'clair' : 'sombre' })}
              aria-label="Changer de thème"
              title="Changer de thème"
              type="button"
            >
              {sombre ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {utilisateur ? (
              <Link to="/app" className="btn btn-primaire btn-petit">
                Mon espace
              </Link>
            ) : (
              <>
                <Link to="/connexion" className="btn btn-fantome btn-petit">
                  Connexion
                </Link>
                <Link to="/inscription" className="btn btn-primaire btn-petit">
                  Commencer
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="conteneur hero">
          <div>
            <span className="badge">
              <Lock size={14} />
              {t('hero.badge')}
            </span>
            <h1>
              {t('hero.titre').split('\n').map((l, i) => (
                <span key={i}>{i > 0 && <br />}{l}</span>
              ))}
            </h1>
            <p className="mene">{t('hero.mene')}</p>
            <div className="hero-actions">
              <Link to={utilisateur ? '/app' : '/inscription'} className="btn btn-primaire">
                {utilisateur ? t('hero.cta.espace') : t('hero.cta.inscription')}
              </Link>
              <a href="#outils" className="btn btn-secondaire">
                Voir les outils
              </a>
            </div>
            <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--texte-doux)' }}>
              {t('hero.gratuit')}
            </p>
          </div>
          <div className="hero-visuel" aria-hidden>
            {HERO_CARTES.map((c) => {
              const Icone = c.icone;
              return (
                <div className="hero-carte" key={c.titre}>
                  <span className="hero-carte-ico">
                    <Icone size={18} strokeWidth={1.8} />
                  </span>
                  <div>
                    <b>{c.titre}</b>
                    <span>{c.texte}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section id="outils" className="section">
          <div className="conteneur">
            <div className="section-titre">
              <h2>Des outils simples, réunis au même endroit</h2>
              <p>Choisis un outil, dépose ton fichier, télécharge le résultat. Rien d’autre à installer.</p>
            </div>
            <div className="grille-outils">
              {CATALOGUE_OUTILS.map((o) => (
                <Link to={utilisateur ? o.chemin : '/inscription'} key={o.id} className="carte-outil">
                  <span className="puce" aria-hidden>
                    <IconeOutil id={o.id} taille={19} />
                  </span>
                  <h3>{o.nom}</h3>
                  <p>{o.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="pourquoi" className="section section-alternee">
          <div className="conteneur">
            <div className="section-titre">
              <h2>Pourquoi Fayl ?</h2>
              <p>Parce que préparer un fichier ne devrait jamais demander dix sites et trois comptes.</p>
            </div>
            <div className="grille-outils">
              {POURQUOI.map((x) => {
                const Icone = x.icone;
                return (
                  <div className="carte-outil" key={x.t} style={{ cursor: 'default' }}>
                    <span className="puce" aria-hidden>
                      <Icone size={19} strokeWidth={1.75} />
                    </span>
                    <h3>{x.t}</h3>
                    <p>{x.d}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="etapes" className="section">
          <div className="conteneur">
            <div className="section-titre">
              <h2>Comment ça marche</h2>
              <p>Trois étapes, moins d’une minute.</p>
            </div>
            <div className="etapes">
              {ETAPES.map((e, i) => (
                <div className="etape" key={e.titre}>
                  <div className="etape-num">{i + 1}</div>
                  <h3>{e.titre}</h3>
                  <p style={{ color: 'var(--texte-doux)', fontSize: '0.92rem', margin: 0 }}>{e.texte}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="tarifs" className="section section-alternee">
          <div className="conteneur">
            <div className="section-titre">
              <h2>Tarifs simples et honnêtes</h2>
              <p>Tous les outils essentiels sont gratuits. Une offre Plus viendra pour ceux qui veulent aller plus loin.</p>
            </div>
            <div className="tarifs">
              <div className="tarif mis-en-avant">
                <strong>Gratuit</strong>
                <div className="prix">0 FCFA</div>
                <span style={{ color: 'var(--texte-doux)', fontSize: '0.88rem' }}>Pour tous, sans limite de date</span>
                <ul>
                  <li>Tous les outils locaux (images, PDF, lecture, données, audio, vidéo, scanner, identité, floutage, CV, pipelines)</li>
                  <li>Compte utilisateur et préférences synchronisées</li>
                  <li>Historique et pipelines sur l’appareil</li>
                  <li>Application installable (PWA)</li>
                </ul>
                <Link to="/inscription" className="btn btn-primaire">
                  Commencer gratuitement
                </Link>
              </div>
              <div className="tarif">
                <strong>Plus (bientôt)</strong>
                <div className="prix">À définir</div>
                <span style={{ color: 'var(--texte-doux)', fontSize: '0.88rem' }}>Pour les professionnels et équipes</span>
                <ul>
                  <li>Fichiers plus lourds et traitement par lots</li>
                  <li>Modèles de CV et de dossiers supplémentaires</li>
                  <li>Support prioritaire</li>
                </ul>
                <button className="btn btn-secondaire" disabled>
                  En préparation
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="section">
          <div className="conteneur" style={{ maxWidth: 780 }}>
            <div className="section-titre">
              <h2>Questions fréquentes</h2>
            </div>
            <div className="faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="pied" id="legal">
        <div className="conteneur pied-barre">
          <div>
            <Link to="/" className="logo" style={{ marginBottom: '0.4rem' }}>
              <span className="logo-marque">F</span> Fayl
            </Link>
            <p style={{ margin: '0.4rem 0 0' }}>
              Plateforme d’outils pour vos fichiers — conçue à Brazzaville, Congo.
            </p>
            <p style={{ margin: '0.2rem 0 0' }}>© {new Date().getFullYear()} Fayl. Tous droits réservés.</p>
          </div>
          <div>
            <Link to="/legal/mentions-legales">Mentions légales</Link>
            <Link to="/legal/confidentialite">Confidentialité</Link>
            <Link to="/legal">Informations légales</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
