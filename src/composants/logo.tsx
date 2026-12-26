import { Image } from 'react-native';

export const Logo = ({ taille = 84 }: { taille?: number }) => (
  <Image source={require('@/assets/images/icon.png')} style={{ width: taille, height: taille, borderRadius: taille * 0.24 }} accessibilityIgnoresInvertColors />
);
