// Couche de stockage asynchrone unique (IndexedDB) pour les donnees utilisateur.
// Fallback localStorage conserve pour la compatibilite et la migration au premier chargement.

const DB_NAME = 'fayl-stockage';
const STORE = 'kv';
const VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

const ouvrir = (): Promise<IDBDatabase> => {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
};

export const idbDisponible = (): boolean => typeof indexedDB !== 'undefined';

export const idbGet = async (cle: string): Promise<string | null> => {
  try {
    const db = await ouvrir();
    return await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const store = tx.objectStore(STORE);
      const r = store.get(cle);
      r.onsuccess = () => resolve((r.result as string | undefined) ?? null);
      r.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
};

export const idbSet = async (cle: string, valeur: string): Promise<void> => {
  try {
    const db = await ouvrir();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(valeur, cle);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
};

export const idbRemove = async (cle: string): Promise<void> => {
  try {
    const db = await ouvrir();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(cle);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
};

// Migration au premier chargement : si IndexedDB est vide et localStorage a une valeur, on la copie.
// Si IndexedDB a une valeur differente, on la privilegie et on met a jour localStorage.
export const migrerCle = async (cle: string): Promise<string | null> => {
  const idb = await idbGet(cle);
  const ls = (() => { try { return localStorage.getItem(cle); } catch { return null; } })();
  if (idb === null && ls !== null) {
    await idbSet(cle, ls);
    return ls;
  }
  if (idb !== null && idb !== ls) {
    try { localStorage.setItem(cle, idb); } catch { /* ignore */ }
    return idb;
  }
  return idb ?? ls;
};

export const lireCleSync = (cle: string): string | null => {
  try { return localStorage.getItem(cle); } catch { return null; }
};
