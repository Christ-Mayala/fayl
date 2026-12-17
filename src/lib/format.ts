export const formatTaille = (octets: number): string => {
  if (!Number.isFinite(octets) || octets <= 0) return '0 o';
  const unites = ['o', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(octets) / Math.log(1024)), unites.length - 1);
  const v = octets / Math.pow(1024, i);
  return `${v.toFixed(i === 0 ? 0 : v >= 10 ? 1 : 2)} ${unites[i]}`;
};

export const formatDate = (iso: string | number | Date): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const nomSansExtension = (nom: string): string => nom.replace(/\.[^.]+$/, '') || 'fichier';

export const extensionDe = (nom: string): string => {
  const m = nom.match(/\.([^.]+)$/);
  return m ? m[1].toLowerCase() : '';
};

export const telechargerBlob = (blob: Blob, nom: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export const telechargerTexte = (texte: string, nom: string, type = 'text/plain;charset=utf-8') => {
  telechargerBlob(new Blob([texte], { type }), nom);
};

export const lireTexte = (fichier: Blob): Promise<string> => fichier.text();

export const lireArrayBuffer = (fichier: Blob): Promise<ArrayBuffer> => fichier.arrayBuffer();

export const lireDataUrl = (fichier: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Lecture du fichier impossible'));
    r.readAsDataURL(fichier);
  });

export const typeDeFichier = (fichier: File): string => {
  const ext = extensionDe(fichier.name);
  const parExt: Record<string, string> = {
    jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', bmp: 'image', svg: 'image', avif: 'image',
    pdf: 'pdf',
    doc: 'office', docx: 'office', xls: 'office', xlsx: 'office', ppt: 'office', pptx: 'office', odt: 'office', ods: 'office', odp: 'office',
    csv: 'donnees', tsv: 'donnees', json: 'donnees',
    mp3: 'audio', wav: 'audio', ogg: 'audio', opus: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio', amr: 'audio',
    mp4: 'video', webm: 'video', mov: 'video', mkv: 'video', avi: 'video',
    txt: 'lecture', md: 'lecture', markdown: 'lecture', xml: 'lecture', html: 'lecture', htm: 'lecture',
    js: 'lecture', ts: 'lecture', tsx: 'lecture', jsx: 'lecture', css: 'lecture', py: 'lecture', java: 'lecture', c: 'lecture', cpp: 'lecture', php: 'lecture', sql: 'lecture', yml: 'lecture', yaml: 'lecture', log: 'lecture',
    epub: 'lecture', zip: 'lecture',
  };
  if (fichier.type.startsWith('image/')) return 'image';
  if (fichier.type.startsWith('audio/')) return 'audio';
  if (fichier.type.startsWith('video/')) return 'video';
  if (fichier.type === 'application/pdf') return 'pdf';
  return parExt[ext] || 'lecture';
};
