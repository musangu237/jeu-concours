import * as DocumentPicker from 'expo-document-picker';

export async function donnerCsv(nom: string, contenu: string) {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([contenu], { type: 'text/csv;charset=utf-8' }));
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 60_000);
}

export async function choisirFichier(): Promise<Uint8Array | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '.csv,text/csv,text/plain' });
  return r.canceled || !r.assets[0].file ? null : new Uint8Array(await r.assets[0].file.arrayBuffer());
}
