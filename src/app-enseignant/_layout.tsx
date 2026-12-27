import { Racine } from '@/composants/racine';
import { useSynchronisation } from '@/etat/enseignant';

export default function Disposition() {
  useSynchronisation();
  return <Racine />;
}
