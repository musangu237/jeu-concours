// Navigateur : les images vont dans IndexedDB, bien plus grand que le stockage ordinaire.
let base: Promise<IDBDatabase> | null = null;
const adresses = new Map<string, string>();

function ouvrir(): Promise<IDBDatabase> {
  base ??= new Promise((ok, non) => {
    const d = indexedDB.open('jeu-concours', 1);
    d.onupgradeneeded = () => d.result.createObjectStore('images');
    d.onsuccess = () => ok(d.result);
    d.onerror = () => non(d.error);
  });
  return base;
}

async function faire<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const t = (await ouvrir()).transaction('images', mode);
  const demande = action(t.objectStore('images'));
  return new Promise((ok, non) => {
    t.oncomplete = () => ok(demande.result);
    t.onerror = () => non(t.error);
    t.onabort = () => non(t.error);
  });
}

function oublier(cle: string) {
  const a = adresses.get(cle);
  if (a) URL.revokeObjectURL(a);
  adresses.delete(cle);
}

export const images = {
  async copier(cle: string, uri: string) {
    const blob = await (await fetch(uri)).blob();
    await faire('readwrite', (s) => s.put(blob, cle));
    oublier(cle);
  },
  async adresse(cle: string): Promise<string | null> {
    const connue = adresses.get(cle);
    if (connue) return connue;
    const blob = (await faire('readonly', (s) => s.get(cle))) as Blob | undefined;
    if (!blob) return null;
    const a = adresses.get(cle) ?? URL.createObjectURL(blob);
    adresses.set(cle, a);
    return a;
  },
  async effacer(cle: string) {
    await faire('readwrite', (s) => s.delete(cle));
    oublier(cle);
  },
};

export const poids = async (uri: string) => (await (await fetch(uri)).blob()).size;
