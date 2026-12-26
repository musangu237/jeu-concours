import type { DataService } from './contrat';

/* Les require restent dans les branches : la démonstration (et son compte) n'entre jamais dans l'APK de production. */
/* eslint-disable @typescript-eslint/no-require-imports */
function creer(): DataService {
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'supabase')
    return (require('./supabase') as typeof import('./supabase')).creerServiceSupabase();
  if (process.env.EXPO_PUBLIC_DATA_MODE === 'demo' || __DEV__)
    return (require('./demo') as typeof import('./demo')).creerServiceDemo();
  throw new Error('EXPO_PUBLIC_DATA_MODE doit valoir demo ou supabase.');
}

export const service = creer();
export { ErreurService } from './contrat';
