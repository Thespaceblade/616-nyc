<h1 align="center">616 NYC</h1>

<p align="center">Every time the MCU came to New York, rebuilt in 3D on a model of the real city.</p>

<p align="center">
  <a href="https://616nyc.jasonindata.com"><b>Explore it live</b></a> &nbsp;&middot;&nbsp;
  <a href="https://616nyc.jasonindata.com/map.html"><b>Open the map</b></a>
</p>

<a href="https://616nyc.jasonindata.com"><img src=".github/images/avengers-tower.jpg" width="100%" alt="616 NYC"></a>

An unofficial fan anthology: 23 events, from Project Rebirth in 1943 to the Incursion over Lower Manhattan, each a looping 3D diorama. The city underneath is built from NYC Open Data, over a million buildings of it.

<p align="center">
  <img src=".github/images/battle.jpg" width="48%" alt="The Battle of New York">
  <img src=".github/images/liberty.jpg" width="48%" alt="The Statue of Liberty, No Way Home">
</p>
<p align="center">
  <img src=".github/images/incursion.jpg" width="48%" alt="The Incursion">
  <img src=".github/images/map.jpg" width="48%" alt="The city map">
</p>

## Layout

| Path | What it is |
|---|---|
| `index.html`, `front.js` | Front page: timeline and event sections |
| `map.html`, `map.js` | Fullscreen city map; pick an event to fly to its scene |
| `engine.js` | Shared renderer, cameras and scene cache |
| `lib.js`, `city-detail.js` | City rendering: buildings, streets, trees, land and water |
| `landmarks.js`, `towers.js`, `characters.js` | Models: landmarks, Stark/Avengers towers, character figures |
| `scenes.js`, `scenes/`, `rebirth43.js`, `expo2010.js` | The event dioramas |
| `mcu-sites.js` | The one list of MCU buildings on real lots by year (the Sanctum, the 200 Park Avenue towers), used by every scene and the map |
| `data.js` | Event list and write-ups |
| `data/` | The shared city built from NYC Open Data: `t/` tiles (detail, footprints, skyline, far boxes) read by `city.js`, `land.json`, and `s/rebirth43.json` for the 1943 waterfront |
| `tools/` | Python scripts that build `data/` from open-data downloads |
| `assets/` | Logo and icons |
| `site.css` | Styles |

## Run locally

```
python3 -m http.server 8616
```

then open http://localhost:8616/.

## Loading, caching, performance budget

- **Scene code loads on demand.** The pages load the shared kit only; `engine.js` loads a scene's own files
  (and `characters.js` / `chitauri.js`) just before that scene is built, and prefetches the neighbours'.
  A new scene file must be added to `NEED` in `engine.js` (and to `OWN` if only its file registers the key).
- **Caching.** `staticwebapp.config.json` makes HTML revalidate on every visit and lets scripts, styles and
  `data/` be cached for a year. The deploy workflow runs `node tools/stamp.mjs`, which adds each file's hash
  to its URL (`lib.js?v=…`, and `window.V616` for files loaded later), so a deploy still reaches everyone.
  Pages are committed unstamped (`node tools/stamp.mjs --clean` restores that form).
- **Budget.** `node tools/perf/run.mjs [keys…]` opens each scene in headless Chrome and checks triangles,
  draw calls and seconds-to-scene against `tools/perf/budget.json` (CI runs it on every pull request with
  software GL; frame rate is never checked). Budgets are kept per machine type: `local` (a Mac's GPU) and `ci`.
  Until a `ci` budget is seeded (`node tools/perf/run.mjs --ci --update` on Linux), CI checks triangles and
  calls against the Mac's. After an intended change, `--update [keys…]` rewrites the scenes it ran.

Data sources: NYC Open Data (building footprints, the NYC DCP 3D building model, planimetric roadbed and sidewalks, street trees). Not affiliated with Marvel or Disney.
