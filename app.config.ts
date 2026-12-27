import type { ConfigContext, ExpoConfig } from 'expo/config';

/*
 * Deux applications dans un seul projet, choisies par EXPO_PUBLIC_APPLI (voir eas.json) :
 *  - enseignant : décrite dans app.json, écrans dans src/app-enseignant ;
 *  - admin : écrans dans src/app-admin. L'APK des enseignants ne contient aucun écran de l'administrateur.
 * Les versions de test ont leur propre identifiant.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  const admin = process.env.EXPO_PUBLIC_APPLI === 'admin';
  const paquet = `com.musangu237.cours.${admin ? 'admin' : 'enseignant'}`;
  return {
    ...base,
    ...(admin ? { name: 'Cours Admin', scheme: 'remiseaniveauadmin', icon: './assets/images/icon-admin.png' } : {}),
    android: {
      ...base.android,
      package: process.env.APP_VARIANTE === 'test' ? `${paquet}.test` : paquet,
      ...(admin ? { adaptiveIcon: { ...base.android?.adaptiveIcon, backgroundColor: '#FFC93C', foregroundImage: './assets/images/android-icon-admin.png' } } : {}),
    },
    plugins: [['expo-router', { root: admin ? './src/app-admin' : './src/app-enseignant', asyncRoutes: false }], ...(base.plugins ?? [])],
  };
};
