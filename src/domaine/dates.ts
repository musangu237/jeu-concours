// Le Cameroun est à UTC+1 toute l'année. On ne dépend donc pas de l'heure réglée sur le téléphone.
const DECALAGE = 3600_000;

// --- Jours du calendrier, écrits « 2026-12-21 » ---

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const enUtc = (jour: string) => new Date(`${jour}T00:00:00Z`);

/** Le jour au Cameroun, à cet instant. */
export const jourDe = (ms: number) => new Date(ms + DECALAGE).toISOString().slice(0, 10);

export const estJour = (j: string) => /^\d{4}-\d{2}-\d{2}$/.test(j) && !Number.isNaN(+enUtc(j)) && enUtc(j).toISOString().startsWith(j);

export const plusJours = (jour: string, n: number) => new Date(+enUtc(jour) + n * 86400_000).toISOString().slice(0, 10);

export function jourLisible(jour: string): string {
  const d = enUtc(jour);
  const nom = JOURS[d.getUTCDay()];
  return `${nom[0].toUpperCase()}${nom.slice(1)} ${d.getUTCDate()} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const jourCourt = (jour: string) => jour.split('-').reverse().join('/');

export function moisLisible(mois: string): string {
  const nom = MOIS[Number(mois.slice(5, 7)) - 1];
  return `${nom[0].toUpperCase()}${nom.slice(1)} ${mois.slice(0, 4)}`;
}

export function plusMois(mois: string, n: number): string {
  return new Date(Date.UTC(Number(mois.slice(0, 4)), Number(mois.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Les semaines d'un mois, du lundi au dimanche. Une case vide vaut null. */
export function semaines(mois: string): (string | null)[][] {
  const premier = enUtc(`${mois}-01`);
  const cases: (string | null)[] = Array((premier.getUTCDay() + 6) % 7).fill(null);
  for (let j = `${mois}-01`; j.startsWith(mois); j = plusJours(j, 1)) cases.push(j);
  while (cases.length % 7) cases.push(null);
  return Array.from({ length: cases.length / 7 }, (_, i) => cases.slice(i * 7, i * 7 + 7));
}
