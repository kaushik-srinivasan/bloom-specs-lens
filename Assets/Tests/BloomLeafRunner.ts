// Test-only: runs registered LEAF scenarios in-Lens via DefaultScenarioManager
// (used because the LEAF editor plugin is not loaded). Keep its SceneObject
// DISABLED except while running tests.
import {DefaultScenarioManager} from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"

@component
export class BloomLeafRunner extends BaseScriptComponent {
  /** Comma-separated scenario ids; empty = all registered, in order. */
  @input ids: string = ""

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      this.runAll().catch((e) => print(`[LeafRunner] crashed: ${e}`))
    })
  }

  private async runAll(): Promise<void> {
    // Load LeafIndex only when the runner is enabled; its @scenariosIndex registers the scenarios.
    require("./LeafIndex")
    const mgr = DefaultScenarioManager.getInstance()
    const ids = this.ids.trim().length > 0
      ? this.ids.split(",").map((s) => s.trim()).filter((s) => s.length > 0)
      : mgr.listScenarioIds()
    print(`[LeafRunner] scenarios: ${ids.join(", ")}`)
    const results: string[] = []
    await sleep(1000)
    for (const id of ids) {
      const t0 = getTime()
      try {
        await mgr.startScenario(id)
        results.push(`${id}=PASS`)
        print(`[LeafRunner] PASS ${id} (${(getTime() - t0).toFixed(1)} s)`)
      } catch (e) {
        results.push(`${id}=FAIL`)
        print(`[LeafRunner] FAIL ${id} (${(getTime() - t0).toFixed(1)} s): ${e}`)
      }
      await sleep(500)
    }
    print(`[LeafRunner] LEAF_SUMMARY ${results.join(" ")}`)
  }
}
