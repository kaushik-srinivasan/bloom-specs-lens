// Coach 2: live "slower" cue while pouring.
//  - "slower": spout 2.5 cm above the rim (~11.5 g/s) vs bloom pace 5 g/s (+30% = 6.5).
//  - "centre": spout 4 cm off-centre (still in the cone) -> "centre" + arrow, spiral amber.
//  Holds use the kettle hold hook (stands in for the hand holding the kettle).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, holdTip, log, obj, releaseKettle, standIn, startCoachLight, until} from "./BloomTestUtils"

@component
export class BloomCoachSlowerScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1000)
    await startCoachLight()
    const b = bloom()
    try {
      holdTip(0, 2.5)
      await until(() => standIn().streamVisible, 2000, "stream visible")
      await until(() => b.cueText === "slower", 2500, `cue "slower" (cue="${b.cueText}" flow=${b.flowGps})`)
      log(`slower: flow=${b.flowGps.toFixed(2)} g/s h=${b.spoutHeightCm.toFixed(1)} cue="${b.cueText}" alpha=${b.cueAlpha.toFixed(2)} est=${b.estG.toFixed(1)}`)
      expect(b.flowGps).toBeGreaterThan(6.5)
      expect(obj("CoachCue").enabled).toBe(true)
      expect(b.offCentre).toBe(false)

      // Correct it: raise to ~9 cm (~5 g/s, on pace) -> cue dims, then fades after 1.5 s.
      holdTip(0, 9)
      await sleep(700)
      log(`corrected: flow=${b.flowGps.toFixed(2)} wanted="${b.cueWanted}" alpha=${b.cueAlpha.toFixed(2)}`)
      expect(b.cueWanted).toBe("")
      expect(b.cueAlpha < 0.8).toBe(true)
      await until(() => b.cueText === "", 3000, "cue faded")
    } finally {
      releaseKettle()
      b.timeScaleOverride = 0
    }
    log("COACH SLOWER ok")
  }
}

