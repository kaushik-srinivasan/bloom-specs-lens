// Coach 1: grabbing the kettle and holding its spout over the cone pours and
// fills the estimate. Part 1 is a real IK drag via LEAF (grab -> move ->
// release -> kettle returns to rest). Part 2 holds the spout 8 cm above the rim
// centre (hold hook = the hand) and checks the stream, the estimate, the ring
// and the "~N g (est.)" sub-line.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {bloom, holdTip, log, obj, releaseKettle, standIn, startCoachLight, until, v} from "./BloomTestUtils"

@component
export class BloomCoachFillScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1000)
    await startCoachLight()
    const b = bloom()
    const k = standIn()
    try {
      // Part 1: real IK grab + drag of the kettle.
      const kettle = obj("Kettle")
      const p0 = kettle.getTransform().getWorldPosition()
      const grabs0 = k.grabCount
      const it = findInteractableByName("Kettle", undefined, true)
      if (!it) throw new Error("Kettle Interactable not found")
      const hand = new DefaultLeafInteractor()
      hand.eventTimeoutMs = 5000
      let maxMove = 0
      let heldSeen = false
      const watch = this.createEvent("UpdateEvent")
      watch.bind(() => {
        heldSeen = heldSeen || k.manipHeld
        maxMove = Math.max(maxMove, kettle.getTransform().getWorldPosition().distance(p0))
      })
      await hand.drag(it, new vec3(-0.4, 0.25, 0), 900)
      watch.enabled = false
      log(`drag: grabs ${grabs0}->${k.grabCount} heldSeen=${heldSeen} maxMove=${maxMove.toFixed(1)} cm`)
      expect(k.grabCount).toBeGreaterThan(grabs0)
      expect(heldSeen).toBe(true)
      expect(maxMove).toBeGreaterThan(1)
      await until(() => kettle.getTransform().getWorldPosition().distance(p0) < 1, 4000, "kettle back at rest")
      log(`after release: held=${k.held} kettle ${v(kettle.getTransform().getWorldPosition())} (rest ~${v(p0)})`)
      expect(k.manipHeld).toBe(false)

      // Part 2: hold the spout over the cone centre, 8 cm up (~6 g/s).
      const e0 = b.estG
      holdTip(0, 8)
      await until(() => k.streamVisible, 2000, "stream visible")
      await sleep(1500)
      log(`pouring: est ${e0.toFixed(1)}->${b.estG.toFixed(1)} g flow=${b.flowGps.toFixed(2)} h=${b.spoutHeightCm.toFixed(1)} off=${b.spoutOffCm.toFixed(2)} ring=${b.ringFrac.toFixed(3)} label="${b.targetText}" sub="${b.countdownText}" cue="${b.cueText}"`)
      expect(b.kettleHeld).toBe(true)
      expect(b.pouringOnCone).toBe(true)
      expect(b.estG).toBeGreaterThan(e0 + 4)
      expect(b.flowGps).toBeCloseTo(6, 0)
      expect(b.ringFrac).toBeGreaterThan(0.08)
      expect(b.targetText).toBe("pour to 50 g")
      expect(b.countdownText.indexOf("g (est.)") > 0).toBe(true)
      expect(obj("WaterStream").enabled).toBe(true)

      releaseKettle()
      await until(() => !k.streamVisible, 2000, "stream stops on release")
      const e1 = b.estG
      await sleep(600)
      log(`released: est ${e1.toFixed(1)}->${b.estG.toFixed(1)} (frozen)`)
      expect(b.estG).toBeCloseTo(e1, 0)
    } finally {
      releaseKettle()
      b.timeScaleOverride = 0
    }
    log("COACH FILL ok")
  }
}
