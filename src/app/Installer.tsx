import { Carte, Message } from '../composants';
import { utiliserInstallation } from '../lib/pwa';

export default function Installer() {
  const { peutInstaller, installe, installer } = utiliserInstallation();
  return (
    <>
      <Carte titre="Installer Fayl" sousTitre="Fayl est une application web installable (PWA) : elle s’ajoute à ton écran d’accueil comme une vraie application.">
        {installe && <Message type="succes">Fayl est déjà installée sur cet appareil. Tu peux l’ouvrir depuis ton écran d’accueil ou ton bureau.</Message>}
        {!installe && peutInstaller && (
          <>
            <p>Ton navigateur propose l’installation directe de Fayl. Clique sur le bouton ci-dessous.</p>
            <button className="btn btn-primaire" onClick={() => installer()} type="button">
              Installer Fayl maintenant
            </button>
          </>
        )}
        {!installe && !peutInstaller && (
          <Message type="info">
            Le bouton d’installation automatique n’est pas disponible dans ce navigateur. Suis les étapes ci-dessous selon ton appareil.
          </Message>
        )}

        <div className="grille-3" style={{ marginTop: '1.2rem' }}>
          <div className="pipeline-carte">
            <strong>Sur Android (Chrome)</strong>
            <p>Ouvre le menu ⋮ en haut à droite, puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>
          </div>
          <div className="pipeline-carte">
            <strong>Sur iPhone / iPad (Safari)</strong>
            <p>Appuie sur l’icône Partager, puis choisis « Sur l’écran d’accueil » et confirme avec « Ajouter ».</p>
          </div>
          <div className="pipeline-carte">
            <strong>Sur ordinateur (Chrome, Edge)</strong>
            <p>Clique sur l’icône d’installation dans la barre d’adresse, ou menu ⋮ → « Installer Fayl ».</p>
          </div>
        </div>
      </Carte>

      <Carte titre="Ce que l’installation apporte" sousTitre="La coquille de l’application est gardée en cache par le service worker.">
        <ul style={{ color: 'var(--texte-doux)', lineHeight: 1.8, margin: 0, paddingLeft: '1.2rem' }}>
          <li>Ouverture plus rapide depuis l’écran d’accueil.</li>
          <li>Interface plein écran, sans barre d’adresse.</li>
          <li>Les pages de l’application restent disponibles même avec une connexion faible.</li>
          <li>Les outils de traitement de fichiers continuent de fonctionner sur ton appareil.</li>
        </ul>
        <Message type="avertissement">
          La première utilisation d’un outil qui charge une bibliothèque externe (OCR, audio/vidéo, PDF) peut demander internet. Le moteur audio/vidéo et le modèle OCR ne sont pas mis en cache par le service worker.
        </Message>
      </Carte>
    </>
  );
}
