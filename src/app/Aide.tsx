import { Link } from 'react-router-dom';
import { Carte, Message } from '../composants';
import { IconeOutil } from '../composants/icones';
import { useT } from '../lib/i18n';

function creerAides(t: (k: string) => string): { id: string; titre: string; chemin: string; astuces: string[] }[] {
  return [
    { id: 'images', titre: t('nav.images'), chemin: '/app/images', astuces: [t('aide.images.astuce1'), t('aide.images.astuce2'), t('aide.images.astuce3')] },
    { id: 'pdf', titre: t('nav.pdf'), chemin: '/app/pdf', astuces: [t('aide.pdf.astuce1'), t('aide.pdf.astuce2'), t('aide.pdf.astuce3')] },
    { id: 'lecture', titre: t('nav.lecture'), chemin: '/app/lecture', astuces: [t('aide.lecture.astuce1'), t('aide.lecture.astuce2'), t('aide.lecture.astuce3')] },
    { id: 'donnees', titre: t('nav.donnees'), chemin: '/app/donnees', astuces: [t('aide.donnees.astuce1'), t('aide.donnees.astuce2')] },
    { id: 'scanner', titre: t('nav.scanner'), chemin: '/app/scanner', astuces: [t('aide.scanner.astuce1'), t('aide.scanner.astuce2'), t('aide.scanner.astuce3')] },
    { id: 'identite', titre: t('nav.identite'), chemin: '/app/identite', astuces: [t('aide.identite.astuce1'), t('aide.identite.astuce2'), t('aide.identite.astuce3')] },
    { id: 'audio', titre: t('nav.audio'), chemin: '/app/audio', astuces: [t('aide.audio.astuce1'), t('aide.audio.astuce2'), t('aide.audio.astuce3')] },
    { id: 'office', titre: t('nav.office'), chemin: '/app/office', astuces: [t('aide.office.astuce1'), t('aide.office.astuce2'), t('aide.office.astuce3')] },
    { id: 'pipelines', titre: t('nav.pipelines'), chemin: '/app/pipelines', astuces: [t('aide.pipelines.astuce1'), t('aide.pipelines.astuce2'), t('aide.pipelines.astuce3')] },
    { id: 'floutage', titre: t('nav.floutage'), chemin: '/app/floutage', astuces: [t('aide.floutage.astuce1'), t('aide.floutage.astuce2'), t('aide.floutage.astuce3')] },
  ];
}

export default function Aide() {
  const t = useT();
  const AIDES = creerAides(t);
  return (
    <>
      <Message type="info">
        {t('aide.message')}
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
            action={<Link to={a.chemin} className="btn btn-secondaire btn-petit">{t('aide.ouvrir')}</Link>}
          >
            <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--texte-doux)', fontSize: '0.9rem', lineHeight: 1.7 }}>
              {a.astuces.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Carte>
        ))}
      </div>
      <Carte titre={t('aide.confidentialite')} sousTitre={t('aide.confidentialiteSousTitre')}>
        <p style={{ margin: 0, color: 'var(--texte-doux)', fontSize: '0.92rem' }}>
          {t('aide.confidentialiteTexte')}
        </p>
      </Carte>
    </>
  );
}
