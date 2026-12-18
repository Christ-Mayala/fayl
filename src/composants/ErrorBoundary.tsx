import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  titre?: string;
}

interface State {
  erreur: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { erreur: null };

  static getDerivedStateFromError(erreur: Error): State {
    return { erreur };
  }

  componentDidCatch(erreur: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('Fayl ErrorBoundary:', erreur, info);
    // Rapport vers l'API Fayl (email / Telegram / WhatsApp) — silencieux si échec.
    try {
      const apiBase = import.meta.env.VITE_API_URL || '/api/v1/fayl';
      fetch(`${apiBase.replace(/\/$/, '')}/erreurs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: erreur?.message || 'Erreur inconnue',
          stack: erreur?.stack,
          url: typeof window !== 'undefined' ? window.location.href : '',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
          fatal: false,
        }),
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  recharger = () => {
    this.setState({ erreur: null });
    window.location.reload();
  };

  render() {
    if (this.state.erreur) {
      return (
        <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', padding: '2rem', textAlign: 'center' }}>
          <div style={{ maxWidth: 420 }}>
            <AlertTriangle size={40} style={{ color: 'var(--accent, #642b80)' }} />
            <h2 style={{ marginTop: '1rem' }}>{this.props.titre || 'Une erreur est survenue'}</h2>
            <p style={{ color: 'var(--texte-doux)', marginTop: '0.5rem' }}>
              {this.state.erreur.message || 'Chargement impossible. Vérifie ta connexion et réessaie.'}
            </p>
            <button className="btn btn-primaire" style={{ marginTop: '1.5rem' }} onClick={this.recharger}>
              <RefreshCw size={16} /> Recharger
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Spinner({ libelle = 'Chargement…' }: { libelle?: string }) {
  return (
    <div style={{ minHeight: '40vh', display: 'grid', placeItems: 'center', color: 'var(--texte-doux)', gap: '0.75rem' }}>
      <div className="spinner" aria-hidden />
      <span>{libelle}</span>
    </div>
  );
}