// Test-only helpers shared by the Bloom LEAF scenarios. Not used by the Lens.
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, nextFrame, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"

/** Runtime Bloom component (exposed by Bloom.ts as global.bloom). */
export function bloom(): any {
  const b = (global as any).bloom
  if (!b) throw new Error("global.bloom not set - Bloom component did not awake")
  return b
}

export function obj(name: string): SceneObject {
  const so = findSceneObjectByName(name)
  if (!so) throw new Error(`SceneObject "${name}" not found`)
  return so
}

export function v(p: vec3): string {
  return `(${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)})`
}

export function log(msg: string): void {
  print(`[BloomTest] ${msg}`)
}

/** Real IK pinch (hover -> select -> release) on the named Interactable via LEAF. */
export async function pinch(name: string, timeoutMs = 10000): Promise<void> {
  const it = findInteractableByName(name, undefined, true)
  if (!it) throw new Error(`Interactable "${name}" not found or not enabled`)
  const interactor = new DefaultLeafInteractor()
  interactor.eventTimeoutMs = timeoutMs
  await interactor.trigger(it)
  await sleep(200)
}

export async function until(pred: () => boolean, ms: number, what: string): Promise<void> {
  await waitUntil(pred, ms, () => what)
}

/** Bring the Lens to the recipe phase (pinching "Place here" if still placing) in the given mode
 * (coach=false -> "show me": automatic kettle, time-driven ring; used by the original 5 tests). */
export async function ensureRecipe(coach = false): Promise<void> {
  const b = bloom()
  b.timeScaleOverride = 0
  if (b.phaseName === "place") {
    try { await pinch("PlaceMarker", 3000) } catch (e) { log(`PlaceMarker pinch: ${e}`) }
  } else if (b.phaseName !== "recipe") {
    b.goRecipe() // shortcut: reset leftover state from a previous scenario
  }
  await until(() => b.phaseName === "recipe", 3000, "phase recipe")
  await sleep(600) // card scale tween (0.35 s)
  if (b.coachMode !== coach) {
    try { await pinch("CoachToggle", 3000) } catch (e) { log(`CoachToggle pinch: ${e}`) }
    if (b.coachMode !== coach) b.setCoachMode(coach) // shortcut fallback
  }
}

/** Stand-in kettle (StandInV60.ts exposes itself as global.standIn). */
export function standIn(): any {
  const k = (global as any).standIn
  if (!k) throw new Error("global.standIn not set")
  return k
}

/** Coach mode -> Light -> Start (real pinches), brew clock at real speed. */
export async function startCoachLight(): Promise<void> {
  await ensureRecipe(true)
  await pinch("LightButton")
  await pinch("StartButton")
  await until(() => bloom().phaseName === "brew", 3000, "phase brew")
  bloom().timeScaleOverride = 1
}

/**
 * Hold the kettle with its spout tip at (x, h, z) cm from the cone rim centre.
 * Test hook standing in for the hand that holds the kettle (LEAF can start an IK
 * drag but cannot aim it at a world position). null releases.
 */
export function holdTip(x: number, h: number, z = 0): void {
  standIn().holdTipAt(new vec3(x, h, z))
}
export function releaseKettle(): void {
  standIn().holdTipAt(null)
}

/** Recipe -> Light -> Start via real pinches. */
export async function startLight(): Promise<void> {
  await ensureRecipe()
  await pinch("LightButton")
  await pinch("StartButton")
  await until(() => bloom().phaseName === "brew", 3000, "phase brew")
}

// ── Camera simulation ─────────────────────────────────────────────────────
// LEAF has no camera-move API, so we move "Camera Object" directly with its
// DeviceTracking temporarily disabled (equivalent of a WASD walk / head turn).
let saved: {pos: vec3; rot: quat; tracking: boolean} | null = null

function camera(): {so: SceneObject; dt: Component | null} {
  const so = obj("Camera Object")
  return {so, dt: so.getComponent("Component.DeviceTracking") as Component}
}

export async function moveCamera(pos: vec3, rot: quat): Promise<void> {
  const {so, dt} = camera()
  const t = so.getTransform()
  if (!saved) saved = {pos: t.getWorldPosition(), rot: t.getWorldRotation(), tracking: dt ? dt.enabled : false}
  if (dt) dt.enabled = false
  t.setWorldPosition(pos)
  t.setWorldRotation(rot)
  await nextFrame()
  await nextFrame()
}

export async function restoreCamera(): Promise<void> {
  if (!saved) return
  const {so, dt} = camera()
  so.getTransform().setWorldPosition(saved.pos)
  so.getTransform().setWorldRotation(saved.rot)
  if (dt) dt.enabled = saved.tracking
  saved = null
  await nextFrame()
}

export function cameraPos(): vec3 {
  return obj("Camera Object").getTransform().getWorldPosition()
}
