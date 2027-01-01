#!/bin/sh
# Builds a test copy of this branch in <main checkout>/v20/ (plan.q-time.es/v20/).
# Only js/css/lib/sprites are copied: models and photos come from the main site.
set -e
SRC=$(cd "$(dirname "$0")/../.." && pwd); DST=${1:?main checkout}/v20
rm -rf "$DST"; mkdir -p "$DST/sprites"
cd "$SRC"
git ls-files '*.js' '*.css' | grep -v / | xargs -I{} cp {} "$DST/"
cp sprites/*.webp "$DST/sprites/"; cp -r lib "$DST/"; rm "$DST/lib/three.module.js"
python3 - "$SRC/index.html" "$DST/index.html" <<'PY'
import sys
s=open(sys.argv[1]).read().replace('<head>','<head>\n<base href="../">',1)
for a in ['narration.js','studio.css','simple.css','planner17.css','catalog19.css','app.js']:
  s=s.replace('"./'+a,'"v20/'+a)
s=s.replace('</title>',' (prueba v20)</title>',1)
open(sys.argv[2],'w').write(s)
PY
