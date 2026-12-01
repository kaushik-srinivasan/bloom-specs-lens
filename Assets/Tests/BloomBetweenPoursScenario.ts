// Criterion 3: between pours -> spiral hidden, ring dimmed, "wait - let it bloom"
// + countdown; 3 s before pour 2 -> ticks, spiral back, "pour to 150 g".
// Time shortcut: bloom.timeScaleOverride fast-forwards the brew clock.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, log, startLight, until} from "./BloomTestUtils"

@component
export class BloomBetweenPoursScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await startLight()
    const b = bloom()
    try {
      b.timeScaleOverride = 8
      await until(() => b.brewT >= 20, 8000, "brewT >= 20")
      b.timeScaleOverride = 2 // slow down so the wait-step countdown reads 0:2x
      await sleep(1500)
      log(`wait: brewT=${b.brewT.toFixed(2)} step=${b.stepIndex}/${b.stepKind} spiralAlpha=${b.spiralAlpha.toFixed(3)} ringAlpha=${b.ringAlpha.toFixed(3)} target="${b.targetText}" countdown="${b.countdownText}"`)
      expect(b.stepKind).toBe("wait")
      expect(b.spiralAlpha < 0.05).toBe(true)
      expect(b.ringAlpha).toBeCloseTo(0.4, 1)
      expect(b.targetText).toBe("wait - let it bloom")
      expect(/^0:2\d$/.test(b.countdownText)).toBe(true)

      b.timeScaleOverride = 8
      await until(() => b.brewT >= 38, 8000, "brewT >= 38")
      b.timeScaleOverride = 1.5
      const ticks0 = b.tickCount
      const attn0 = b.attentionCount
      await until(() => b.brewT >= 42.2, 5000, "pre-pour window")
      await sleep(300)
      log(`pre-pour: brewT=${b.brewT.toFixed(2)} ticks ${ticks0}->${b.tickCount} target="${b.targetText}" countdown="${b.countdownText}" spiralAlpha=${b.spiralAlpha.toFixed(3)} ringAmber=${b.ringAmber} inView=${b.dripperInView}`)
      expect(b.tickCount).toBeGreaterThan(ticks0)
      expect(b.targetText).toBe("pour to 150 g")
      expect(b.countdownText.startsWith("starts in 0:0")).toBe(true)
      await until(() => b.brewT >= 44.5, 5000, "brewT >= 44.5")
      log(`late pre-pour: brewT=${b.brewT.toFixed(2)} step=${b.stepKind} ticks=${b.tickCount} spiralAlpha=${b.spiralAlpha.toFixed(3)} attention ${attn0}->${b.attentionCount}`)
      expect(b.stepKind).toBe("wait")
      expect(b.spiralAlpha).toBeGreaterThan(0.5)
      expect(b.tickCount - ticks0 >= 2).toBe(true)
    } finally {
      b.timeScaleOverride = 0
    }
    log("BETWEEN ok")
  }
}
