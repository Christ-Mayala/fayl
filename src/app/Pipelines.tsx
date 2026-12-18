import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n';
import { Carte, Dropzone, ListeFichiers, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { formatTaille } from '../lib/format';
import {
  decrireEtape,
  enregistrerPipeline,
  executerPipeline,
  lirePipelines,
  supprimerPipeline,
  type EtapePipeline,
  type Pipeline,
} from '../outils/pipelines';

function creerActions(t: (k: string) => string): { id: string; libelle: string; etape: EtapePipeline }[] {
  return [
    { id: 'img-alleger', libelle: t('pipelines.actionImgAlleger'), etape: { outil: 'images', action: 'alleger', params: { qualite: 0.7, dimensionMax: 1600, format: 'jpeg' } } },
    { id: 'img-redim', libelle: t('pipelines.actionImgRedim'), etape: { outil: 'images', action: 'redimensionner', params: { largeur: 1600, hauteur: 0, format: 'jpeg', qualite: 0.85 } } },
    { id: 'img-webp', libelle: t('pipelines.actionImgWebp'), etape: { outil: 'images', action: 'convertir', params: { format: 'webp', qualite: 0.85 } } },
    { id: 'img-png', libelle: t('pipelines.actionImgPng'), etape: { outil: 'images', action: 'convertir', params: { format: 'png', qualite: 1 } } },
    { id: 'img-jpeg', libelle: t('pipelines.actionImgJpeg'), etape: { outil: 'images', action: 'convertir', params: { format: 'jpeg', qualite: 0.78 } } },
    { id: 'img-1200', libelle: t('pipelines.actionImg1200'), etape: { outil: 'images', action: 'redimensionner', params: { largeur: 1200, hauteur: 0, format: 'jpeg', qualite: 0.8 } } },
    { id: 'img-pdf', libelle: t('pipelines.actionImgPdf'), etape: { outil: 'pdf', action: 'imagesEnPdf', params: { formatPage: 'a4' } } },
    { id: 'vocal-mp3', libelle: t('pipelines.actionVocalMp3'), etape: { outil: 'audioVideo', action: 'vocalMp3', params: { debit: '128k' } } },
    { id: 'tableau-json', libelle: t('pipelines.actionTableauJson'), etape: { outil: 'donnees', action: 'tableau', params: { format: 'json' } } },
    { id: 'tableau-csv', libelle: t('pipelines.actionTableauCsv'), etape: { outil: 'donnees', action: 'tableau', params: { format: 'csv' } } },
    { id: 'tableau-tsv', libelle: t('pipelines.actionTableauTsv'), etape: { outil: 'donnees', action: 'tableau', params: { format: 'tsv' } } },
  ];
}

export default function Pipelines() {
  const t = useT();
  const ACTIONS_PREDEFINIES = creerActions(t);
  const [pipelines, setPipelines] = useState<Pipeline[]>(() => lirePipelines());
  const [choisi, setChoisi] = useState<Pipeline | null>(null);
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [progression, setProgression] = useState(0);
  const [etape, setEtape] = useState('');
  const [journal, setJournal] = useState<string[]>([]);
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const [erreur, setErreur] = useState('');

  const [nouveauNom, setNouveauNom] = useState('');
  const [nouvelleDescription, setNouvelleDescription] = useState('');
  const [etapesChoisies, setEtapesChoisies] = useState<string[]>([]);

  useEffect(() => {
    const maj = () => setPipelines(lirePipelines());
    window.addEventListener('fayl:pipelines', maj);
    return () => window.removeEventListener('fayl:pipelines', maj);
  }, []);

  useEffect(() => {
    setFichiers([]);
    setResultats([]);
    setJournal([]);
    setErreur('');
  }, [choisi?.id]);

  const lancer = async () => {
    if (!choisi) return;
    if (!fichiers.length) {
      setErreur(t('pipelines.deposerAuMoinsUn'));
      return;
    }
    setErreur('');
    setResultats([]);
    setJournal([]);
    setEnCours(true);
    setProgression(0);
    try {
      const res = await executerPipeline(choisi, fichiers, (p, libelle) => {
        setProgression(p);
        setEtape(libelle);
      });
      setJournal(res.journal);
      setResultats(res.fichiers.map((f) => ({ nom: f.nom, blob: f.blob })));
    } catch (e) {
      setErreur((e as Error).message || t('pipelines.pipelineEchoue'));
    } finally {
      setEnCours(false);
    }
  };

  const creer = () => {
    const etapes = etapesChoisies
      .map((id) => ACTIONS_PREDEFINIES.find((a) => a.id === id)?.etape)
      .filter((e): e is EtapePipeline => Boolean(e));
    if (!nouveauNom.trim() || !etapes.length) return;
    const p: Pipeline = {
      id: `pipeline-${Date.now()}`,
      nom: nouveauNom.trim(),
      description: nouvelleDescription.trim() || etapes.map(decrireEtape).join(' → '),
      etapes,
    };
    setPipelines(enregistrerPipeline(p));
    setNouveauNom('');
    setNouvelleDescription('');
    setEtapesChoisies([]);
  };

  return (
    <>
      <Carte titre={t('pipelines.titre')} sousTitre={t('pipelines.sousTitre')}>
        <div className="liste-pipelines">
          {pipelines.map((p) => (
            <div
              key={p.id}
              className="pipeline-carte"
              style={{ borderColor: choisi?.id === p.id ? 'var(--violet)' : undefined, background: choisi?.id === p.id ? 'var(--violet-doux)' : undefined }}
            >
              <strong>{p.nom}</strong>
              <p>{p.description}</p>
              <span className="etapes-pipeline">{p.etapes.map(decrireEtape).join(' → ')}</span>
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                <button className="btn btn-primaire btn-petit" onClick={() => setChoisi(p)} type="button">
                  {choisi?.id === p.id ? t('pipelines.selectionne') : t('pipelines.utiliser')}
                </button>
                {!p.modele && (
                  <button
                    className="btn btn-danger btn-petit"
                    onClick={() => {
                      if (confirm(`${t('pipelines.supprimerPipelineConfirm')} « ${p.nom} » ?`)) {
                        setPipelines(supprimerPipeline(p.id));
                        if (choisi?.id === p.id) setChoisi(null);
                      }
                    }}
                    type="button"
                  >
                    {t('pipelines.supprimer')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Carte>

      {choisi && (
        <Carte titre={`${t('pipelines.lancer')} : ${choisi.nom}`} sousTitre={choisi.etapes.map(decrireEtape).join(' → ')}>
          <Dropzone
            multiple
            libelle={t('pipelines.deposerFichiers')}
            aide={t('pipelines.aideDepot')}
            onFichiers={(f) => {
              setFichiers((prev) => [...prev, ...f]);
              setResultats([]);
            }}
          />
          <ListeFichiers fichiers={fichiers} onRetirer={(i) => setFichiers((f) => f.filter((_, idx) => idx !== i))} />
          <div className="zone-action">
            <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichiers.length}>
              {enCours ? t('pipelines.pipelineEnCours') : t('pipelines.lancerPipeline')}
            </button>
            <span style={{ color: 'var(--texte-doux)', fontSize: '0.85rem' }}>
              {fichiers.length} {t('pipelines.fichiers')} · {formatTaille(fichiers.reduce((s, f) => s + f.size, 0))}
            </span>
          </div>
          {enCours && (
            <div className="progression">
              <div className="progression-piste">
                <div className="progression-valeur" style={{ width: `${progression}%` }} />
              </div>
              <span>{etape || `${progression} %`}</span>
            </div>
          )}
          {erreur && <Message type="erreur">{erreur}</Message>}
          {journal.length > 0 && (
            <Message type="succes">
              {journal.map((j) => (
                <div key={j}>{j}</div>
              ))}
            </Message>
          )}
        </Carte>
      )}

      {resultats.length > 0 && (
        <Carte titre={t('pipelines.resultat')}>
          <Resultats resultats={resultats} outil={`${t('pipelines.outil')} — ${choisi?.nom || ''}`} onVider={() => setResultats([])} />
        </Carte>
      )}

      <Carte titre={t('pipelines.creerPipeline')} sousTitre={t('pipelines.creerSousTitre')}>
        <div className="grille-2">
          <label className="champ">
            <span className="champ-etiquette">{t('pipelines.nomPipeline')}</span>
            <input type="text" value={nouveauNom} onChange={(e) => setNouveauNom(e.target.value)} placeholder={t('pipelines.placeholderNom')} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('pipelines.descriptionFacultative')}</span>
            <input type="text" value={nouvelleDescription} onChange={(e) => setNouvelleDescription(e.target.value)} />
          </label>
        </div>
        <div className="champ">
          <span className="champ-etiquette">{t('pipelines.etapes')}</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.3rem' }}>
            {ACTIONS_PREDEFINIES.map((a) => {
              const index = etapesChoisies.indexOf(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setEtapesChoisies((prev) => (prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id]))}
                  className="outil-petit"
                  style={{ border: index >= 0 ? '1px solid var(--violet)' : '1px solid var(--bordure)', background: index >= 0 ? 'var(--violet-doux)' : 'transparent', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span className="puce" aria-hidden>
                    {index >= 0 ? index + 1 : '+'}
                  </span>
                  <span>
                    {a.libelle}
                    <small>{a.etape.outil}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="zone-action">
          <button className="btn btn-primaire" onClick={creer} disabled={!nouveauNom.trim() || !etapesChoisies.length}>
            {t('pipelines.enregistrerPipeline')}
          </button>
        </div>
      </Carte>
    </>
  );
}
