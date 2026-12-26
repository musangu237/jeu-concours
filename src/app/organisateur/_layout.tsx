import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Attente, Avis, Bouton, Champ, Ecran, Erreur, Texte } from '@/composants/base';
import { couleurs } from '@/composants/theme';
import { messageDe } from '@/etat/crochets';
import { ContexteSession } from '@/etat/organisateur';
import { service } from '@/services';

export default function EspaceOrganisateur() {
  const [connecte, setConnecte] = useState<boolean | null>(null);
  useEffect(() => {
    service.estConnecte().then(setConnecte, () => setConnecte(false));
  }, []);
  const session = useMemo(() => ({ sortir: () => setConnecte(false) }), []);
  if (connecte === null) return <Ecran titre="Organisateur"><Attente /></Ecran>;
  if (!connecte) return <Connexion entrer={() => setConnecte(true)} />;
  return (
    <ContexteSession value={session}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.fond } }} />
    </ContexteSession>
  );
}

function Connexion({ entrer }: { entrer: () => void }) {
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const connecter = async () => {
    setOccupe(true);
    setErreur(null);
    try {
      await service.connecter(email, motDePasse);
      entrer();
    } catch (e) {
      setErreur(messageDe(e));
      setOccupe(false);
    }
  };
  return (
    <Ecran titre="Organisateur">
      <Texte>{"Cette page est réservée à l'organisateur du concours."}</Texte>
      <Champ titre="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Champ titre="Mot de passe" value={motDePasse} onChangeText={setMotDePasse} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={connecter} />
      <Erreur texte={erreur} />
      <Bouton titre="Se connecter" occupe={occupe} bloque={!email || !motDePasse} onPress={connecter} />
      {service.demonstration ? <Avis>{`Démonstration\nE-mail : ${service.demonstration.email}\nMot de passe : ${service.demonstration.motDePasse}`}</Avis> : null}
    </Ecran>
  );
}
