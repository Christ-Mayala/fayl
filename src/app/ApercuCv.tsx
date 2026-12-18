import type { ReactNode, CSSProperties } from 'react';
import { useT } from '../lib/i18n';
import { MODELES_CV } from '../outils/cv';
import type { CvData } from '../outils/cv';

/** Aperçu A4 live; les détails de couleur et de photo sont repris dans le PDF. */
export function ApercuCv({ cv, className = '' }: { cv: CvData; className?: string }) {
  const t = useT();
  const contact = [cv.email, cv.telephone, cv.ville, cv.lien].filter((v) => v && v.trim());
  const nom = cv.nom.trim() || t('apercuCv.nomPrenom');
  const couleur = cv.couleur || '#642b80';
  const pageStyle = { '--cv-accent': couleur } as CSSProperties;

  const Section = ({ titre, children }: { titre: string; children: ReactNode }) => (
    <section className="cv-section">
      <h3>{titre}</h3>
      {children}
    </section>
  );
  const Profil = () => cv.resume.trim() ? (
    <Section titre={t('apercuCv.profil')}><p className="cv-texte">{cv.resume}</p></Section>
  ) : null;
  const Experiences = () => cv.experiences.some((e) => e.poste || e.entreprise || e.description) ? (
    <Section titre={t('apercuCv.experiences')}>
      {cv.experiences.filter((e) => e.poste || e.entreprise || e.description).map((e, i) => (
        <div className="cv-bloc" key={i}>
          <p className="cv-bloc-titre">{[e.poste, e.entreprise].filter(Boolean).join(' — ') || t('apercuCv.experience')}</p>
          {e.periode.trim() && <p className="cv-periode">{e.periode}</p>}
          {e.description.trim() && <p className="cv-texte">{e.description}</p>}
        </div>
      ))}
    </Section>
  ) : null;
  const Formations = () => cv.formations.some((f) => f.diplome || f.etablissement) ? (
    <Section titre={t('apercuCv.formations')}>
      {cv.formations.filter((f) => f.diplome || f.etablissement).map((f, i) => (
        <div className="cv-bloc" key={i}>
          <p className="cv-bloc-titre">{[f.diplome, f.etablissement].filter(Boolean).join(' — ')}</p>
          {f.periode.trim() && <p className="cv-periode">{f.periode}</p>}
        </div>
      ))}
    </Section>
  ) : null;
  const Competences = () => cv.competences.filter(Boolean).length ? <Section titre={t('apercuCv.competences')}><p className="cv-texte">{cv.competences.filter(Boolean).join('  •  ')}</p></Section> : null;
  const Langues = () => cv.langues.some((l) => l.langue) ? (
    <Section titre={t('apercuCv.langues')}><p className="cv-texte">{cv.langues.filter((l) => l.langue).map((l) => `${l.langue}${l.niveau ? ` (${l.niveau})` : ''}`).join('  •  ')}</p></Section>
  ) : null;
  const Interets = () => cv.centresInteret.filter(Boolean).length ? <Section titre={t('apercuCv.centresInteret')}><p className="cv-texte">{cv.centresInteret.filter(Boolean).join('  •  ')}</p></Section> : null;
  const Certifications = () => cv.certifications.filter(Boolean).length ? <Section titre={t('apercuCv.certifications')}><p className="cv-texte">{cv.certifications.filter(Boolean).join('  •  ')}</p></Section> : null;
  const Photo = ({ className: photoClass = '' }: { className?: string }) => cv.photo ? <img className={`cv-photo ${photoClass}`} src={cv.photo} alt={t('apercuCv.portraitAlt')} /> : null;
  const enTeteClassParModele: Record<string, string> = {
    moderne: 'cv-bandeau', corporate: 'cv-bandeau', timeline: 'cv-bandeau', creative: 'cv-bandeau',
    impact: 'cv-bandeau cv-bandeau-impact', executive: 'cv-bandeau cv-bandeau-executive',
    elegant: 'cv-entete-elegant', academic: 'cv-entete-elegant', premium: 'cv-entete-elegant',
    editorial: 'cv-entete-editorial', portfolio: 'cv-entete-editorial',
  };
  const enTeteClass = enTeteClassParModele[cv.modele] || 'cv-entete-doc';

  const disposition = MODELES_CV[cv.modele].layout;
  const estDeuxColonnes = disposition === 'central' || disposition === 'studio';
  if (estDeuxColonnes) {
    return (
      <div className={`cv-page cv-page-${cv.modele} ${className}`} style={pageStyle} aria-label={t('apercuCv.apercuAlt')}>
        <header className="cv-central-entete">
          <div><h2>{nom}</h2>{cv.titre.trim() && <p className="cv-poste">{cv.titre}</p>}</div>
        </header>
        <div className={`cv-central-corps cv-${cv.modele}-corps`}>
          <aside className={`cv-central-gauche cv-${cv.modele}-gauche`}>
            <Photo />
            {contact.length > 0 && <div className="cv-central-contact">{contact.map((item) => <span key={item}>{item}</span>)}</div>}
            <Competences />
            <Langues />
            <Interets />
            <Certifications />
          </aside>
          <div className={`cv-barre-centrale cv-${cv.modele}-barre`} aria-hidden="true" />
          <div className="cv-central-droite">
            <Profil />
            <Experiences />
            <Formations />
          </div>
        </div>
      </div>
    );
  }

  return (
          <div className={`cv-page cv-page-${cv.modele} ${className}`} style={pageStyle} aria-label={t('apercuCv.apercuAlt')}>
      <header className={enTeteClass}>
        <div className="cv-identite-entete"><Photo /><div><h2>{nom}</h2>{cv.titre.trim() && <p className="cv-poste">{cv.titre}</p>}</div></div>
        {contact.length > 0 && <p className="cv-contact">{contact.join('  •  ')}</p>}
      </header>
      <div className="cv-corps">
        <Profil /><Experiences /><Formations /><Competences /><Langues /><Interets /><Certifications />
        {!cv.resume.trim() && !cv.experiences.some((e) => e.poste || e.entreprise || e.description) && !cv.formations.some((f) => f.diplome || f.etablissement) && !cv.competences.length && !cv.langues.some((l) => l.langue) && !cv.centresInteret.length && (
          <p className="cv-vide">{t('apercuCv.cvVide')}</p>
        )}
      </div>
    </div>
  );
}
