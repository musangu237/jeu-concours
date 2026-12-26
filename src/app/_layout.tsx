import { Lexend_400Regular } from '@expo-google-fonts/lexend/400Regular';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FournisseurDialogue } from '@/composants/dialogue';
import { couleurs } from '@/composants/theme';
import { FournisseurDonnees } from '@/etat/donnees';

void SplashScreen.preventAutoHideAsync();

export default function Racine() {
  const [charge, erreur] = useFonts({ Lexend_400Regular, Lexend_600SemiBold, Lexend_700Bold });
  const pret = charge || !!erreur;
  useEffect(() => {
    if (pret) SplashScreen.hide();
  }, [pret]);
  if (!pret) return null;
  return (
    <SafeAreaProvider>
      <FournisseurDialogue>
        <FournisseurDonnees>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.fond } }} />
        </FournisseurDonnees>
      </FournisseurDialogue>
    </SafeAreaProvider>
  );
}
