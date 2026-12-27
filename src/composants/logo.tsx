import { Image } from 'react-native';

const IMAGE = process.env.EXPO_PUBLIC_APPLI === 'admin' ? require('@/assets/images/icon-admin.png') : require('@/assets/images/icon.png');

export const Logo = ({ taille = 84 }: { taille?: number }) => (
  <Image source={IMAGE} style={{ width: taille, height: taille, borderRadius: taille * 0.24 }} accessibilityIgnoresInvertColors />
);
