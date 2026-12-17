import { useEffect, useState } from 'react';
import { Carte, Dropzone, Message } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { formatTaille, nomSansExtension } from '../lib/format';
import { enregistrerReglageDefaut, reglageDefaut } from '../lib/preferences';
import {
  genererPhotoIdentite,
  genererPlanche,
  verifierPhoto,
  type VerificationPhoto,
} from '../outils/identite';

export default function Identite() {
  const [source, setSource] = useState<File | null>(null);
  const [largeurMm, setLargeurMm] = useState(35);
  const [hauteurMm, setHauteurMm] = useState(45);
  const [formats, setFormats] = useState<'35x45' | '50x50' | 'custom'>('35x45');
  const [dpi, setDpi] = useState<number>(() => Number(reglageDefaut('identite.dpi', 300)));
  const [fond, setFond] = useState('#ffffff');
  const [zoom, setZoom] = useState(1);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [gris, setGris] = useState(false);
  const [colonnes, setColonnes] = useState(4);
  const [lignes, setLignes] = useState(2);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [apercu, setApercu] = useState('');
  const [planche, setPlanche] = useState<Blob | null>(null);
  const [apercuPlanche, setApercuPlanche] = useState('');
  const [verif, setVerif] = useState<VerificationPhoto | null>(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const f = consommerFichier();
    if (f) {
      if (f.type.startsWith('image/')) setSource(f);
      else setErreur('Le fichier déposé n’est pas une image.');
    }
  }, []);

  useEffect(() => {
    if (!photo) {
      setApercu('');
      return;
    }
    const url = URL.createObjectURL(photo);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    if (!planche) {
      setApercuPlanche('');
      return;
    }
    const url = URL.createObjectURL(planche);
    setApercuPlanche(url);
    return () => URL.revokeObjectURL(url);
  }, [planche]);

  const changerFormat = (v: '35x45' | '50x50' | 'custom') => {
    setFormats(v);
    if (v === '35x45') {
      setLargeurMm(35);
      setHauteurMm(45);
    } else if (v === '50x50') {
      setLargeurMm(50);
      setHauteurMm(50);
    }
    setPhoto(null);
    setPlanche(null);
  };

  const generer = async () => {
    if (!source) {
      setErreur('Dépose une photo.');
      return;
    }
    setErreur('');
    setPlanche(null);
    setVerif(null);
    try {
      enregistrerReglageDefaut('identite.dpi', dpi);
      const opts = { largeurMm, hauteurMm, dpi, fond, zoom, posX, posY, gris };
      const blob = await genererPhotoIdentite(source, opts);
      setPhoto(blob);
      setVerif(await verifierPhoto(blob, { largeurMm, hauteurMm, dpi }));
    } catch (e) {
      setErreur((e as Error).message || 'Génération impossible.');
    }
  };

  const fairePlanche = async () => {
    if (!photo) return;
    setErreur('');
    try {
      const blob = await genererPlanche(photo, { colonnes, lignes, largeurMm, hauteurMm, dpi, margeMm: 10 });
      setPlanche(blob);
    } catch (e) {
      setErreur((e as Error).message || 'Génération de la planche impossible.');
    }
  };

  const resultats: FichierResultat[] = [];
  const base = nomSansExtension(source?.name || 'photo');
  if (photo) resultats.push({ nom: `${base}-identite-${largeurMm}x${hauteurMm}mm.png`, blob: photo, tailleAvant: source?.size });
  if (planche) resultats.push({ nom: `${base}-planche-${colonnes}x${lignes}.png`, blob: planche });

  return (
    <>
      <Carte titre="Photo d’identité" sousTitre="Recadre au format 35 × 45 mm (ou personnalisé), choisun fond uni et imprime une planche.">
        {!source ? (
          <Dropzone
            accept="image/*"
            libelle="Dépose une photo ici"
            aide="Photo de face, sur fond simple de préférence"
            onFichiers={(f) => {
              if (f[0]?.type.startsWith('image/')) {
                setSource(f[0]);
                setErreur('');
              }
            }}
          />
        ) : (
          <div className="cv-entete">
            <img src={URL.createObjectURL(source)} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12 }} />
            <div style={{ flex: 1 }}>
              <strong>{source.name}</strong>
              <div style={{ color: 'var(--texte-doux)', fontSize: '0.84rem' }}>{formatTaille(source.size)}</div>
            </div>
            <button className="btn btn-fantome btn-petit" onClick={() => { setSource(null); setPhoto(null); setPlanche(null); setVerif(null); }} type="button">
              Changer
            </button>
          </div>
        )}

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          <label className="champ">
            <span className="champ-etiquette">Format</span>
            <select value={formats} onChange={(e) => changerFormat(e.target.value as '35x45' | '50x50' | 'custom')}>
              <option value="35x45">35 × 45 mm (passeport / CNI)</option>
              <option value="50x50">50 × 50 mm (carré)</option>
              <option value="custom">Personnalisé</option>
            </select>
          </label>
          {formats === 'custom' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">Largeur (mm)</span>
                <input type="number" min={20} max={120} value={largeurMm} onChange={(e) => setLargeurMm(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">Hauteur (mm)</span>
                <input type="number" min={20} max={160} value={hauteurMm} onChange={(e) => setHauteurMm(Number(e.target.value))} />
              </label>
            </>
          )}
          <label className="champ">
            <span className="champ-etiquette">Résolution (ppp)</span>
            <select value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
              <option value={300}>300 ppp (impression)</option>
              <option value={600}>600 ppp (qualité maximale)</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">Couleur du fond</span>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <input type="color" value={fond} onChange={(e) => setFond(e.target.value)} />
              {['#ffffff', '#d7e7f7', '#f5d7d7', '#e5e5e5'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFond(c)}
                  aria-label={`Fond ${c}`}
                  style={{ width: 26, height: 26, borderRadius: 8, border: fond === c ? '2px solid var(--violet)' : '1px solid var(--bordure)', background: c, cursor: 'pointer' }}
                />
              ))}
            </div>
          </label>
          <label className="champ">
            <span className="champ-etiquette">Zoom : {zoom.toFixed(2)}×</span>
            <input type="range" min={0.5} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">Centrage horizontal</span>
            <input type="range" min={-100} max={100} value={posX * 100} onChange={(e) => setPosX(Number(e.target.value) / 100)} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">Centrage vertical</span>
            <input type="range" min={-100} max={100} value={posY * 100} onChange={(e) => setPosY(Number(e.target.value) / 100)} />
          </label>
          <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" checked={gris} onChange={(e) => setGris(e.target.checked)} style={{ width: 'auto' }} />
            <span className="champ-etiquette">Noir et blanc</span>
          </label>
        </div>

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={generer} disabled={!source}>
            Générer la photo
          </button>
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {photo && (
        <div className="grille-2">
          <Carte titre="Aperçu" sousTitre={`${largeurMm} × ${hauteurMm} mm · ${dpi} ppp`}>
            {apercu && <img className="planche-apercu" src={apercu} alt="Photo d’identité générée" style={{ maxHeight: 320 }} />}
            {verif && (
              <Message type={verif.conforme ? 'succes' : 'avertissement'}>
                <strong>Vérification :</strong> {verif.largeurPx} × {verif.hauteurPx} px, {verif.dpiEffectif} ppp.
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
                  {verif.messages.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </Message>
            )}
          </Carte>
          <Carte titre="Planche à imprimer" sousTitre="Format A4 avec repères de coupe.">
            <div className="grille-champs">
              <label className="champ">
                <span className="champ-etiquette">Colonnes</span>
                <input type="number" min={1} max={8} value={colonnes} onChange={(e) => setColonnes(Math.max(1, Number(e.target.value)))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">Lignes</span>
                <input type="number" min={1} max={8} value={lignes} onChange={(e) => setLignes(Math.max(1, Number(e.target.value)))} />
              </label>
            </div>
            <div className="zone-action">
              <button className="btn btn-secondaire" onClick={fairePlanche}>
                Générer la planche ({colonnes * lignes} photos)
              </button>
            </div>
            {apercuPlanche && <img className="planche-apercu" src={apercuPlanche} alt="Planche prête à imprimer" />}
          </Carte>
        </div>
      )}

      {resultats.length > 0 && (
        <Carte titre="Résultat">
          <Resultats resultats={resultats} outil="Photo d’identité" onVider={() => { setPhoto(null); setPlanche(null); }} />
        </Carte>
      )}
    </>
  );
}
