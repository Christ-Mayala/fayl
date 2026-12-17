import { useRef, useState } from 'react';
import { ArrowLeft, Check, Download, Eye, ImagePlus, Plus, Save, Trash2, X } from 'lucide-react';
import { Carte, Champ, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { formatDate, nomSansExtension } from '../lib/format';
import {
  MODELES_CV,
  cvVide,
  exporterCvPdf,
  lireCvs,
  sauvegarderCv,
  supprimerCv,
  type CvData,
  type ModeleCv,
} from '../outils/cv';
import { ApercuCv } from './ApercuCv';

const listeVersTexte = (l: string[]) => l.join('\n');
const texteVersListe = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const COULEURS_CV = ['#642b80', '#2563eb', '#0f766e', '#b45309', '#be123c', '#202124'];
const COULEURS_MODELE: Record<ModeleCv, string> = {
  moderne: '#642b80', classique: '#303030', minimal: '#111827', elegant: '#b8860b', impact: '#111827', central: '#642b80', studio: '#4c275f', editorial: '#642b80',
  executive: '#1e3a8a', corporate: '#2563eb', compact: '#111827', ats: '#303030', portfolio: '#7c3aed', academic: '#b8860b', timeline: '#0f766e', sidebar: '#4c275f', card: '#2563eb', monochrome: '#111827', creative: '#be123c', premium: '#b8860b',
};
const exempleCv = (modele: ModeleCv) => ({
  ...cvVide(), modele, couleur: COULEURS_MODELE[modele], nom: 'Alexandre Martin', titre: 'Product designer',
  email: 'alexandre.martin@email.com', telephone: '+33 6 12 34 56 78', ville: 'Paris', lien: 'linkedin.com/in/alexandremartin',
  resume: 'Designer produit spécialisé dans les outils numériques. Je transforme les besoins complexes en expériences simples, utiles et accessibles.',
  experiences: [{ poste: 'Product designer', entreprise: 'Atelier Numérique', periode: '2022 — aujourd’hui', description: 'Conception d’expériences web et mobile. Refonte du parcours d’inscription : +24 % de finalisation.' }],
  formations: [{ diplome: 'Master design d’interaction', etablissement: 'École des Gobelins', periode: '2020 — 2022' }],
  competences: ['Recherche utilisateur', 'Figma', 'Design system', 'Prototypage'],
  langues: [{ langue: 'Français', niveau: 'natif' }, { langue: 'Anglais', niveau: 'professionnel' }],
  centresInteret: ['Photographie', 'Architecture'],
  certifications: ['Certification UX Design', 'Google Analytics'],
});

export default function Cv() {
  const [cvs, setCvs] = useState<CvData[]>(() => lireCvs());
  const [courant, setCourant] = useState<CvData | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [succes, setSucces] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const [apercuExport, setApercuExport] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  const modifier = (patch: Partial<CvData>) => setCourant((c) => (c ? { ...c, ...patch } : c));

  const choisirPhoto = async (fichier?: File) => {
    if (!fichier || !fichier.type.startsWith('image/')) return;
    try {
      const url = URL.createObjectURL(fichier);
      const image = new Image();
      image.onload = () => {
        const taille = 480;
        const canvas = document.createElement('canvas');
        canvas.width = taille;
        canvas.height = taille;
        const contexte = canvas.getContext('2d');
        if (contexte) {
          const cote = Math.min(image.naturalWidth, image.naturalHeight);
          const x = (image.naturalWidth - cote) / 2;
          const y = (image.naturalHeight - cote) / 2;
          contexte.fillStyle = '#ffffff';
          contexte.fillRect(0, 0, taille, taille);
          contexte.drawImage(image, x, y, cote, cote, 0, 0, taille, taille);
          modifier({ photo: canvas.toDataURL('image/jpeg', 0.84) });
        }
        URL.revokeObjectURL(url);
      };
      image.onerror = () => { URL.revokeObjectURL(url); setErreur('Cette image ne peut pas être utilisée.'); };
      image.src = url;
    } catch {
      setErreur('Impossible de charger cette photo.');
    }
  };

  const enregistrer = (cv: CvData | null = courant) => {
    if (!cv) return;
    if (!cv.nom.trim()) {
      setErreur('Indique au moins ton nom avant d’enregistrer.');
      return;
    }
    setErreur('');
    setCvs(sauvegarderCv(cv));
    setCourant({ ...cv });
    setSucces('CV enregistré sur cet appareil.');
    setTimeout(() => setSucces(''), 2500);
  };

  const exporter = async () => {
    if (!courant) return;
    if (!courant.nom.trim()) {
      setErreur('Indique au moins ton nom avant d’exporter.');
      return;
    }
    // Validation : vérifier que le CV a du contenu
    const aHasContent =
      courant.resume.trim() ||
      courant.experiences.some((e) => e.poste || e.entreprise || e.description) ||
      courant.formations.some((f) => f.diplome || f.etablissement) ||
      courant.competences.length ||
      courant.langues.some((l) => l.langue) ||
      courant.centresInteret.length;
    if (!aHasContent) {
      setErreur('Ajoute au moins une expérience, une formation ou une compétence avant d’exporter.');
      return;
    }
    setErreur('');
    setEnCours(true);
    try {
      const blob = await exporterCvPdf(courant);
      setApercuExport(false);
      setResultats([{ nom: `${nomSansExtension(courant.nom)}-cv.pdf`, blob }]);
      enregistrer(courant);
    } catch (e) {
      setErreur((e as Error).message || 'Export PDF impossible.');
    } finally {
      setEnCours(false);
    }
  };

  if (courant) {
    return (
      <>
        <div className="cv-barre-edition">
          <button
            className="btn btn-fantome btn-petit"
            onClick={() => { setCourant(null); setResultats([]); setErreur(''); }}
            type="button"
          >
            <ArrowLeft size={16} />
            Mes CV
          </button>
          <div className="cv-barre-actions">
            <button className="btn btn-secondaire btn-petit" onClick={() => enregistrer()} type="button">
              <Save size={15} />
              Enregistrer
            </button>
            <button className="btn btn-primaire btn-petit" onClick={() => setApercuExport(true)} disabled={enCours} type="button">
              <Download size={15} />
              {enCours ? 'Export…' : 'Exporter en PDF'}
            </button>
          </div>
        </div>

        {(erreur || succes) && (
          <div>
            {erreur && <Message type="erreur">{erreur}</Message>}
            {succes && <Message type="succes">{succes}</Message>}
          </div>
        )}

        <div className="cv-editeur">
          <div className="cv-formulaire">
            <Carte
              titre={cvs.some((c) => c.id === courant.id) ? 'Modifier le CV' : 'Nouveau CV'}
              sousTitre="Remplis les sections, choisis un modèle : l’aperçu se met à jour à droite."
            >
              <section className="cv-edit-section cv-identite-section">
              <div className="cv-section-entete"><span className="cv-section-numero">01</span><div><h4>Ton profil</h4><p>Commence par les informations que les recruteurs doivent repérer.</p></div></div>
              <div className="cv-photo-editor">
                <div className="cv-photo-editor-visuel">{courant.photo ? <img src={courant.photo} alt="Portrait ajouté au CV" /> : <ImagePlus size={21} />}</div>
                <div><strong>Photo de profil</strong><span>Facultative · recadrée automatiquement au format carré</span><div className="cv-photo-actions">
                  <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => { void choisirPhoto(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                  <button className="btn btn-secondaire btn-petit" onClick={() => photoRef.current?.click()} type="button">{courant.photo ? 'Changer la photo' : 'Ajouter une photo'}</button>
                  {courant.photo && <button className="btn btn-fantome btn-petit" onClick={() => modifier({ photo: '' })} type="button">Retirer</button>}
                </div></div>
              </div>
              <div className="grille-2">
                <Champ etiquette="Nom complet">
                  <input type="text" value={courant.nom} onChange={(e) => modifier({ nom: e.target.value })} placeholder="Christ Gottlib MAYALA" />
                </Champ>
                <Champ etiquette="Titre / poste visé">
                  <input type="text" value={courant.titre} onChange={(e) => modifier({ titre: e.target.value })} placeholder="Développeur web" />
                </Champ>
              </div>
              <div className="grille-3">
                <Champ etiquette="Email">
                  <input type="email" value={courant.email} onChange={(e) => modifier({ email: e.target.value })} />
                </Champ>
                <Champ etiquette="Téléphone">
                  <input type="text" value={courant.telephone} onChange={(e) => modifier({ telephone: e.target.value })} />
                </Champ>
                <Champ etiquette="Ville">
                  <input type="text" value={courant.ville} onChange={(e) => modifier({ ville: e.target.value })} placeholder="Brazzaville" />
                </Champ>
              </div>
              <Champ etiquette="Lien (portfolio, LinkedIn…)">
                <input type="text" value={courant.lien} onChange={(e) => modifier({ lien: e.target.value })} />
              </Champ>
              <Champ etiquette="Profil / résumé">
                <textarea value={courant.resume} onChange={(e) => modifier({ resume: e.target.value })} rows={3} />
              </Champ>
              </section>

              <section className="cv-edit-section cv-couleur-section">
                <div className="cv-section-entete"><span className="cv-section-numero">02</span><div><h4>Identité visuelle</h4><p>Choisis une teinte pour les titres et les détails du CV.</p></div></div>
                <div className="cv-choix-couleur">
                  <div className="cv-pastilles-couleur" aria-label="Couleurs suggérées">
                    {COULEURS_CV.map((couleur) => <button key={couleur} type="button" className={`cv-pastille ${courant.couleur === couleur ? 'active' : ''}`} style={{ background: couleur }} onClick={() => modifier({ couleur })} aria-label={`Choisir la couleur ${couleur}`} aria-pressed={courant.couleur === couleur} />)}
                  </div>
                  <label className="cv-couleur-libre"><input type="color" value={courant.couleur || '#642b80'} onChange={(e) => modifier({ couleur: e.target.value })} /><span>Couleur personnalisée</span></label>
                </div>
              </section>

              <section className="cv-edit-section"><div className="cv-section-entete"><span className="cv-section-numero">03</span><div><h4>Expériences</h4><p>Décris tes missions et les résultats obtenus.</p></div></div>
              {courant.experiences.map((exp, i) => (
                <div key={i} className="cv-bloc-form" >
                  <div className="grille-2">
                    <input type="text" placeholder="Poste" value={exp.poste} onChange={(e) => {
                      const experiences = [...courant.experiences];
                      experiences[i] = { ...exp, poste: e.target.value };
                      modifier({ experiences });
                    }} />
                    <input type="text" placeholder="Entreprise" value={exp.entreprise} onChange={(e) => {
                      const experiences = [...courant.experiences];
                      experiences[i] = { ...exp, entreprise: e.target.value };
                      modifier({ experiences });
                    }} />
                  </div>
                  <input type="text" placeholder="Période (ex. 2023 – aujourd’hui)" value={exp.periode} onChange={(e) => {
                    const experiences = [...courant.experiences];
                    experiences[i] = { ...exp, periode: e.target.value };
                    modifier({ experiences });
                  }} />
                  <textarea placeholder="Missions et résultats" rows={2} value={exp.description} onChange={(e) => {
                    const experiences = [...courant.experiences];
                    experiences[i] = { ...exp, description: e.target.value };
                    modifier({ experiences });
                  }} />
                  <div>
                    <button className="btn btn-fantome btn-petit" onClick={() => modifier({ experiences: courant.experiences.filter((_, idx) => idx !== i) })} type="button">
                      <Trash2 size={14} />
                      Retirer
                    </button>
                  </div>
                </div>
              ))}
              <button className="btn btn-secondaire btn-petit" onClick={() => modifier({ experiences: [...courant.experiences, { poste: '', entreprise: '', periode: '', description: '' }] })} type="button">
                <Plus size={14} />
                Ajouter une expérience
              </button>
              </section>

              <section className="cv-edit-section"><div className="cv-section-entete"><span className="cv-section-numero">04</span><div><h4>Formations</h4><p>Ajoute les diplômes les plus pertinents.</p></div></div>
              {courant.formations.map((f, i) => (
                <div key={i} className="cv-bloc-form">
                  <div className="grille-2">
                    <input type="text" placeholder="Diplôme" value={f.diplome} onChange={(e) => {
                      const formations = [...courant.formations];
                      formations[i] = { ...f, diplome: e.target.value };
                      modifier({ formations });
                    }} />
                    <input type="text" placeholder="Établissement" value={f.etablissement} onChange={(e) => {
                      const formations = [...courant.formations];
                      formations[i] = { ...f, etablissement: e.target.value };
                      modifier({ formations });
                    }} />
                  </div>
                  <input type="text" placeholder="Période" value={f.periode} onChange={(e) => {
                    const formations = [...courant.formations];
                    formations[i] = { ...f, periode: e.target.value };
                    modifier({ formations });
                  }} />
                  <div>
                    <button className="btn btn-fantome btn-petit" onClick={() => modifier({ formations: courant.formations.filter((_, idx) => idx !== i) })} type="button">
                      <Trash2 size={14} />
                      Retirer
                    </button>
                  </div>
                </div>
              ))}
              <button className="btn btn-secondaire btn-petit" onClick={() => modifier({ formations: [...courant.formations, { diplome: '', etablissement: '', periode: '' }] })} type="button">
                <Plus size={14} />
                Ajouter une formation
              </button>
              </section>

              <section className="cv-edit-section"><div className="cv-section-entete"><span className="cv-section-numero">05</span><div><h4>En plus</h4><p>Compétences, langues et centres d’intérêt.</p></div></div>
              <div className="grille-3 cv-bloc-plus">
                  <Champ etiquette="Compétences (une par ligne)">
                  <textarea value={listeVersTexte(courant.competences)} onChange={(e) => modifier({ competences: texteVersListe(e.target.value) })} rows={5} placeholder="Ex. Gestion de projet&#10;Suite Office&#10;Figma" />
                </Champ>
                <Champ etiquette="Centres d’intérêt (un par ligne)">
                  <textarea value={listeVersTexte(courant.centresInteret)} onChange={(e) => modifier({ centresInteret: texteVersListe(e.target.value) })} rows={5} placeholder="Un centre d’intérêt par ligne" />
                </Champ>
                <div className="champ">
                  <span className="champ-etiquette">Langues</span>
                  {courant.langues.map((l, i) => (
                    <div key={i} style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.4rem' }}>
                      <input type="text" placeholder="Langue" value={l.langue} onChange={(e) => {
                        const langues = [...courant.langues];
                        langues[i] = { ...l, langue: e.target.value };
                        modifier({ langues });
                      }} />
                      <input type="text" placeholder="Niveau" value={l.niveau} onChange={(e) => {
                        const langues = [...courant.langues];
                        langues[i] = { ...l, niveau: e.target.value };
                        modifier({ langues });
                      }} />
                      <button className="btn btn-fantome btn-petit bouton-icone" onClick={() => modifier({ langues: courant.langues.filter((_, idx) => idx !== i) })} aria-label="Retirer la langue" type="button">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button className="btn btn-secondaire btn-petit" onClick={() => modifier({ langues: [...courant.langues, { langue: '', niveau: '' }] })} type="button">
                    <Plus size={14} />
                    Langue
                  </button>
                </div>
              </div>
              </section>

              <section className="cv-edit-section"><div className="cv-section-entete"><span className="cv-section-numero">07</span><div><h4>Certifications</h4><p>Ajoute tes certifications, prix ou formations complémentaires.</p></div></div>
                <Champ etiquette="Certifications (une par ligne)">
                  <textarea value={listeVersTexte(courant.certifications)} onChange={(e) => modifier({ certifications: texteVersListe(e.target.value) })} rows={4} placeholder="Ex. Certification UX Design\nGoogle Analytics" />
                </Champ>
              </section>

              <section className="cv-edit-section"><div className="cv-section-entete"><span className="cv-section-numero">06</span><div><h4>Choisir une mise en page</h4><p>Change de modèle sans perdre les informations saisies.</p></div></div>
              <div className="cv-modeles">
                {(Object.keys(MODELES_CV) as ModeleCv[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => modifier({ modele: m, couleur: COULEURS_MODELE[m] })}
                    className={`pipeline-carte cv-choix-modele ${courant.modele === m ? 'modele-actif' : ''}`}
                  >
                    <span className={`cv-vignette cv-vignette-${m}`} aria-hidden>
                      <i /><i /><i /><i /><i />
                    </span>
                    <strong>{MODELES_CV[m].nom}</strong>
                    <span>{MODELES_CV[m].description}</span>
                    {courant.modele === m && (
                      <span className="cv-modele-coche" aria-hidden>
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                ))}
              </div>
              </section>

              <div className="zone-action">
                <p className="cv-validation-note"><Eye size={15} /> Vérifie l’aperçu à droite avant de valider le PDF.</p>
                  <button className="btn btn-primaire" onClick={() => setApercuExport(true)} disabled={enCours} type="button">
                  <Download size={16} />
                  {enCours ? 'Export…' : 'Vérifier le CV avant export'}
                </button>
                <button className="btn btn-secondaire" onClick={() => enregistrer()} type="button">
                  <Save size={16} />
                  Enregistrer seulement
                </button>
              </div>
            </Carte>
          </div>

          <aside className="cv-colonne-apercu">
            <div className="cv-apercu-cadre">
              <div className="cv-apercu-barre">
                <span className="cv-apercu-titre">
                  <Eye size={15} />
                  Aperçu en direct
                </span>
                <span className="cv-apercu-modele">{MODELES_CV[courant.modele].nom}</span>
              </div>
              <div className="cv-apercu-zone">
                <ApercuCv cv={courant} />
              </div>
            </div>
          </aside>
        </div>

        {resultats.length > 0 && (
          <Carte titre="Résultat">
            <Resultats resultats={resultats} outil="CV — export PDF" onVider={() => setResultats([])} />
          </Carte>
        )}

        {apercuExport && (
          <div className="cv-validation-voile" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setApercuExport(false); }}>
            <section className="cv-validation-dialog" role="dialog" aria-modal="true" aria-labelledby="cv-validation-titre">
              <header><div><span className="dashboard-kicker">ÉTAPE DE VALIDATION</span><h2 id="cv-validation-titre">Vérifie ton CV avant le téléchargement</h2><p>Parcours l’aperçu. Tu peux revenir modifier les informations avant de générer le PDF.</p></div><button className="btn btn-fantome btn-petit bouton-icone" onClick={() => setApercuExport(false)} aria-label="Fermer l’aperçu" type="button"><X size={18} /></button></header>
              <div className="cv-validation-apercu"><ApercuCv cv={courant} /></div>
              <footer><button className="btn btn-secondaire" onClick={() => setApercuExport(false)} type="button">Retour à la modification</button><button className="btn btn-primaire" onClick={exporter} disabled={enCours} type="button"><Download size={16} />{enCours ? 'Préparation du PDF…' : 'Valider et préparer le PDF'}</button></footer>
            </section>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <Carte
        titre="Mes CV"
        sousTitre="Crée et modifie tes CV sur cet appareil, puis exporte-les en PDF."
        action={
          <button className="btn btn-primaire btn-petit" onClick={() => { setCourant(cvVide()); setResultats([]); setErreur(''); }} type="button">
            <Plus size={15} />
            Nouveau CV
          </button>
        }
      >
        {cvs.length === 0 ? (
          <p style={{ color: 'var(--texte-doux)', margin: 0 }}>
            Aucun CV pour le moment. Clique sur « Nouveau CV » : tes données restent dans ce navigateur.
          </p>
        ) : (
          <div className="cv-liste">
            {cvs.map((cv) => (
              <article className="cv-carte-liste" key={cv.id}>
                <div className="cv-mini-cadre" aria-hidden>
                  <ApercuCv cv={cv} className="cv-mini" />
                </div>
                <div className="cv-carte-infos">
                  <strong>{cv.nom || 'Sans nom'}</strong>
                  <span className="cv-carte-poste">{cv.titre || 'Sans titre'}</span>
                  <small>
                    {MODELES_CV[cv.modele]?.nom || cv.modele} · modifié le {formatDate(cv.modifieLe)}
                  </small>
                  <div className="cv-carte-actions">
                    <button className="btn btn-secondaire btn-petit" onClick={() => { setCourant({ ...cv }); setResultats([]); }} type="button">
                      Modifier
                    </button>
                    <button
                      className="btn btn-danger btn-petit"
                      onClick={() => {
                        if (confirm(`Supprimer le CV « ${cv.nom || 'Sans nom'} » ?`)) setCvs(supprimerCv(cv.id));
                      }}
                      type="button"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Carte>

      <Carte titre="Choisir un modèle" sousTitre="Huit directions visuelles, à personnaliser puis à examiner en entier avant chaque export.">
        <div className="cv-galerie-modeles">
          {(Object.keys(MODELES_CV) as ModeleCv[]).map((m) => (
            <div className="cv-modele-carte" key={m}>
              <div className="cv-modele-apercu"><ApercuCv cv={exempleCv(m)} className="cv-mini" /></div>
              <strong>{MODELES_CV[m].nom}</strong>
              <p>{MODELES_CV[m].description}</p>
              <button
                className="btn btn-secondaire btn-petit"
                onClick={() => { setCourant({ ...cvVide(), modele: m, couleur: COULEURS_MODELE[m] }); setResultats([]); }}
                type="button"
              >
                Utiliser ce modèle
              </button>
            </div>
          ))}
        </div>
      </Carte>
    </>
  );
}
