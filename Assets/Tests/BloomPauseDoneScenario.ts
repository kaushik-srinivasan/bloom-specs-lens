// Criterion 5: Pause/Resume via real pinches (brewT + ringFrac frozen), then
// fast-forward (timeScaleOverride) to Done -> DoneCard, pinch "Brew again".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, log, obj, pinch, startLight, until} from "./BloomTestUtils"

@component
export class BloomPauseDoneScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await startLight()
    const b = bloom()
    try {
      await sleep(1500)
      expect(obj("PauseButton").enabled).toBe(true)

      await pinch("PauseButton")
      expect(b.paused).toBe(true)
      const t0 = b.brewT
      const f0 = b.ringFrac
      await sleep(1000)
      log(`paused: brewT ${t0.toFixed(3)}->${b.brewT.toFixed(3)} ringFrac ${f0.toFixed(3)}->${b.ringFrac.toFixed(3)} countdown="${b.countdownText}" restart=${obj("RestartButton").enabled}`)
      expect(b.brewT).toBe(t0)
      expect(b.ringFrac).toBe(f0)
      expect(b.countdownText.startsWith("paused")).toBe(true)

      await pinch("PauseButton")
      expect(b.paused).toBe(false)
      const t1 = b.brewT
      const f1 = b.ringFrac
      await sleep(1000)
      log(`resumed: brewT ${t1.toFixed(3)}->${b.brewT.toFixed(3)} ringFrac ${f1.toFixed(3)}->${b.ringFrac.toFixed(3)}`)
      expect(b.brewT).toBeGreaterThan(t1 + 0.5)
      expect(b.ringFrac).toBeGreaterThan(f1)

      // Fast-forward the remaining brew (shortcut).
      b.timeScaleOverride = 40
      await until(() => b.phaseName === "done", 12000, `phase done (brewT=${b.brewT})`)
      b.timeScaleOverride = 0
      await sleep(600)
      const doneLabel = obj("DoneLabel").getComponent("Component.Text") as Text
      log(`done: doneText="${b.doneText}" label="${doneLabel.text}" DoneCard=${obj("DoneCard").enabled} chimes=${b.chimeCount} wallT=${b.wallT.toFixed(2)}`)
      expect(obj("DoneCard").enabled).toBe(true)
      expect(b.doneText.startsWith("Done - ")).toBe(true)
      expect(doneLabel.text).toBe(b.doneText)

      await pinch("BrewAgainButton")
      await until(() => b.phaseName === "recipe", 2000, "phase recipe after Brew again")
      await sleep(600)
      expect(obj("RecipeCard").enabled).toBe(true)
      log(`brew again: phase=${b.phaseName} RecipeCard=${obj("RecipeCard").enabled} DoneCard=${obj("DoneCard").enabled}`)
    } finally {
      b.timeScaleOverride = 0
    }
    log("PAUSE_DONE ok")
  }
}
