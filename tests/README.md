# Pruebas del planificador

- `node tests/suite.mjs [v]` — 28 juegos de carga (s1, s2, s3, all18, aleatorios). Muestra cuántos caben enteros y el % medio cargado.
  Referencia (ccda829): FULL 18/28, avgLoaded 91.5 %.
- `tests/e2e.cjs` — prueba en Chromium (iPhone 13). Servir la carpeta con `python3 -m http.server 8765` y ejecutar
  `node tests/e2e.cjs '[["Кровать",1],["Коробка M",2]]' tag`. Solo GET; Google bloqueado.
- `tests/data/*.json` — entrada real del worker (catálogo de objetos y medidas de la furgoneta). Sin datos personales.
- `node tests/regress28.mjs` — контрольные наборы владельца (ТЗ v28, п. 10): 3 дивана + стиралка + 10 коробок + матрас + ковёр 16/16;
  100 коробок 40³; 74 коробки 60×50×50 (≥53); 180 коробок 40×34×34; 70 коробок по 20 кг (перегруз, 60 в 1-й рейс);
  холодильник 175 см в Trafic (остаётся у машины с причиной) и в Master (влезает); лестница 3 м в Trafic (частичная загрузка).
  Печатает OK/BAD по каждому, код выхода 1 при ошибке.
- **Перед каждой публикацией:** `node tests/prepublish.mjs` (≈3 мин). Запускает контрольные наборы (regress28, в том числе медленный телефон и
  «после разрешения»), физическую проверку каждого плана (`physics28.mjs`: кузов, арки ≤100 кг, стойки, пересечения, опора, путь через двери
  в порядке погрузки, грузоподъёмность, оси, перед+зад = снаряжённая масса + груз), ссылки (`link28.mjs`), эталон из 39 наборов против
  `baseline28.json` и случайные наборы (fuzz 30/7). Любое ухудшение → «НЕ ПУБЛИКОВАТЬ», код выхода 1.
  Два записанных неудачных случайных набора доказанно не помещаются по правилам карточек (см. `baseline28.json`, поле why).
- `node tests/booking/booking.cjs` — модуль бронирования `booking/qtime-booking.js` на макете формы: выбор машины, сводка, ссылка на план,
  заявка не отправляется, опасные параметры отбрасываются.
