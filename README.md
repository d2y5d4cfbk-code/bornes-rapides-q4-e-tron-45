# bornes-rapides-q4-e-tron-45

Trouve la station qui recharge le plus vite une Audi Q4 45 e-tron autour de soi, trajet et charge compris. La page suit la position GPS, n'affiche que des bornes vérifiées, lit leur disponibilité en direct et ouvre l'itinéraire dans Waze.

## Construire

```sh
./telecharger.sh      # sources ouvertes, dans raw/ (environ 170 Mo)
python3 build.py      # produit autonome/index.html et site/*.json
```

- `autonome/index.html` : version complète, en un seul fichier. À servir en https, sinon le navigateur refuse la localisation.
- `site/` : version sans GPS ni temps réel (page Claude). Les deux viennent du même `site/index.html`.

Il faut Python 3, Node.js, git et curl. Les fichiers produits ne sont pas enregistrés dans le dépôt.

## Bornes vérifiées

Une borne est retenue si elle a une prise CCS d'au moins 40 kW, un accès public déclaré, une position cohérente, et si elle s'est signalée « en service » dans les 7 jours avant le contrôle. Relancer les deux commandes refait le contrôle.

« Libre » est le dernier état transmis par la borne, pas une garantie. `outils/fiabilite.py` compare deux relevés pour mesurer sa tenue dans le temps.

## Tests

```sh
node tests/interface.js
node tests/gps.js
```

Ils demandent Playwright avec Chromium, et des données déjà construites. Le GPS et le fichier d'état y sont simulés.

## Sources

- Bornes : Base nationale des IRVE, transport.data.gouv.fr
- Recoupement : Open Charge Map
- Communes : IGN et INSEE, via france-geojson et @etalab/decoupage-administratif
- Courbe de charge : EVKX.net, Q4 Sportback 45 e-tron
