# CLAD build report (first build session)

Bloom is built and the project is saved. It covers the brief's full flow: place the anchor, pick a recipe, brew on the timer, pause, finish, brew again. All 5 done criteria pass as LEAF tests in the preview, but through an in-Lens test runner rather than the LEAF panel (see "LEAF tests" below).

## What was built
- **Stand-in set (built from simple shapes in code, no generation tools):** a counter, a 15 cm glass carafe and a 12 cm V60 cone with a coffee bed, about 60 cm in front of you.
- **"Place here" marker:** a pulsing ring above the cone that grows when aimed at. Pinching it anchors everything to the cone.
- **Recipe card**, about 15 cm left of the dripper: "Light 15:250" and "Bold 18:270" buttons (only one stays selected), a "demo speed 3x" switch and a big Start button. It shrinks away when you press Start.
- **During the brew:**
  - A thin cyan spiral rotates just above the rim.
  - A 16 cm ring fills clockwise and turns amber, with tick-tick, in the last 3 s of a pour. A chime plays and the spiral fades when the pour ends.
  - The label reads "pour to 50 g" plus a countdown.
  - A faint line on the carafe shows roughly where the coffee level should be.
  - Between pours the spiral hides, the ring dims and the label reads "wait - next pour 0:xx". Three seconds before the next pour it ticks, the spiral fades back in and the label shows the next target.
- **Pause:** a small, dim button to the right. It freezes the ring and timer, and offers Restart while paused.
- **Edge arrow:** a small amber arrow at the edge of your view, plus an attention chime, if you've looked away from the dripper just before a pour.
- **Done card:** "Done - m:ss" and "Brew again". It fades after 20 s if ignored.
- **Sounds:** `tick.wav`, `chime.wav` and `attention.wav`, generated locally as soft sine tones and imported into `Assets/Audio/`.

## Scene structure
- `StandIn_V60 (preview stand-in)` runs `StandInV60.ts`, which builds Counter, Carafe and V60Cone. On real glasses you would delete it.
- `Bloom` runs `Bloom.ts`, which builds PlaceMarker, the three audio players, and BrewAnchor. BrewAnchor holds the spiral, progress ring, carafe line, target label, recipe card, pause controls and Done card. EdgeArrow sits under the camera.
- `LeafRunner` is the in-Lens test runner. It is saved **disabled**, so it does nothing until you enable it.
- Scripts are in `Assets/Scripts/` (`Bloom.ts`, `StandInV60.ts`, `BloomLayout.ts`); materials are in `Assets/Materials/`.

## LEAF tests (`Assets/Tests/`) — 5/5 pass

| # | Criterion | Result |
|---|---|---|
| 1 | Place here anchors the ring and card on the cone; the ring stays put at the same size after moving the camera | PASS |
| 2 | Light → Start: card shrinks away, spiral shows, ring fills, "pour to 50 g" | PASS |
| 3 | Between pours: spiral hidden, ring dimmed, "wait - next pour 0:22"; 3 s before pour 2: ticks, spiral back, "pour to 150 g" | PASS |
| 4 | Looking away before a pour shows the edge arrow and plays the chime once | PASS |
| 5 | Pause freezes the ring and timer, resume continues; Done card shows "Done - 3:03" (3:00 brew + pause); Brew again returns to the recipe card | PASS |

- **Real pinches vs shortcuts:** all button presses are real simulated pinches. Two kinds of shortcut were needed. A test-only speed-up runs the 3-minute brew in seconds. LEAF can't move the camera, so the "walk around" and "look away" steps move the camera directly.
- **No criterion is left without a test.** The sounds are checked by counting each time one plays; nothing checks that they're audible.

## Choices I made
- **LEAF plugin not trusted:** when the tests started, Lens Studio asked to give LEAF's editor plugin access to your file system, the asset library and push-to-device. That's your decision, so I closed the dialog without trusting it. That's why the tests run inside the Lens instead of the LEAF panel. To use the panel later, trust the plugin and add a `LeafIndex` object to the scene.
- **To re-run the tests:** enable `LeafRunner`, run the Lens, and look for the `LEAF_SUMMARY` line in the log. Disable it again before shipping.
- **Counter height:** the counter top is 45 cm below eye level rather than the 90 cm-high default, so the whole set is in view without looking far down.
- **Unlit stand-in:** with normal lighting, the faces turned away from the light rendered black, which is invisible on the additive display. The stand-in is now unlit with the shading painted into its colours.
- **Fixed cards:** the cards are plain fixed panels, not draggable windows. They turn to face you but stay anchored by the dripper.
- **After the Done card fades** the Lens goes back to the recipe card, so the view is never empty.
- **Done time** counts the brew clock plus any time spent paused.

## Fixed after the first test run
- The Done time multiplied paused time by the brew speed. It now shows real pause time.
- Placing the anchor cut off the end of the pinch on the marker. The marker now disappears a quarter-second later.

## Known issues
- I couldn't drive pinches with the preview's own interaction tool; it kept timing out, so all interaction testing went through LEAF.
- Using that tool added `AiPreviewAgentInspect`, `AiPreviewAgentInteract` and `Bitmoji 3D` to `Packages/`. I deleted the helper object it put in the scene but left the packages; you can remove them.
- I only checked the brew screen by screenshot. The spiral height was lowered afterwards and not re-checked visually.
- Lens Studio logs harmless text-batching warnings.
- From your eye height the flat spiral and ring are seen at a shallow angle. Whether they're readable over a real coffee bed, and whether the ticks can be heard over a kettle, can only be judged on real glasses.
