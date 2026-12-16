# 616 NYC

An unofficial fan anthology of the MCU's New York: every event from 1943 to the present, each staged as a looping 3D diorama on a model of the real city.

Live at **https://616nyc.jasonindata.com** (Azure Static Web Apps, deployed from `main`).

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

Data sources: NYC Open Data (building footprints, the NYC DCP 3D building model, planimetric roadbed and sidewalks, street trees). Not affiliated with Marvel or Disney.
