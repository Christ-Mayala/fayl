import { Carte, Message } from '../composants';
import { utiliserInstallation } from '../lib/pwa';
import { useT } from '../lib/i18n';

export default function Installer() {
  const t = useT();
  const { peutInstaller, installe, installer } = utiliserInstallation();
  return (
    <>
      <Carte titre={t('installer.titre')} sousTitre={t('installer.sousTitre')}>
        {installe && <Message type="succes">{t('installer.dejaInstallee')}</Message>}
        {!installe && peutInstaller && (
          <>
            <p>{t('installer.navigateurPropose')}</p>
            <button className="btn btn-primaire" onClick={() => installer()} type="button">
              {t('installer.installerMaintenant')}
            </button>
          </>
        )}
        {!installe && !peutInstaller && (
          <Message type="info">
            {t('installer.boutonIndisponible')}
          </Message>
        )}

        <div className="grille-3" style={{ marginTop: '1.2rem' }}>
          <div className="pipeline-carte">
            <strong>{t('installer.androidTitre')}</strong>
            <p>{t('installer.androidTexte')}</p>
          </div>
          <div className="pipeline-carte">
            <strong>{t('installer.iosTitre')}</strong>
            <p>{t('installer.iosTexte')}</p>
          </div>
          <div className="pipeline-carte">
            <strong>{t('installer.ordinateurTitre')}</strong>
            <p>{t('installer.ordinateurTexte')}</p>
          </div>
        </div>
      </Carte>

      <Carte titre={t('installer.apporteTitre')} sousTitre={t('installer.apporteSousTitre')}>
        <ul style={{ color: 'var(--texte-doux)', lineHeight: 1.8, margin: 0, paddingLeft: '1.2rem' }}>
          <li>{t('installer.apporte1')}</li>
          <li>{t('installer.apporte2')}</li>
          <li>{t('installer.apporte3')}</li>
          <li>{t('installer.apporte4')}</li>
        </ul>
        <Message type="avertissement">
          {t('installer.avertissement')}
        </Message>
      </Carte>
    </>
  );
}
