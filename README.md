# Bloom - a pour-over coach that keeps your eyes on the pour (SPECS)

Bloom is a Lens for Snap SPECS that coaches a V60 pour-over right on the dripper.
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
- **Look away and it calls you back.** If you've turned away just before a pour, a chime plays and a small arrow
  at the edge of your view points back to the dripper.
- **Done.** Everything clears to a "Done - 3:02" card with "Brew again".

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
(`StandIn_V60 (preview stand-in)`: counter, carafe, a 12 cm V60 cone and a gooseneck kettle built from simple shapes).
On glasses you would delete it and pinch "Place here" on your real dripper. Bloom doesn't measure water:
it shows the target and the pace, and you check your scale.

## How it was made

1. **Planned** with the Devpost Learn `plan-lens` skill: an interview that checked the idea against AR design habits
   and the preview's limits. Output: [`devpost/design-brief.md`](devpost/design-brief.md)
   (interview log: [`devpost/plan-lens-transcript.md`](devpost/plan-lens-transcript.md)).
2. **Built** by a coding agent through Snap's CLAD plugin and the Lens Studio MCP, from the brief, in Lens Studio 5.25.
   Build notes: [`devpost/build-report.md`](devpost/build-report.md).
3. **Iterated** (v1 timer -> v2 bigger + honest -> v3 coach) from what the preview and blind reviewers showed; v3 coach mode built by a CLAD run.
4. **Tested** with LEAF: 9 scenarios (5 done criteria + coach fill, slower, centre, stop) - all pass (`Assets/Tests/`).

## Run it

Open `Bloom.esproj` in Lens Studio 5.25+, set the Preview to SPECS, and use the mouse as your pinch:
click "Place here", pick a recipe, toggle demo speed if you like, then Start.

## Project layout

- `Assets/Scripts/Bloom.ts` - brew state machine, UI, anchoring, audio cues, edge arrow
- `Assets/Scripts/StandInV60.ts` - preview stand-in set
- `Assets/Scripts/BloomLayout.ts` - sizes and positions
- `Assets/Audio/` - tick, chime and attention tones (generated locally as sine tones)
- `Assets/Tests/` - LEAF scenarios and runner
- `devpost/` - planning documents

Built with AI-assisted coding tools. Starter: Lens Studio SPECS Base Template (Interaction Kit, UI Kit).
