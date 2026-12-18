import { useEffect, useState } from 'react';
import { Carte, Dropzone, ListeFichiers, Message, Onglets } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { extensionDe, formatTaille, nomSansExtension } from '../lib/format';
import { consommerFichier } from '../lib/fichierDepose';
import { ajouterHistorique } from '../lib/historique';
import { useT } from '../lib/i18n';
import {
  allegerAudio,
  allegerVideo,
  convertirAudio,
  convertirVideo,
  extraireSonMp3,
  vocalVersMp3,
  type FormatAudio,
  type FormatVideo,
} from '../outils/audioVideo';

type OngletAudio = 'convertir' | 'alleger' | 'vocal';
type OngletVideo = 'alleger' | 'convertir' | 'son';

export default function AudioVideo({ mode }: { mode: 'audio' | 'video' }) {
  const t = useT();
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [onglet, setOnglet] = useState<OngletAudio | OngletVideo>(mode === 'audio' ? 'vocal' : 'alleger');
  const [formatAudio, setFormatAudio] = useState<FormatAudio>('mp3');
  const [formatVideo, setFormatVideo] = useState<FormatVideo>('mp4');
  const [debit, setDebit] = useState<'64' | '96' | '128' | '192'>('128');
  const [qualiteVideo, setQualiteVideo] = useState<'petite' | 'moyenne' | 'haute'>('moyenne');
  const [hauteurMax, setHauteurMax] = useState<360 | 720 | 1080>(720);
  const [enCours, setEnCours] = useState(false);
  const [progression, setProgression] = useState(0);
  const [etat, setEtat] = useState('');
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);

  useEffect(() => {
    const f = consommerFichier();
    if (f) setFichiers([f]);
  }, []);

  useEffect(() => {
    setFichiers([]);
    setResultats([]);
    setErreur('');
    setEtat('');
    setOnglet(mode === 'audio' ? 'vocal' : 'alleger');
  }, [mode]);

  const accepter = mode === 'audio' ? 'audio/*,.opus,.ogg,.mp3,.wav,.m4a,.aac,.flac,.amr' : 'video/*,.mp4,.webm,.mov,.mkv,.avi';

  const estVocal = (f: File) => ['opus', 'ogg', 'oga', 'weba', 'm4a'].includes(extensionDe(f.name)) || f.type.includes('ogg') || f.type.includes('opus');

  const lancer = async () => {
    if (!fichiers.length) return;
    setErreur('');
    setResultats([]);
    setEnCours(true);
    setProgression(0);
    const debut = performance.now();
    try {
      const produits: FichierResultat[] = [];
      const outil =
        mode === 'audio'
          ? onglet === 'vocal'
            ? t('audiovocal.outilVocal')
            : onglet === 'alleger'
            ? t('audiovocal.outilAllegerAudio')
            : t('audiovocal.outilConvertirAudio')
          : onglet === 'alleger'
          ? t('audiovocal.outilAllegerVideo')
          : onglet === 'convertir'
          ? t('audiovocal.outilConvertirVideo')
          : t('audiovocal.outilExtraireSon');

      for (let i = 0; i < fichiers.length; i++) {
        const f = fichiers[i];
        const base = nomSansExtension(f.name);
        setEtat(`${t('audiovocal.traitement')} ${i + 1}/${fichiers.length} : ${f.name}`);
        const onP = (p: number) => setProgression(Math.round(((i + p / 100) / fichiers.length) * 100));

        let blob: Blob;
        let nom: string;
        if (mode === 'audio') {
          if (onglet === 'vocal' || onglet === 'alleger') {
            const d = `${debit}k`;
            blob = onglet === 'vocal' ? await vocalVersMp3(f, onP, d) : await allegerAudio(f, onP, d);
            nom = `${base}.mp3`;
          } else {
            blob = await convertirAudio(f, formatAudio, { debit: formatAudio === 'mp3' || formatAudio === 'aac' || formatAudio === 'm4a' ? `${debit}k` : undefined, onProgress: onP });
            nom = `${base}.${formatAudio}`;
          }
        } else if (onglet === 'son') {
          blob = await extraireSonMp3(f, onP, `${debit}k`);
          nom = `${base}.mp3`;
        } else if (onglet === 'alleger') {
          blob = await allegerVideo(f, { hauteurMax, crf: qualiteVideo === 'haute' ? 24 : qualiteVideo === 'petite' ? 32 : 28, onProgress: onP });
          nom = `${base}-allege.mp4`;
        } else {
          blob = await convertirVideo(f, formatVideo, { qualite: qualiteVideo, onProgress: onP });
          nom = `${base}.${formatVideo}`;
        }
        produits.push({ nom, blob, tailleAvant: f.size });
      }
      setResultats(produits);
      setProgression(100);
      setEtat(`${t('audiovocal.termine')} ${((performance.now() - debut) / 1000).toFixed(1)} s.`);
      produits.forEach((p) => {
        if (p.tailleAvant && p.blob.size > p.tailleAvant && outil === t('audiovocal.outilAllegerVideo')) {
          setEtat(t('audiovocal.plusLourd'));
        }
      });
    } catch (e) {
      setErreur((e as Error).message || t('audiovocal.echec'));
      ajouterHistorique({
        outil: mode === 'audio' ? t('audiovocal.audio') : t('audiovocal.video'),
        nom: fichiers[0]?.name || '',
        tailleAvant: fichiers[0]?.size || 0,
        tailleApres: 0,
        statut: 'echec',
      });
    } finally {
      setEnCours(false);
    }
  };

  const onglets =
    mode === 'audio'
      ? [
          { id: 'vocal' as const, libelle: t('audiovocal.ongletVocal') },
          { id: 'convertir' as const, libelle: t('audiovocal.ongletConvertir') },
          { id: 'alleger' as const, libelle: t('audiovocal.ongletAlleger') },
        ]
      : [
          { id: 'alleger' as const, libelle: t('audiovocal.ongletAlleger') },
          { id: 'convertir' as const, libelle: t('audiovocal.ongletConvertirMp4') },
          { id: 'son' as const, libelle: t('audiovocal.ongletExtraireSon') },
        ];

  return (
    <>
      <Message type="info">
        {t('audiovocal.infoFfmpeg')}
      </Message>

      <Carte titre={mode === 'audio' ? t('audiovocal.audio') : t('audiovocal.video')} sousTitre={t('audiovocal.deposerFichiers')}>
        <Onglets onglets={onglets} actif={onglet as never} onChange={(id) => setOnglet(id as never)} />
        <Dropzone
          accept={accepter}
          multiple
          libelle={mode === 'audio' ? t('audiovocal.deposerAudio') : t('audiovocal.deposerVideo')}
          aide={mode === 'audio' ? t('audiovocal.aideAudio') : t('audiovocal.aideVideo')}
          onFichiers={(f) => {
            setFichiers((prev) => [...prev, ...f]);
            setResultats([]);
          }}
        />
        <ListeFichiers fichiers={fichiers} onRetirer={(i) => setFichiers((f) => f.filter((_, idx) => idx !== i))} />

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          {mode === 'audio' && onglet === 'convertir' && (
            <label className="champ">
              <span className="champ-etiquette">{t('audiovocal.formatSortie')}</span>
              <select value={formatAudio} onChange={(e) => setFormatAudio(e.target.value as FormatAudio)}>
                <option value="mp3">MP3</option>
                <option value="wav">WAV</option>
                <option value="ogg">OGG</option>
                <option value="opus">OPUS</option>
                <option value="m4a">M4A (AAC)</option>
                <option value="aac">AAC</option>
              </select>
            </label>
          )}
          {(onglet === 'vocal' || onglet === 'alleger' || onglet === 'convertir' || (mode === 'video' && onglet === 'son')) && (
            <label className="champ">
              <span className="champ-etiquette">{t('audiovocal.debitAudio')}</span>
              <select value={debit} onChange={(e) => setDebit(e.target.value as '64' | '96' | '128' | '192')}>
                <option value="64">{t('audiovocal.debit64')}</option>
                <option value="96">{t('audiovocal.debit96')}</option>
                <option value="128">{t('audiovocal.debit128')}</option>
                <option value="192">{t('audiovocal.debit192')}</option>
              </select>
            </label>
          )}
          {mode === 'video' && onglet === 'alleger' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('audiovocal.hauteurMax')}</span>
                <select value={hauteurMax} onChange={(e) => setHauteurMax(Number(e.target.value) as 360 | 720 | 1080)}>
                  <option value={360}>{t('audiovocal.p360')}</option>
                  <option value={720}>{t('audiovocal.p720')}</option>
                  <option value={1080}>{t('audiovocal.p1080')}</option>
                </select>
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('audiovocal.compression')}</span>
                <select value={qualiteVideo} onChange={(e) => setQualiteVideo(e.target.value as 'petite' | 'moyenne' | 'haute')}>
                  <option value="petite">{t('audiovocal.petiteTaille')}</option>
                  <option value="moyenne">{t('audiovocal.equilibre')}</option>
                  <option value="haute">{t('audiovocal.hauteQualite')}</option>
                </select>
              </label>
            </>
          )}
          {mode === 'video' && onglet === 'convertir' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('audiovocal.format')}</span>
                <select value={formatVideo} onChange={(e) => setFormatVideo(e.target.value as FormatVideo)}>
                  <option value="mp4">MP4 (H.264)</option>
                  <option value="webm">WebM (VP8)</option>
                </select>
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('audiovocal.qualite')}</span>
                <select value={qualiteVideo} onChange={(e) => setQualiteVideo(e.target.value as 'petite' | 'moyenne' | 'haute')}>
                  <option value="petite">{t('audiovocal.petite')}</option>
                  <option value="moyenne">{t('audiovocal.moyenne')}</option>
                  <option value="haute">{t('audiovocal.haute')}</option>
                </select>
              </label>
            </>
          )}
        </div>

        {mode === 'audio' && onglet === 'vocal' && fichiers.length > 0 && !fichiers.every(estVocal) && (
          <Message type="avertissement">{t('audiovocal.fichiersNonVocaux')}</Message>
        )}

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichiers.length}>
            {enCours ? t('audiovocal.traitementEnCours') : mode === 'audio' ? t('audiovocal.convertirAudio') : t('audiovocal.traiterVideo')}
          </button>
        </div>
        {enCours && (
          <div className="progression">
            <div className="progression-piste">
              <div className="progression-valeur" style={{ width: `${progression}%` }} />
            </div>
            <span>{progression} %</span>
          </div>
        )}
        {etat && !erreur && <Message type="succes">{etat}</Message>}
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {resultats.length > 0 && (
        <Carte titre={t('audiovocal.resultat')}>
          <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
            {resultats.map((r) => `${r.nom} : ${formatTaille(r.tailleAvant || 0)} → ${formatTaille(r.blob.size)}`).join(' · ')}
          </p>
          <Resultats resultats={resultats} outil={mode === 'audio' ? t('audiovocal.audio') : t('audiovocal.video')} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
