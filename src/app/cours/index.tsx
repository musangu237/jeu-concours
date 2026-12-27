import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Attente, Avis, Bouton, Champ, Ecran, Erreur, Puces, Texte } from '@/composants/base';
import { Icone } from '@/composants/icone';
import { Presentation } from '@/composants/presentation';
import { couleurs } from '@/composants/theme';
import { elevesDe, joursDeClasse, phraseResume, resumer } from '@/domaine/cours';
import { CLASSES } from '@/domaine/classes';
import { pluriel } from '@/domaine/texte';
import type { Enseignant } from '@/domaine/types';
import { messageDe, useCharge } from '@/etat/crochets';
import { fileCours, useCours, useDonnees } from '@/etat/donnees';
import { lireEnseignant } from '@/etat/enseignant';
import { service } from '@/services';

const TITRE = 'Cours de remise à niveau';
const charger = async () => ({ enseignant: (await lireEnseignant())?.enseignant ?? null });

export default function EspaceCours() {
  const { donnees, recharger } = useCharge(charger);
  const { pret, acces } = useCours();
  if (!donnees || !pret) return <Ecran titre={TITRE}><Attente /></Ecran>;
  if (!donnees.enseignant) return <Presentation depart={null} fini={recharger} />;
  return acces ? <Classe enseignant={donnees.enseignant} /> : <Code />;
}

function Code() {
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const entrer = async () => {
    setOccupe(true);
    setErreur(null);
    try {
      await fileCours.rejoindre(code);
    } catch (e) {
      setErreur(messageDe(e));
    } finally {
      setOccupe(false);
    }
  };
  return (
    <Ecran titre={TITRE}>
      <Texte>{"Une seule fois : entre le code des enseignants, donné par l'organisateur."}</Texte>
      <Champ titre="Code à 6 chiffres" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" style={{ fontSize: 28, letterSpacing: 4 }} />
      <Erreur texte={erreur} />
      <Bouton titre="Entrer" icone="ok" occupe={occupe} bloque={code.length < 6} onPress={entrer} />
      {service.demonstration ? <Avis>Démonstration : le code est {service.demonstration.codeCours}.</Avis> : null}
    </Ecran>
  );
}

function Classe({ enseignant }: { enseignant: Enseignant }) {
  const { concours } = useDonnees();
  const { cours, classe: derniere, aEnvoyer, refus } = useCours();
  useFocusEffect(useCallback(() => void fileCours.synchroniser(), []));
  const classes = concours?.classes ?? CLASSES;
  const classe = classes.some((c) => c.nom === derniere) ? derniere : null;
  const eleves = classe ? elevesDe(cours, classe) : [];
  const jours = classe ? joursDeClasse(cours, classe).length : 0;
  const ajouter = () => router.push('/cours/ajouter');
  return (
    <Ecran titre={TITRE} pied={eleves.length ? <Bouton titre="Faire l'appel" icone="calendrier" onPress={() => router.push('/cours/appel')} /> : null}>
      {service.mode === 'demo' ? <Avis>Version test : tout reste sur ce téléphone et rien n&apos;est partagé. Écris des élèves inventés, pas encore les vrais.</Avis> : null}
      {aEnvoyer ? <Avis>{`${pluriel(aEnvoyer, 'changement')} à envoyer. Ils partiront tout seuls.`}</Avis> : null}
      {refus ? <Pressable accessibilityRole="button" onPress={fileCours.oublierRefus}><Avis genre="erreur">{`Un changement n'est pas passé : ${refus} Touche pour fermer.`}</Avis></Pressable> : null}
      <Texte couleur={couleurs.doux}>{enseignant.nom}</Texte>
      <View style={{ gap: 8 }}>
        <Texte poids="demi">Classe</Texte>
        <Puces choix={classes.map((c) => ({ cle: c.nom, nom: c.nom }))} valeur={classe} surChoix={fileCours.choisirClasse} />
      </View>
      {!classe ? <Texte couleur={couleurs.doux}>Choisis une classe.</Texte> : (
        <>
          <Texte taille={20} poids="gras">{eleves.length ? `${pluriel(eleves.length, 'élève')} en ${classe}` : `Aucun élève en ${classe}`}</Texte>
          <Bouton titre="Ajouter des élèves" icone="plus" genre={eleves.length ? 'clair' : 'plein'} onPress={ajouter} />
          {eleves.map((e) => (
            <Pressable
              key={e.id} accessibilityRole="button" accessibilityLabel={e.nom} onPress={() => router.push({ pathname: '/cours/eleve/[id]', params: { id: e.id } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: couleurs.ligne, borderRadius: 18, padding: 14 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Texte taille={18} poids="demi">{e.nom}</Texte>
                <Texte taille={15} couleur={couleurs.doux}>{phraseResume(resumer(cours.suivis[e.id], jours))}</Texte>
              </View>
              <Icone nom="suite" couleur={couleurs.doux} />
            </Pressable>
          ))}
        </>
      )}
    </Ecran>
  );
}
