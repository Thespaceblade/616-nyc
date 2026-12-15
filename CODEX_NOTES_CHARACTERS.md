# 616 NYC character pass

Open `characters-test.html` for the signature poses. The pose menu applies one pose to the whole gallery. Direct links such as `characters-test.html#weld` work too. Pause or scrub time, drag a tile to orbit, use Shift and the wheel to zoom, and choose **View backs** to inspect the reverse side. Playback starts paused when the browser requests reduced motion.

## Figure contract

`CH.figure(S, kind, x, z, { ry, y, scale, pose })` still returns the scene's root group. All 34 built-in IDs and the five previous poses remain available. Standing figures face local +Z with their feet near y = 0. A typical figure is about 1.85 m tall before scaling. The scene controls placement, travel and yaw. Motion below the root uses `S.up` and absolute seconds. The optional `phase` is a time offset in seconds.

The Expo wrapper can still extend `CH.kinds` and replace `CH.figure`. The torso, legs and hand groups retain the nesting it uses for markers. Once the wrapper bakes a suit, the markers stay with the baked pose.

## Poses and attachments

| Pose | Figure action |
| --- | --- |
| `swing` | One high grip, banking torso and independently tucked knees. Use `carry: true` to bring the free arm in. |
| `web-pull` | Both arms spread, elbows pulling in, shifting hips and a small tremor under load. |
| `weld` | Hover, one extended palm, lit repulsor and pulsing boot jets on Iron Man. The base Iron Man uses XLVI-style detailing in this pose. |
| `hover` | Vertical drift, bent knee and balancing hands. |
| `throw` | Windup, release and follow-through. Cap's shield and armored Thor's hammer return to the grip. |
| `cast` | Alternating reaches with rotating spell circles and luminous rims on the hands. |
| `shoot-bow` | Staggered stance and draw cycle. The three archer costumes include moving strings and a visible shot. |
| `punch` | Windup, torso rotation, forward strike and recovery on a 2.4-second cycle. |
| `fall` | Off-axis roll, spread arms and scissoring legs. |

For moving attachments, `figure.rig.hands[0]` is on the negative-X side and `[1]` is on the positive-X side in the rest pose. The raised swing hand and welding palm use index 1. The rig also exposes the head, trunk, body, arms, legs, knees, feet, wings and tentacle pivots. The shadow-burn decal has no rig.

Supply `targets` to draw straight webs or a weld beam. Each entry is an Object3D in the scene or a Vector3 in figure-local coordinates. Leave the array out when the scene draws its own lines. Update moving anchors before the figure update. The gallery uses local targets to demonstrate the poses without staging a scene.

```js
const peter = CH.figure(S, 'spiderman-homecoming', x, z, {
  y, scale: 2, pose: 'web-pull', targets: [leftAnchor, rightAnchor]
})
const suit = CH.figure(S, 'ironman', x, z, {
  y, scale: 2, pose: 'weld', targets: [null, seamAnchor]
})
```

The standard Iron Man remains Mark VII-style outside the welding pose. Pass `armor: 'xlvi'` for the same detailing in another pose. `ironman-mk50` retains the darker shell and triangular reactor. Use `externalArms: true` for Doc Ock if the scene already supplies the four mechanical arms.

## Model details and checks

The figures use tapered limb profiles, rigid two-link arms and separate hip, knee and ankle pivots. Curved shells give the visors, lenses, armor, robe panels and shield depth. The back views include suit emblems, shoulder plates, folded cloth and layered wings. Faces stay stylized and anonymous. Cloth billow and the action cycles are procedural. Extreme pose and costume pairings can still intersect. The gallery keeps the figure in view while released arrows travel beyond the tile.

- Node syntax checks passed for `characters.js` and the inline gallery script.
- Three.js r147 with a stubbed canvas passed 476 built-in figure and pose combinations at ten times each. Checked geometry, transforms, arm lengths, root placement and moving tether endpoints. All three Expo wrapper IDs passed hand-marker and geometry checks in stand, fight and fly.
- The gallery ran all 55 tiles in signature mode and each of the 14 pose modes with a stubbed renderer. Software projections were used to inspect representative silhouettes from multiple angles.
- The 23 registered builders with local scene data ran three updates using the base scene registry plus Rebirth and Expo. This included the base Liberty builder. The separate Liberty rewrite and in-progress scene files were outside this check.
- Live browser access was unavailable. WebGL shading, shadows, effect blending and frame rate remain unverified.
