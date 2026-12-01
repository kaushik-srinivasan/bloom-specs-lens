// Coach 3: live "centre" cue while pouring.
//  - "slower": spout 2.5 cm above the rim (~11.5 g/s) vs bloom pace 5 g/s (+30% = 6.5).
//  - "centre": spout 4 cm off-centre (still in the cone) -> "centre" + arrow, spiral amber.
//  Holds use the kettle hold hook (stands in for the hand holding the kettle).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, holdTip, log, obj, releaseKettle, standIn, startCoachLight, until} from "./BloomTestUtils"

@component
export class BloomCoachCentreScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1000)
    await startCoachLight()
    const b = bloom()
    try {
      holdTip(4, 9)
      await until(() => standIn().streamVisible, 2000, "stream visible")
      await until(() => b.cueText === "centre", 2500, `cue "centre" (cue="${b.cueText}" off=${b.spoutOffCm})`)
      await sleep(300)
      log(`centre: off=${b.spoutOffCm.toFixed(2)} cm onCone=${b.pouringOnCone} cue="${b.cueText}" offCentre=${b.offCentre} arrow=${obj("CueArrow").enabled}`)
      expect(b.spoutOffCm).toBeGreaterThan(2.5)
      expect(b.offCentre).toBe(true)
      expect(b.pouringOnCone).toBe(true)
      expect(obj("CueArrow").enabled).toBe(true)
      // the arrow should point left (toward the centre, the spout is 4 cm right)
      const rz = obj("CueArrow").getTransform().getLocalRotation().toEulerAngles().z
      log(`arrow angle ${(rz * 180 / Math.PI).toFixed(0)} deg`)
      expect(Math.abs(Math.abs(rz) - Math.PI) < 0.5).toBe(true)

      holdTip(0, 9)
      await sleep(700)
      expect(b.offCentre).toBe(false)
      await until(() => b.cueText === "", 3000, "centre cue faded")
    } finally {
      releaseKettle()
      b.timeScaleOverride = 0
    }
    log("COACH CENTRE ok")
  }
}
