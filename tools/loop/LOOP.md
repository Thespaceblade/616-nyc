# Claude <-> astra review loop (user asked: bounce off each other until one runs out; movie accuracy first)
Order: fabric, characters(resume), towers(resume), liberty(resume), battle, sanctum(+sanctumToday), village, ferry, coney, reveal, bridge, times, harlem, rockefeller, gargantos, thor, heist, ultron, void, grc, kitchen, josie, expo, rebirth
Each pass: `python3 step.py new <name>` or `python3 step.py resume <name> <notes.md> <png...>` as a run_in_background Bash task. It waits through usage limits itself.
On completion: read <name>-last.md; node --check files; add script tag if a new file appeared outside scenes/; open http://localhost:8616/map.html#<key> in tab-2 (always pass tabId), hide #panel and .strip, screenshot 3-4 angles (swing/orbit + close zoom), check console errors.
Compare with the film (web search stills/descriptions when unsure). Write notes-<name>-<round>.md: concrete, prioritised fixes (accuracy first, then detail, then bugs). Save screenshots as PNG to astra/shots/ and pass them with -i.
Stop a scene after it holds up (usually 2-3 rounds), then start the next job. Fabric review: check several scenes (battle, sanctum, times, kitchen).
Resume prompts start with: "Review round N from Claude (screenshots attached):"
Screenshots: `astra/shoot.sh <scene> <name> <azimuth rad> <zoom factor> <elevation rad> [...]` -> astra/shots/<scene>-<name>.png (headless Chrome via shot.html, ~30 s each). Typical set: home 0 1 0, left -0.7 1 0, right 0.7 1 0, close 0 0.45 0.1, high 0 1.3 0.35. Read the PNGs to review, pass them to astra with -i.
shot.html is dev-only: exclude it (and towers-test.html, characters-test.html, CODEX_NOTES*.md) from publish.
Already noticed for rebirth's polish round: some cars read 1950s, not 1943; the lab cutaway sits in the street in front of the shop rather than under/behind it.
