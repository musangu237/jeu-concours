import type { ClasseConcours } from './types';

/** Classes de départ. Elles servent aussi au premier lancement sans réseau. L'organisateur les change dans les réglages. */
export const CLASSES: ClasseConcours[] = [
  ...['CM1', 'CM2'].map((nom) => ({ nom, niveau: 'primaire' as const })),
  ...['6e', '5e', '4e', '3e'].map((nom) => ({ nom, niveau: 'college' as const })),
  ...['2nde', '1re', 'Tle'].map((nom) => ({ nom, niveau: 'lycee' as const })),
];
