import { appliquer, cleChangement, coursVide, type Changement, type Cours } from '@/domaine/cours';
import type { ServiceEnseignant } from '@/services/contrat';

type Outils = {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  service: ServiceEnseignant;
  enLigne(): Promise<boolean>;
  uuid(): string;
};

export type EtatCours = {
  pret: boolean;
  /** La copie du téléphone, avec les changements pas encore envoyés. */
  cours: Cours;
  aEnvoyer: number;
  refus: string | null;
};

type SansId<T> = T extends unknown ? Omit<T, 'id'> : never;
export type NouveauChangement = SansId<Changement>;

const ATTENTE = 'cours:attente';
const COPIE = 'cours:copie';

/** Les dates d'une classe partent avant ses élèves, et les élèves avant leurs présences. */
const rang = (x: Changement) => (x.type === 'periode' ? (x.periode ? 0 : 4) : { eleve: 1, suivi: 2, retirer: 3 }[x.type]);

/** Les cours marchent sans réseau : tout est noté sur le téléphone, puis envoyé dès que possible. */
export class FileCours {
  private copie: Cours = coursVide();
  private attente: Changement[] = [];
  private etat: EtatCours = { pret: false, cours: this.copie, aEnvoyer: 0, refus: null };
  private pret: Promise<void> | null = null;
  private envoi: Promise<void> | null = null;
  private envois = 0;
  private minuterie: ReturnType<typeof setTimeout> | null = null;
  private ecouteurs = new Set<() => void>();

  constructor(private o: Outils) {}

  lire = () => this.etat;

  ecouter = (f: () => void) => {
    this.ecouteurs.add(f);
    return () => void this.ecouteurs.delete(f);
  };

  private montrer(plus: Partial<EtatCours> = {}) {
    this.etat = { ...this.etat, ...plus, cours: this.attente.reduce(appliquer, this.copie), aEnvoyer: this.attente.length };
    this.ecouteurs.forEach((f) => f());
  }

  charger(): Promise<void> {
    this.pret ??= (async () => {
      const lire = async <T>(cle: string, defaut: T): Promise<T> => {
        try {
          return (JSON.parse((await this.o.lire(cle)) ?? 'null') as T | null) ?? defaut;
        } catch {
          return defaut;
        }
      };
      this.copie = await lire(COPIE, this.copie);
      this.attente = await lire(ATTENTE, this.attente);
      this.montrer({ pret: true });
    })();
    return this.pret;
  }

  /** Visible tout de suite, rangé sur le téléphone, envoyé un peu après la dernière touche. */
  async noter(nouveaux: NouveauChangement[]) {
    await this.charger();
    const xs = nouveaux.map((x) => ({ ...x, id: this.o.uuid() }) as Changement);
    const cles = new Set(xs.map(cleChangement));
    this.attente = [...this.attente.filter((x) => !cles.has(cleChangement(x))), ...xs].sort((a, b) => rang(a) - rang(b));
    this.montrer();
    await this.garderAttente();
    if (this.minuterie) clearTimeout(this.minuterie);
    this.minuterie = setTimeout(() => void this.envoyer(), 800);
  }

  private garderAttente = () => this.o.ecrire(ATTENTE, JSON.stringify(this.attente));

  oublierRefus = () => this.montrer({ refus: null });

  envoyer(): Promise<void> {
    this.envoi ??= this.toutEnvoyer().finally(() => { this.envoi = null; });
    return this.envoi;
  }

  private async toutEnvoyer() {
    await this.charger();
    while (this.attente.length && (await this.o.enLigne())) {
      const lot = this.attente.slice(0, 200);
      try {
        const { refus } = await this.o.service.enregistrer(lot);
        const refuses = new Set(refus.map((r) => r.id));
        this.copie = lot.filter((x) => !refuses.has(x.id)).reduce(appliquer, this.copie);
        this.envois++;
        // Un changement refait pendant l'envoi a un autre identifiant : il reste dans la file.
        const partis = new Set(lot.map((x) => x.id));
        this.attente = this.attente.filter((x) => !partis.has(x.id));
        this.montrer(refus.length ? { refus: refus[0].message } : {});
        await this.garderAttente();
        await this.garderCopie();
      } catch {
        return; // coupure ou panne : on réessaiera
      }
    }
  }

  private garderCopie = () => this.o.ecrire(COPIE, JSON.stringify(this.copie)).catch(() => undefined);

  /** Envoie, puis reprend ce que les collègues ont noté. */
  async synchroniser() {
    await this.envoyer();
    if (!(await this.o.enLigne())) return;
    const avant = this.envois;
    try {
      const cours = await this.o.service.cours();
      if (avant !== this.envois) return; // cette réponse est plus vieille que notre dernier envoi
      this.copie = cours;
      this.montrer();
      await this.garderCopie();
    } catch {
      // Sans réseau, on garde la dernière copie.
    }
  }
}
