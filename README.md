# bornes-rapides-q4-e-tron-45

Trouve la station qui recharge le plus vite une Audi Q4 45 e-tron autour de soi, trajet et charge compris. La page suit la position GPS, n'affiche que des bornes vérifiées, lit leur disponibilité en direct et ouvre l'itinéraire dans Waze.

## Parcours

L'onglet « Parcours » (`site/parcours.js`, version complète seulement) prend la route de l'IGN et place les arrêts recharge pour le temps total le plus court, puis recalcule la vraie route avec ces arrêts. Il indique aussi si l'on peut arriver sans charger, et les places libres autour de l'arrivée. Le départ et l'arrivée sont envoyés au service de l'IGN (data.geopf.fr).

## Lecture d'une photo

Une capture de l'application Audi ou une photo de l'écran remplit la batterie et l'autonomie (`site/photo.js`). La lecture se fait dans le téléphone avec Tesseract, servi avec la page : l'image n'est envoyée nulle part.

## Construire

```sh
./telecharger.sh      # sources ouvertes, dans raw/ (environ 170 Mo)
python3 build.py      # produit autonome/index.html et site/*.json
```

- `autonome/` : version complète, à publier entière. À servir en https, sinon le navigateur refuse la localisation.
- `icones/` : icône « Bornes Q4 » pour l'écran d'accueil du téléphone, copiée à côté de la version complète.
- `site/` : version sans GPS ni temps réel (page Claude). Les deux viennent du même `site/index.html`.

Il faut Python 3, Node.js, git et curl. Les fichiers produits ne sont pas enregistrés dans le dépôt.

## Mise en ligne

`.github/workflows/mise-en-ligne.yml` reconstruit les données et publie `autonome/` sur GitHub Pages chaque nuit, ou à la demande (Actions, Mise en ligne, Run workflow). Il faut d'abord activer Pages : Settings, Pages, Source : GitHub Actions. Avec un dépôt privé, Pages demande un abonnement payant.

## Bornes vérifiées

Une borne est retenue si elle a une prise CCS d'au moins 40 kW, un accès public déclaré, une position cohérente, et si elle s'est signalée « en service » dans les 7 jours avant le contrôle. Relancer les deux commandes refait le contrôle.

« Libre » est le dernier état transmis par la borne, pas une garantie. `outils/fiabilite.py` compare deux relevés pour mesurer sa tenue dans le temps.

## Tests

```sh
node tests/interface.js
node tests/gps.js
node tests/photo.js image.png
node tests/parcours.js   # appelle le vrai service de l'IGN
```

Ils demandent Playwright avec Chromium, et des données déjà construites. Le GPS et le fichier d'état y sont simulés.

## Sources

- Bornes : Base nationale des IRVE, transport.data.gouv.fr
- Recoupement : Open Charge Map
- Communes : IGN et INSEE, via france-geojson et @etalab/decoupage-administratif
- Courbe de charge : EVKX.net, Q4 Sportback 45 e-tron
