import { useRef, useState, type ButtonHTMLAttributes, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Upload, X } from 'lucide-react';
import { formatTaille } from '../lib/format';

// --- Bouton ---
export function Bouton({
  variante = 'primaire',
  taille = 'normal',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primaire' | 'secondaire' | 'fantome' | 'danger'; taille?: 'petit' | 'normal' }) {
  return (
    <button className={`btn btn-${variante} btn-${taille} ${className}`} {...props}>
      {children}
    </button>
  );
}

// --- Carte ---
export function Carte({
  titre,
  sousTitre,
  action,
  children,
  className = '',
}: {
  titre?: ReactNode;
  sousTitre?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`carte ${className}`}>
      {(titre || action) && (
        <header className="carte-entete">
          <div>
            {titre && <h3>{titre}</h3>}
            {sousTitre && <p className="sous-titre">{sousTitre}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

// --- Barre de progression ---
export function BarreProgression({ valeur, libelle }: { valeur: number; libelle?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(valeur)));
  return (
    <div className="progression" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="progression-piste">
        <div className="progression-valeur" style={{ width: `${pct}%` }} />
      </div>
      <span className="progression-texte">{libelle || `${pct} %`}</span>
    </div>
  );
}

// --- Modal ---
export function Modal({ ouverte, titre, onFermer, children }: { ouverte: boolean; titre: string; onFermer: () => void; children: ReactNode }) {
  if (!ouverte) return null;
  return (
    <div className="modal-fond" onClick={onFermer} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={titre}>
        <header className="modal-entete">
          <h3>{titre}</h3>
          <button className="btn btn-fantome btn-petit bouton-icone" onClick={onFermer} aria-label="Fermer">
            <X size={17} />
          </button>
        </header>
        <div className="modal-corps">{children}</div>
      </div>
    </div>
  );
}

// --- Dropzone ---
export function Dropzone({
  accept,
  multiple = false,
  capture,
  libelle = 'Dépose ton fichier ici',
  aide = 'ou clique pour choisir un fichier',
  onFichiers,
  compact,
  disabled,
}: {
  accept?: string;
  multiple?: boolean;
  capture?: 'user' | 'environment' | boolean;
  libelle?: string;
  aide?: string;
  onFichiers: (fichiers: File[]) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);

  const traiter = (liste: FileList | null) => {
    if (!liste || !liste.length) return;
    onFichiers(Array.from(liste));
    if (input.current) input.current.value = '';
  };

  const auDepot = (e: DragEvent) => {
    e.preventDefault();
    setSurvol(false);
    if (disabled) return;
    traiter(e.dataTransfer.files);
  };

  return (
    <div
      className={`dropzone ${survol ? 'dropzone-survol' : ''} ${compact ? 'dropzone-compact' : ''} ${disabled ? 'desactive' : ''}`}
      onClick={() => !disabled && input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={auDepot}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && !disabled && input.current?.click()}
    >
      <div className="dropzone-icone" aria-hidden>
        <Upload size={20} strokeWidth={1.9} />
      </div>
      <strong>{libelle}</strong>
      <span>{aide}</span>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        capture={capture}
        onChange={(e) => traiter(e.target.files)}
      />
    </div>
  );
}

// --- Liste de fichiers déposés ---
export function ListeFichiers({ fichiers, onRetirer }: { fichiers: File[]; onRetirer?: (index: number) => void }) {
  if (!fichiers.length) return null;
  return (
    <ul className="liste-fichiers">
      {fichiers.map((f, i) => (
        <li key={`${f.name}-${i}`}>
          <span className="fichier-nom" title={f.name}>
            {f.name}
          </span>
          <span className="fichier-taille">{formatTaille(f.size)}</span>
          {onRetirer && (
            <button className="btn btn-fantome btn-petit bouton-icone" onClick={() => onRetirer(i)} aria-label={`Retirer ${f.name}`}>
              <X size={15} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// --- Message / alerte ---
export function Message({ type = 'info', children }: { type?: 'info' | 'succes' | 'erreur' | 'avertissement'; children: ReactNode }) {
  return (
    <div className={`message message-${type}`} role={type === 'erreur' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

// --- Champ formulaire ---
export function Champ({ etiquette, children, aide }: { etiquette: string; children: ReactNode; aide?: string }) {
  return (
    <label className="champ">
      <span className="champ-etiquette">{etiquette}</span>
      {children}
      {aide && <span className="champ-aide">{aide}</span>}
    </label>
  );
}

// --- Onglets ---
export function Onglets<T extends string>({ onglets, actif, onChange }: { onglets: { id: T; libelle: string }[]; actif: T; onChange: (id: T) => void }) {
  const gererClavier = (e: KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const suivant = onglets[(index + 1) % onglets.length];
      onChange(suivant.id);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const precedent = onglets[(index - 1 + onglets.length) % onglets.length];
      onChange(precedent.id);
    }
  };
  return (
    <div className="onglets" role="tablist">
      {onglets.map((o, i) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={actif === o.id}
          tabIndex={actif === o.id ? 0 : -1}
          className={`onglet ${actif === o.id ? 'onglet-actif' : ''}`}
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => gererClavier(e, i)}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}
