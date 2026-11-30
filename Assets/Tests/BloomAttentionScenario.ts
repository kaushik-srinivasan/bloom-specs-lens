// Criterion 4: camera turned away from the dripper right before a pour ->
// EdgeArrow shown and one attention chime. Time shortcut: timeScaleOverride.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, cameraPos, log, moveCamera, obj, restoreCamera, startLight, until} from "./BloomTestUtils"

@component
export class BloomAttentionScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await startLight()
    const b = bloom()
    try {
      b.timeScaleOverride = 8
      await until(() => b.brewT >= 38, 8000, "brewT >= 38")
      b.timeScaleOverride = 1.5
      expect(b.arrowVisible).toBe(false)
      const attn0 = b.attentionCount

      // Turn the head 90 deg to the right (dripper is straight ahead, -Z).
      await moveCamera(cameraPos(), quat.fromEulerAngles(0, -Math.PI / 2, 0))
      await sleep(200)
      expect(b.dripperInView).toBe(false)

      await until(() => b.brewT >= 42.3, 5000, "pre-pour window")
      await sleep(400)
      const arrow = obj("EdgeArrow")
      log(`away: brewT=${b.brewT.toFixed(2)} inView=${b.dripperInView} arrowVisible=${b.arrowVisible} EdgeArrow.enabled=${arrow.enabled} parent=${arrow.getParent() ? arrow.getParent().name : "none"} attention ${attn0}->${b.attentionCount}`)
      expect(b.arrowVisible).toBe(true)
      expect(arrow.enabled).toBe(true)
      expect(b.attentionCount).toBe(attn0 + 1)

      // Look back: arrow goes away, no second chime for the same pour.
      await restoreCamera()
      await sleep(500)
      log(`back: inView=${b.dripperInView} arrowVisible=${b.arrowVisible} attention=${b.attentionCount}`)
      expect(b.arrowVisible).toBe(false)
      expect(b.attentionCount).toBe(attn0 + 1)
    } finally {
      b.timeScaleOverride = 0
      await restoreCamera()
    }
    log("ATTENTION ok")
  }
}
