import Papa from 'papaparse';
import { extensionDe } from '../lib/format';

export interface Tableau {
  colonnes: string[];
  lignes: Record<string, unknown>[];
}

const normaliser = (brut: unknown): Tableau => {
  let lignes: unknown[] = [];
  if (Array.isArray(brut)) lignes = brut;
  else if (brut && typeof brut === 'object') {
    const obj = brut as Record<string, unknown>;
    const premierTableau = Object.values(obj).find(Array.isArray);
    lignes = (premierTableau as unknown[]) || [obj];
  }
  const colonnes: string[] = [];
  const lignesObj: Record<string, unknown>[] = [];
  for (const ligne of lignes) {
    if (ligne === null || typeof ligne !== 'object') {
      const cle = colonnes[0] || 'valeur';
      if (!colonnes.includes(cle)) colonnes.push(cle);
      lignesObj.push({ [cle]: ligne });
      continue;
    }
    const obj = ligne as Record<string, unknown>;
    for (const [k, v] of Object.entries(obj)) {
      if (!colonnes.includes(k)) colonnes.push(k);
    }
    lignesObj.push(obj);
  }
  return { colonnes, lignes: lignesObj };
};

/** Lit un tableau depuis CSV, TSV, JSON ou XLSX. */
export async function lireTableau(fichier: File): Promise<Tableau> {
  const ext = extensionDe(fichier.name);
  if (ext === 'json') {
    const texte = await fichier.text();
    return normaliser(JSON.parse(texte));
  }
  if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
    const buf = await fichier.arrayBuffer();
    const XLSX = await import('xlsx');
    const classeur = XLSX.read(buf, { type: 'array' });
    const feuille = classeur.Sheets[classeur.SheetNames[0]];
    if (!feuille) throw new Error('Le classeur ne contient aucune feuille.');
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(feuille, { defval: '' });
    return normaliser(json);
  }
  // CSV / TSV / texte
  const texte = await fichier.text();
  const separateur = ext === 'tsv' || (texte.split('\n')[0]?.includes('\t') && !texte.split('\n')[0]?.includes(';')) ? '\t' : undefined;
  const res = Papa.parse<Record<string, unknown>>(texte, {
    header: true,
    skipEmptyLines: 'greedy',
    delimiter: separateur,
    dynamicTyping: false,
  });
  if (res.errors.length && !res.data.length) throw new Error(res.errors[0].message);
  return normaliser(res.data);
}

/** Exporte un tableau vers CSV, TSV, JSON ou XLSX. */
export async function exporterTableau(
  tableau: Tableau,
  format: 'csv' | 'tsv' | 'json' | 'xlsx',
  nom: string,
  feuilleNom = 'Feuille1'
): Promise<{ blob: Blob; nom: string }> {
  const base = nom.replace(/\.[^.]+$/, '') || 'tableau';
  const lignes = tableau.lignes.map((l) => {
    const o: Record<string, unknown> = {};
    for (const c of tableau.colonnes) o[c] = l[c] ?? '';
    return o;
  });
  if (format === 'csv' || format === 'tsv') {
    const texte = Papa.unparse(lignes, { delimiter: format === 'tsv' ? '\t' : ',', columns: tableau.colonnes });
    return {
      blob: new Blob([texte], { type: format === 'tsv' ? 'text/tab-separated-values' : 'text/csv' }),
      nom: `${base}.${format}`,
    };
  }
  if (format === 'json') {
    return { blob: new Blob([JSON.stringify(lignes, null, 2)], { type: 'application/json' }), nom: `${base}.json` };
  }
  const XLSX = await import('xlsx');
  const feuille = XLSX.utils.json_to_sheet(lignes, { header: tableau.colonnes });
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, feuille, feuilleNom.slice(0, 31));
  const sortie = XLSX.write(classeur, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return {
    blob: new Blob([sortie], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    nom: `${base}.xlsx`,
  };
}
