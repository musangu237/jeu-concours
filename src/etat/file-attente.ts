import type { EleveVue, Enseignant, Identite, ImagesDossier } from '@/domaine/types';
import { cleEleve } from '@/domaine/texte';
import { ErreurService, type DataService } from '@/services/contrat';

/** Un dossier rempli, encore sur le téléphone. Il part tout seul dès que le réseau revient. */
export type DossierEnAttente = {
  id: string;
  identite: Identite;
  enseignant: Enseignant | null;
  creeLe: string;
  /** Refus définitif (plus de place, inscriptions fermées). Une coupure de réseau n'est pas une erreur. */
  erreur: string | null;
};

type Outils = {
  lire(cle: string): Promise<string | null>;
  ecrire(cle: string, valeur: string): Promise<void>;
  images: {
    copier(cle: string, uri: string): Promise<void>;
    adresse(cle: string): Promise<string | null>;
    effacer(cle: string): Promise<void>;
  };
  service: Pick<DataService, 'inscrire'>;
  enLigne(): Promise<boolean>;
  uuid(): string;
  maintenant(): number;
};

const CLE = 'file-attente';
const TYPES = ['photo', 'bulletin', 'vignette'] as const;
export const cleLocale = (id: string, type: keyof ImagesDossier) => `local-${id}-${type}`;

export class FileAttente {
  private liste: DossierEnAttente[] = [];
  private pret: Promise<void> | null = null;
  private envoi: Promise<void> | null = null;
  private ecouteurs = new Set<() => void>();
  private recus = new Set<(e: EleveVue) => void>();

  constructor(private o: Outils) {}

  charger(): Promise<void> {
    this.pret ??= this.o.lire(CLE).then((t) => {
      if (t) this.liste = JSON.parse(t);
      this.prevenir();
    });
    return this.pret;
  }

  /** Une copie neuve à chaque changement, pour que React voie la différence. */
  lire = () => this.liste;

  ecouter = (f: () => void) => {
    this.ecouteurs.add(f);
    return () => void this.ecouteurs.delete(f);
  };

  /** Appelé quand un dossier est bien arrivé. */
  surReception(f: (e: EleveVue) => void) {
    this.recus.add(f);
    return () => void this.recus.delete(f);
  }

  private prevenir() {
    this.ecouteurs.forEach((f) => f());
  }

  private async garder(liste: DossierEnAttente[]) {
    this.liste = liste;
    await this.o.ecrire(CLE, JSON.stringify(liste));
    this.prevenir();
  }

  contient = (e: { nom: string; prenom: string; etablissement: string; classe: string }) =>
    this.liste.some((d) => cleEleve(d.identite) === cleEleve(e));

  /** Le dossier est d'abord rangé sur le téléphone : une coupure ne fait rien perdre. */
  async ajouter(identite: Identite, enseignant: Enseignant | null, images: ImagesDossier): Promise<string> {
    await this.charger();
    const id = this.o.uuid();
    for (const type of TYPES) await this.o.images.copier(cleLocale(id, type), images[type]);
    await this.garder([...this.liste, { id, identite, enseignant, creeLe: new Date(this.o.maintenant()).toISOString(), erreur: null }]);
    return id;
  }

  async supprimer(id: string) {
    await this.garder(this.liste.filter((d) => d.id !== id));
    for (const type of TYPES) await this.o.images.effacer(cleLocale(id, type));
  }

  async reessayer(id: string) {
    await this.garder(this.liste.map((d) => (d.id === id ? { ...d, erreur: null } : d)));
    await this.envoyer();
  }

  /** Envoie tout, un dossier après l'autre. Deux appels en même temps ne font qu'un envoi. */
  async envoyer(): Promise<void> {
    if (this.envoi) {
      await this.envoi;
      if (!this.liste.some((d) => !d.erreur)) return;
    }
    this.envoi ??= this.toutEnvoyer().finally(() => { this.envoi = null; });
    return this.envoi;
  }

  private async toutEnvoyer() {
    await this.charger();
    for (const d of this.liste.filter((x) => !x.erreur)) {
      if (!(await this.o.enLigne())) return;
      const adresses = await Promise.all(TYPES.map((t) => this.o.images.adresse(cleLocale(d.id, t))));
      if (adresses.some((a) => !a)) {
        await this.marquer(d.id, 'Une photo a disparu du téléphone. Supprime ce dossier et recommence.');
        continue;
      }
      const [photo, bulletin, vignette] = adresses as string[];
      try {
        const eleve = await this.o.service.inscrire({ id: d.id, identite: d.identite, enseignant: d.enseignant, images: { photo, bulletin, vignette } });
        this.recus.forEach((f) => f(eleve));
        await this.garder(this.liste.filter((x) => x.id !== d.id));
        // Le bulletin et la grande photo quittent le téléphone. Seule la petite photo de la carte reste.
        await this.o.images.effacer(cleLocale(d.id, 'photo'));
        await this.o.images.effacer(cleLocale(d.id, 'bulletin'));
      } catch (e) {
        if (e instanceof ErreurService && e.code !== 'reseau') await this.marquer(d.id, e.message);
        else return; // coupure ou panne : on réessaiera
      }
    }
  }

  private marquer(id: string, erreur: string) {
    return this.garder(this.liste.map((d) => (d.id === id ? { ...d, erreur } : d)));
  }
}
