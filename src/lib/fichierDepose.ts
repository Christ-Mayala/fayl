// Transport en mémoire du fichier déposé sur le tableau de bord vers l'outil choisi.
let fichierEnAttente: File | null = null;

export const deposerFichier = (f: File) => {
  fichierEnAttente = f;
};

export const consommerFichier = (): File | null => {
  const f = fichierEnAttente;
  fichierEnAttente = null;
  return f;
};
