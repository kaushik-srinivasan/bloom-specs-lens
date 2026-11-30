// Criterion 2: pinch LightButton then StartButton -> card fades away, spiral
// visible, ring filling, target "pour to 50 g". Real time (no time shortcuts).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, ensureRecipe, log, obj, pinch, until} from "./BloomTestUtils"

@component
export class BloomStartScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await ensureRecipe()
    const b = bloom()
    expect(obj("RecipeCard").enabled).toBe(true)

    await pinch("LightButton")
    expect(b.recipeId).toBe("light")
    await pinch("StartButton")
    const tStart = getTime()
    await until(() => b.phaseName === "brew", 2000, "phase brew")

    await until(() => !obj("RecipeCard").enabled, 1500, "RecipeCard disabled")
    log(`RecipeCard disabled ${(getTime() - tStart).toFixed(2)} s after Start`)

    await until(() => b.spiralAlpha > 0.5, 2000, `spiralAlpha > 0.5 (is ${b.spiralAlpha})`)
    const f1 = b.ringFrac
    await sleep(1000)
    const f2 = b.ringFrac
    log(`spiralAlpha=${b.spiralAlpha.toFixed(2)} ringFrac ${f1.toFixed(3)} -> ${f2.toFixed(3)} brewT=${b.brewT.toFixed(2)} target="${b.targetText}" countdown="${b.countdownText}"`)
    expect(b.stepKind).toBe("pour")
    expect(f2).toBeGreaterThan(f1)
    expect(b.targetText).toBe("pour to 50 g")
    expect(obj("Spiral").enabled).toBe(true)
    expect(obj("ProgressRing").enabled).toBe(true)
    log("START ok")
  }
}
