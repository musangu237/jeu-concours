import { appliquer, cleChangement, coursVide, type ChangementCours, type Cours } from '@/domaine/cours';
import { ErreurService, type DataService } from '@/services/contrat';

type Outils = {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  service: Pick<DataService, 'cours' | 'enregistrerCours' | 'rejoindreCours'>;
  enLigne(): Promise<boolean>;
  uuid(): string;
};

export type EtatCours = {
  pret: boolean;
  /** Ce téléphone a le code des enseignants. */
  acces: boolean;
  /** La dernière classe ouverte. */
  classe: string | null;
  /** La copie du téléphone, avec les changements pas encore envoyés. */
  cours: Cours;
  aEnvoyer: number;
  refus: string | null;
};

type SansId<T> = T extends unknown ? Omit<T, 'id'> : never;
export type NouveauChangement = SansId<ChangementCours>;

const ATTENTE = 'cours:attente';
const COPIE = 'cours:copie';
const PROFIL = 'cours:profil';

/** Les cours marchent sans réseau : tout est noté sur le téléphone, puis envoyé dès que possible. */
export class FileCours {
  private copie: Cours = coursVide();
  private attente: ChangementCours[] = [];
  private profil = { acces: false, classe: null as string | null };
  private etat: EtatCours = { pret: false, acces: false, classe: null, cours: this.copie, aEnvoyer: 0, refus: null };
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
    this.etat = { ...this.etat, ...plus, ...this.profil, cours: this.attente.reduce(appliquer, this.copie), aEnvoyer: this.attente.length };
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
      this.profil = await lire(PROFIL, this.profil);
      this.montrer({ pret: true });
    })();
    return this.pret;
  }

  private async garderProfil(x: Partial<typeof this.profil>) {
    this.profil = { ...this.profil, ...x };
    this.montrer();
    await this.o.ecrire(PROFIL, JSON.stringify(this.profil));
  }

  choisirClasse = (classe: string) => this.garderProfil({ classe });

  async rejoindre(code: string) {
    await this.o.service.rejoindreCours(code);
    await this.garderProfil({ acces: true });
    await this.synchroniser();
  }

  /** Visible tout de suite, rangé sur le téléphone, envoyé un peu après la dernière touche. */
  async noter(nouveaux: NouveauChangement[]) {
    await this.charger();
    const xs = nouveaux.map((x) => ({ ...x, id: this.o.uuid() }) as ChangementCours);
    const cles = new Set(xs.map(cleChangement));
    this.attente = [...this.attente.filter((x) => !cles.has(cleChangement(x))), ...xs];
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
    while (this.attente.length && this.profil.acces && (await this.o.enLigne())) {
      const lot = this.attente.slice(0, 200);
      try {
        const { refus } = await this.o.service.enregistrerCours(lot);
        const refuses = new Set(refus.map((r) => r.id));
        this.copie = lot.filter((x) => !refuses.has(x.id)).reduce(appliquer, this.copie);
        this.envois++;
        // Un changement refait pendant l'envoi a un autre identifiant : il reste dans la file.
        const partis = new Set(lot.map((x) => x.id));
        this.attente = this.attente.filter((x) => !partis.has(x.id));
        this.montrer(refus.length ? { refus: refus[0].message } : {});
        await this.garderAttente();
        await this.garderCopie();
      } catch (e) {
        await this.perdreAcces(e);
        return; // coupure ou panne : on réessaiera
      }
    }
  }

  private garderCopie = () => this.o.ecrire(COPIE, JSON.stringify(this.copie)).catch(() => undefined);

  private async perdreAcces(e: unknown) {
    if (e instanceof ErreurService && e.code === 'acces') await this.garderProfil({ acces: false });
  }

  /** Envoie, puis reprend ce que les collègues ont noté. */
  async synchroniser() {
    await this.envoyer();
    if (!this.profil.acces || !(await this.o.enLigne())) return;
    const avant = this.envois;
    try {
      const cours = await this.o.service.cours();
      if (avant !== this.envois) return; // cette réponse est plus vieille que notre dernier envoi
      this.copie = cours;
      this.montrer();
      await this.garderCopie();
    } catch (e) {
      await this.perdreAcces(e);
    }
  }
}
