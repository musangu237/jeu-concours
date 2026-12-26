import type { DataService } from './contrat';

/** La version Supabase s'écrit en phase 3, après « APK validé ». */
export function creerServiceSupabase(): DataService {
  throw new Error('La base Supabase arrive en phase 3. Utilise EXPO_PUBLIC_DATA_MODE=demo.');
}
