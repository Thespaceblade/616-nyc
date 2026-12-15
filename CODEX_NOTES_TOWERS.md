# 616 NYC · 200 Park Avenue

Open [the tower preview](towers-test.html) with access to jsDelivr. Drag to orbit, scroll to zoom, or select a tower for a closer view. Choose day, golden hour or night and try all three Stark sign states.

All four models share a stepped podium over the viaduct, the elongated octagonal MetLife slab and a curved support that sweeps out under the deck. The models use procedural geometry and window textures. The reference images below are only for comparison.

| Variant | Mesh triangles | Details |
| --- | ---: | --- |
| [Stark 2012](https://www.fancypantshomes.com/wp-content/uploads/2020/10/stark-tower-destroyed-in-the-avengers-movie.jpg) | 61,750 | Horizontal STARK letters, bronze fins, stepped curved glass, a terrace bar, a circular pad with suit-removal tracks and an optional reactor. |
| [Avengers](https://movieplayer.net-cdn.it/t/images/2015/03/05/schermata_2015-03-05_alle_095534_png_960x0_crop_q85.jpg) | 63,008 | Blue glass, a swept roof, a raised A and ring, and a glazed bridge over the open Quinjet hangar and landing deck. |
| [Watchtower](https://images.thedirect.com/media/photos/watchtower.png) | 75,508 | Tapered dark glass blade, exposed upper steelwork, silver louvers, amber glazing and a clear helicopter deck. No Avengers insignia. |
| [New Avengers](https://images.thedirect.com/media/photos/a-tower.png) | 87,204 | Finished west blade and pale faceted glass spire, with a raised silver A over a deep red disc low on the shaft. |

Counts exclude the reactor glow sprite and preview scenery. With the reactor on, Stark drops to 60,064 triangles with the surviving A and 59,632 with no letters.

## 2012 corrections

I used the [aerial shot of the intact tower](https://i0.wp.com/mculocationscout.com/wp-content/uploads/2021/01/avengers_044-starktower.jpg) to redraw STARK across the landing-deck edge. The letters lean forward, the T has a separate stem and the A has an extended left leg. The battle damage leaves that same A in place. I kept readable lettering on both long faces for the site's opposing camera angles.

The support curves farther under the sign, the vertical fins are wider and the sloped glass now steps back in two sections. I reduced the reactor cap, enlarged the circular landing target and shortened the tracks to meet it. The Stark preview frames the deck from above. The portal and scene files are unchanged.

## Watchtower and New Avengers research

- **Thunderbolts* (2025)**. The [film still at MCU Location Scout](https://mculocationscout.com/2025/07/12/the-watchtower-mcu-location-scout/) and [opposite view](https://images.thedirect.com/media/photos/watchtower.png) show a dark fin separated from the silver tower, open framing, louvers under the deck, amber glass, angled command windows and a helicopter. I replaced the solid terrace furniture with a clear apron and steps, opened a gap beside the shaft and left the upper frame exposed on `watchtower`.
- **After the rebrand**. The [post-credits coverage](https://comicbook.com/movies/news/thunderbolts-asterisk-title-new-avengers-spoiled-marvel/) establishes the team's new headquarters. The [Marvel Studios trailer frames reproduced by The Direct](https://thedirect.com/article/marvel-studios-first-look-doomsday-new-avengers-logo) give a clearer exterior view. I used the [golden-hour aerial](https://images.thedirect.com/media/photos/a-tower.png) for the completed glazed silhouette and the [close-up](https://images.thedirect.com/media/photos/alogo1.png) for the 3D sign. The white A has a triangular opening, long descending leg and short left-pointing crossbar over a recessed red disc with a dark metal rim. It sits well below the deck. The 2015 tower keeps its blue, right-pointing A up by the hangar.
- **Placement and estimates**. The three connecting bridges, 116 m logo centre, deck markings and night lighting are estimates. I repeated the sign on the opposite face for the map camera. I found no clear evidence for extra antennas, a separate wordmark or a redesigned pad after the rebrand. The curving foreground building belongs to the surrounding city.

## West blade, crown and sign revision

The local screenshot and owner's still were unavailable. I used the owner's description and the published frames linked here. The dimensions are estimates for the site.

- **West blade**. The [aerial](https://images.thedirect.com/media/photos/a-tower.png) shows a separate dark glazed facade beside the silver shaft. I widened the blade from 10.1 m to 25 m at the podium roof, about 37% of the 67 m shaft width. Its twelve facets curve around the floor plan. The glass starts 4.8 m west of the shaft and tapers to a point at 285 m. The blade has reflective blue-black glass, projecting mullions and floor bands, and sparse lit offices. Its foot occupies the former west equipment bay.
- **Crown**. The [Watchtower side view](https://mculocationscout.com/2025/07/12/the-watchtower-mcu-location-scout/) shows exposed braces and partial glazing above the command room. I retained that construction detail for the Watchtower. New Avengers has two fully glazed points, with pale blue-grey glass on the main spire at 289 m.
- **Sign**. Following the [close-up](https://images.thedirect.com/media/photos/alogo1.png), I gave the A and its left-pointing crossbar deeper dark sides and a polished bevel. The silver face stands proud of the inset deep red disc and thin dark ring.
- **Podium**. [ILM supervisor Chad Wiebe](https://www.ilm.com/thunderbolts-marvel-chad-wiebe-interview-ilm/) says the film replaced the base on the same footprint. The visible floors beneath the logo look dark and reflective in the aerial. I retained dark glass and graphite piers on the shared podium for both variants. The surrounding buildings obscure street level, so the viaduct and lower footprint follow the site model.

## Checks and limits

`node --check towers.js` passed. Both revised meshes have finite coordinates, consistent face normals and no degenerate triangles. Geometry hashes for Stark and the 2015 Avengers tower matched the versions before this revision. I ran one update of the battle, heist, damage, Ultron and Void scenes. I inspected software projections from several angles and exercised the preview's lighting, sign selector and camera presets at desktop and phone sizes with Three.js r147 and a simulated renderer. Live WebGL reflections, shadows and exposure remain unverified.

Dimensions are estimates. The main deck stays near 205 m and the reactor reaches 270 m to fit the existing scenes. The rear elevations, hangar interior, bar fittings and New Avengers lighting are interpretations.
