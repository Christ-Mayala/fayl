import { useEffect, useRef, useState } from 'react';
import { Carte, Dropzone, Message, Onglets } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { formatTaille, nomSansExtension } from '../lib/format';
import {
  analyserMetadonnees,
  effacerMetadonneesImage,
  effacerMetadonneesPdf,
  modifierMetadonneesPdf,
  type MetaTrouvee,
} from '../lib/metadonnees';
import { flouterImage } from '../outils/images';
import { imagesEnPdf, pdfEnImages } from '../outils/pdf';

type Onglet = 'flouter' | 'metadonnees';

interface Zone {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

export default function Floutage() {
  const [onglet, setOnglet] = useState<Onglet>('flouter');

  // --- Floutage ---
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [zone, setZone] = useState<Zone | null>(null);
  const [pdfSource, setPdfSource] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState<File[] | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [force, setForce] = useState(24);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const zoneCadre = useRef<HTMLDivElement>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);

  // --- Métadonnées ---
  const [fichierMeta, setFichierMeta] = useState<File | null>(null);
  const [meta, setMeta] = useState<{ type: string; elements: MetaTrouvee[] } | null>(null);
  const [titre, setTitre] = useState('');
  const [auteur, setAuteur] = useState('');
  const [sujet, setSujet] = useState('');
  const [motsCles, setMotsCles] = useState('');

  useEffect(() => {
    const f = consommerFichier();
    if (!f) return;
    if (f.type.startsWith('image/')) setImage(f);
    else {
      setOnglet('metadonnees');
      analyser(f);
    }
  }, []);

  useEffect(() => {
    if (!image) {
      setImageUrl('');
      return;
    }
    const url = URL.createObjectURL(image);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const positionRelative = (e: React.PointerEvent) => {
    const cadre = zoneCadre.current?.getBoundingClientRect();
    if (!cadre) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - cadre.left) / cadre.width)),
      y: Math.max(0, Math.min(1, (e.clientY - cadre.top) / cadre.height)),
    };
  };

  const debutSelection = (e: React.PointerEvent) => {
    const p = positionRelative(e);
    if (!p) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    depart.current = p;
    setZone({ x: p.x, y: p.y, largeur: 0, hauteur: 0 });
  };
  const pendantSelection = (e: React.PointerEvent) => {
    if (!depart.current) return;
    const p = positionRelative(e);
    if (!p) return;
    const d = depart.current;
    setZone({
      x: Math.min(d.x, p.x),
      y: Math.min(d.y, p.y),
      largeur: Math.abs(p.x - d.x),
      hauteur: Math.abs(p.y - d.y),
    });
  };
  const finSelection = () => {
    depart.current = null;
    setZone((z) => (z && (z.largeur < 0.02 || z.hauteur < 0.02) ? null : z));
  };

  const chargerPourFlou = async (f: File) => {
    setErreur('');
    setResultats([]);
    setZone(null);
    const estPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    if (!estPdf) {
      setPdfSource(null);
      setPdfPages(null);
      setPageIndex(0);
      setImage(f);
      return;
    }
    setEnCours(true);
    try {
      const pages = await pdfEnImages(f, 2);
      if (!pages.length) throw new Error('Ce PDF ne contient aucune page.');
      setPdfSource(f);
      setPdfPages(pages);
      setPageIndex(0);
      setImage(pages[0]);
    } catch (e) {
      setErreur((e as Error).message || 'Lecture du PDF impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const choisirPage = (index: number) => {
    if (!pdfPages || !pdfPages[index]) return;
    setPageIndex(index);
    setImage(pdfPages[index]);
    setZone(null);
    setResultats([]);
  };

  const reinitialiserFlou = () => {
    setImage(null);
    setZone(null);
    setResultats([]);
    setPdfSource(null);
    setPdfPages(null);
    setPageIndex(0);
  };

  const appliquerFlou = async () => {
    if (!image) return;
    if (!zone) {
      setErreur('Trace un rectangle sur l’image pour choisir la zone à flouter.');
      return;
    }
    setErreur('');
    setEnCours(true);
    setResultats([]);
    try {
      const blob = await flouterImage(image, { ...zone, force });
      if (pdfPages && pdfSource) {
        // PDF : on floute la page choisie puis on reconstruit le PDF complet en images.
        const nouvellePage = new File([blob], `page-${pageIndex + 1}.jpg`, { type: 'image/jpeg' });
        const nouvellesPages = pdfPages.map((p, i) => (i === pageIndex ? nouvellePage : p));
        const pdfBlob = await imagesEnPdf(nouvellesPages, 'auto', 2);
        setPdfPages(nouvellesPages);
        setImage(nouvellePage);
        setZone(null);
        setResultats([
          {
            nom: `${nomSansExtension(pdfSource.name)}-zone-floutee.pdf`,
            blob: pdfBlob,
            tailleAvant: pdfSource.size,
          },
        ]);
      } else {
        setResultats([
          {
            nom: `${nomSansExtension(image.name)}-zone-floutee.${image.type === 'image/png' ? 'png' : 'jpg'}`,
            blob,
            tailleAvant: image.size,
          },
        ]);
      }
    } catch (e) {
      setErreur((e as Error).message || 'Floutage impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const analyser = async (f: File) => {
    setErreur('');
    setMeta(null);
    setResultats([]);
    setFichierMeta(f);
    try {
      const res = await analyserMetadonnees(f);
      setMeta(res);
      const val = (etiquette: string) => res.elements.find((e) => e.etiquette === etiquette)?.valeur || '';
      setTitre(val('Titre'));
      setAuteur(val('Auteur'));
      setSujet(val('Sujet'));
      setMotsCles(val('Mots-clés'));
    } catch (e) {
      setErreur((e as Error).message || 'Analyse impossible.');
    }
  };

  const effacerMeta = async () => {
    if (!fichierMeta) return;
    setErreur('');
    setEnCours(true);
    try {
      const ext = (fichierMeta.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
      let blob: Blob;
      let nom: string;
      if (ext === 'pdf') {
        blob = await effacerMetadonneesPdf(fichierMeta);
        nom = `${nomSansExtension(fichierMeta.name)}-sans-metadonnees.pdf`;
      } else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
        blob = await effacerMetadonneesImage(fichierMeta);
        const extSortie = ext === 'png' ? 'png' : ext === 'webp' ? 'webp' : 'jpg';
        nom = `${nomSansExtension(fichierMeta.name)}-sans-metadonnees.${extSortie}`;
      } else {
        throw new Error('Format non pris en charge pour l’effacement des métadonnées.');
      }
      setResultats([{ nom, blob, tailleAvant: fichierMeta.size }]);
      await analyser(new File([blob], nom, { type: blob.type }));
    } catch (e) {
      setErreur((e as Error).message || 'Effacement impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const modifierMeta = async () => {
    if (!fichierMeta) return;
    setErreur('');
    setEnCours(true);
    try {
      const blob = await modifierMetadonneesPdf(fichierMeta, { titre, auteur, sujet, motsCles });
      const nom = `${nomSansExtension(fichierMeta.name)}-modifie.pdf`;
      setResultats([{ nom, blob, tailleAvant: fichierMeta.size }]);
      await analyser(new File([blob], nom, { type: 'application/pdf' }));
    } catch (e) {
      setErreur((e as Error).message || 'Modification impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const estPdf = fichierMeta && /\.pdf$/i.test(fichierMeta.name);

  return (
    <>
      <Carte titre="Floutage et métadonnées" sousTitre="Masque une zone sensible ou nettoie les informations cachées de tes fichiers.">
        <Onglets
          onglets={[
            { id: 'flouter', libelle: 'Flouter une zone' },
            { id: 'metadonnees', libelle: 'Métadonnées' },
          ]}
          actif={onglet}
          onChange={setOnglet}
        />

        {onglet === 'flouter' && (
          <>
            {!image ? (
              <Dropzone
                accept="image/*,application/pdf,.pdf"
                libelle="Dépose une image ou un PDF ici"
                aide="Puis trace un rectangle sur la zone à masquer (le PDF est converti en images)"
                onFichiers={(f) => {
                  if (f[0]) chargerPourFlou(f[0]);
                }}
              />
            ) : (
              <>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.8rem' }}>
                  <strong>{pdfSource ? pdfSource.name : image.name}</strong>
                  <span style={{ color: 'var(--texte-doux)', fontSize: '0.84rem' }}>
                    {formatTaille(pdfSource ? pdfSource.size : image.size)}
                  </span>
                  <button className="btn btn-fantome btn-petit" onClick={reinitialiserFlou} type="button">
                    Changer
                  </button>
                </div>
                {pdfPages && pdfPages.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.8rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--texte-doux)' }}>Page :</span>
                    {pdfPages.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`btn btn-petit ${i === pageIndex ? 'btn-primaire' : 'btn-secondaire'}`}
                        onClick={() => choisirPage(i)}
                        disabled={enCours}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                )}
                {pdfSource && (
                  <Message type="info">
                    PDF : les pages sont converties en images. Le PDF final flouté contient toutes les pages en images (texte non sélectionnable).
                  </Message>
                )}
                <p style={{ color: 'var(--texte-doux)', fontSize: '0.88rem' }}>
                  Trace un rectangle avec la souris ou le doigt sur la zone à flouter.
                </p>
                <div
                  ref={zoneCadre}
                  className="zone-flou"
                  onPointerDown={debutSelection}
                  onPointerMove={pendantSelection}
                  onPointerUp={finSelection}
                  onPointerCancel={finSelection}
                  style={{ touchAction: 'none' }}
                >
                  {imageUrl && <img src={imageUrl} alt="Image à flouter" draggable={false} />}
                  {zone && (
                    <div
                      className="zone-flou-rect"
                      style={{
                        left: `${zone.x * 100}%`,
                        top: `${zone.y * 100}%`,
                        width: `${zone.largeur * 100}%`,
                        height: `${zone.hauteur * 100}%`,
                      }}
                    />
                  )}
                </div>
                <div className="grille-champs" style={{ marginTop: '1rem' }}>
                  <label className="champ">
                    <span className="champ-etiquette">Force du flou : {force}</span>
                    <input type="range" min={8} max={60} value={force} onChange={(e) => setForce(Number(e.target.value))} />
                  </label>
                  <div className="champ">
                    <span className="champ-etiquette">Zone choisie</span>
                    <span style={{ color: 'var(--texte-doux)', fontSize: '0.88rem', paddingTop: '0.5rem' }}>
                      {zone ? `${Math.round(zone.largeur * 100)} % × ${Math.round(zone.hauteur * 100)} %` : 'Aucune — trace un rectangle'}
                    </span>
                  </div>
                </div>
                <div className="zone-action">
                  <button className="btn btn-primaire" onClick={appliquerFlou} disabled={enCours || !zone}>
                    {enCours ? 'Floutage…' : 'Flouter la zone'}
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {onglet === 'metadonnees' && (
          <>
            <Dropzone
              accept="image/*,application/pdf,.pdf"
              libelle="Dépose une image ou un PDF"
              aide="Voir, effacer ou modifier les métadonnées (EXIF, XMP, IPTC, titre, auteur…)"
              onFichiers={(f) => f[0] && analyser(f[0])}
            />
            {fichierMeta && (
              <p style={{ margin: '0.7rem 0 0', color: 'var(--texte-doux)', fontSize: '0.86rem' }}>
                <strong>{fichierMeta.name}</strong> · {formatTaille(fichierMeta.size)}
              </p>
            )}
            {meta && (
              <div style={{ marginTop: '0.9rem' }}>
                <Message type="info">Type analysé : {meta.type}. L’analyse est faite sur ton appareil.</Message>
                <div className="tableau-defilant">
                  <table className="tableau-historique">
                    <thead>
                      <tr>
                        <th>Élément</th>
                        <th>Valeur</th>
                      </tr>
                    </thead>
                    <tbody>
                      {meta.elements.map((e, i) => (
                        <tr key={i}>
                          <td>{e.etiquette}</td>
                          <td>{e.valeur}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {estPdf && (
                  <div style={{ marginTop: '1rem' }}>
                    <strong>Modifier les métadonnées du PDF</strong>
                    <div className="grille-champs" style={{ marginTop: '0.5rem' }}>
                      <label className="champ">
                        <span className="champ-etiquette">Titre</span>
                        <input type="text" value={titre} onChange={(e) => setTitre(e.target.value)} />
                      </label>
                      <label className="champ">
                        <span className="champ-etiquette">Auteur</span>
                        <input type="text" value={auteur} onChange={(e) => setAuteur(e.target.value)} />
                      </label>
                      <label className="champ">
                        <span className="champ-etiquette">Sujet</span>
                        <input type="text" value={sujet} onChange={(e) => setSujet(e.target.value)} />
                      </label>
                      <label className="champ">
                        <span className="champ-etiquette">Mots-clés (virgules)</span>
                        <input type="text" value={motsCles} onChange={(e) => setMotsCles(e.target.value)} />
                      </label>
                    </div>
                    <div className="zone-action" style={{ marginTop: 0 }}>
                      <button className="btn btn-secondaire" onClick={modifierMeta} disabled={enCours}>
                        Enregistrer les modifications
                      </button>
                    </div>
                  </div>
                )}
                <div className="zone-action">
                  <button className="btn btn-primaire" onClick={effacerMeta} disabled={enCours}>
                    {enCours ? 'Traitement…' : 'Effacer toutes les métadonnées'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {resultats.length > 0 && (
        <Carte titre="Résultat">
          <Resultats
            resultats={resultats}
            outil={onglet === 'flouter' ? 'Floutage de zone' : 'Métadonnées'}
            onVider={() => setResultats([])}
          />
        </Carte>
      )}
    </>
  );
}
