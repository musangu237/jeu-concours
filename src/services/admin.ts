import { enLigne } from '@/plateforme/reseau';
import { ecrire, lire } from '@/plateforme/stockage';
import type { ServiceAdmin } from './contrat';

function creer(): ServiceAdmin {
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'supabase') throw new Error('La base Supabase arrive en phase 3.');
  // Le require reste dans la branche : les données inventées n'entrent pas dans la vraie application.
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'demo' || __DEV__) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AdminDemo } = require('./demo/admin') as typeof import('./demo/admin');
    return new AdminDemo({ lire, ecrire, enLigne, maintenant: () => Date.now() });
  }
  throw new Error('EXPO_PUBLIC_DATA_MODE doit valoir demo ou supabase.');
}

export const service = creer();
