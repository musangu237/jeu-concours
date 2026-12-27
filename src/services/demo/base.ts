import type { Cours, Premier } from '@/domaine/cours';

export type OutilsDemo = {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  maintenant(): number;
  enLigne(): Promise<boolean>;
};

export type Base = { cours: Cours; retenus: string[]; premier: Premier | null };

const CLE = 'essai:base';

/** Version de test : tout reste sur ce téléphone. Une opération à la fois. */
export class BaseDemo {
  private base: Base | null = null;
  private file: Promise<unknown> = Promise.resolve();

  constructor(readonly o: OutilsDemo, private depart: () => Base) {}

  faire<T>(action: (b: Base) => T | Promise<T>, ecrit = true): Promise<T> {
    const suite = this.file.then(async () => {
      if (!this.base) {
        const texte = await this.o.lire(CLE);
        this.base = texte ? (JSON.parse(texte) as Base) : this.depart();
      }
      const r = await action(this.base);
      if (ecrit) await this.o.ecrire(CLE, JSON.stringify(this.base));
      return r;
    });
    this.file = suite.catch(() => undefined);
    return suite;
  }
}
