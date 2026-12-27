import { enLigne } from '@/plateforme/reseau';
import { ecrire, lire } from '@/plateforme/stockage';
import type { ServiceEnseignant } from './contrat';

function creer(): ServiceEnseignant {
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'supabase') throw new Error('La base Supabase arrive en phase 3.');
  // Le require reste dans la branche : les données inventées n'entrent pas dans la vraie application.
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'demo' || __DEV__) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { EnseignantDemo } = require('./demo/enseignant') as typeof import('./demo/enseignant');
    return new EnseignantDemo({ lire, ecrire, enLigne, maintenant: () => Date.now() });
  }
  throw new Error('EXPO_PUBLIC_DATA_MODE doit valoir demo ou supabase.');
}

export const service = creer();
