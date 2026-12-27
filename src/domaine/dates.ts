// Le Cameroun est à UTC+1 toute l'année. On ne dépend donc pas de l'heure réglée sur le téléphone.
const DECALAGE = 3600_000;
const deux = (n: number) => String(n).padStart(2, '0');

/** « 24/12/2026 15:30 » vers une date ISO. Rend null si la date n'existe pas. */
export function lireDate(saisie: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(?:à\s+)?(\d{1,2})[:hH](\d{2})?)?$/.exec(saisie.trim());
  if (!m) return null;
  const [j, mo, a, h, mi] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0'].map(Number);
  if (h > 23 || mi > 59) return null;
  const d = new Date(Date.UTC(a, mo - 1, j, h, mi));
  if (d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== j) return null;
  return new Date(d.getTime() - DECALAGE).toISOString();
}

export function ecrireDate(iso: string): string {
  const d = new Date(new Date(iso).getTime() + DECALAGE);
  return `${deux(d.getUTCDate())}/${deux(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${deux(d.getUTCHours())}:${deux(d.getUTCMinutes())}`;
}

export const dateLisible = (iso: string) => ecrireDate(iso).replace(' ', ' à ').replace(':', 'h');

export function dureeLisible(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)} min ${deux(s % 60)} s`;
}

/** Compte à rebours : jours, heures, minutes, secondes. */
export function decouper(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { jours: Math.floor(s / 86400), heures: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), secondes: s % 60 };
}

export const chrono = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${deux(Math.floor(s / 60))}:${deux(s % 60)}`;
};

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
  return `${JOURS[d.getUTCDay()]} ${d.getUTCDate()} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const jourCourt = (jour: string) => jour.split('-').reverse().join('/');

export const moisLisible = (mois: string) => `${MOIS[Number(mois.slice(5, 7)) - 1]} ${mois.slice(0, 4)}`;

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
