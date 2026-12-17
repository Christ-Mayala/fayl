import {
  Image,
  FileText,
  BookOpen,
  Table2,
  Music2,
  Video,
  ScanText,
  Contact,
  EyeOff,
  FilePen,
  Zap,
  Building2,
  type LucideIcon,
} from 'lucide-react';

/** Correspondance entre les identifiants d'outils et leurs icônes vectorielles. */
export const ICONES_OUTILS: Record<string, LucideIcon> = {
  images: Image,
  pdf: FileText,
  lecture: BookOpen,
  donnees: Table2,
  audio: Music2,
  video: Video,
  scanner: ScanText,
  identite: Contact,
  floutage: EyeOff,
  cv: FilePen,
  pipelines: Zap,
  office: Building2,
};

/** Affiche l'icône vectorielle d'un outil Fayl. */
export function IconeOutil({
  id,
  taille = 18,
  className,
}: {
  id: string;
  taille?: number;
  className?: string;
}) {
  const Composant = ICONES_OUTILS[id] || FileText;
  return <Composant size={taille} strokeWidth={1.75} className={className} aria-hidden />;
}
