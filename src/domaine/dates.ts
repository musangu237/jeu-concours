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
