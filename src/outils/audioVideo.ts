import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const BASE_CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

let instance: FFmpeg | null = null;
let chargement: Promise<FFmpeg> | null = null;

/** Charge ffmpeg.wasm une seule fois (cœur mono-thread, sans SharedArrayBuffer). */
export async function chargerFFmpeg(onProgress?: (p: number) => void): Promise<FFmpeg> {
  if (instance) return instance;
  if (chargement) return chargement;
  chargement = (async () => {
    const ffmpeg = new FFmpeg();
    ffmpeg.on('progress', (e) => {
      if (onProgress && Number.isFinite(e.progress)) onProgress(Math.min(100, Math.max(0, Math.round(e.progress * 100))));
    });
    const coreURL = await toBlobURL(`${BASE_CORE}/ffmpeg-core.js`, 'text/javascript');
    const wasmURL = await toBlobURL(`${BASE_CORE}/ffmpeg-core.wasm`, 'application/wasm');
    await ffmpeg.load({ coreURL, wasmURL });
    instance = ffmpeg;
    return ffmpeg;
  })();
  try {
    return await chargement;
  } catch (e) {
    chargement = null;
    throw new Error("Impossible de charger le moteur audio/vidéo (ffmpeg). Vérifie ta connexion.");
  }
}

const MIME_SORTIE: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

interface OptionsRun {
  args: string[];
  sortie: string;
  mime: string;
  onProgress?: (p: number) => void;
}

const executer = async (fichier: File, o: OptionsRun): Promise<Blob> => {
  const ffmpeg = await chargerFFmpeg(o.onProgress);
  const entree = `entree-${Date.now()}.${(fichier.name.match(/\.([^.]+)$/) || ['', 'bin'])[1]}`;
  await ffmpeg.writeFile(entree, await fetchFile(fichier));
  try {
    // -i est obligatoire devant le fichier d'entrée, sinon ffmpeg le prend pour une sortie.
    const code = await ffmpeg.exec(['-i', entree, ...o.args, o.sortie]);
    if (typeof code === 'number' && code !== 0) {
      throw new Error(`Le traitement audio/vidéo a échoué (ffmpeg code ${code}). Essaie un autre format ou une qualité plus basse.`);
    }
    const data = await ffmpeg.readFile(o.sortie);
    const octets = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));
    if (!octets.length) throw new Error('Le traitement audio/vidéo a produit un fichier vide.');
    return new Blob([octets.slice()], { type: o.mime });
  } catch (e) {
    const detail = (e as Error)?.message || '';
    throw new Error(detail.includes('Le traitement') ? detail : `Le traitement audio/vidéo a échoué. ${detail}`.trim());
  } finally {
    await ffmpeg.deleteFile(entree).catch(() => {});
    await ffmpeg.deleteFile(o.sortie).catch(() => {});
  }
};

export type FormatAudio = 'mp3' | 'wav' | 'ogg' | 'opus' | 'aac' | 'm4a';

const CODECS_AUDIO: Record<FormatAudio, string[]> = {
  mp3: ['-vn', '-acodec', 'libmp3lame'],
  wav: ['-vn', '-acodec', 'pcm_s16le'],
  ogg: ['-vn', '-acodec', 'libvorbis'],
  opus: ['-vn', '-acodec', 'libopus'],
  aac: ['-vn', '-acodec', 'aac'],
  m4a: ['-vn', '-acodec', 'aac'],
};

/** Convertit un audio (dont les vocaux WhatsApp .opus) vers le format choisi. */
export const convertirAudio = (
  fichier: File,
  format: FormatAudio,
  options: { debit?: string; onProgress?: (p: number) => void } = {}
): Promise<Blob> => {
  const args = [...CODECS_AUDIO[format]];
  if (options.debit) args.push('-b:a', options.debit);
  return executer(fichier, {
    args,
    sortie: `sortie.${format}`,
    mime: MIME_SORTIE[format],
    onProgress: options.onProgress,
  });
};

/** Vocal WhatsApp (.opus/.ogg/.m4a) vers MP3. */
export const vocalVersMp3 = (fichier: File, onProgress?: (p: number) => void, debit = '128k') =>
  convertirAudio(fichier, 'mp3', { debit, onProgress });

/** Allège un audio en le convertissant en MP3 à débit réduit. */
export const allegerAudio = (fichier: File, onProgress?: (p: number) => void, debit = '96k') =>
  convertirAudio(fichier, 'mp3', { debit, onProgress });

/** Extrait la piste son d'une vidéo en MP3. */
export const extraireSonMp3 = (fichier: File, onProgress?: (p: number) => void, debit = '192k') =>
  executer(fichier, {
    args: ['-vn', '-acodec', 'libmp3lame', '-b:a', debit],
    sortie: 'son.mp3',
    mime: 'audio/mpeg',
    onProgress,
  });

export type FormatVideo = 'mp4' | 'webm';

/** Convertit une vidéo en MP4 (H.264/AAC) ou WebM (VP8/Opus). */
export const convertirVideo = (
  fichier: File,
  format: FormatVideo,
  options: { qualite?: 'petite' | 'moyenne' | 'haute'; onProgress?: (p: number) => void } = {}
): Promise<Blob> => {
  const crf = options.qualite === 'haute' ? '23' : options.qualite === 'petite' ? '32' : '28';
  const args =
    format === 'webm'
      ? ['-c:v', 'libvpx', '-b:v', '1M', '-crf', crf, '-c:a', 'libopus', '-b:a', '96k']
      : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'];
  return executer(fichier, {
    args,
    sortie: `sortie.${format}`,
    mime: MIME_SORTIE[format],
    onProgress: options.onProgress,
  });
};

/** Allège une vidéo : limite la hauteur (720p par défaut) et recompresse en MP4. */
export const allegerVideo = (
  fichier: File,
  options: { hauteurMax?: number; crf?: number; onProgress?: (p: number) => void } = {}
): Promise<Blob> => {
  const hauteur = options.hauteurMax || 720;
  const crf = String(options.crf ?? 28);
  return executer(fichier, {
    args: [
      '-vf',
      `scale=-2:'min(${hauteur},ih)'`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      crf,
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-movflags',
      '+faststart',
    ],
    sortie: 'allege.mp4',
    mime: 'video/mp4',
    onProgress: options.onProgress,
  });
};
