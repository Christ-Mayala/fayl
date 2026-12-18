import { useEffect, useState } from 'react';
import { useT } from '../lib/i18n';
import { Carte, Dropzone, ListeFichiers, Message, Onglets } from '../composants';
import { Resultats, type FichierResultat } from '../composants/Resultats';
import { consommerFichier } from '../lib/fichierDepose';
import { formatTaille, nomSansExtension } from '../lib/format';
import { reglageDefaut, enregistrerReglageDefaut } from '../lib/preferences';
import {
  allegerImage,
  annoterImage,
  convertirImage,
  filigranerImage,
  flouterImage,
  nomSortie,
  redimensionnerImage,
  retoucherImage,
  supprimerArrierePlan,
  type FormatImage,
} from '../outils/images';

type Onglet = 'alleger' | 'convertir' | 'redimensionner' | 'retoucher' | 'annoter' | 'filigrane' | 'fond' | 'flouter';

function creerOnglets(t: (k: string) => string): { id: Onglet; libelle: string }[] {
  return [
    { id: 'alleger', libelle: t('images.ongletAlleger') },
    { id: 'convertir', libelle: t('images.ongletConvertir') },
    { id: 'redimensionner', libelle: t('images.ongletRedimensionner') },
    { id: 'retoucher', libelle: t('images.ongletRetoucher') },
    { id: 'annoter', libelle: t('images.ongletAnnoter') },
    { id: 'filigrane', libelle: t('images.ongletFiligrane') },
    { id: 'fond', libelle: t('images.ongletFond') },
    { id: 'flouter', libelle: t('images.ongletFlouter') },
  ];
}

function creerAideOnglet(t: (k: string) => string): Record<Onglet, string> {
  return {
    alleger: t('images.aideAlleger'),
    convertir: t('images.aideConvertir'),
    redimensionner: t('images.aideRedimensionner'),
    retoucher: t('images.aideRetoucher'),
    annoter: t('images.aideAnnoter'),
    filigrane: t('images.aideFiligrane'),
    fond: t('images.aideFond'),
    flouter: t('images.aideFlouter'),
  };
}

export default function Images() {
  const t = useT();
  const ONGLETS = creerOnglets(t);
  const AIDE_ONGLET = creerAideOnglet(t);
  const [onglet, setOnglet] = useState<Onglet>('alleger');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState('');
  const [resultats, setResultats] = useState<FichierResultat[]>([]);
  const [apercu, setApercu] = useState<string>('');

  // Réglages
  const [qualite, setQualite] = useState<number>(() => Number(reglageDefaut('image.qualite', 72)));
  const [dimensionMax, setDimensionMax] = useState<number>(1920);
  const [format, setFormat] = useState<FormatImage>('jpeg');
  const [largeur, setLargeur] = useState(1280);
  const [hauteur, setHauteur] = useState(0);
  const [luminosite, setLuminosite] = useState(0);
  const [contraste, setContraste] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [gris, setGris] = useState(false);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [miroir, setMiroir] = useState(false);
  const [texteAnnotation, setTexteAnnotation] = useState('Important');
  const [couleurAnnotation, setCouleurAnnotation] = useState('#ffffff');
  const [fondAnnotation, setFondAnnotation] = useState(true);
  const [posX, setPosX] = useState(0.08);
  const [posY, setPosY] = useState(0.5);
  const [tailleAnnotation, setTailleAnnotation] = useState(6);
  const [texteFiligrane, setTexteFiligrane] = useState('Fayl');
  const [opaciteFiligrane, setOpaciteFiligrane] = useState(0.35);
  const [tailleFiligrane, setTailleFiligrane] = useState(6);
  const [couleurFiligrane, setCouleurFiligrane] = useState('#ffffff');
  const [toleranceFond, setToleranceFond] = useState(38);
  const [forceFlou, setForceFlou] = useState(18);
  const [zoneFlou, setZoneFlou] = useState({ x: 0.25, y: 0.3, largeur: 0.4, hauteur: 0.25 });

  const multiple = onglet === 'alleger' || onglet === 'convertir' || onglet === 'redimensionner';

  useEffect(() => {
    const f = consommerFichier();
    if (f) {
      if (f.type.startsWith('image/')) setFichiers([f]);
      else setErreur(t('images.fichierNonImage'));

    }
  }, []);

  useEffect(() => {
    setResultats([]);
    setErreur('');
    if (!multiple && fichiers.length > 1) setFichiers(fichiers.slice(0, 1));
  }, [onglet]);

  useEffect(() => {
    const f = fichiers[0];
    if (!f || !f.type.startsWith('image/')) {
      setApercu('');
      return;
    }
    const url = URL.createObjectURL(f);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [fichiers]);

  const lancer = async () => {
    if (!fichiers.length) {
      setErreur(t('images.deposerAuMoinsUne'));

      return;
    }
    setErreur('');
    setResultats([]);
    setEnCours(true);
    try {
      const produits: FichierResultat[] = [];
      const q = qualite / 100;
      if (onglet === 'alleger') enregistrerReglageDefaut('image.qualite', qualite);
      for (let i = 0; i < fichiers.length; i++) {
        const f = fichiers[i];
        const base = nomSansExtension(f.name);
        let blob: Blob;
        let nom: string;
        switch (onglet) {
          case 'alleger': {
            const formatChoisi = f.type === 'image/png' ? undefined : format;
            blob = await allegerImage(f, { qualite: q, dimensionMax, format: formatChoisi });
            const ext = (blob.type.split('/')[1] || 'jpeg').replace('jpeg', 'jpg');
            nom = `${base}-allege.${ext}`;
            break;
          }
          case 'convertir':
            blob = await convertirImage(f, format, q, dimensionMax);
            nom = nomSortie(f.name, '', format === 'jpeg' ? 'jpg' : format);
            break;
          case 'redimensionner':
            blob = await redimensionnerImage(f, largeur, hauteur, format, q);
            nom = nomSortie(f.name, `-${largeur || 'auto'}x${hauteur || 'auto'}`, format === 'jpeg' ? 'jpg' : format);
            break;
          case 'retoucher':
            blob = await retoucherImage(f, { luminosite, contraste, saturation, gris, rotation, miroir });
            nom = nomSortie(f.name, '-retouche', f.type === 'image/png' ? 'png' : 'jpg');
            break;
          case 'annoter':
            blob = await annoterImage(f, {
              texte: texteAnnotation,
              x: posX,
              y: posY,
              taille: tailleAnnotation,
              couleur: couleurAnnotation,
              fond: fondAnnotation,
            });
            nom = nomSortie(f.name, '-annote', 'png');
            break;
          case 'filigrane':
            blob = await filigranerImage(f, { texte: texteFiligrane, opacite: opaciteFiligrane, taille: tailleFiligrane, couleur: couleurFiligrane });
            nom = nomSortie(f.name, '-filigrane', 'png');
            break;
          case 'fond':
            blob = await supprimerArrierePlan(f, toleranceFond);
            nom = nomSortie(f.name, '-sans-fond', 'png');
            break;
          case 'flouter':
            blob = await flouterImage(f, { ...zoneFlou, force: forceFlou });
            nom = nomSortie(f.name, '-floute', f.type === 'image/png' ? 'png' : 'jpg');
            break;
        }
        produits.push({ nom, blob, tailleAvant: f.size });
      }
      setResultats(produits);
    } catch (e) {
      setErreur((e as Error).message || t('images.traitementEchoue'));

    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      <Carte titre={t('images.titre')} sousTitre={t('images.sousTitre')}>
        <Onglets onglets={ONGLETS} actif={onglet} onChange={setOnglet} />
        <p className="outil-description">{AIDE_ONGLET[onglet]}</p>
        <Dropzone
          accept="image/*"
          multiple={multiple}
          libelle={multiple ? t('images.deposerImages') : t('images.deposerImage')}
          aide={t('images.aideFormats')}
          onFichiers={(f) => {
            const images = f.filter((x) => x.type.startsWith('image/'));
            if (!images.length) setErreur(t('images.aucuneImageReconnue'));

            setFichiers((prev) => (multiple ? [...prev, ...images] : images.slice(0, 1)));
            setResultats([]);
          }}
        />
        <ListeFichiers fichiers={fichiers} onRetirer={(i) => setFichiers((f) => f.filter((_, idx) => idx !== i))} />

        {apercu && (
          <img
            className="apercu"
            src={apercu}
            alt={t('images.apercuImage')}
            style={{ filter: onglet === 'retoucher' ? `${gris ? 'grayscale(1)' : ''} brightness(${100 + luminosite}%) contrast(${100 + contraste}%) saturate(${100 + saturation}%)` : undefined }}
          />
        )}

        <div className="grille-champs" style={{ marginTop: '1rem' }}>
          {onglet === 'alleger' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.qualite')} : {qualite} %</span>
                <input type="range" min={20} max={95} value={qualite} onChange={(e) => setQualite(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.dimensionMax')}</span>
                <input type="number" min={0} step={100} value={dimensionMax} onChange={(e) => setDimensionMax(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.formatCible')}</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as FormatImage)}>
                  <option value="jpeg">JPEG</option>
                  <option value="webp">WebP</option>
                  <option value="png">PNG</option>
                </select>
              </label>
            </>
          )}
          {onglet === 'convertir' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.convertirEn')}</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as FormatImage)}>
                  <option value="jpeg">JPEG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.qualite')} : {qualite} %</span>
                <input type="range" min={20} max={100} value={qualite} onChange={(e) => setQualite(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.dimensionMax')}</span>
                <input type="number" min={0} step={100} value={dimensionMax} onChange={(e) => setDimensionMax(Number(e.target.value))} />
              </label>
            </>
          )}
          {onglet === 'redimensionner' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.largeur')}</span>
                <input type="number" min={1} value={largeur} onChange={(e) => setLargeur(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.hauteur')}</span>
                <input type="number" min={0} value={hauteur} onChange={(e) => setHauteur(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.format')}</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as FormatImage)}>
                  <option value="jpeg">JPEG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </label>
            </>
          )}
          {onglet === 'retoucher' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.luminosite')} : {luminosite}</span>
                <input type="range" min={-100} max={100} value={luminosite} onChange={(e) => setLuminosite(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.contraste')} : {contraste}</span>
                <input type="range" min={-100} max={100} value={contraste} onChange={(e) => setContraste(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.saturation')} : {saturation}</span>
                <input type="range" min={-100} max={100} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.rotation')}</span>
                <select value={rotation} onChange={(e) => setRotation(Number(e.target.value) as 0 | 90 | 180 | 270)}>
                  <option value={0}>{t('images.aucune')}</option>
                  <option value={90}>90°</option>
                  <option value={180}>180°</option>
                  <option value={270}>270°</option>
                </select>
              </label>
              <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" checked={gris} onChange={(e) => setGris(e.target.checked)} style={{ width: 'auto' }} />
                <span className="champ-etiquette">{t('images.noirEtBlanc')}</span>
              </label>
              <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" checked={miroir} onChange={(e) => setMiroir(e.target.checked)} style={{ width: 'auto' }} />
                <span className="champ-etiquette">{t('images.miroir')}</span>
              </label>
            </>
          )}
          {onglet === 'annoter' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.texte')}</span>
                <input type="text" value={texteAnnotation} onChange={(e) => setTexteAnnotation(e.target.value)} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.taille')} : {tailleAnnotation} %</span>
                <input type="range" min={2} max={20} value={tailleAnnotation} onChange={(e) => setTailleAnnotation(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.positionH')} : {Math.round(posX * 100)} %</span>
                <input type="range" min={0} max={90} value={Math.round(posX * 100)} onChange={(e) => setPosX(Number(e.target.value) / 100)} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.positionV')} : {Math.round(posY * 100)} %</span>
                <input type="range" min={5} max={95} value={Math.round(posY * 100)} onChange={(e) => setPosY(Number(e.target.value) / 100)} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.couleur')}</span>
                <input type="color" value={couleurAnnotation} onChange={(e) => setCouleurAnnotation(e.target.value)} />
              </label>
              <label className="champ" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" checked={fondAnnotation} onChange={(e) => setFondAnnotation(e.target.checked)} style={{ width: 'auto' }} />
                <span className="champ-etiquette">{t('images.bandeau')}</span>
              </label>
            </>
          )}
          {onglet === 'filigrane' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.texteFiligrane')}</span>
                <input type="text" value={texteFiligrane} onChange={(e) => setTexteFiligrane(e.target.value)} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.opacite')} : {Math.round(opaciteFiligrane * 100)} %</span>
                <input type="range" min={5} max={100} value={Math.round(opaciteFiligrane * 100)} onChange={(e) => setOpaciteFiligrane(Number(e.target.value) / 100)} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.taille')} : {tailleFiligrane} %</span>
                <input type="range" min={2} max={20} value={tailleFiligrane} onChange={(e) => setTailleFiligrane(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.couleur')}</span>
                <input type="color" value={couleurFiligrane} onChange={(e) => setCouleurFiligrane(e.target.value)} />
              </label>
            </>
          )}
          {onglet === 'fond' && (
            <label className="champ">
                              <span className="champ-etiquette">{t('images.tolerance')} : {toleranceFond}</span>
              <input type="range" min={5} max={100} value={toleranceFond} onChange={(e) => setToleranceFond(Number(e.target.value))} />
                              <span className="champ-aide">{t('images.toleranceAide')}</span>
            </label>
          )}
          {onglet === 'flouter' && (
            <>
              <label className="champ">
                <span className="champ-etiquette">{t('images.forceFlou')} : {forceFlou}</span>
                <input type="range" min={6} max={50} value={forceFlou} onChange={(e) => setForceFlou(Number(e.target.value))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.zoneX')} : {Math.round(zoneFlou.x * 100)} %</span>
                <input type="range" min={0} max={95} value={Math.round(zoneFlou.x * 100)} onChange={(e) => setZoneFlou((z) => ({ ...z, x: Number(e.target.value) / 100 }))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.zoneY')} : {Math.round(zoneFlou.y * 100)} %</span>
                <input type="range" min={0} max={95} value={Math.round(zoneFlou.y * 100)} onChange={(e) => setZoneFlou((z) => ({ ...z, y: Number(e.target.value) / 100 }))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.zoneLargeur')} : {Math.round(zoneFlou.largeur * 100)} %</span>
                <input type="range" min={5} max={100} value={Math.round(zoneFlou.largeur * 100)} onChange={(e) => setZoneFlou((z) => ({ ...z, largeur: Number(e.target.value) / 100 }))} />
              </label>
              <label className="champ">
                <span className="champ-etiquette">{t('images.zoneHauteur')} : {Math.round(zoneFlou.hauteur * 100)} %</span>
                <input type="range" min={5} max={100} value={Math.round(zoneFlou.hauteur * 100)} onChange={(e) => setZoneFlou((z) => ({ ...z, hauteur: Number(e.target.value) / 100 }))} />
              </label>
              {apercu && (
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img className="apercu" src={apercu}             alt={t('images.apercuZone')} style={{ margin: 0 }} />
                  <div
                    style={{
                      position: 'absolute',
                      left: `${zoneFlou.x * 100}%`,
                      top: `${zoneFlou.y * 100}%`,
                      width: `${zoneFlou.largeur * 100}%`,
                      height: `${zoneFlou.hauteur * 100}%`,
                      border: '2px dashed #f5c451',
                      background: 'rgba(245,196,81,0.18)',
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="zone-action">
          <button className="btn btn-primaire" onClick={lancer} disabled={enCours || !fichiers.length}>
            {enCours ? t('images.traitement') : t('images.lancerTraitement')}
          </button>
          {fichiers.length > 0 && (
            <span style={{ color: 'var(--texte-doux)', fontSize: '0.85rem' }}>
              {fichiers.length} {t('images.images')} · {formatTaille(fichiers.reduce((s, f) => s + f.size, 0))}
            </span>
          )}
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
        <Message type="info">{t('images.toutNavigateur')}</Message>
      </Carte>

      {resultats.length > 0 && (
        <Carte titre={t('images.resultat')}>
          <Resultats resultats={resultats} outil={`Images — ${ONGLETS.find((o) => o.id === onglet)?.libelle}`} onVider={() => setResultats([])} />
        </Carte>
      )}
    </>
  );
}
