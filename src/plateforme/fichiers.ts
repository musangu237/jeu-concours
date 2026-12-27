import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function donnerCsv(nom: string, contenu: string) {
  const f = new File(Paths.cache, nom);
  if (f.exists) f.delete();
  f.create();
  await f.write(contenu);
  await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', dialogTitle: nom });
}
