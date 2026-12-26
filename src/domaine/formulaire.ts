import type { Element, Identite } from './types';
import { INDICATIF, versInternational } from './telephone';
import { propre } from './texte';

export type Numero = { indicatif: string; numero: string };

export type Formulaire = {
  nom: string;
  prenom: string;
  etablissement: string;
  classe: string;
  whatsapp: Numero;
  telephone: Numero;
  tuteur: Numero;
  accord: boolean;
  photo: string | null;
  bulletin: string | null;
  vignette: string | null;
};

const numeroVide = (): Numero => ({ indicatif: INDICATIF, numero: '' });

export const formulaireVide = (debut: Partial<Formulaire> = {}): Formulaire => ({
  nom: '', prenom: '', etablissement: '', classe: '',
  whatsapp: numeroVide(), telephone: numeroVide(), tuteur: numeroVide(),
  accord: false, photo: null, bulletin: null, vignette: null,
  ...debut,
});

export type Erreurs = Partial<Record<keyof Formulaire, string>>;

export const TOUT: Element[] = ['photo', 'bulletin', 'nom', 'ecole', 'numeros'];

/** Contrôle seulement les éléments montrés : tout à l'inscription, une partie pour une correction. */
export function controler(f: Formulaire, elements: Element[] = TOUT, avecAccord = true): { erreurs: Erreurs; identite: Partial<Identite> } {
  const erreurs: Erreurs = {};
  const identite: Partial<Identite> = {};
  const texte = (cle: 'nom' | 'prenom' | 'etablissement' | 'classe', message: string) => {
    const v = propre(f[cle]).slice(0, 80);
    if (v) identite[cle] = v;
    else erreurs[cle] = message;
  };
  if (elements.includes('photo') && !f.photo) erreurs.photo = "Ajoute la photo de l'élève.";
  if (elements.includes('bulletin') && !f.bulletin) erreurs.bulletin = 'Ajoute la photo du bulletin.';
  if (elements.includes('nom')) { texte('nom', 'Écris le nom.'); texte('prenom', 'Écris le prénom.'); }
  if (elements.includes('ecole')) { texte('etablissement', "Écris l'établissement."); texte('classe', 'Choisis la classe.'); }
  if (elements.includes('numeros'))
    for (const cle of ['whatsapp', 'telephone', 'tuteur'] as const) {
      const n = versInternational(f[cle].numero, f[cle].indicatif);
      if (n) identite[cle] = n;
      else erreurs[cle] = f[cle].indicatif === INDICATIF ? 'Écris les 9 chiffres du numéro.' : "Vérifie l'indicatif et le numéro.";
    }
  if (avecAccord && !f.accord) erreurs.accord = "Coche cette case : il faut l'accord du tuteur.";
  return { erreurs, identite };
}
