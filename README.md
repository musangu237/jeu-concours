# Jeu Concours

Application Android (et navigateur) pour inscrire jusqu'à 1 000 élèves à un concours, puis leur faire passer un quiz.

## Voir l'application sur le PC

Il faut Node 22 ou plus récent. Dans l'invite de commande, dans ce dossier :

```
npm install
npm run demo
```

La page s'ouvre dans le navigateur. Pour la voir comme sur un téléphone : `F12`, puis `Ctrl + Maj + M`.

Tout est inventé et reste dans ce navigateur. Organisateur : `demo@exemple.cm`, mot de passe `demo2026`. Code d'élève à essayer : `4829 1373`. Code des enseignants pour les cours : `246810`.

Pour tout remettre à zéro : `F12`, onglet Application, Stockage, « Effacer les données du site ».

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run demo` | Ouvre la démonstration dans le navigateur |
| `npm run controle` | Vérifie les types, le style du code et les règles (tests) |
| `npm run apk-test` | Vérifie tout, puis lance la fabrication de l'APK de test. S'arrête si un contrôle échoue |
| `npm run scenes` | Joue les scènes du cahier des charges et des cours et fait des captures (demande Playwright) |

## Organisation

- `src/domaine` : les règles, sans écran (numéros, dates, CSV, classement).
- `src/services` : le contrat `DataService`, la version `demo`, et la version `supabase` (phase 3). `EXPO_PUBLIC_DATA_MODE` choisit.
- `src/plateforme` : ce qui change entre Android et le navigateur (images, fichiers, réseau).
- `src/etat` : la file des dossiers à envoyer et les données partagées.
- `src/app` : les écrans.

## Choix faits

**Inscription**
- Un dossier est d'abord rangé sur le téléphone, puis envoyé. Une coupure ne fait rien perdre. Le même dossier envoyé deux fois ne compte qu'une fois.
- Un doublon écrit sans réseau part quand même. Il est signalé « Peut-être en double » à l'organisateur.
- Si Android ferme l'application pendant la photo (téléphone avec peu de mémoire), la page est retrouvée avec ses champs.
- Le premier élève d'un enseignant reprend l'établissement de l'enseignant.
- Un dossier refusé rend sa place.
- « Envoyer sur WhatsApp » envoie un texte avec le code. WhatsApp ne permet pas de joindre l'image avec un texte déjà écrit : l'image se garde avec « Enregistrer la carte ».

**Correction**
- L'organisateur choisit un ou plusieurs éléments : photo, bulletin, nom, établissement et classe, numéros. Les anciens numéros ne sont jamais affichés.
- Une correction demande du réseau.

**Cours de remise à niveau**
- Les enseignants entrent une seule fois un code à 6 chiffres, donné par l'organisateur. Un nouveau code ferme l'accès de l'ancien.
- Un élève des cours, c'est un nom et une classe. Pas de photo ni de bulletin : cette liste est séparée des dossiers du concours. Fille ou garçon et numéro du tuteur sont facultatifs.
- On ajoute une classe en écrivant un nom par ligne, ou en collant une liste.
- Deux façons de noter : l'appel de toute la classe pour un jour, ou plusieurs jours d'un coup pour un élève. Les jours passés sont ouverts, les jours à venir sont bloqués.
- Pour chaque jour : présent, retard ou absent. Assiduité, note sur 20 et remarque sont facultatives.
- Un jour où l'enseignant a oublié un élève est compté « non noté », pas « absent ».
- Tout marche sans réseau et part tout seul ensuite. Si deux enseignants notent le même élève pour le même jour, le dernier envoi compte.
- L'application ne classe pas encore les élèves : la règle de sélection sera choisie à la fin des cours, avec les deux fichiers Excel.
- La somme à gagner s'écrit dans les réglages. Vide : « elle sera bientôt annoncée ».

**Quiz**
- Il faut au moins 20 questions par niveau. Sinon le quiz ne démarre pas, et le tableau de bord prévient.
- L'élève peut passer une question. Il ne revient pas en arrière.
- Un quiz abandonné compte avec les réponses reçues, et 10 minutes.
- Même score et même temps : même rang.

**Technique**
- Heures au fuseau du Cameroun, calculées avec l'heure du serveur, pas celle du téléphone.
- Niveaux : CM1 et CM2 (primaire), 6e à 3e (collège), 2nde à Tle (lycée). Les classes se changent dans les réglages.
- Les fichiers Excel gardent les zéros du début et le « + » des numéros. Un nom qui commence par `=` ne devient pas une formule.
- Pour un APK léger, il n'y a ni bibliothèque d'animation, ni bibliothèque de gestes : le zoom est écrit dans le projet.
- Dans le navigateur, toute l'application se charge d'un coup : la page ouverte continue de marcher sans réseau.

**Fabrication de l'APK**
- `app.json` décrit la vraie application. `app.config.ts` change seulement le nom et l'identifiant de l'APK de test : « Concours TEST » s'installe à côté de la vraie application.
- `eas.json` a deux profils. `preview` donne l'APK de test (mode `demo`). `production` donne la vraie application (mode `supabase`), avec un numéro de version automatique.
- L'offre gratuite d'Expo est limitée à 15 builds Android par mois.

**Démonstration**
- Le quiz ouvre 15 minutes après la première ouverture, pour voir le compte à rebours. « Ouvrir le quiz maintenant » est dans les réglages.
- 12 candidats inventés ont déjà un score, pour remplir le classement.
- Sans réseau, la démonstration refuse d'envoyer un dossier, comme la vraie application.
- Le compte et les données de démonstration ne sont pas dans la version `supabase`.
