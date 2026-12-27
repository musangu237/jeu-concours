import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Concours, EleveVue } from '@/domaine/types';
import { uuid } from '@/plateforme/hasard';
import { images } from '@/plateforme/images';
import { ecouterReseau, enLigne as testerReseau } from '@/plateforme/reseau';
import { ecrire, ecrireObjet, lire, lireObjet } from '@/plateforme/stockage';
import { service } from '@/services';
import { FileCours } from './file-cours';
import { FileAttente, type DossierEnAttente } from './file-attente';

export const file = new FileAttente({ lire, ecrire, images, service, uuid, enLigne: testerReseau, maintenant: () => Date.now() });

export const fileCours = new FileCours({ lire, ecrire, service, uuid, enLigne: testerReseau });

export const useCours = () => useSyncExternalStore(fileCours.ecouter, fileCours.lire, fileCours.lire);

type Donnees = {
  pret: boolean;
  concours: Concours | null;
  /** Écart entre l'heure du téléphone et l'heure du serveur. */
  decalage: number;
  eleves: EleveVue[];
  attente: DossierEnAttente[];
  enLigne: boolean;
  actualiser(): Promise<void>;
};

const Contexte = createContext<Donnees | null>(null);

export function useDonnees(): Donnees {
  const d = use(Contexte);
  if (!d) throw new Error('useDonnees sans FournisseurDonnees');
  return d;
}

type Memoire = { concours: Concours | null; decalage: number; eleves: EleveVue[] };
const CLE = 'memoire';

export function FournisseurDonnees({ children }: { children: ReactNode }) {
  const [m, setM] = useState<Memoire>({ concours: null, decalage: 0, eleves: [] });
  const [pret, setPret] = useState(false);
  const [enLigne, setEnLigne] = useState(true);
  const attente = useSyncExternalStore(file.ecouter, file.lire, file.lire);
  const numero = useRef(0);

  const actualiser = useCallback(async () => {
    const n = ++numero.current;
    try {
      const [concours, eleves] = await Promise.all([service.concours(), service.mesEleves()]);
      if (n !== numero.current) return; // une demande plus récente est partie
      const nouveau = { concours, eleves, decalage: Date.parse(concours.heureServeur) - Date.now() };
      setM(nouveau);
      // Dans un navigateur, l'adresse « blob: » d'une image meurt avec la page : on ne la garde pas.
      const durables = eleves.map((e) => (e.vignette?.startsWith('blob:') ? { ...e, vignette: null } : e));
      ecrireObjet(CLE, { ...nouveau, eleves: durables }).catch(() => undefined);
    } catch {
      // Sans réseau, on garde les dernières données connues.
    }
  }, []);

  useEffect(() => {
    const synchroniser = () => {
      void file.envoyer().then(actualiser, actualiser);
      void fileCours.synchroniser();
    };
    const finReception = file.surReception((e) => {
      numero.current++; // une ancienne réponse ne doit pas effacer ce nouvel élève
      setM((x) => ({ ...x, eleves: [...x.eleves.filter((y) => y.id !== e.id), e] }));
    });
    const finReseau = ecouterReseau((ok) => {
      setEnLigne(ok);
      if (ok) synchroniser();
    });
    const etatApp = AppState.addEventListener('change', (e) => e === 'active' && synchroniser());
    // Filet de sécurité si le téléphone n'annonce pas le retour du réseau.
    const minuterie = setInterval(() => (file.lire().some((d) => !d.erreur) || fileCours.lire().aEnvoyer) && synchroniser(), 30_000);
    (async () => {
      setEnLigne(await testerReseau());
      const memoire = await lireObjet<Memoire>(CLE);
      if (memoire) setM(memoire);
      await Promise.all([file.charger(), fileCours.charger()]).catch(() => undefined);
      if (service.mode === 'demo') await actualiser();
      setPret(true);
      synchroniser();
    })();
    return () => {
      finReception();
      finReseau();
      etatApp.remove();
      clearInterval(minuterie);
    };
  }, [actualiser]);

  const valeur = useMemo(() => ({ ...m, pret, enLigne, attente, actualiser }), [m, pret, enLigne, attente, actualiser]);
  return <Contexte value={valeur}>{children}</Contexte>;
}
