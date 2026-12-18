import { useEffect, useState } from 'react';
import { Carte, Dropzone, Message } from '../composants';
import { useT } from '../lib/i18n';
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
  const t = useT();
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
      else setErreur(t('identite.fichierNonImage'));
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
      setErreur(t('identite.deposerPhoto'));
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
      setErreur((e as Error).message || t('identite.generationImpossible'));
    }
  };

  const fairePlanche = async () => {
    if (!photo) return;
    setErreur('');
    try {
      const blob = await genererPlanche(photo, { colonnes, lignes, largeurMm, hauteurMm, dpi, margeMm: 10 });
      setPlanche(blob);
    } catch (e) {
      setErreur((e as Error).message || t('identite.plancheImpossible'));
    }
  };

  const resultats: FichierResultat[] = [];
  const base = nomSansExtension(source?.name || 'photo');
  if (photo) resultats.push({ nom: `${base}-identite-${largeurMm}x${hauteurMm}mm.png`, blob: photo, tailleAvant: source?.size });
  if (planche) resultats.push({ nom: `${base}-planche-${colonnes}x${lignes}.png`, blob: planche });

  return (
    <>
      <Carte titre={t('identite.titre')} sousTitre={t('identite.sousTitre')}>
        {!source ? (
          <Dropzone
            accept="image/*"
            libelle={t('identite.deposerPhotoDrop')}
            aide={t('identite.aidePhoto')}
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
              {t('identite.changer')}
            </button>
          </div>
        )}

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          <label className="champ">
            <span className="champ-etiquette">{t('identite.format')}</span>
            <select value={formats} onChange={(e) => changerFormat(e.target.value as '35x45' | '50x50' | 'custom')}>
              <option value="35x45">{t('identite.format35x45')}</option>
              <option value="50x50">{t('identite.format50x50')}</option>
              <option value="custom">{t('identite.personnalise')}</option>
            </select>
          </label>
          {formats === 'custom' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('identite.largeur')}</span>
                <input type="number" min={20} max={120} value={largeurMm} onChange={(e) => setLargeurMm(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('identite.hauteur')}</span>
                <input type="number" min={20} max={160} value={hauteurMm} onChange={(e) => setHauteurMm(Number(e.target.value))} />
              </label>
            </>
          )}
          <label className="champ">
            <span className="champ-etiquette">{t('identite.resolution')}</span>
            <select value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
              <option value={300}>{t('identite.ppp300')}</option>
              <option value={600}>{t('identite.ppp600')}</option>
            </select>
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('identite.couleurFond')}</span>
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <input type="color" value={fond} onChange={(e) => setFond(e.target.value)} />
              {['#ffffff', '#d7e7f7', '#f5d7d7', '#e5e5e5'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFond(c)}
                  aria-label={`${t('identite.fond')} ${c}`}
                  style={{ width: 26, height: 26, borderRadius: 8, border: fond === c ? '2px solid var(--violet)' : '1px solid var(--bordure)', background: c, cursor: 'pointer' }}
                />
              ))}
            </div>
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('identite.zoom')} : {zoom.toFixed(2)}×</span>
            <input type="range" min={0.5} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('identite.centrageH')}</span>
            <input type="range" min={-100} max={100} value={posX * 100} onChange={(e) => setPosX(Number(e.target.value) / 100)} />
          </label>
          <label className="champ">
            <span className="champ-etiquette">{t('identite.centrageV')}</span>
            <input type="range" min={-100} max={100} value={posY * 100} onChange={(e) => setPosY(Number(e.target.value) / 100)} />
          </label>
          <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" checked={gris} onChange={(e) => setGris(e.target.checked)} style={{ width: 'auto' }} />
            <span className="champ-etiquette">{t('identite.noirEtBlanc')}</span>
          </label>
        </div>

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={generer} disabled={!source}>
            {t('identite.genererPhoto')}
          </button>
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
      </Carte>

      {photo && (
        <div className="grille-2">
          <Carte titre={t('identite.apercu')} sousTitre={`${largeurMm} × ${hauteurMm} mm · ${dpi} ppp`}>
            {apercu && <img className="planche-apercu" src={apercu} alt={t('identite.altPhoto')} style={{ maxHeight: 320 }} />}
            {verif && (
              <Message type={verif.conforme ? 'succes' : 'avertissement'}>
                <strong>{t('identite.verification')}</strong> {verif.largeurPx} × {verif.hauteurPx} px, {verif.dpiEffectif} ppp.
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem' }}>
                  {verif.messages.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </Message>
            )}
          </Carte>
          <Carte titre={t('identite.planche')} sousTitre={t('identite.plancheSousTitre')}>
            <div className="grille-champs">
              <label className="champ">
                <span className="champ-etiquette">{t('identite.colonnes')}</span>
                <input type="number" min={1} max={8} value={colonnes} onChange={(e) => setColonnes(Math.max(1, Number(e.target.value)))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('identite.lignes')}</span>
                <input type="number" min={1} max={8} value={lignes} onChange={(e) => setLignes(Math.max(1, Number(e.target.value)))} />
              </label>
            </div>
            <div className="zone-action">
              <button className="btn btn-secondaire" onClick={fairePlanche}>
                {t('identite.genererPlanche')} ({colonnes * lignes} {t('identite.photos')})
              </button>
            </div>
            {apercuPlanche && <img className="planche-apercu" src={apercuPlanche} alt={t('identite.altPlanche')} />}
          </Carte>
        </div>
      )}

      {resultats.length > 0 && (
        <Carte titre={t('identite.resultat')}>
          <Resultats resultats={resultats} outil={t('identite.outil')} onVider={() => { setPhoto(null); setPlanche(null); }} />
        </Carte>
      )}
    </>
  );
}
