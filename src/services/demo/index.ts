import { tirerCode, uuid } from '@/plateforme/hasard';
import { images } from '@/plateforme/images';
import { enLigne } from '@/plateforme/reseau';
import { ecrire, lire } from '@/plateforme/stockage';
import { ServiceDemo } from './service';

export const creerServiceDemo = () => new ServiceDemo({ lire, ecrire, images, uuid, tirerCode, enLigne, maintenant: () => Date.now() });
