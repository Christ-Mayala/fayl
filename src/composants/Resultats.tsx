import { useState } from 'react';
import JSZip from 'jszip';
import { formatTaille, nomSansExtension, telechargerBlob } from '../lib/format';
import { ajouterHistorique } from '../lib/historique';
import { Bouton } from './index';

export interface FichierResultat {
  nom: string;
  blob: Blob;
  tailleAvant?: number;
}

/** Liste commune des fichiers produits par un outil : téléchargement, ZIP global, historique. */
export function Resultats({
  resultats,
  outil,
  onVider,
  enregistrerHistorique = true,
}: {
  resultats: FichierResultat[];
  outil: string;
  onVider?: () => void;
  enregistrerHistorique?: boolean;
}) {
  const [zipEnCours, setZipEnCours] = useState(false);
  if (!resultats.length) return null;

  const telecharger = (r: FichierResultat) => {
    telechargerBlob(r.blob, r.nom);
    if (enregistrerHistorique) {
      ajouterHistorique({
        outil,
        nom: r.nom,
        tailleAvant: r.tailleAvant ?? r.blob.size,
        tailleApres: r.blob.size,
        statut: 'succes',
      });
    }
  };

  const toutZip = async () => {
    setZipEnCours(true);
    try {
      const zip = new JSZip();
      resultats.forEach((r) => zip.file(r.nom, r.blob));
      const contenu = await zip.generateAsync({ type: 'blob' });
      telechargerBlob(contenu, `${nomSansExtension(outil)}-fayl.zip`);
    } finally {
      setZipEnCours(false);
    }
  };

  return (
    <div className="resultats">
      <div className="carte-entete" style={{ marginBottom: 0 }}>
        <strong>
          {resultats.length} fichier{resultats.length > 1 ? 's' : ''} prêt{resultats.length > 1 ? 's' : ''}
        </strong>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {resultats.length > 1 && (
            <Bouton variante="secondaire" taille="petit" onClick={toutZip} disabled={zipEnCours}>
              {zipEnCours ? 'ZIP en cours…' : 'Tout télécharger (ZIP)'}
            </Bouton>
          )}
          {onVider && (
            <Bouton variante="fantome" taille="petit" onClick={onVider}>
              Vider
            </Bouton>
          )}
        </div>
      </div>
      {resultats.map((r, i) => (
        <div className="resultat" key={`${r.nom}-${i}`}>
          <span className="fichier-nom" title={r.nom}>
            {r.nom}
          </span>
          <span className="fichier-taille">{formatTaille(r.blob.size)}</span>
          <Bouton taille="petit" onClick={() => telecharger(r)}>
            Télécharger
          </Bouton>
        </div>
      ))}
    </div>
  );
}
