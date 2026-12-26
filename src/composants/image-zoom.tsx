import { useState } from 'react';
import { Animated, Modal, PanResponder, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bouton } from './base';

const MAX = 6;

/** Zoom avec deux doigts, déplacement avec un doigt. Sans bibliothèque en plus, pour un APK léger. */
class Zoom {
  echelle = new Animated.Value(1);
  x = new Animated.Value(0);
  y = new Animated.Value(0);
  private v = { e: 1, x: 0, y: 0 };
  private depart = { e: 1, x: 0, y: 0, ecart: 0 };

  poser(e: number, x = this.v.x, y = this.v.y) {
    this.v = { e: Math.min(MAX, Math.max(1, e)), x, y };
    if (this.v.e === 1) this.v = { e: 1, x: 0, y: 0 };
    this.echelle.setValue(this.v.e);
    this.x.setValue(this.v.x);
    this.y.setValue(this.v.y);
  }

  changer = (facteur: number) => this.poser(this.v.e * facteur, this.v.x * facteur, this.v.y * facteur);

  private ecart(ev: GestureResponderEvent) {
    const [a, b] = ev.nativeEvent.touches;
    return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
  }

  gestes = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (ev) => { this.depart = { ...this.v, ecart: this.ecart(ev) }; },
    onPanResponderMove: (ev, g) => {
      const ecart = this.ecart(ev);
      if (ecart) {
        if (!this.depart.ecart) this.depart = { ...this.v, ecart };
        this.poser((this.depart.e * ecart) / this.depart.ecart);
      } else if (!this.depart.ecart) this.poser(this.v.e, this.depart.x + g.dx, this.depart.y + g.dy);
    },
  });
}

export function ImagePleinEcran({ uri, titre, fermer }: { uri: string | null; titre: string; fermer: () => void }) {
  return (
    <Modal visible={!!uri} animationType="fade" onRequestClose={fermer} statusBarTranslucent>
      {uri ? <Contenu uri={uri} titre={titre} fermer={fermer} /> : null}
    </Modal>
  );
}

function Contenu({ uri, titre, fermer }: { uri: string; titre: string; fermer: () => void }) {
  const [zoom] = useState(() => new Zoom());
  const bords = useSafeAreaInsets();
  return (
    <View style={styles.fond}>
      <View style={{ flex: 1, overflow: 'hidden' }} {...zoom.gestes.panHandlers}>
        <Animated.Image
          source={{ uri }}
          resizeMode="contain"
          accessibilityLabel={titre}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }, { transform: [{ translateX: zoom.x }, { translateY: zoom.y }, { scale: zoom.echelle }] }]}
        />
      </View>
      <View style={[styles.bas, { paddingBottom: 12 + bords.bottom }]}>
        <Bouton titre="Plus petit" icone="moins" petit onPress={() => zoom.changer(1 / 1.6)} />
        <Bouton titre="Plus grand" icone="plus" petit onPress={() => zoom.changer(1.6)} />
        <Bouton titre="Fermer" icone="fermer" genre="clair" petit onPress={fermer} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#0D1733' },
  bas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 12 },
});
