#!/usr/bin/env bash
# Télécharge les sources dans raw/. À relancer avant build.py pour refaire le contrôle des bornes.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p raw
P=https://proxy.transport.data.gouv.fr/resource
curl -fsSL --compressed --retry 3 -o raw/stat.csv "$P/consolidation-transport-irve-statique" &  a=$!
curl -fsSL --compressed --retry 3 -o raw/com.geojson https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/communes-version-simplifiee.geojson & b=$!
(d=$(mktemp -d); cd "$d"; npm pack -s @etalab/decoupage-administratif@6.1.0 >/dev/null; tar xzf ./*.tgz; cp package/data/communes.json "$OLDPWD/raw/communes-insee.json") & c=$!
if [ -d raw/ocm-export/.git ]; then git -C raw/ocm-export pull -q --depth 1; else
  git clone -q --depth 1 --filter=blob:none --sparse https://github.com/openchargemap/ocm-export raw/ocm-export
  git -C raw/ocm-export sparse-checkout set data/FR; fi
wait $a; wait $b; wait $c
# En dernier : sa date sert de date de contrôle.
curl -fsSL --compressed --retry 3 -o raw/dyn.csv "$P/consolidation-nationale-irve-dynamique"
# Lecture des photos dans le téléphone (Tesseract, servi avec la page)
mkdir -p raw/ocr; (d=$(mktemp -d); o="$PWD/raw/ocr"; cd "$d"
npm pack -s tesseract.js@5.1.1 tesseract.js-core@5.1.1 @tesseract.js-data/eng@1.0.0 >/dev/null
for f in *.tgz; do mkdir "x-$f"; tar xzf "$f" -C "x-$f"; done
cp x-tesseract.js-5*/package/dist/{tesseract.min.js,worker.min.js} x-tesseract.js-core*/package/tesseract-core{,-simd}-lstm.wasm.js "$o"/
cp x-*data*/package/4.0.0_best_int/eng.traineddata.gz "$o"/)
