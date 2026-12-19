export interface EntreeHistorique {
  id: string;
  outil: string;
  nom: string;
  tailleAvant: number;
  tailleApres: number;
  date: string;
  statut: 'succes' | 'echec';
}

import { idbSet, migrerCle } from './stockageIdb';

const CLE = 'fayl_historique';
const MAX = 200;

const nomCourt = (id: string, nom: string) => {
  const extension = nom.match(/\.[a-z0-9]{1,8}$/i)?.[0]?.toLowerCase() || '';
  let hash = 2166136261;
  for (const caractere of id) hash = Math.imul(hash ^ caractere.charCodeAt(0), 16777619);
  return `FYL-${(hash >>> 0).toString(36).slice(0, 6).toUpperCase()}${extension}`;
};

const nomsCourts = (liste: EntreeHistorique[]) => liste.map((entree) => ({
  ...entree,
  nom: nomCourt(entree.id, entree.nom),
}));

export const lireHistorique = (): EntreeHistorique[] => {
  try {
    const brut = localStorage.getItem(CLE);
    const liste = brut ? (JSON.parse(brut) as EntreeHistorique[]) : [];
    if (!Array.isArray(liste)) return [];
    const protege = nomsCourts(liste);
    if (brut && JSON.stringify(protege) !== brut) localStorage.setItem(CLE, JSON.stringify(protege));
    return protege;
  } catch {
    return [];
  }
};

export const chargerHistorique = async (): Promise<EntreeHistorique[]> => {
  const brut = await migrerCle(CLE);
  try {
    const liste = brut ? (JSON.parse(brut) as EntreeHistorique[]) : [];
    if (!Array.isArray(liste)) return [];
    const protege = nomsCourts(liste);
    if (brut && JSON.stringify(protege) !== brut) {
      const s = JSON.stringify(protege);
      try { localStorage.setItem(CLE, s); } catch { /* ignore */ }
      await idbSet(CLE, s);
    }
    return protege;
  } catch {
    return [];
  }
};

export const ajouterHistorique = (entree: Omit<EntreeHistorique, 'id' | 'date'>): EntreeHistorique => {
  const complete: EntreeHistorique = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    outil: entree.outil,
    nom: '',
    tailleAvant: entree.tailleAvant,
    tailleApres: entree.tailleApres,
    statut: entree.statut,
    date: new Date().toISOString(),
  };
  complete.nom = nomCourt(complete.id, entree.nom);
  const liste = [complete, ...lireHistorique()].slice(0, MAX);
  const serialise = JSON.stringify(liste);
  try { localStorage.setItem(CLE, serialise); } catch { /* ignore */ }
  void idbSet(CLE, serialise);
  window.dispatchEvent(new CustomEvent('fayl:historique'));
  return complete;
};

export const effacerHistorique = () => {
  try { localStorage.removeItem(CLE); } catch { /* ignore */ }
  void idbSet(CLE, '[]');
  window.dispatchEvent(new CustomEvent('fayl:historique'));
};

export const importerHistorique = (liste: EntreeHistorique[]) => {
  const serialise = JSON.stringify(nomsCourts(liste.slice(0, MAX)));
  try { localStorage.setItem(CLE, serialise); } catch { /* ignore */ }
  void idbSet(CLE, serialise);
  window.dispatchEvent(new CustomEvent('fayl:historique'));
};
