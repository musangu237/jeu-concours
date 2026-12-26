import * as Crypto from 'expo-crypto';

export const uuid = () => Crypto.randomUUID();

/** Tous les codes de 00000000 à 99999999 ont la même chance. */
export function tirerCode(): string {
  for (;;) {
    const n = Crypto.getRandomValues(new Uint32Array(1))[0];
    if (n < 4_200_000_000) return String(n % 100_000_000).padStart(8, '0');
  }
}
