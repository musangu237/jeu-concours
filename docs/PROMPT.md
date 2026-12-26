# Jeu Concours : application Android pour les élèves

Tu es le développeur principal de ce projet. Je débute : parle-moi en français simple, avec des phrases courtes. Décide seul des détails et note tes choix dans `README.md`. Fais une seule phase à la fois. À la fin de chaque phase, **arrête-toi** et attends mon accord.

## But

Jusqu'à 1 000 élèves du Cameroun s'inscrivent au concours, seuls ou avec leur enseignant. L'organisateur vérifie les dossiers et publie les résultats. Budget : 0 franc.

**La règle la plus importante : c'est facile.** Pour l'élève et l'enseignant, il n'y a ni compte à créer, ni mot de passe, ni e-mail, ni SMS. L'inscription tient sur une seule page. Si un champ ou un écran n'est pas indispensable, enlève-le.

## Accueil

Trois gros boutons :

- « Je m'inscris », pour l'élève ;
- « J'inscris mes élèves », pour l'enseignant ;
- « J'ai déjà un code », pour retrouver un élève sur un autre téléphone.

En dessous : la liste des élèves inscrits sur ce téléphone (prénom, classe, statut). **Plusieurs élèves s'inscrivent et jouent sur le même téléphone**, sans se connecter ni se déconnecter. En bas : le règlement, la confidentialité et un petit lien « Organisateur ».

## Inscription : une seule page

1. Photo de l'élève (visage de face) et photo de son bulletin du premier trimestre. Appareil photo ou galerie, aperçu, bouton « Reprendre ».
2. Nom, prénom, établissement, classe (liste à choisir).
3. Numéro WhatsApp, numéro de téléphone, numéro du tuteur. Un bouton « Même numéro » évite de le retaper. Un même numéro peut servir à plusieurs élèves.
4. Une case obligatoire : « Le tuteur est d'accord ».
5. Un gros bouton « Inscrire ».

Aucun autre champ. L'application crée ensuite la **carte de candidat** : photo, prénom et code à 8 chiffres tirés au hasard (`4829 1373`). Trois boutons : « Enregistrer la carte », « Envoyer sur WhatsApp » (message déjà écrit) et « Inscrire un autre élève ».

## Enseignant

- La première fois, il donne son nom, son établissement et son numéro WhatsApp. Le téléphone s'en souvient.
- Il inscrit ses élèves à la suite, sur la même page. À partir du deuxième, l'établissement et la classe sont déjà remplis.
- Il voit la liste de ses élèves, leur statut et leur code, et il envoie chaque carte sur WhatsApp.
- Sans réseau, il continue : les dossiers attendent sur le téléphone, marqués « à envoyer », et partent tout seuls au retour du réseau. Le code s'affiche dès que le dossier est reçu.

## Dossier et quiz

- Statut d'un dossier : à envoyer, en attente, à corriger (avec le motif), validé ou refusé. « À corriger » rouvre seulement l'élément demandé.
- Le téléphone peut être partagé : cette page ne montre jamais le bulletin ni les numéros. Une fois bien reçues, les images sont effacées du téléphone, sauf la petite photo de la carte.
- Quiz, pour les dossiers validés : compte à rebours avant l'ouverture. On touche le nom de l'élève, sa photo s'affiche avec « C'est bien toi ? », puis 20 questions à 4 choix, 10 minutes au total, un seul essai, ordre mélangé. Après une coupure, il reprend, mais le temps continue de courir. Score et rang apparaissent quand l'organisateur publie les résultats.

## Organisateur, dans la même application

- C'est le seul à avoir un compte (e-mail et mot de passe).
- Tableau de bord : inscrits, à vérifier, validés, places restantes.
- Recherche et filtres (statut, classe, établissement, enseignant). Il voit qui a inscrit l'élève. Photo et bulletin en plein écran, avec zoom.
- Valider (il peut noter la moyenne lue sur le bulletin), demander une correction avec un motif, refuser ou supprimer.
- Boutons « Appeler », « WhatsApp » et « Renvoyer le code », avec un message déjà écrit.
- Questions par niveau (primaire, collège, lycée) : ajout, modification, import CSV.
- Réglages sans refaire l'APK : nom du concours, dates, classes, lots, règlement, nom et WhatsApp de l'organisateur, nombre de places, ouverture, publication des résultats. Mets des valeurs marquées « EXEMPLE ». N'invente ni lot, ni date, ni partenaire.
- Export des candidats et des résultats pour Excel (CSV, point-virgule, accents corrects).

## Règles

- Téléphones : +237 et 9 chiffres par défaut, autre indicatif possible, enregistrement au format international.
- 1 000 places au maximum, même si plusieurs élèves s'inscrivent à la même seconde.
- Même nom, prénom, établissement et classe : affiche « Cet élève semble déjà inscrit ». Laisse continuer si c'est un homonyme, et signale-le à l'organisateur.
- Images réduites sur le téléphone, en JPEG : élève 800 px et 150 Ko au plus, bulletin 1 600 px et 500 Ko au plus, lisible au zoom, plus une miniature pour les listes. Un nouvel envoi remplace l'ancien.
- Classement par niveau : score, puis temps. Il montre le prénom, l'initiale du nom et l'établissement, jamais la photo, le bulletin ou un numéro.
- Les élèves sont mineurs. La page de confidentialité dit que les données servent seulement à ce concours, qu'après l'envoi seul l'organisateur voit le bulletin et les numéros, que tout est effacé 3 mois après les résultats, et qu'on peut demander l'effacement plus tôt par WhatsApp.
- Aucune vraie donnée d'élève dans le code, les tests ou GitHub.

## Technique

- Expo (dernier SDK stable), Expo Router, TypeScript strict. Suis le fichier `AGENTS.md` du modèle Expo et lis la documentation à jour avant de coder : tes souvenirs peuvent dater.
- Base de données : Supabase, offre gratuite, **seulement en phase 3**. Pas de Firebase.
- Un seul contrat `DataService`, deux versions : `demo` (tout reste sur le téléphone, sans internet) et `supabase`. Les écrans ne savent pas laquelle tourne. Choix par `EXPO_PUBLIC_DATA_MODE`.
- Le même code marche dans un navigateur : tu t'en sers pour tester les écrans, et c'est mon plan B si un téléphone refuse l'APK.
- Téléphones modestes (Android 7 et plus) : APK léger (`armeabi-v7a` et `arm64-v8a`, code et ressources réduits).
- Style clair et gai : fond blanc, textes bleu nuit, boutons turquoise, police Lexend, très gros boutons, mots simples, aucun emoji. Dessine une icône simple (une médaille sur un cahier), jamais celle d'Expo.

## Phase 1 : l'application, sans base

1. Vérifie Node, Git, GitHub CLI (`gh`) et ma connexion au compte GitHub `musangu237`. S'il manque quelque chose, donne-moi la commande exacte pour l'invite de commande Windows, puis attends.
2. Crée le projet Expo dans un sous-dossier temporaire, puis déplace tout ici : la commande d'Expo refuse un dossier qui contient déjà `.claude`. Garde `docs/`.
3. Ajoute `.env*` et `sauvegardes/` à `.gitignore`, car le modèle Expo n'ignore pas `.env`. Crée ensuite le dépôt GitHub **privé** `jeu-concours`, avec un commit clair par étape, envoyé à chaque fois.
4. Écris un `CLAUDE.md` court, qui importe `AGENTS.md` et renvoie à `docs/PROMPT.md`. Tiens à jour `docs/SUIVI.md` (fait, reste à faire), car j'ouvrirai une nouvelle session à chaque phase.
5. Construis tous les écrans en mode `demo`, avec 30 candidats inventés (initiales à la place des photos), des questions d'exemple aux réponses vérifiées et un compte organisateur de démonstration.
6. Contrôle les types, le lint et les règles par des tests. Joue ensuite ces scènes dans le navigateur, en regardant tes captures d'écran, et corrige tout :
   - un enseignant inscrit 3 élèves à la suite ;
   - 3 élèves s'inscrivent sur le même téléphone, puis jouent l'un après l'autre ;
   - une inscription faite sans réseau part toute seule au retour du réseau ;
   - l'organisateur valide un dossier, demande une correction et en refuse un.
7. **Arrêt.** Dis-moi comment voir l'application sur mon PC et ce que je dois remplir.

## Phase 2 : l'APK de test

1. Prépare `eas.json` avec deux profils, qui donnent chacun un APK (`buildType: apk`) :
   - `preview` : mode `demo`, nom « Concours TEST », identifiant `com.musangu237.jeuconcours.test` ;
   - `production` : mode `supabase`, identifiant `com.musangu237.jeuconcours`, numéro de version automatique.
2. Demande-moi de créer un compte gratuit sur expo.dev et de faire `eas login`, puis lance le build `preview`. L'offre gratuite donne 15 builds Android par mois : ne lance rien si un contrôle échoue.
3. **Arrêt.** Donne-moi le lien de l'APK et 10 points à tester. J'écris « APK validé » ou mes corrections.

## Phase 3 : la base Supabase, après « APK validé »

1. Guide-moi clic par clic pour créer le projet (offre gratuite, région Europe). Utilise les clés `publishable` et `secret`, pas les anciennes `anon` et `service_role`. La clé `secret` reste dans `.env.local` sur mon PC : jamais dans l'application, sur GitHub ou dans notre discussion.
2. Utilise la connexion anonyme de Supabase : chaque téléphone reçoit une identité invisible, sans compte. Une table `acces` relie un téléphone aux élèves inscrits dessus ou retrouvés avec leur code. Un téléphone anonyme a aussi le rôle `authenticated` : vérifie donc toujours le rôle organisateur à part.
3. Écris tout en migrations SQL : règles RLS sur chaque table, images dans des espaces privés avec des liens temporaires, JPEG seulement, taille limitée. Inscription, places, code, quiz et score sont des fonctions SQL, sans Edge Function. Les bonnes réponses n'arrivent jamais sur le téléphone avant la fin. Après 5 codes faux, le téléphone attend 15 minutes.
4. Fais-moi relever la limite des connexions anonymes (Authentication, Rate Limits). Elle est de 30 par heure et par adresse IP, alors qu'une école ou un réseau mobile partage souvent la même adresse.
5. Envoie les images en `ArrayBuffer`, puis vérifie la taille reçue. Un dossier sans ses deux images n'est jamais « en attente ».
6. Prouve sur la vraie base, avec des élèves inventés : un téléphone voit seulement ses élèves, un visiteur ne voit rien, les bonnes réponses sont illisibles, et avec 3 places et 5 inscriptions en même temps, seules 3 passent. Efface ensuite ces données.
7. Crée trois commandes pour mon PC :
   - `npm run organisateur` : crée un compte organisateur, je tape le mot de passe moi-même ;
   - `npm run sauvegarde` : copie les données et les images dans `sauvegardes/`, car l'offre gratuite n'a pas de sauvegarde automatique ;
   - `npm run effacer-tout` : après le concours, avec double confirmation.
8. Mets les variables dans l'environnement `production` d'Expo, car le build ne reçoit pas mon `.env.local`.
9. **Arrêt.** Montre-moi les résultats des tests.

## Phase 4 : la production, faite par moi

Écris `PRODUCTION.md` avec les commandes exactes pour l'invite de commande Windows :

- contrôler le projet, lancer `eas build --platform android --profile production`, télécharger l'APK ;
- installer l'APK sur un téléphone et le partager ;
- sauvegarder la clé de signature ;
- déclarer l'application et sa clé dans l'Android Developer Console, car Android limite peu à peu les APK de développeurs non vérifiés à partir de janvier 2027 ;
- publier gratuitement la version navigateur, si j'en ai besoin ;
- réveiller la base : l'offre gratuite se met en pause après une semaine sans activité.

## Interdit

Service payant, clé secrète dans le code, compte de démonstration en production, fonction que je n'ai pas demandée, action hors de ce dossier.

Fais la phase que je te demande. Si je ne précise rien, commence par la phase 1.
