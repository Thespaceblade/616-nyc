# 616 NYC map

I changed main.js, lib.js and site.css. The map now uses logarithmic depth, cooler haze and water, warm sunlight, dark shoreline edges and a textured, softened New Jersey outline. New Jersey still uses the coarse source boundary. The overview shares the event window textures, skips off-camera tiles and keeps the 12 m mobile cutoff. I also adjusted shadows, building bases, roof and courtyard handling, camera movement and label anchors.

The existing Python server on port 8616 served matching files. Both edited scripts passed node --check. With three.js r147 in Node, all 22,670 footprints passed roof area and winding checks, including 200 with holes. I exercised desktop and mobile fly-ins with a stub renderer. Browser access was unavailable, so I couldn't check WebGL output, flicker or frame rate.

During concurrent edits, landmarks.js had a local rim mesh hiding the rim function and an undefined D in the Sanctum glow. Battle, Damage, Ultron, Heist, Void, Sanctum and Thor fell back to neighborhood views. The overview kept the Sanctum model without its glow. The optional characters.js was incomplete, so I tested without it. I left those files untouched.
