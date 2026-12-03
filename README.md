# Bloom - a pour-over coach that keeps your eyes on the pour (SPECS)

Bloom is a Lens for Snap SPECS that coaches a cone-dripper pour-over right on the dripper.
When you make pour-over, one hand holds a gooseneck kettle and the other steadies the dripper,
and your eyes need to stay on the coffee bed. Bloom puts the guidance where you are already looking:

- **Place once.** Look at the dripper and pinch "Place here". A ring locks onto the rim.
- **Pick a recipe.** Light 15:250 or Bold 18:270 on a small card beside the dripper (plus a 3x demo-speed switch).
- **Coach mode (default): grab the kettle and pour.** Where the spout is over the cone and how low you hold it drive a flow model; the ring fills from *estimated* grams ("~120 g (est.)") and live cues say **centre**, **slower / faster** and **stop** (chime + green ring) at the target. In the preview the mouse grab stands in for the tracked hand.
- **Show-me mode: pinch Start and watch.** A stand-in kettle tilts over the cone and pours on its own. Each pour shows a slowly rotating spiral above the rim (where to pour),
  a ring that fills clockwise as the step's time runs out, and the target ("pour to 150 g").
  A faint line on the carafe shows roughly where the coffee level should be.
- **Ears, not eyes, for timing.** Tick-tick and an amber ring in the last 3 s, then a chime: stop pouring.
  Between pours the spiral hides, the ring dims and the label counts down to the next pour.
- **Look away and it calls you back.** If you've turned away just before a pour, a chime plays and a large amber arrow
  labelled "dripper" points back to it.
- **Done.** Everything clears to a "Done - 3:01" card on the dripper with "Brew again".

## A pace guide, not a scale

Bloom doesn't weigh water. Coach mode estimates grams from spout height and time and labels them "(est.)"; you check your own scale,
the way most people brew with a phone timer today. Next step: pair a Bluetooth coffee scale so the ring fills from real weight.

## Recipes

| Step | Light 15:250 | Bold 18:270 |
|---|---|---|
| Bloom pour | 0:00-0:10 to 50 g | 0:00-0:10 to 60 g |
| Wait | to 0:45 | to 0:45 |
| Pour 2 | 0:45-1:15 to 150 g | 0:45-1:15 to 165 g |
| Wait | to 1:30 | to 1:30 |
| Pour 3 | 1:30-1:55 to 250 g | 1:30-1:55 to 270 g |
| Drawdown | to ~3:00 | to ~3:15 |

## Preview stand-in

Lens Studio's preview can't see a real dripper, so the project includes a stand-in set
(the `StandIn_V60` scene object - an internal name: counter, carafe, a 12 cm cone dripper and a gooseneck kettle built from simple shapes).
On glasses you would delete it and pinch "Place here" on your real dripper. Bloom doesn't measure water:
it shows the target and the pace, and you check your scale.

## How it was made

1. **Planned** with the Devpost Learn `plan-lens` skill: an interview that checked the idea against AR design habits
   and the preview's limits. Output: [`devpost/design-brief.md`](devpost/design-brief.md)
   (interview log: [`devpost/plan-lens-transcript.md`](devpost/plan-lens-transcript.md)).
2. **Built** by a coding agent through Snap's CLAD plugin and the Lens Studio MCP, from the brief, in Lens Studio 5.25.
   Build notes: [`devpost/build-report.md`](devpost/build-report.md).
3. **Iterated** from what the preview and blind reviewers showed (8 build passes):
   - v1 timer (passes 1-3): spiral, fill ring and target label on the dripper; ticks + chime; look-away arrow; framing and bright Prism buttons for the
     narrow SPECS field of view; Evening Room preview (CLAD builds, 5 LEAF tests).
   - v2 bigger + honest (pass 4): larger ring and text, stand-in kettle pours into the cone, coffee rises
     in the carafe, "pace guide, not a scale" labels (hand edits checked by a CLAD pass).
   - v3 coach (pass 5): grab the kettle (Interaction Kit), flow model from spout height, ring fills from estimated grams,
     cues centre / slower / faster / stop, "show me" auto mode (CLAD run; 9 LEAF tests).
   - v3.1 readability (pass 6-7): copper kettle, cyan carafe, unclipped button labels, thicker water stream.
   - v3.2 polish (pass 8): "pouring..." until the first ~5 g (no jumpy early numbers), Done card on the dripper, 2x look-away
     arrow with a "dripper" label, stream splash (CLAD run; LEAF 9/9 re-run).
4. **Tested** with LEAF: 9 scenarios (5 done criteria + coach fill, slower, centre, stop) - all pass in the preview
   (`Assets/Tests/`; the scene's `LeafIndex` object runs them).

## Run it

Open `Bloom.esproj` in Lens Studio 5.25+, set the Preview to SPECS, and use the mouse as your pinch:
click "Place here", pick a recipe, toggle demo speed if you like, then Start.

## Project layout

- `Assets/Scripts/Bloom.ts` - brew state machine, UI, anchoring, audio cues, edge arrow
- `Assets/Scripts/StandInV60.ts` - preview stand-in set (cone dripper, carafe, kettle; the file name is internal)
- `Assets/Scripts/BloomLayout.ts` - sizes and positions
- `Assets/Audio/` - tick, chime and attention tones (generated locally as sine tones)
- `Assets/Tests/` - LEAF scenarios and runner
- `devpost/` - planning documents

Built with AI-assisted coding tools. Starter: Lens Studio SPECS Base Template (Interaction Kit, UI Kit).
