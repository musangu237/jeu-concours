export const INDICATIF = '+237';

/** Met un numéro au format international (+237699001122), ou rend null s'il est faux. */
export function versInternational(saisie: string, indicatif: string = INDICATIF): string | null {
  let brut = saisie.replace(/[^\d+]/g, '');
  if (brut.startsWith('00')) brut = '+' + brut.slice(2);
  const ind = '+' + indicatif.replace(/\D/g, '');
  if (!/^\+[1-9]\d{0,3}$/.test(ind)) return null;
  let complet: string;
  if (brut.startsWith('+')) complet = brut;
  else if (ind === INDICATIF && /^237\d{9}$/.test(brut)) complet = '+' + brut;
  // Hors Cameroun, le 0 du début ne s'écrit pas après l'indicatif.
  else complet = ind + (ind === INDICATIF ? brut : brut.replace(/^0/, ''));
  if (complet.startsWith(INDICATIF)) return /^\+237\d{9}$/.test(complet) ? complet : null;
  return /^\+[1-9]\d{6,14}$/.test(complet) ? complet : null;
}

export function afficherTelephone(numero: string): string {
  const m = /^\+237(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(numero);
  return m ? `+237 ${m.slice(1).join(' ')}` : numero;
}

export const lienAppel = (numero: string) => `tel:${numero}`;

/** Sans numéro, WhatsApp demande à qui envoyer. */
export const lienWhatsApp = (texte: string, numero = '') =>
  `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(texte)}`;
