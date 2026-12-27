/** Sans accents, sans majuscules, sans ponctuation : pour comparer et chercher. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const propre = (texte: string) => texte.replace(/\s+/g, ' ').trim();

type Personne = { nom: string; prenom: string; etablissement: string; classe: string };

export const cleEleve = (p: Personne) =>
  [p.nom, p.prenom, p.etablissement, p.classe].map(normaliser).join('|');

export const initiale = (nom: string) => (nom.trim()[0] ?? '').toUpperCase();

export const initiales = (prenom: string, nom: string) => initiale(prenom) + initiale(nom);

export const afficherCode = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;

export const lireCode = (saisie: string) => saisie.replace(/\D/g, '').slice(0, 8);

export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export const sommeLisible = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0FCFA`;
