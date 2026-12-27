import { appliquer, coursVide, verifier, type Changement } from '@/domaine/cours';
import { jourDe } from '@/domaine/dates';
import { ErreurService, type ServiceEnseignant } from '../contrat';
import { BaseDemo, type OutilsDemo } from './base';

export class EnseignantDemo implements ServiceEnseignant {
  private b: BaseDemo;

  constructor(private o: OutilsDemo) {
    this.b = new BaseDemo(o, () => ({ cours: coursVide(), retenus: [], premier: null }));
  }

  private async exigerReseau() {
    if (!(await this.o.enLigne())) throw new ErreurService('reseau', 'Pas de réseau.');
  }

  async cours() {
    await this.exigerReseau();
    return this.b.faire((b) => b.cours, false);
  }

  async enregistrer(changements: Changement[]) {
    await this.exigerReseau();
    return this.b.faire((b) => {
      const refus: { id: string; message: string }[] = [];
      for (const x of changements) {
        const message = verifier(b.cours, x, jourDe(this.o.maintenant()));
        if (message) refus.push({ id: x.id, message });
        else b.cours = appliquer(b.cours, x);
      }
      return { refus };
    });
  }
}
