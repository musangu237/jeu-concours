import { Directory, File, Paths } from 'expo-file-system';

// Android : chaque image est un fichier « clé.heure.jpg ». L'heure change le nom, sinon l'ancienne image reste affichée.
const dossier = new Directory(Paths.document, 'images');
let index: Map<string, File> | null = null;

function ouvrir(): Map<string, File> {
  if (index) return index;
  if (!dossier.exists) dossier.create({ intermediates: true });
  index = new Map();
  for (const f of dossier.list()) if (f instanceof File) index.set(f.name.split('.')[0], f);
  return index;
}

export const images = {
  async copier(cle: string, uri: string) {
    const i = ouvrir();
    const fichier = new File(dossier, `${cle}.${Date.now()}.jpg`);
    await new File(uri).copy(fichier);
    const ancien = i.get(cle);
    i.set(cle, fichier);
    if (ancien?.exists) ancien.delete();
  },
  async adresse(cle: string): Promise<string | null> {
    const f = ouvrir().get(cle);
    return f?.exists ? f.uri : null;
  },
  async effacer(cle: string) {
    const i = ouvrir();
    const f = i.get(cle);
    i.delete(cle);
    if (f?.exists) f.delete();
  },
};

export const poids = async (uri: string) => new File(uri).size;
