import { nomAssiduite, type Periode, type Resume } from './cours';
import { jourCourt } from './dates';

const virgule = (n: number) => String(n).replace('.', ',');

export const texteNote = (n: number | null) => (n === null ? '–' : virgule(n));

export const phrasePeriode = (p: Periode) => `Du ${jourCourt(p.debut)} au ${jourCourt(p.fin)}`;

export function phraseResume(r: Resume): string {
  if (!r.jours) return 'Aucune présence notée';
  const venus = r.presents + r.retards;
  return [`Présent ${venus} jour${venus > 1 ? 's' : ''} sur ${r.jours}`, r.moyenne === null ? '' : `Note ${virgule(r.moyenne)}`, nomAssiduite(r.assiduite) ?? '']
    .filter(Boolean).join(' · ');
}
