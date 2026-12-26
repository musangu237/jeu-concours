import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function donnerCsv(nom: string, contenu: string) {
  const f = new File(Paths.cache, nom);
  if (f.exists) f.delete();
  f.create();
  await f.write(contenu);
  await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', dialogTitle: nom });
}

export async function choisirFichier(): Promise<Uint8Array | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).bytes();
}
