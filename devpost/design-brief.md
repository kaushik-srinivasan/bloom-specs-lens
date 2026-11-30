---
status: approved
---

# Design brief: Bloom

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
It's the second pour, about 1:05 into a V60 brew. My right hand is tilting the gooseneck kettle, my left is on the counter. Just above the rim of the dripper a thin glowing spiral slowly rotates, showing the circle to pour in; a ring around the dripper fills clockwise as the step's time runs out, with "pour to 150 g" written next to it; a faint line on the carafe shows roughly where the coffee level should be. As the step is about to end I hear a soft tick-tick and the ring turns amber, then a soft chime and the spiral fades: stop pouring. I never look away from the coffee bed.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free.
- Why it's better than the phone or laptop version: both hands are busy (kettle in one, the other steadying the dripper or scale). Today I squint at a phone timer propped against the wall and guess how much I've poured. On glasses the guidance sits right on the dripper (where to pour, how much, when to stop) while my eyes stay on the coffee bed.

## Product or overlay
- Type: overlay. It guides a real pour-over at a real dripper.
- What the real version would sense: where the dripper is. Bloom does **not** measure water. The amount is timer-driven: Bloom tells me the target and the pace, and I trust my scale.
- Stand-in for the preview: Bloom brings its own simple stand-in set: a virtual V60 cone on a carafe at real size (cone about 12 cm across the top, carafe about 15 cm tall), on a counter-height surface about 60 cm in front of the user and a bit below eye level. A "Place here" marker sits on it; pinching the marker anchors the ring, spiral, recipe card and everything else to the cone. (On real glasses this would be "look at the dripper and pinch once to drop an anchor", a "place brew here" step before picking up the kettle.)

## Where things live
- Where the user is looking during the main task: down at the coffee bed in the cone, about 60 cm away, a bit below eye level.
- Stand-in counter: counter-height surface (about 90 cm high (default)), about 60 cm in front of the user.
- Virtual V60 + carafe: on the counter; cone about 12 cm across the top, carafe about 15 cm tall.
- "Place here" marker: on the cone, shows before anything is anchored.
- Spiral: floating just above the rim of the cone, a thin glowing spiral about 8 cm across (default), slowly rotating, showing the circle to pour in.
- Progress ring: around the dripper at rim height, about 16 cm across (default), filling clockwise as the step's time runs out; turns amber near the end of a pour.
- Target label: next to the ring, e.g. "pour to 150 g", light text about 2 cm tall (default).
- Carafe line: a faint line on the carafe showing roughly where the coffee level should be for the current step.
- Recipe card: a small card next to the dripper (about 15 cm to the left (default)), with two big buttons "Light 15:250" and "Bold 18:270", a "demo speed" toggle, and one big "Start" button.
- Pause button: small and dim, off to the right side of the dripper (about 12 cm (default)).
- Done card: small card next to the dripper: "Done - 3:02" (actual total time) and a "Brew again" button.
- Edge arrow: a tiny arrow at the edge of the user's view pointing back to the dripper.

## Hands and input
- Place: pinch the "Place here" marker to anchor everything to the cone.
- Pick a recipe: pinch "Light 15:250" or "Bold 18:270" on the recipe card.
- Demo speed: pinch the toggle on the recipe card to run the timer 3x faster (a whole brew fits in about a minute).
- Start: pinch the big "Start" button with the free left hand, right before lifting the kettle.
- During the brew: no hands needed. Steps advance by themselves on the timer.
- Pause: pinch the small Pause button to freeze the ring and timer; pinch again to resume. Pause also offers a restart.
- Brew again: pinch on the Done card to return to the recipe card.
- Everything is a pinch with the free left hand. Targets are big and highlight when aimed at.
- Voice: none.

## Recipes
Timer-driven. Targets are what the user should have poured by the end of each pour.

**Light 15:250**
| Step | Time | Label |
|---|---|---|
| Bloom pour | 0:00-0:10 | pour to 50 g |
| Wait | 0:10-0:45 | wait - next pour (countdown) |
| Pour 2 | 0:45-1:15 | pour to 150 g |
| Wait | 1:15-1:30 | wait - next pour (countdown) |
| Pour 3 | 1:30-1:55 | pour to 250 g |
| Drawdown | 1:55-3:00 | wait (drawdown) |
| Done | 3:00 | Done - total time |

**Bold 18:270**
| Step | Time | Label |
|---|---|---|
| Bloom pour | 0:00-0:10 | pour to 60 g |
| Wait | 0:10-0:45 | wait - next pour (countdown) |
| Pour 2 | 0:45-1:15 | pour to 165 g |
| Wait | 1:15-1:30 | wait - next pour (countdown) |
| Pour 3 | 1:30-1:55 | pour to 270 g |
| Drawdown | 1:55-3:15 | wait (drawdown) |
| Done | 3:15 | Done - total time |

Demo speed runs all of these 3x faster.

## When things show
- Recipe card and Start: show only before the brew; once Start is pinched they fade out and are gone.
- During a pour step: spiral, ring and target label are bright; the carafe line shows. The ring turns amber and a soft tick-tick plays as the step is about to end (last 3 s (default)); then a soft chime and the spiral fades: stop pouring.
- Between pours (the bloom wait and the drawdown): the spiral disappears, the ring stays but dims, and the label switches to "wait - next pour 0:45" with a small countdown, so it's calm and nothing is required.
- Three seconds before a pour starts: tick-tick plays and the spiral fades in.
- Pause: always there during the brew, but small and dim.
- When the brew is done: everything clears except a little "Done - 3:02" card with "Brew again"; it fades after 20 seconds if ignored.
- If something needs attention out of view: if the user has turned their head away from the dripper when a pour is about to start, a small chime plays plus a tiny arrow at the edge of their view points back to the dripper.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Pinching "Place here" anchors the ring and recipe card on the virtual V60, and walking around (WASD) the ring stays on the cone at real size.
2. Pinching "Light 15:250" then "Start" fades the card and shows the spiral, a filling ring and "pour to 50 g" over the cone.
3. Between pours the spiral is hidden, the ring dims and the label shows "wait - next pour" with a countdown; 3 seconds before pour 2 the ticks play and the spiral fades back in with "pour to 150 g".
4. Turning the camera away from the dripper right before a pour shows the edge arrow and plays the chime.
5. After the drawdown, everything clears to a "Done" card with the total time and "Brew again", and pinching Brew again returns to the recipe card. Pause freezes the ring and timer and resumes them.

## Out of scope
- Recognizing a real dripper (the preview uses the virtual V60 stand-in and a "Place here" pinch).
- Measuring how much water was actually poured; Bloom is timer-driven and the user trusts their scale.
- Voice control.
- Saving recipes or brew history between sessions.
- Custom recipes beyond Light 15:250 and Bold 18:270.

## Risks and open questions
- Feel unproven: whether a rotating spiral and ring are readable over a real coffee bed with steam and a bright kitchen, and whether the tick-tick/chime is audible over a kettle pour. Only real glasses can answer this.
- Feel unproven: on real glasses, how steady the anchor stays on a real dripper during the brew.
- The additive display shows black as transparent; the spiral, ring and text must be bright and light-colored to read against a dark coffee bed.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
