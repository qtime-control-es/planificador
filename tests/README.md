# Pruebas del planificador

- `node tests/suite.mjs [v]` — 28 juegos de carga (s1, s2, s3, all18, aleatorios). Muestra cuántos caben enteros y el % medio cargado.
  Referencia (ccda829): FULL 18/28, avgLoaded 91.5 %.
- `tests/e2e.cjs` — prueba en Chromium (iPhone 13). Servir la carpeta con `python3 -m http.server 8765` y ejecutar
  `node tests/e2e.cjs '[["Кровать",1],["Коробка M",2]]' tag`. Solo GET; Google bloqueado.
- `tests/data/*.json` — entrada real del worker (catálogo de objetos y medidas de la furgoneta). Sin datos personales.
