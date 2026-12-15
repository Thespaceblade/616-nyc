# 616 NYC model pass

The Sanctum has a rusticated street level, carved entrance, iron stoop rails, dormers and a layered circular window. The tower uses offset elliptical floors with raised lettering, a landing deck and a rooftop reactor. Liberty has a stepped pedestal, sculpted drapery, a tablet and a seven-ray crown in both finishes. I also added architectural trim, vehicle details, segmented armor, and instanced tentacles and suckers.

`characters.js` supplies all 22 requested kinds and five static poses. The heads are stylized, with no actor likenesses. The Void has curling tendrils and drifting smoke. The victim decal lies flat. Costume variants outside the requested list use the site's existing fallback to the base kind.

Open `characters-test.html` with access to jsDelivr for three.js r147. Drag a tile to orbit, use Shift and the wheel to zoom, and use the pose menu to reload the figures.

## Measured triangles

Counts include instanced copies and exclude sprites, points, test floors and shadow passes. Counts for variable inputs use the test page examples.

| Model | Triangles |
|---|---:|
| Sanctum | 19,708 |
| Tower with STARK | 46,052 |
| Tower with A | 45,872 |
| Tower without letters | 45,824 |
| Grand Central and viaduct | 15,262 |
| Chrysler | 58,578 |
| Liberty, either finish | 16,120 |
| Portal | 64 |
| Leviathan, all 34 sections | 9,684 |
| Swarm of 12 | 3,360 |
| Vintage car | 5,160 |
| Drone | 400 |
| Unisphere | 33,544 |
| Ferry, one half | 12,876 |
| Washington Square Arch | 1,488 |
| Q-ship | 18,048 |
| Gargantos | 51,240 |
| Bus | 1,344 |
| Glass tower | 10 |
| Fire escapes, one 24 m building | 500 |

## Checks and limits

Node syntax checks passed for both scripts and the inline test script. Using three.js r147 with a stubbed canvas, I checked all 110 figure and pose combinations, all test models, 43 tile cameras and one update of all 26 current site scenes. I inspected selected silhouettes with a local software projection. The headless Chrome approval request failed. Actual WebGL shading, textures, shadow quality, smoke blending, interaction and frame rate still need a browser check.

## Costume pass

The gallery now lists 34 figure IDs. The 12 additions replace the earlier base-costume fallback for the requested variants. Use **View backs** to inspect the reverse side and the pose selector to check flight details. Heads remain neutral and stylized.

- **Spider-Man** — The default and Homecoming IDs intentionally share the Stark suit. The other six looks have distinct cloth, color blocking, lens frames and chest marks. Highlights include the homemade hood, goggles, wrist straps and sneakers, black Far From Home panels, metallic Iron Spider trim, outlined integrated emblem, Raimi silver seams and rear spider, and larger TASM 2 lenses. Mask seams have geometry. Red textile webbing uses color and bump maps.
- **Cap and Falcon** — Both Caps have leather accessories, helmet letters, raised stars, striped stomach panels and circular metallic shields. The 2012 cowl has wings. The earlier uniform has straps, pouches and tall boots. Sam has a blue star, white torso, goggles and layered multicolor metallic wings.
- **Iron Man** — Mark VII has a round reactor, red flight flaps, gold limb plates and illuminated palms and soles. Mark 50 has darker segmented armor, narrow gold piping and a six-sided triangular reactor.
- **Thor and Loki** — Mail sleeves, six discs, wrapped hammer grip, gold armor, green cape and curved horns distinguish the armored outfits. The custody outfit uses a muzzle and linked cuffs. The street versions have tailored coats, with jeans, an umbrella and a hip hammer for Thor.
- **Widow, Hulk, Abomination and archers** — Added wavy hair, zipper, buckle and wrist bands, deep green skin and torn purple hems, a hunched ridged body with pointed ears and spikes, and separate vest, jacket, bow and quiver treatments for Clint and Kate.
- **Mystics** — Strange has a folded high collar, clasps, wrapped wrists, layered blues, grey trousers, an amulet, silver temples and a small goatee. Wong has a bald head, dark robe layers and a contrasting sash.
- **Others** — Doc Ock has a harness, green coat, goggles and glowing three-pronged claws. Daredevil has chest plates and clubs. Bullseye has black tactical panels and a slung silhouette prop. Kingpin has a cane. Sentry has navy fabric, gold bands and an additive halo in flight. The Void has an unlit hood, tapered curls and drifting smoke.

### Limits and checks

The cloak and tendril geometry hold a wind-swept shape. Only the existing surrounding smoke drifts. The mirrored lenses use metallic shading without a live reflection probe. Weave, seams, hardware and emblems are stylized approximations. Costume and prop placement uses fixed pose anchors, so small intersections remain possible.

All 170 kind and pose combinations produced finite geometry and transforms with three.js r147. The 26 site scenes built and ran an update. A stubbed renderer checked 55 labeled tiles and both camera directions. Local geometry projections helped check silhouettes. Chrome approval failed, so live WebGL materials, reflections, shadows, aura and smoke blending remain unverified.
