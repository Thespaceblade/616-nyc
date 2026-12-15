# 616 NYC

An unofficial fan anthology of the MCU's New York: 21 events from 1943 to the present, each staged as a looping 3D diorama on a model of the real city.

- `index.html`: front page with the timeline and event sections
- `map.html`: fullscreen city map; pick an event to fly to its scene
- `data/`: city model built from NYC Open Data (building footprints, the DCP 3D model, roadbed, sidewalks, street trees)
- `scenes/`, `scenes.js`, `rebirth43.js`, `expo2010.js`: the event dioramas
- `lib.js`, `city-detail.js`: shared city rendering; `towers.js`, `characters.js`, `landmarks.js`: models
- `tools/`: Python scripts that build `data/` from the open-data downloads
- `tools/loop/`: the build-and-review loop used with Codex (astra); paths inside point at a local scratch folder

Run it with any static server from this folder, for example `python3 -m http.server 8616`, then open `http://localhost:8616/`.

Not affiliated with Marvel or Disney.
