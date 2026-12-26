import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Bouton, Texte, Titre } from './base';
import { couleurs } from './theme';

type Demande = { titre: string; texte?: string; oui?: string; non?: string | null; danger?: boolean };
type Ouverte = Demande & { repondre: (r: boolean) => void };

const Contexte = createContext<(d: Demande) => Promise<boolean>>(async () => false);

/** Pose une question. `non: null` : un simple message avec un seul bouton. */
export const useDialogue = () => use(Contexte);

export function FournisseurDialogue({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Ouverte | null>(null);
  const demander = useCallback((demande: Demande) => new Promise<boolean>((ok) => setD({ ...demande, repondre: ok })), []);
  const finir = (r: boolean) => {
    d?.repondre(r);
    setD(null);
  };
  return (
    <Contexte value={demander}>
      {children}
      <Modal visible={!!d} transparent animationType="fade" onRequestClose={() => finir(false)}>
        <View style={styles.voile}>
          {d ? (
            <View style={styles.boite} accessibilityViewIsModal>
              <Titre taille={22}>{d.titre}</Titre>
              {d.texte ? <Texte>{d.texte}</Texte> : null}
              <Bouton titre={d.oui ?? "D'accord"} genre={d.danger ? 'danger' : 'plein'} onPress={() => finir(true)} />
              {d.non === null ? null : <Bouton titre={d.non ?? 'Annuler'} genre="clair" onPress={() => finir(false)} />}
            </View>
          ) : null}
        </View>
      </Modal>
    </Contexte>
  );
}

const styles = StyleSheet.create({
  voile: { flex: 1, backgroundColor: 'rgba(20,34,74,0.55)', justifyContent: 'center', padding: 20 },
  boite: { backgroundColor: couleurs.fond, borderRadius: 24, padding: 22, gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center' },
});
