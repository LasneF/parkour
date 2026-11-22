# Parcoursup Explorer

Application statique de recherche et de comparaison des formations Parcoursup.

Version en ligne : https://lasnef.github.io/parkour/

## Utiliser la page

- **Rechercher** par établissement, commune ou intitulé de formation. La recherche se combine avec le filtre **Filière de formation**, qui utilise les catégories du CSV, tandis que le tableau conserve les intitulés détaillés.
- **Trier** par établissement et ville, filière, nombre de candidats, capacité, nombre d'admis, classement, nombre de candidats par place ou taux d'accès. Les valeurs indisponibles restent en fin de liste. Par défaut, les meilleurs scores apparaissent en premier. Les résultats sont affichés par pages de 15. Sur mobile, le tri est également accessible par une liste dédiée.
- **Consulter le classement** par mentions, le nombre de candidats par place et le taux d'accès, dans cet ordre dans le tableau. Les boutons d'information précisent leur définition ou leur calcul.
- **Lire les effectifs** : la colonne « Admis (capacité) » affiche les admis, puis la capacité entre parenthèses. Le nombre de candidats inclut des personnes qui peuvent se désister ou choisir une autre formation.
- **Consulter le taux d'accès** dans le tableau et les détails : il provient directement de la colonne « Taux d'accès » du CSV et est affiché en pourcentage. Il est indiqué NA pour moins de 10 admis et N/D si le nombre d'admis ou le taux manque. La fiche Détails rappelle sa [définition officielle](https://data.enseignementsup-recherche.gouv.fr/explore/dataset/fr-esr-parcoursup/information/) : parmi les candidats ayant confirmé un vœu en phase principale, c'est la part de ceux classés jusqu'au rang du dernier appelé de leur groupe, et non un taux d'admission.
- **Consulter « Nb candidats / 1 place »** : nombre total de candidats divisé par la capacité d'accueil, affiché avec au plus deux décimales. Le résultat vaut NA si le nombre de candidats ou la capacité est inférieur à 10, et N/D si un effectif manque. Il ne s'agit pas de l'inverse du taux d'accès : les populations et les phases prises en compte diffèrent.
- **Ouvrir Détails** pour voir le parcours de choix : candidats, candidats classés en phase principale, candidats ayant reçu une proposition et admis. Les autres effectifs couvrent toutes les phases : ils ne représentent donc pas nécessairement un entonnoir strict. Un effectif absent est indiqué N/D. La fiche affiche aussi le classement et le score, le nombre de candidats par place, le taux d'accès, la part des néo-bacheliers boursiers et la répartition des mentions au bac. Elle indique la session des données et propose le lien officiel Parcoursup lorsqu'il est disponible.
- **Comprendre le parcours de choix** : les candidats ont postulé ; les classés sont placés dans l'ordre d'appel par la formation en phase principale, sans garantie de proposition ; les propositions comptent les candidats en ayant reçu une, acceptée ou non ; les admis l'ont acceptée. Ce classement est distinct du classement par mentions.
- **Comparer** en recherchant une deuxième formation dans **Détails**, par établissement, filière ou ville, notamment sous la forme « établissement - filière ». Chaque résultat précise l'établissement et la filière pour sélectionner la bonne formation. Les indicateurs et les distributions sont affichés pour les deux formations, en indigo pour la formation ouverte et en bleu pour la formation comparée. La légende du graphique affiche le nom de chaque établissement et son score entre parenthèses. Le bouton **Retirer** revient à l'affichage d'une seule formation.

La page [index.html](./index.html) charge `data.json` depuis le même dossier. Les filtres, le tri et la comparaison s'exécutent dans le navigateur, sans API ni base de données côté serveur. Alpine.js gère les interactions, Chart.js affiche l'histogramme et Tailwind CSS gère la mise en forme. Ces trois bibliothèques sont chargées depuis des CDN : même avec le serveur local, la page nécessite un accès à Internet pour les récupérer.

## My Chance

La page [my-chance.html](./my-chance.html), accessible depuis l'accueil, demande un type de bac, une mention cible et au moins un domaine d'intérêt. Elle propose 20 domaines, accepte des mots-clés personnalisés et affiche 12 résultats à la fois. La recherche ignore les accents et retient une formation si son intitulé ou sa catégorie correspond à au moins un terme. **Ingénieur** retrouve aussi les prépas scientifiques, par exemple MPSI, MP2I, PCSI et PTSI, et des licences comme MPCI.

Chaque carte affiche le nombre total de candidats et d'admis, le taux d'accès global et la part des admis néo-bacheliers ayant la mention cible ou une mention inférieure. La part est calculée à partir des effectifs du CSV : « sans mention » est inclus, mais pas les mentions non renseignées. Si les effectifs nécessaires manquent, si aucune mention n'est connue ou s'il y a moins de 10 admis au total, la part est indiquée N/D. Le taux d'accès est également indiqué N/D sous ce seuil ; les effectifs disponibles restent affichés. Le compteur indique combien de formations correspondent au filtre de niveau parmi celles où des admis historiques du type de bac choisi sont recensés. Il ne garantit pas l'éligibilité officielle.

Le filtre **Mes chances** est activé par défaut à **90 %**. La valeur affichée pour chaque formation est la part des admis néo-bacheliers dont la mention est égale ou inférieure à la vôtre : par exemple, 45 % signifie que 55 % ont une mention strictement supérieure. Pour un seuil entre 1 et 100 %, le filtre garde toutes les formations dont cette part est au moins égale au seuil ; à 94 %, il garde donc toutes celles à 94 % ou plus. À 0 %, il garde uniquement les formations où tous les admis dont la mention est connue ont une mention strictement supérieure à la vôtre. Les parts indisponibles sont exclues tant que le filtre est actif ; on peut désactiver le filtre pour retrouver tous les résultats. Le chiffre **Mes chances** figure aussi sur les cartes et dans la fiche Détails de My Chance. Le bouton **i** rappelle qu'il s'agit d'une statistique historique, pas d'une probabilité d'admission.

Chaque carte reprend aussi le **classement par mentions d'Explorer** (rang global et score sur 100 quand ils sont disponibles). Le bouton **Détails** ouvre la même fiche et les mêmes outils de comparaison que dans Explorer, directement dans My Chance, sans quitter la recherche. Le lien **Fiche Parcoursup** reste distinct et mène à la fiche officielle lorsqu'elle est disponible.

Par défaut, les résultats sont triés par ordre décroissant de la moyenne entre la part cumulée des mentions et la part des néo-bacheliers admis du type de bac choisi. Cette dernière n'est pas affichée et ne filtre pas les résultats. On peut aussi trier par rang Explorer (meilleur rang d'abord) ou par taux d'accès global (le plus élevé d'abord). Les valeurs indisponibles restent en fin de liste. Ces statistiques historiques ne mesurent pas les chances d'admission individuelles et ne décrivent pas le croisement entre type de bac et mention. Les réponses restent dans le navigateur.

## Traitement des données

1. [build.py](./build.py) lit [fr-esr-parcoursup.csv](./fr-esr-parcoursup.csv) en UTF-8, avec `;` comme séparateur, et identifie les colonnes utilisées à partir de leurs intitulés.
2. Le script nettoie les valeurs numériques (espaces, virgules décimales, signes `%`) et extrait les champs utiles au site : identifiants, établissement, commune, académie, intitulé détaillé, catégorie de filière, capacité, effectifs des candidats, classés en phase principale, candidats ayant reçu une proposition et admis, taux d'accès, session, lien officiel Parcoursup, part des néo-bacheliers boursiers et répartitions des mentions et des types de bac. L'effectif des candidats est exporté dans `voeux`. Pour le filtre par filière, le script utilise le second en-tête `Filière de formation`, qui correspond aux catégories regroupées.
3. Le script calcule `score_mentions` et `rang_mentions`, et exporte le seuil `THRESHOLD_SIZE` pour l'affichage des indicateurs. Il vérifie qu'au moins une formation a été extraite et que la capacité totale est d'au moins 1 000 places, puis écrit le fichier généré `data.json`. Le CSV d'origine n'est pas modifié ; le JSON est régénéré à chaque build et n'est pas suivi par Git.
4. Le navigateur calcule le nombre de candidats par place à partir de `voeux` et `cap` ; il trie sur la valeur non arrondie. Une capacité ou une part de boursiers absente est conservée comme `null` dans le JSON et affichée N/D ; une valeur explicitement égale à zéro reste distincte.

### Classement par mentions

Quand les données sont suffisantes, une formation reçoit un score sur 100 à partir des mentions au bac des admis néo-bacheliers :

> **Score = 25 × (% Assez Bien + 2 × % Bien + 3 × % Très Bien + 4 × % Très Bien avec félicitations) ÷ somme des cinq pourcentages**

« Sans mention » vaut 0 point, mais son pourcentage est inclus au dénominateur. Diviser par la somme plutôt que par 100 tient compte des écarts dans les données, notamment dus aux arrondis. Le score est arrondi à deux décimales. Le rang est calculé sur l'ensemble des formations éligibles, du score le plus élevé au plus faible ; les scores égaux partagent le même rang (par exemple 1, 1, 3). Le filtre ne recalcule pas le rang. Pour moins de 10 admis, le score et le classement sont indisponibles (NA) ; si le nombre d'admis est inconnu, ils sont indiqués N/D. La répartition n'est pas affichée dans ces cas. Si un des cinq pourcentages manque ou est hors de l'intervalle de 0 à 100, ou si les cinq valent zéro, le score et le rang sont indisponibles.

Le taux d'accès n'intervient pas dans la formule. Ce score décrit le profil des admis, pas la qualité pédagogique ; une petite cohorte peut obtenir un score élevé.

## Lancer en local

Python 3.10 ou plus récent est nécessaire. Aucune dépendance Python externe n'est requise. Node.js 22 est utilisé en CI pour les tests JavaScript, mais n'est pas nécessaire pour servir le site.

Depuis la racine du dépôt, générer les données puis démarrer le serveur :

```powershell
python build.py
python -m http.server 8000
```

Ouvrir ensuite http://localhost:8000. Garder le serveur en cours d'exécution pendant la navigation et l'arrêter avec `Ctrl+C`.

Ne pas ouvrir les pages directement avec `file://` : le navigateur bloque alors le chargement de `data.json`.

## Pipeline GitHub Actions et déploiement

Le workflow [deploy.yml](./.github/workflows/deploy.yml) se déclenche sur les pull requests qui ciblent `main` et les pushs sur `main`. Il tourne sur Ubuntu avec Python 3.10 et Node.js 22 :

1. Lance les tests Python avec `python -m unittest discover -s tests` et les tests JavaScript de My Chance avec `node --test tests/test_my_chance.cjs`.
2. Exécute `python build.py` et vérifie avec `python -m json.tool data.json` que le fichier généré est un JSON valide.
3. Prépare le dossier `site/` avec `index.html`, `my-chance.html`, `formation-details.js` (fiche commune) et `data.json`.
4. Sur un push sur `main` uniquement, téléverse le dossier `site/` comme artefact. Un job distinct, seul à disposer des droits de publication, déploie ensuite cet artefact sur GitHub Pages. Une pull request valide le build sans publier le site.

Dans les paramètres du dépôt (**Settings → Pages**), la source de publication doit être réglée sur **GitHub Actions**.

## Priorités de maintenance

- Automatiser un test navigateur des parcours Explorer et My Chance pour compléter les tests de logique.
- Figer les versions des bibliothèques chargées depuis les CDN, puis envisager de les servir avec le site.
- Indiquer la taille de la cohorte néo-bachelière derrière les pourcentages pour faciliter leur interprétation.

## Annexe — Colonnes du CSV source

Les 118 intitulés de [fr-esr-parcoursup.csv](./fr-esr-parcoursup.csv) figurent ci-dessous dans l'ordre du fichier. Les deux colonnes nommées `Filière de formation` sont conservées dans la liste, même si leurs intitulés sont identiques.

- Session
- Statut de l’établissement de la filière de formation (public, privé…)
- Code UAI de l'établissement
- Établissement
- Code départemental de l’établissement
- Département de l’établissement
- Région de l’établissement
- Académie de l’établissement
- Commune de l’établissement
- Filière de formation
- Sélectivité
- Filière de formation très agrégée
- Filière de formation détaillée
- Filière de formation
- Filière de formation détaillée bis
- Filière de formation très détaillée
- Coordonnées GPS de la formation
- Capacité de l’établissement par formation
- Effectif total des candidats pour une formation
- Dont effectif des candidates pour une formation
- Effectif total des candidats en phase principale
- Dont effectif des candidats ayant postulé en internat
- Effectif des candidats néo bacheliers généraux en phase principale
- Dont effectif des candidats boursiers néo bacheliers généraux en phase principale
- Effectif des candidats néo bacheliers technologiques en phase principale
- Dont effectif des candidats boursiers néo bacheliers technologiques en phase principale
- Effectif des candidats néo bacheliers professionnels en phase principale
- Dont effectif des candidats boursiers néo bacheliers professionnels en phase principale
- Effectif des autres candidats en phase principale
- Effectif total des candidats en phase complémentaire
- Effectif des candidats néo bacheliers généraux en phase complémentaire
- Effectif des candidats néo bacheliers technologique en phase complémentaire
- Effectif des candidats néo bacheliers professionnels en phase complémentaire
- Effectifs des autres candidats en phase complémentaire
- Effectif total des candidats classés par l’établissement en phase principale
- Effectif des candidats classés par l’établissement en phase complémentaire
- Effectif des candidats classés par l’établissement en internat (CPGE)
- Effectif des candidats classés par l’établissement hors internat (CPGE)
- Effectif des candidats néo bacheliers généraux classés par l’établissement
- Dont effectif des candidats boursiers néo bacheliers généraux classés par l’établissement
- Effectif des candidats néo bacheliers technologiques classés par l’établissement
- Dont effectif des candidats boursiers néo bacheliers technologiques classés par l’établissement
- Effectif des candidats néo bacheliers professionnels classés par l’établissement
- Dont effectif des candidats boursiers néo bacheliers professionnels classés par l’établissement
- Effectif des autres candidats classés par l’établissement
- Effectif total des candidats ayant reçu une proposition d’admission de la part de l’établissement
- Effectif total des candidats ayant accepté la proposition de l’établissement (admis)
- Dont effectif des candidates admises
- Effectif des admis en phase principale
- Effectif des admis en phase complémentaire
- Dont effectif des admis ayant reçu leur proposition d’admission à l'ouverture de la procédure principale
- Dont effectif des admis ayant reçu leur proposition d’admission avant le baccalauréat
- Dont effectif des admis ayant reçu leur proposition d’admission avant la fin de la procédure principale
- Dont effectif des admis en internat
- Dont effectif des admis boursiers néo bacheliers
- Effectif des admis néo bacheliers
- Effectif des admis néo bacheliers généraux
- Effectif des admis néo bacheliers technologiques
- Effectif des admis néo bacheliers professionnels
- Effectif des autres candidats admis
- Dont effectif des admis néo bacheliers sans information sur la mention au bac
- Dont effectif des admis néo bacheliers sans mention au bac
- Dont effectif des admis néo bacheliers avec mention Assez Bien au bac
- Dont effectif des admis néo bacheliers avec mention Bien au bac
- Dont effectif des admis néo bacheliers avec mention Très Bien au bac
- Dont effectif des admis néo bacheliers avec mention Très Bien avec félicitations au bac
- Effectif des admis néo bacheliers généraux ayant eu une mention au bac
- Effectif des admis néo bacheliers technologiques ayant eu une mention au bac
- Effectif des admis néo bacheliers professionnels ayant eu une mention au bac
- Dont effectif des admis issus du même établissement (BTS/CPGE)
- Dont effectif des admises issues du même établissement (BTS/CPGE)
- Dont effectif des admis issus de la même académie
- Dont effectif des admis issus de la même académie (Paris/Créteil/Versailles réunies)
- % d’admis ayant reçu leur proposition d’admission à l'ouverture de la procédure principale
- % d’admis ayant reçu leur proposition d’admission avant le baccalauréat
- % d’admis ayant reçu leur proposition d’admission avant la fin de la procédure principale
- % d’admis dont filles
- % d’admis néo bacheliers issus de la même académie
- % d’admis néo bacheliers issus de la même académie (Paris/Créteil/Versailles réunies)
- % d’admis néo bacheliers issus du même établissement (BTS/CPGE)
- % d’admis néo bacheliers boursiers
- % d’admis néo bacheliers
- % d’admis néo bacheliers sans information sur la mention au bac
- % d’admis néo bacheliers sans mention au bac
- % d’admis néo bacheliers avec mention Assez Bien au bac
- % d’admis néo bacheliers avec mention Bien au bac
- % d’admis néo bacheliers avec mention Très Bien au bac
- % d’admis néo bacheliers avec mention Très Bien avec félicitations au bac
- % d’admis néo bacheliers généraux
- Dont % d’admis avec mention (BG)
- % d’admis néo bacheliers technologiques
- Dont % d’admis avec mention (BT)
- % d’admis néo bacheliers professionnels
- Dont % d’admis avec mention (BP)
- Effectif des candidats en terminale générale ayant reçu une proposition d’admission de la part de l’établissement
- Dont effectif des candidats boursiers en terminale générale ayant reçu une proposition d’admission de la part de l’établissement
- Effectif des candidats en terminale technologique ayant reçu une proposition d’admission de la part de l’établissement
- Dont effectif des candidats boursiers en terminale technologique ayant reçu une proposition d’admission de la part de l’établissement
- Effectif des candidats en terminale professionnelle ayant reçu une proposition d’admission de la part de l’établissement
- Dont effectif des candidats boursiers en terminale générale professionnelle ayant reçu une proposition d’admission de la part de l’établissement
- Effectif des autres candidats ayant reçu une proposition d’admission de la part de l’établissement
- Regroupement 1 effectué par les formations pour les classements
- Rang du dernier appelé du groupe 1
- Regroupement 2 effectué par les formations pour les classements
- Rang du dernier appelé du groupe 2
- Regroupement 3 effectué par les formations pour les classements
- Rang du dernier appelé du groupe 3
- list_com
- tri
- cod_aff_form
- Concours communs et banque d'épreuves
- Lien de la formation sur la plateforme Parcoursup
- Taux d’accès
- Part des terminales générales qui étaient en position de recevoir une proposition en phase principale
- Part des terminales technologiques qui étaient en position de recevoir une proposition en phase principale
- Part des terminales professionnelles qui étaient en position de recevoir une proposition en phase principale
- etablissement_id_paysage
- composante_id_paysage
