import type { ConfigContext, ExpoConfig } from 'expo/config';

/*
 * app.json décrit la vraie application. Ici, on change seulement le nom et l'identifiant de l'APK de test,
 * pour l'installer à côté de la vraie application. APP_VARIANTE est donnée par eas.json.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const complet = config as ExpoConfig;
  if (process.env.APP_VARIANTE !== 'test') return complet;
  return {
    ...complet,
    name: 'Concours TEST',
    scheme: 'jeuconcours-test',
    android: { ...complet.android, package: 'com.musangu237.jeuconcours.test' },
  };
};
