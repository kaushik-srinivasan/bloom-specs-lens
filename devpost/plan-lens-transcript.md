# plan-lens interview transcript

Planning session run with the Devpost Learn `plan-lens` skill in a coding agent, inside this project folder. The learner's answers are quoted as given.

**Agent:**

You're all set: this is your Bloom SPECS project, Lens Studio is connected, and CLAD is installed.

Welcome to Learn AR with SPECS. As the concept video showed, a coding agent builds what you describe, so the more specific your description, the better your Lens. Instead of you writing that description, I'll interview you about your idea and check it against AR design habits and what Lens Studio's preview can do. Your answers become a design brief, saved to `devpost/design-brief.md`. Then you start a fresh chat, point CLAD at the brief, and it builds the Lens.

This takes about 20 to 30 minutes and six to eight questions. You make the decisions. I'll ask follow-ups and point out where an idea might fight the glasses or the preview. Speech-to-text helps.

**What would you like to make for glasses?** If you don't have an idea yet, tell me a bit about what you spend your time on.

**Learner:**

I want to make a pour-over coffee coach called Bloom. I make a V60 pour-over most mornings and the hard part is that both hands are busy: one holds a gooseneck kettle, the other steadies the dripper or the scale. Right now I squint at a phone timer propped against the wall and guess how much water I've poured. On glasses the guidance could sit right on the dripper: where to pour, how much, and when to stop, while my eyes stay on the coffee bed.

**Agent:**

That's a strong fit for glasses: both hands are busy, your eyes need to stay on the coffee bed, and the guidance belongs on the dripper itself rather than on a phone against the wall.

**Picture the moment Bloom is at its best, partway through a brew. What are you doing right then, and what exactly do you see on or around the dripper?**

**Learner:**

It's the second pour, about 1:05 into the brew. My right hand is tilting the kettle, my left is on the counter. Floating just above the rim of the dripper I see a thin glowing spiral that slowly rotates, showing me the circle to pour in, and a ring around the dripper that fills clockwise as the step's time runs out, with the target written next to it like "pour to 150 g". Under the dripper on the carafe there's a faint line showing roughly where the coffee level should be. When the step is about to end I hear a soft tick-tick and the ring turns amber, then a soft chime and the spiral fades: stop pouring. I never look away from the coffee bed.

**Agent:**

That's a vivid moment, and it already does the right things: the guidance sits on the thing it's about, timing is shown by a ring rather than numbers you have to read, and sound tells you when to stop so your eyes never move.

One thing to flag before we place anything. Bloom is an overlay on real objects (your dripper and carafe), but Lens Studio's preview can't recognize real things, and it can't measure how much water you've actually poured. So the Lens has to use a **stand-in**, a simple substitute for the sensing step, and build everything that happens after it for real. Also, the preview is a simulated room with no real coffee gear in it.

**How should Bloom learn where your dripper is? And in the preview, what should your spiral and ring sit on, since there's no real V60 there?**

**Learner:**

On real glasses I'd just look at the dripper and pinch once to drop an anchor there, a "place brew here" step before I pick up the kettle. For the preview, Bloom should bring its own simple stand-in set: a virtual V60 cone on a carafe, at real size (cone about 12 cm across the top, carafe about 15 cm tall), sitting on a counter-height surface about 60 cm in front of me and a bit below eye level. A pinch on a "Place here" marker anchors everything to it. The water amount is timer-driven: Bloom doesn't measure, it tells me the target and the pace and I trust my scale. I'm fine with that, it's how I brew today with a phone timer.

**Agent:**

That's a clean answer. Pinching to anchor is a standard interaction the preview handles well, the stand-in set is at a sensible size and distance, and timer-driven targets keep the demo honest.

Now the hands. Your right hand holds the kettle and your left is mostly free on the counter.

**After you've placed the brew, how do you act on Bloom with your hands? For example, how does the brew start, and what happens between pours: do the steps move on by themselves, or do you do something?**

**Learner:**

Before the brew there's a small recipe card next to the dripper with two big buttons: "Light 15:250" and "Bold 18:270", I pinch one to pick. Then one big "Start" button; I pinch it with my left hand right before I lift the kettle. After that the steps advance by themselves on the timer, no hands needed. There's one small "Pause" button that stays beside the dripper for when something goes wrong (also lets me restart). At the end there's a "Brew again" button. Everything is a pinch with my free left hand, nothing else. No voice.

**Agent:**

Good: a few big pinch targets, used only before and after the brew, with the timer doing the work in between. That suits messy hands.

**When should each thing appear, and when should it get out of the way?** Think about the recipe card, the Start and Pause buttons, the spiral, the ring and its label, and the carafe line, both during a pour and in the waiting time between pours.

**Learner:**

The recipe card and Start show only before the brew; once I hit Start they fade out and are gone. During a pour step: spiral, ring and the target label are bright, the carafe line shows. Between pours (the bloom wait and the drawdown) the spiral disappears, the ring stays but dims, and the label switches to "wait - next pour 0:45" with a small countdown, so it's calm and I know nothing is required of me. Three seconds before a pour starts I get the tick-tick and the spiral fades in. Pause is always there but small and dim, off to the right side of the dripper. When the brew is done, everything clears except a little "Done - 3:02" card with "Brew again", and that fades after 20 seconds if I ignore it. If I turn my head away, a small chime plus a tiny arrow at the edge of my view points back to the dripper when a pour is about to start.

**Agent:**

That's thoughtful timing: bright when you need to act, dim and calm when you're waiting, and a chime plus an arrow if you look away. Off-view hints like that work in the preview too, since you can turn the camera away with the mouse.

The ring, the label and the ticks all depend on the actual recipe, so CLAD needs the schedule.

**Walk me through the steps of one brew, say "Light 15:250": each pour's start time, its target in grams, and how long the waits are. And how does "Bold 18:270" differ?**

**Learner:**

Light 15:250: Bloom pour 0:00-0:10 to 50 g; wait until 0:45. Pour 2 from 0:45 to 1:15, to 150 g. Wait until 1:30. Pour 3 from 1:30 to 1:55, to 250 g. Drawdown until about 3:00, then done.
Bold 18:270: Bloom pour 0:00-0:10 to 60 g; wait until 0:45. Pour 2 from 0:45 to 1:15, to 165 g. Wait until 1:30. Pour 3 from 1:30 to 1:55, to 270 g. Drawdown until about 3:15, then done.
For the demo video it would be great to have a "demo speed" toggle on the recipe card that runs the timer 3x faster so a whole brew fits in about a minute.

**Agent:**

That's a complete schedule, and your best moment (1:05, mid-way through pour 2) fits it. The demo-speed toggle is a smart call for the video: at 3x, the Light brew runs about a minute.

Last question. **How will you know it works? Name three to five things you should be able to do or see in the preview,** like "pinching Start makes the card fade and the spiral appear over the cone."

**Learner:**

1. Pinching "Place here" anchors the ring and recipe card on the virtual V60, and walking around (WASD) the ring stays on the cone at real size.
2. Pinching "Light 15:250" then "Start" fades the card and shows the spiral, a filling ring and "pour to 50 g" over the cone.
3. Between pours the spiral is hidden, the ring dims and the label shows "wait - next pour" with a countdown; 3 seconds before pour 2 the ticks play and the spiral fades back in with "pour to 150 g".
4. Turning the camera away from the dripper right before a pour shows the edge arrow and plays the chime.
5. After the drawdown, everything clears to a "Done" card with the total time and "Brew again", and pinching Brew again returns to the recipe card. Pause freezes the ring and timer and resumes them.

**Agent:**

I've saved the draft to `devpost/design-brief.md`. Here are the design sections; the build notes and "After the build" sections are the standard template text.

---

**The one spatial moment:** Second pour, about 1:05 in. Right hand tilts the kettle, left is on the counter. A thin glowing spiral rotates just above the rim, a ring fills clockwise with "pour to 150 g" beside it, and a faint line on the carafe marks the expected level. Near the end of the step you hear tick-tick and the ring turns amber, then a chime and the spiral fades: stop pouring. You never look away from the coffee bed.

**Why glasses:** It draws in the world and leaves your body free. Today you squint at a phone timer against the wall; here the guidance sits on the dripper.

**Overlay with a stand-in:** In the preview there's a virtual V60 (12 cm across the top) on a 15 cm carafe, on a counter about 60 cm away and a bit below eye level. Pinching a "Place here" marker anchors everything to it. Pour amounts come from the timer: Bloom shows targets and pace, and you trust your scale.

**Where things live:**
- The spiral sits just above the rim, **about 8 cm across (default)**.
- The ring is around the dripper, **about 16 cm across (default)**, with its label beside it.
- The recipe card is **about 15 cm to the left (default)**.
- Pause is small and dim, **about 12 cm to the right (default)**.
- The counter is **about 90 cm high (default)**.

**Hands:** Everything is a pinch with your left hand:
- Place here
- Light 15:250 or Bold 18:270
- Demo speed (3x)
- Start
- Pause/resume, which also offers a restart
- Brew again

During the brew, steps advance on their own. No voice.

**Recipes:** Both recipes go in a table, exactly as you gave them. Light ends at 3:00 and Bold at 3:15.

**When things show:**
- **Before the brew:** only the recipe card and Start.
- **During a pour:** the spiral, ring and label are bright, and the carafe line shows. In the **last 3 s (default)** the ring turns amber and ticks, then a chime plays and the spiral fades.
- **During waits:** the spiral is hidden, the ring dims, and the label reads "wait - next pour" with a countdown.
- **3 s before a pour:** ticks play and the spiral fades back in.
- **If you've looked away when a pour starts:** a chime plays and an edge arrow points back to the dripper.
- **At the end:** a "Done - 3:02" card with Brew again, which fades after 20 s.

**Done criteria:** Your five, word for word.

**Out of scope:**
- Recognizing a real dripper
- Measuring water
- Voice
- Saving history between sessions
- Recipes other than the two

**Risks:** These are "feel unproven", meaning only real glasses can answer them:
- whether the spiral and ring stay readable over steam and a bright kitchen
- whether the ticks can be heard over a pour
- how steady the anchor stays on a real dripper

Also, the display shows black as transparent, so everything has to be bright against a dark coffee bed.

---

**Should anything change?** The **(default)** values are the ones you didn't pick yourself, so check those especially.

**Learner:**

Looks good. Approve it.

**Agent:**

The brief is approved: `devpost/design-brief.md` is now marked `status: approved`.

To build Bloom:

1. Keep Lens Studio open with this project. In the coding agent, `/mcp` should show `lens-studio` connected, and `/plugin` should list CLAD. If either is missing, follow the Quick Start on the resources page before you build: https://learn-specs.devpost.com/resources
2. Clear this chat with `/clear`, or start a new chat in this same folder. CLAD works best with a clean context.
3. Paste this:
   > Read devpost/design-brief.md and build it for SPECS. Follow the brief closely. Get the basic flow working first, then add detail. Write and run LEAF tests for each done criterion, and tell me which pass.
4. A full build can take 30 minutes or more. When it's done, open the **After the build** section at the bottom of your brief and try your Lens in the preview.

You brought a lot of focus to this: a real morning ritual, one clear moment at 1:05, and guidance that keeps your eyes on the coffee bed. Bloom is ready for CLAD to build.
