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

## Iteration 2 (framing, readability, preview environment)

All four fixes are in, all 5 LEAF tests still pass, and the project is saved. I checked the framing by clicking through Preview 1 with the real mouse at the default camera pose. I captured it before placing, after placing, during a wait and during pour 2.

**1. Framing**
- **Why it was cramped:** Preview 1 only shows about 33° across (portrait panel, SPECS 27 view). At your suggested 22 cm offset and 85 cm distance, the card would still have sat on the edge.
- **New layout:** the set is now 100 cm in front of you. The cone rim is 30 cm below eye level, about 5° below the centre of the view. The counter top is 55 cm below eye level.
- **Card:** narrowed to 15 cm wide and moved to 18 cm left of the dripper. In my captures it sits fully in view on the left, with a small margin.
- **Pause:** 17 cm right of the dripper and fully visible. It still turns to face you, like the card.
- **Label and countdown:** moved to sit centred above the ring, facing you.
- If you make the Preview panel wider, everything gets more room. If you make it narrower, the card will reach the left edge again.

**2. Readability**
- **Text:** text rendered about half the size I'd assumed, so all text is now 1.8× bigger. In the pour screenshot, "pour to 150 g", the countdown, the card buttons and "Place here" all read clearly.
- **Ring:** 1.2 cm wide instead of 0.7 cm.
- **Spiral:** twice as thick, near-white cyan, with a wider halo.
- **Tilt:** the ring and spiral now tilt 16° toward you so they don't flatten into a thin line from eye height. They're still centred on the dripper.
- **Buttons:** they now use UIKit's bright "Prism" style. The default dark buttons were nearly invisible on the additive display; the selected recipe now highlights clearly.
- **Demo-speed switch:** also switched to Prism style, but it's still faint and small on the card.

**3. Preview environment:** Preview 1 is now set to **Evening Room**, an indoor living room. There was no kitchen scene. Its dim light makes the glowing guidance stand out.

**4. LEAF tests:** all 5 pass, in both Preview 1 and the hidden test preview. The test runner is disabled again, so the Lens starts normally on "Place here".

**Things you'll notice while recording:**
- In Preview 1, each button sometimes needs two clicks: the first only moves the cursor onto it, the second presses it.
- A small grey dot sometimes shows above the cone. I believe it's the hand-interaction cursor, not part of Bloom, but I didn't confirm it.

## Iteration 3 (off-view edge arrow)

1. **Fixed:** the edge arrow is now twice as big, bright amber and gently pulsing, with an upright "dripper" label under it. It now sits about 7° in from the centre on the side toward the dripper (it was ~12°, which put it outside the display). Only `Bloom.ts` changed.
2. **When it shows:** for as long as the dripper is out of view while a pour is starting or running (it used to show only for the first 4 s of a pour). It hides once the dripper is back in view, and the attention chime still plays.
3. **Checked visually:** I turned the hidden test preview 35° right just as pour 2 started, and the arrow and label were clearly visible. That preview uses the Sunlit Room rather than your Evening Room, and I didn't re-check it in your Preview 1 panel.
4. **LEAF:** the attention test passes (dripper out of view, arrow shown, chime played once, arrow hidden on looking back), and so does placement. LeafRunner is disabled again.
5. **Saved.** Lens Studio had been restarted outside this session, which made the first recompiles time out; it compiled cleanly once it finished starting up.

## Iteration 4 (hand edits + short CLAD pass)

Hand-edited after reviewer feedback: stand-in gooseneck kettle that tilts and pours a water stream into the cone (StandInV60.ts, starting from a draft an earlier CLAD run produced), coffee rising in the carafe from a pace model (pouredG/totalG in Bloom.ts), 50% wider ring, larger labels, pour sub-line "pace +X g in m:ss", and "pace guide, not a scale" on the recipe card.

Then a CLAD pass via the Lens Studio MCP:

All 5 LEAF tests pass in Preview 1, and the project is saved and back on "Place here" with LeafRunner disabled.

- **Compile:** both of your edited scripts compiled cleanly with no errors, so there was nothing to fix there.
- **Kettle pour, in `StandInV60.ts`:** in Preview 1 the spout hung about 6 cm above the cone, and the kettle body ran into the "pace" sub-line. I lowered the spout tip to about 3.5 cm above the rim, moved it 2.5 cm right (still inside the cone) and reduced the tilt from 40° to 30°. Now the stream drops into the cone and the kettle no longer covers the label text, though it clears the end of "0:20 left" by only a few pixels.
- **Kettle at rest:** it sat behind the Pause button, so I moved it 8 cm further right (+27 cm from the dripper).
- **Coffee and card:** the coffee band is visible at the carafe base during pour 2. The recipe card text, including "pace guide, not a scale", stays inside the card. The set framing is unchanged.
- **Bloom label:** the first wait now reads "wait - let it bloom" and the second still reads "wait - next pour". I updated the LEAF assertion to match.
- **LEAF:** `LEAF_SUMMARY bloom-1-place=PASS bloom-2-start=PASS bloom-3-between-pours=PASS bloom-4-attention=PASS bloom-5-pause-done=PASS`. The Logger also shows the usual harmless text-batching warnings.
- **Visual check:** to hold the preview mid-pour, I added a temporary auto-brew script. It's now deleted from both the scene and `Assets/`.

## Iteration 5 (v3: pour coach, not a timer)
- **Grab-to-pour kettle:** the stand-in kettle has an IK Interactable + InteractableManipulation (rotation/scale off). In Preview the mouse grabs it, standing in for the hand on the real kettle. It tilts by itself when the spout is over the dripper; the lower the spout (2-12 cm above the rim), the steeper the tilt and the faster the flow (12 -> 2 g/s). The stream comes from the spout only while pouring. On release it returns to rest.
- **Flow model:** in coach mode the estimate is the integral of flow while the stream lands in the cone. The ring fills from estimated grams toward the step target, with the sub-line "~120 g (est.) · 0:12 left" ("grab the kettle" before you start). At the target you get a chime, the label "stop" and a 1.5 s green ring. The time-based amber/ticks at the end of each step remain.
- **Cues** next to the spiral, one at a time, only while pouring: "slower" (> pace +30%), "faster" (< -30%), "centre" + arrow (> 2.5 cm off centre; the spiral turns amber), "stop". Debounced 0.4 s; when corrected a cue dims, then fades after 1.5 s.
- **Card toggle:** "coach my pour" (default) vs "show me (auto)", which is the old automatic kettle with a time-driven ring.
- **Readability:** card hint, countdown/sub-line, Pause/Restart, demo-speed and edge-arrow labels are 1.3x and brighter; the stand-in is ~12% brighter. Pause moved to the left of the dripper because the held kettle now occupies the right. The label was nudged 4 cm left so the kettle doesn't cover it.
- **Preview assists (honest):** a mouse has 2 DOF, so the held kettle is kept on the vertical plane through the dripper (left/right = centring, up/down = flow) and clamped to within reach of the dripper. On device, the hand would supply the third axis. Bloom still has no scale: grams are an estimate from spout height, and how well that tracks a real kettle is feel-unproven.
- **LEAF 9/9 PASS in Preview 1:** the original 5 (run in "show me", with the mode chosen by a real pinch on CoachToggle) plus coach-fill, coach-slower, coach-centre and coach-target. coach-fill does a real IK drag (grab -> move -> release -> back to rest), but positioning the spout precisely uses a hold hook (`standIn.holdTipAt`), because LEAF's drag can't aim at a world point.
- **Real mouse check in Preview 1 (screenshots):** dragging the kettle over the cone poured (~20 g, then ~150 g in pour 2), and "centre" + arrow + amber spiral, "slower", and "stop" + chime at 149.5 g all appeared.

## Iteration 5.1 (hand edits after reviewer feedback)

- Stand-in colours: copper gooseneck kettle, cyan-tinted carafe glass, brighter counter (they read as grey on the additive display).
- Button labels render on top of the Prism glass (`depthTest = false`, z 1.0) - fixes the clipped "Pause" label.
- Final demo takes recorded in one continuous run in the Lens Studio preview (coach mode at real speed; show-me mode from placing to Done).
