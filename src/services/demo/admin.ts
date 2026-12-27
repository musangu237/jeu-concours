import { PLACES_FORMATION, type Cours, type Premier, type Suivi } from '@/domaine/cours';
import { jourDe, plusJours } from '@/domaine/dates';
import { propre } from '@/domaine/texte';
import { ErreurService, type DonneesAdmin, type ServiceAdmin } from '../contrat';
import { BaseDemo, type OutilsDemo } from './base';

/** Élèves inventés, pour essayer l'application de l'administrateur. */
const ELEVES: [string, string, 'F' | 'G'][] = [
  ['Abbo Aïcha', '2nde', 'F'], ['Bouba Idriss', '2nde', 'G'], ['Djara Nadia', '2nde', 'F'], ['Etoundi Marc', '2nde', 'G'], ['Garga Salomé', '2nde', 'F'],
  ['Hamza Moïse', '1re', 'G'], ['Issa Mariam', '1re', 'F'], ['Koulagna Paul', '1re', 'G'], ['Mvondo Claire', '1re', 'F'], ['Nana Ruth', '1re', 'F'],
  ['Oumarou Ali', 'Tle', 'G'], ['Penda Sarah', 'Tle', 'F'], ['Tchoua Boris', 'Tle', 'G'], ['Yaya Omar', 'Tle', 'G'],
];

export function coursExemple(maintenant: number): Cours {
  const aujourdhui = jourDe(maintenant);
  const eleves = ELEVES.map(([nom, classe, sexe], i) => ({ id: `essai-${i + 1}`, nom, classe, sexe, etablissement: '', tuteur: '' }));
  const suivis: Cours['suivis'] = {};
  eleves.forEach((e, i) => {
    suivis[e.id] = Object.fromEntries([7, 6, 5, 4, 3, 2, 1].map((n): [string, Suivi] => {
      const presence = (i * 3 + n) % 8 === 0 ? 'absent' : (i + n * 2) % 9 === 0 ? 'retard' : 'present';
      return [plusJours(aujourdhui, -n), {
        presence, assiduite: presence === 'absent' ? null : (['tres_bien', 'bien', 'bien', 'faible'] as const)[(i + n) % 4],
        note: n % 3 === 1 && presence !== 'absent' ? 8 + ((i * 5 + n) % 11) : null, remarque: '', par: 'M. Nji',
      }];
    }));
  });
  const periode = { debut: plusJours(aujourdhui, -7), fin: plusJours(aujourdhui, 7) };
  return { periodes: { '2nde': periode, '1re': periode, Tle: periode }, eleves, suivis };
}

export class AdminDemo implements ServiceAdmin {
  private b: BaseDemo;

  constructor(o: OutilsDemo) {
    this.b = new BaseDemo(o, () => ({ cours: coursExemple(o.maintenant()), retenus: [], premier: null }));
  }

  donnees(): Promise<DonneesAdmin> {
    return this.b.faire((b) => ({ ...b, retenus: b.retenus.filter((id) => b.cours.eleves.some((e) => e.id === id)) }));
  }

  retenir(eleveId: string, oui: boolean) {
    return this.b.faire((b) => {
      const autres = b.retenus.filter((id) => id !== eleveId && b.cours.eleves.some((e) => e.id === id));
      if (oui && autres.length >= PLACES_FORMATION) throw new ErreurService('donnees', `${PLACES_FORMATION} élèves sont déjà retenus. Retirez-en un d'abord.`);
      b.retenus = oui ? [...autres, eleveId] : autres;
    });
  }

  enregistrerPremier(p: Premier) {
    return this.b.faire((b) => {
      if (!propre(p.nom)) throw new ErreurService('donnees', "Écrivez le nom et le prénom.");
      b.premier = p;
    });
  }
}
