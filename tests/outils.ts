import { ServiceDemo, type OutilsDemo } from '@/services/demo/service';
import type { Identite, NouveauDossier } from '@/domaine/types';

export const IMAGES = { photo: 'mem:photo', bulletin: 'mem:bulletin', vignette: 'mem:vignette' };

export const identite = (n: number, plus: Partial<Identite> = {}): Identite => ({
  nom: `Essai${n}`, prenom: 'Élève', etablissement: 'École Essai', classe: 'CM2',
  whatsapp: '+237600000001', telephone: '+237600000001', tuteur: '+237600000001', ...plus,
});

export const dossier = (n: number, plus: Partial<Identite> = {}): NouveauDossier => ({
  id: `id-${n}`, identite: identite(n, plus), enseignant: null, images: IMAGES,
});

export function monde() {
  const donnees = new Map<string, string>();
  const images = new Map<string, string>();
  const etat = { enLigne: true, heure: Date.parse('2026-12-26T10:00:00Z'), n: 0 };
  const outils: OutilsDemo = {
    lire: async (c) => donnees.get(c) ?? null,
    ecrire: async (c, v) => void donnees.set(c, v),
    images: {
      copier: async (c, u) => void images.set(c, u),
      adresse: async (c) => images.get(c) ?? null,
      effacer: async (c) => void images.delete(c),
    },
    uuid: () => `uuid-${++etat.n}`,
    tirerCode: () => String(Math.floor(Math.random() * 1e8)).padStart(8, '0'),
    maintenant: () => etat.heure,
    enLigne: async () => etat.enLigne,
  };
  const service = new ServiceDemo(outils);
  const admin = () => service.connecter('demo@exemple.cm', 'demo2026');
  return { donnees, images, etat, outils, service, admin };
}
