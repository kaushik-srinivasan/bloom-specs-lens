// Criterion 1: pinch "Place here" -> ring + recipe card anchored on the V60 rim,
// and they stay put (world position and scale) when the camera walks around.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bloom, cameraPos, log, moveCamera, obj, pinch, restoreCamera, until, v} from "./BloomTestUtils"

@component
export class BloomPlaceScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const b = bloom()
    if (b.phaseName !== "place") {
      throw new Error(`needs a fresh Lens in phase "place" (got "${b.phaseName}") - run it first after a reset`)
    }
    expect(obj("BrewAnchor").enabled).toBe(false)
    expect(obj("PlaceMarker").enabled).toBe(true)

    // Real LEAF pinch on the IK Interactable "PlaceMarker".
    try {
      await pinch("PlaceMarker", 3000)
    } catch (e) {
      // place() fires on trigger START and disables the marker, so trigger END may never arrive.
      log(`PlaceMarker pinch did not complete cleanly: ${e} (phase=${b.phaseName})`)
      if (b.phaseName !== "recipe") throw e
    }
    await until(() => b.phaseName === "recipe", 3000, "phase recipe after place")
    await sleep(800)

    const anchor = obj("BrewAnchor")
    const track = obj("ProgressRingTrack")
    const card = obj("RecipeCard")
    expect(anchor.enabled).toBe(true)
    expect(track.enabled).toBe(true)
    expect(card.enabled).toBe(true)
    expect(obj("PlaceMarker").enabled).toBe(false)

    const cone = obj("V60Cone").getTransform().getWorldPosition()
    const rimExpected = cone.add(new vec3(0, 10, 0))
    const anchorPos = anchor.getTransform().getWorldPosition()
    const ringPos = track.getTransform().getWorldPosition()
    const ringScale = track.getTransform().getWorldScale()
    const dAnchor = anchorPos.distance(rimExpected)
    const dRing = ringPos.distance(rimExpected)
    log(`cone=${v(cone)} anchor=${v(anchorPos)} ring=${v(ringPos)} scale=${v(ringScale)} dAnchor=${dAnchor.toFixed(3)} dRing=${dRing.toFixed(3)}`)
    expect(dAnchor < 1).toBe(true)
    expect(dRing < 1).toBe(true)
    // Card hangs off the same anchor (~15 cm left of the dripper).
    log(`card=${v(card.getTransform().getWorldPosition())}`)

    // Simulated walk: step 40 cm right, 30 cm back, turn to look at the dripper.
    const before = cameraPos()
    const newPos = before.add(new vec3(40, 0, 30))
    const look = quat.lookAt(newPos.sub(rimExpected).normalize(), vec3.up())
    try {
      await moveCamera(newPos, look)
      await sleep(1000)
      const camNow = cameraPos()
      log(`camera ${v(before)} -> ${v(camNow)}`)
      expect(camNow.distance(before) > 30).toBe(true)
      const ringPos2 = track.getTransform().getWorldPosition()
      const ringScale2 = track.getTransform().getWorldScale()
      log(`after walk ring=${v(ringPos2)} scale=${v(ringScale2)}`)
      expect(ringPos2.distance(ringPos) < 0.01).toBe(true)
      expect(ringScale2.distance(ringScale) < 0.001).toBe(true)
      expect(anchor.getTransform().getWorldPosition().distance(anchorPos) < 0.01).toBe(true)
    } finally {
      await restoreCamera()
    }
    log("PLACE ok")
  }
}
