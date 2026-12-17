import { useEffect, useState } from 'react';
import { Carte, Dropzone, ListeFichiers, Message, Onglets } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { extensionDe, formatTaille, nomSansExtension } from '../lib/format';
import { consommerFichier } from '../lib/fichierDepose';
import { ajouterHistorique } from '../lib/historique';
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
            ? 'Vocal WhatsApp en MP3'
            : onglet === 'alleger'
            ? 'Alléger audio'
            : 'Convertir audio'
          : onglet === 'alleger'
          ? 'Alléger vidéo'
          : onglet === 'convertir'
          ? 'Convertir vidéo'
          : 'Extraire le son';

      for (let i = 0; i < fichiers.length; i++) {
        const f = fichiers[i];
        const base = nomSansExtension(f.name);
        setEtat(`Traitement ${i + 1}/${fichiers.length} : ${f.name}`);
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
      setEtat(`Terminé en ${((performance.now() - debut) / 1000).toFixed(1)} s.`);
      produits.forEach((p) => {
        if (p.tailleAvant && p.blob.size > p.tailleAvant && outil === 'Alléger vidéo') {
          setEtat('Le fichier allégé est plus lourd que l’original : essaie une qualité plus basse ou 360p.');
        }
      });
    } catch (e) {
      setErreur((e as Error).message || 'Le traitement a échoué.');
      ajouterHistorique({
        outil: mode === 'audio' ? 'Audio' : 'Vidéo',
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
          { id: 'vocal' as const, libelle: 'Vocal WhatsApp → MP3' },
          { id: 'convertir' as const, libelle: 'Convertir' },
          { id: 'alleger' as const, libelle: 'Alléger' },
        ]
      : [
          { id: 'alleger' as const, libelle: 'Alléger' },
          { id: 'convertir' as const, libelle: 'Convertir (MP4 / WebM)' },
          { id: 'son' as const, libelle: 'Extraire le son (MP3)' },
        ];

  return (
    <>
      <Message type="info">
        Le traitement audio et vidéo utilise ffmpeg dans ton navigateur. La première fois, le moteur (~30 Mo) se télécharge depuis internet, puis il est réutilisé.
      </Message>

      <Carte titre={mode === 'audio' ? 'Audio' : 'Vidéo'} sousTitre="Dépose un ou plusieurs fichiers.">
        <Onglets onglets={onglets} actif={onglet as never} onChange={(id) => setOnglet(id as never)} />
        <Dropzone
          accept={accepter}
          multiple
          libelle={mode === 'audio' ? 'Dépose tes fichiers audio ici' : 'Dépose tes vidéos ici'}
          aide={mode === 'audio' ? 'MP3, WAV, OGG, OPUS, M4A, AAC, AMR…' : 'MP4, WebM, MOV, MKV, AVI…'}
          onFichiers={(f) => {
            setFichiers((prev) => [...prev, ...f]);
            setResultats([]);
          }}
        />
        <ListeFichiers fichiers={fichiers} onRetirer={(i) => setFichiers((f) => f.filter((_, idx) => idx !== i))} />

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          {mode === 'audio' && onglet === 'convertir' && (
            <label className="champ">
              <span className="champ-etiquette">Format de sortie</span>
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
              <span className="champ-etiquette">Débit audio</span>
              <select value={debit} onChange={(e) => setDebit(e.target.value as '64' | '96' | '128' | '192')}>
                <option value="64">64 kbps (léger)</option>
                <option value="96">96 kbps</option>
                <option value="128">128 kbps (standard)</option>
                <option value="192">192 kbps (qualité)</option>
              </select>
            </label>
          )}
          {mode === 'video' && onglet === 'alleger' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">Hauteur maximale</span>
                <select value={hauteurMax} onChange={(e) => setHauteurMax(Number(e.target.value) as 360 | 720 | 1080)}>
                  <option value={360}>360p (petit)</option>
                  <option value={720}>720p (recommandé)</option>
                  <option value={1080}>1080p</option>
                </select>
              </label>
              <label className="champ">
                <span className="champ-etiquette">Compression</span>
                <select value={qualiteVideo} onChange={(e) => setQualiteVideo(e.target.value as 'petite' | 'moyenne' | 'haute')}>
                  <option value="petite">Petite taille</option>
                  <option value="moyenne">Équilibré</option>
                  <option value="haute">Haute qualité</option>
                </select>
              </label>
            </>
          )}
          {mode === 'video' && onglet === 'convertir' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">Format</span>
                <select value={formatVideo} onChange={(e) => setFormatVideo(e.target.value as FormatVideo)}>
                  <option value="mp4">MP4 (H.264)</option>
                  <option value="webm">WebM (VP8)</option>
                </select>
              </label>
              <label className="champ">
                <span className="champ-etiquette">Qualité</span>
                <select value={qualiteVideo} onChange={(e) => setQualiteVideo(e.target.value as 'petite' | 'moyenne' | 'haute')}>
                  <option value="petite">Petite</option>
                  <option value="moyenne">Moyenne</option>
                  <option value="haute">Haute</option>
                </select>
              </label>
            </>
          )}
        </div>

        {mode === 'audio' && onglet === 'vocal' && fichiers.length > 0 && !fichiers.every(estVocal) && (
          <Message type="avertissement">Certains fichiers ne ressemblent pas à des vocaux (opus/ogg/m4a). La conversion reste possible.</Message>
        )}

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichiers.length}>
            {enCours ? 'Traitement en cours…' : mode === 'audio' ? 'Convertir l’audio' : 'Traiter la vidéo'}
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
        <Carte titre="Résultat">
          <p style={{ color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
            {resultats.map((r) => `${r.nom} : ${formatTaille(r.tailleAvant || 0)} → ${formatTaille(r.blob.size)}`).join(' · ')}
          </p>
          <Resultats resultats={resultats} outil={mode === 'audio' ? 'Audio' : 'Vidéo'} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
