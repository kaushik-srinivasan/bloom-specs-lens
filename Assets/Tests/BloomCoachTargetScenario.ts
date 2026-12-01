// Coach 4: pour until the estimate reaches the step target (bloom: 50 g) ->
// chime, label "stop", ring flashes green, "stop" cue while still pouring.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, holdTip, log, releaseKettle, standIn, startCoachLight, until} from "./BloomTestUtils"

@component
export class BloomCoachTargetScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1000)
    await startCoachLight()
    const b = bloom()
    try {
      const chimes0 = b.chimeCount
      holdTip(0, 3) // ~11 g/s
      await until(() => standIn().streamVisible, 2000, "stream visible")
      await until(() => b.targetReachedCount > 0, 8000, `target reached (est=${b.estG})`)
      await sleep(150)
      log(`reached: brewT=${b.brewT.toFixed(2)} est=${b.estG.toFixed(1)} label="${b.targetText}" sub="${b.countdownText}" ring=${b.ringFrac.toFixed(2)} green=${b.ringGreen} chimes ${chimes0}->${b.chimeCount} cue="${b.cueText}"`)
      expect(b.stepKind).toBe("pour")
      expect(b.estG >= 49.5).toBe(true)
      expect(b.chimeCount).toBe(chimes0 + 1)
      expect(b.targetText).toBe("stop")
      expect(b.ringFrac).toBe(1)
      expect(b.ringGreen).toBe(true)
      expect(b.cueText).toBe("stop")
      releaseKettle()
      await sleep(1700)
      log(`after: green=${b.ringGreen} label="${b.targetText}"`)
      expect(b.ringGreen).toBe(false)
      // the step's own end must not chime a second time
      b.timeScaleOverride = 6
      await until(() => b.stepKind === "wait", 6000, "bloom wait")
      expect(b.chimeCount).toBe(chimes0 + 1)
    } finally {
      releaseKettle()
      b.timeScaleOverride = 0
    }
    log("COACH TARGET ok")
  }
}
