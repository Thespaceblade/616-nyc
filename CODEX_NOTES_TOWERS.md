# 616 NYC · 200 Park Avenue

Open [the tower preview](towers-test.html) with access to jsDelivr. Drag to orbit, scroll to zoom, or select a tower to frame its crown. The controls switch between day and night and between all three Stark sign states.

All four models share a stepped podium over the viaduct, the elongated octagonal MetLife slab and a curved support that sweeps out under the deck. The models use procedural geometry and window textures. The reference images below are only for comparison.

| Variant | Mesh triangles | Details |
| --- | ---: | --- |
| [Stark 2012](https://www.fancypantshomes.com/wp-content/uploads/2020/10/stark-tower-destroyed-in-the-avengers-movie.jpg) | 61,750 | Horizontal STARK letters, bronze fins, stepped curved glass, a terrace bar, a circular pad with suit-removal tracks and an optional reactor. |
| [Avengers](https://movieplayer.net-cdn.it/t/images/2015/03/05/schermata_2015-03-05_alle_095534_png_960x0_crop_q85.jpg) | 63,008 | Blue glass, a swept roof, a raised A and ring, and a glazed bridge over the open Quinjet hangar and landing deck. |
| [Watchtower](https://images.thedirect.com/media/photos/watchtower.png) | 60,796 | Dark glass, horizontal louvers, exposed crown framing and an observation terrace. The old branding is gone. |
| New Avengers | 60,796 | Watchtower geometry with brighter gallery windows and ice-blue light along the roof and frame. No new logo. |

Counts exclude the reactor glow sprite and preview scenery. With the reactor on, Stark drops to 60,064 triangles with the surviving A and 59,632 with no letters.

## 2012 corrections

I used the [aerial shot of the intact tower](https://i0.wp.com/mculocationscout.com/wp-content/uploads/2021/01/avengers_044-starktower.jpg) to redraw STARK across the landing-deck edge. The letters lean forward, the T has a separate stem and the A has an extended left leg. The battle damage leaves that same A in place. I kept readable lettering on both long faces for the site's opposing camera angles.

The support curves farther under the sign, the vertical fins are wider and the sloped glass now steps back in two sections. I reduced the reactor cap, enlarged the circular landing target and shortened the tracks to meet it. The Stark preview frames the deck from above. The portal and scene files are unchanged.

## Checks and limits

Node syntax checks passed. I checked the meshes, confirmed that the surviving A matches the full sign vertex for vertex, and ran one update of the battle, heist, damage, Ultron and Void scenes. I inspected software projections and tested the preview controls with Three.js r147 and a simulated renderer. Live WebGL reflections, shadows and exposure remain unverified.

Dimensions are estimates. The main deck stays near 205 m and the reactor reaches 270 m to fit the existing scenes. The rear elevations, hangar interior, bar fittings and New Avengers lighting are interpretations.
