// StandInV60.ts — PREVIEW STAND-IN. Builds a counter, a glass carafe and a
// ceramic V60 cone at real size from code (no generated meshes needed).
// On real glasses this whole object would be deleted: the user's real dripper
// replaces it and the "Place here" pinch drops the anchor on it.

import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractableManipulation} from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation"
import {
  CARAFE_H, CARAFE_R, CONE_BOTTOM_R, CONE_H, CONE_TOP_R, COUNTER_TOP_Y, DRIPPER_X, DRIPPER_Z,
  FLOW_MAX, FLOW_MIN, LAYOUT_PNC, OVER_ENTER_R, OVER_EXIT_R, OVER_MAX_H, box, disc, flowFromHeight,
  lathe, newBuilder, shade,
} from "./BloomLayout"

// Vertex-coloured UberUnlit (Vertex Color -> Base Color, two-sided); shading is baked.
const STANDIN_MAT = requireAsset("../Materials/StandInUnlit.mat") as Material

// Mid-to-light tones (v3: ~12% brighter): the Specs display is additive, so a near-black prop would
// vanish. These read clearly in the preview.
const COUNTER_C = new vec4(0.78, 0.65, 0.52, 1)
const COUNTER_EDGE_C = new vec4(0.56, 0.46, 0.37, 1)
const GLASS_C = new vec4(0.6, 0.88, 1.0, 1)     // v3.1: clear cyan-tinted glass, not grey
const LID_C = new vec4(0.39, 0.34, 0.31, 1)
const CERAMIC_C = new vec4(1, 1, 1, 1)
const BED_C = new vec4(0.54, 0.36, 0.22, 1)
const STEEL_C = new vec4(1.0, 0.68, 0.42, 1)    // v3.1: copper gooseneck kettle, reads on the additive display
const KNOB_C = new vec4(0.55, 0.42, 0.34, 1)
const STREAM_C = new vec4(0.8, 0.94, 1, 1)   // v8: brighter light blue-white stream + splash, no baked shading
const STREAM_THICK = 2.5                     // v8: stream radius multiplier
const COFFEE_C = new vec4(0.67, 0.4, 0.2, 1)

// ── Kettle (preview stand-in for the real kettle in the user's hand) ──
// Mesh-local space: origin = centre of the kettle's base, spout toward -X.
const SPOUT_TIP = new vec3(-10.2, 13.6, 0)
const BODY_C = new vec3(0, 7, 0)          // grab root sits at the body centre
const GRIP = new vec3(7.4, 7.0, 0)        // tilt pivot: the handle (where the hand is)
const KETTLE_REST = new vec3(DRIPPER_X + 27, COUNTER_TOP_Y, DRIPPER_Z).add(BODY_C)   // root at rest
const POUR_TILT = 30 * Math.PI / 180      // "show me" auto pour tilt (about +Z)
// "show me": where the spout tip hangs while auto-pouring: just above the cone, a touch right.
const POUR_TIP = new vec3(DRIPPER_X + 2.5, COUNTER_TOP_Y + CARAFE_H + CONE_H + 5, DRIPPER_Z)
// Held: tilt grows with the flow (lower spout = steeper, faster pour).
const HELD_TILT_MIN = 24 * Math.PI / 180
const HELD_TILT_MAX = 42 * Math.PI / 180
const BED_Y = COUNTER_TOP_Y + CARAFE_H + 6.2    // world height of the coffee bed
const LIQ_MIN = 0.8                             // carafe-local liquid floor
const LIQ_MAX = 9.4                             // ~2/3 of the carafe
const DRIP_LAG_S = 8                            // brew seconds for drip-through lag

/** Tube along a path in the local XY plane (radius r0 -> r1). */
function tube(b: MeshBuilder, pts: vec3[], r0: number, r1: number, segs: number, color: vec4): void {
  const z = new vec3(0, 0, 1)
  const base = b.getVerticesCount()
  const data: number[] = []
  const idx: number[] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const c = pts[Math.min(pts.length - 1, i + 1)]
    const t = c.sub(a).normalize()
    const n = z.cross(t).normalize()
    const r = r0 + (r1 - r0) * (i / (pts.length - 1))
    for (let k = 0; k <= segs; k++) {
      const ang = (k / segs) * Math.PI * 2
      const dir = n.uniformScale(Math.cos(ang)).add(z.uniformScale(Math.sin(ang)))
      const p = pts[i].add(dir.uniformScale(r))
      data.push(p.x, p.y, p.z, dir.x, dir.y, dir.z, ...shade(color, dir.x, dir.y, dir.z))
    }
  }
  const stride = segs + 1
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < segs; k++) {
      const v0 = base + i * stride + k
      idx.push(v0, v0 + stride, v0 + 1, v0 + 1, v0 + stride, v0 + stride + 1)
    }
  }
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Surface of revolution around +Y with one flat (unshaded) colour: reads as unlit/bright. */
function flatLathe(b: MeshBuilder, profile: number[][], segs: number, c: vec4): void {
  const base = b.getVerticesCount()
  const data: number[] = []
  const idx: number[] = []
  for (const [r, y] of profile) {
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2
      data.push(r * Math.cos(th), y, r * Math.sin(th), Math.cos(th), 0, Math.sin(th), c.x, c.y, c.z, c.w)
    }
  }
  const stride = segs + 1
  for (let i = 0; i < profile.length - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const v0 = base + i * stride + s
      idx.push(v0, v0 + stride, v0 + 1, v0 + 1, v0 + stride, v0 + stride + 1)
    }
  }
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Smooth Catmull-Rom resampling of a few control points. */
function smooth(ctrl: vec3[], per: number): vec3[] {
  const out: vec3[] = []
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)]
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push(new vec3(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z)))
    }
  }
  out.push(ctrl[ctrl.length - 1])
  return out
}

/** Minimal view of the Bloom component this stand-in reacts to. */
interface BloomState {
  phaseName: string
  stepKind: string
  paused: boolean
  brewT: number
  pouredG: number
  totalG: number
  coachMode: boolean
}

@component
export class StandInV60 extends BaseScriptComponent {
  /** The cone object Bloom anchors to (public so Bloom/LEAF can find it). */
  public cone!: SceneObject
  /** Kettle tilt 0..1 (relative to the steepest held tilt), stream shown, carafe level 0..1. */
  public kettleTilt = 0
  public streamVisible = false
  public coffeeLevel = 0
  /** Kettle is held (IK grab, or the LEAF hold hook). */
  public held = false
  /** IK grab only (mouse drag in Preview / hand on device). */
  public manipHeld = false
  public grabCount = 0
  /** Spout over the dripper -> kettle tilts and pours. */
  public overDripper = false
  /** Live spout tip (world, cm). */
  public spoutTip = vec3.zero()

  private kettle!: SceneObject
  private kettleTiltSo!: SceneObject
  private stream!: SceneObject
  private splash!: SceneObject
  private coffee!: SceneObject
  private cam: SceneObject | null = null
  private angle = 0                       // current kettle tilt (rad)
  private holdTip: vec3 | null = null      // LEAF hook: spout tip target relative to the rim
  private lastBrewT = 0
  private clock = 0

  onAwake(): void {
    const root = this.getSceneObject()
    ;(global as any).standIn = this

    // ── Counter: 70 x 4 x 45 cm slab, top at COUNTER_TOP_Y ──
    const counter = this.part(root, "Counter", new vec3(DRIPPER_X, COUNTER_TOP_Y, DRIPPER_Z - 4))
    {
      const b = newBuilder(LAYOUT_PNC)
      box(b, new vec3(0, -2, 0), new vec3(70, 4, 45), COUNTER_C)
      box(b, new vec3(0, -4.5, 22.6), new vec3(70, 1, 0.4), COUNTER_EDGE_C)
      this.render(counter, b)
    }

    // ── Carafe: ~15 cm tall glass server with a darker lid ring ──
    const carafe = this.part(root, "Carafe", new vec3(DRIPPER_X, COUNTER_TOP_Y, DRIPPER_Z))
    {
      const b = newBuilder(LAYOUT_PNC)
      lathe(b, [
        [CARAFE_R - 0.8, 0], [CARAFE_R, 0.8], [CARAFE_R, 9], [CARAFE_R - 1.4, 12],
        [CARAFE_R - 2.1, 13.2],
      ], 48, GLASS_C)
      lathe(b, [[CARAFE_R - 2.1, 13.2], [CARAFE_R - 1.6, 14.2], [CARAFE_R - 1.6, CARAFE_H]], 48, LID_C)
      disc(b, CARAFE_R - 0.8, 0.02, 48, GLASS_C)
      this.render(carafe, b)
    }

    // ── V60 cone: flat base flange on the carafe, cone opening 12 cm across ──
    this.cone = this.part(root, "V60Cone",
      new vec3(DRIPPER_X, COUNTER_TOP_Y + CARAFE_H, DRIPPER_Z))
    {
      const b = newBuilder(LAYOUT_PNC)
      // base flange
      lathe(b, [[CARAFE_R - 0.6, 0], [CARAFE_R - 0.6, 0.6]], 48, CERAMIC_C)
      disc(b, CARAFE_R - 0.6, 0.6, 48, CERAMIC_C)
      // cone wall (two-sided material shows the inside)
      lathe(b, [[CONE_BOTTOM_R, 0.6], [CONE_TOP_R, CONE_H]], 64, CERAMIC_C)
      // rolled rim
      lathe(b, [[CONE_TOP_R, CONE_H], [CONE_TOP_R + 0.6, CONE_H + 0.15], [CONE_TOP_R + 0.6, CONE_H - 0.4]],
        64, CERAMIC_C)
      // coffee bed inside, ~6 cm up the cone
      const bedY = 6.2
      const bedR = CONE_BOTTOM_R + (CONE_TOP_R - CONE_BOTTOM_R) * ((bedY - 0.6) / (CONE_H - 0.6))
      disc(b, bedR - 0.05, bedY, 48, BED_C)
      this.render(this.cone, b)
    }

    // ── Coffee in the carafe: a brown band hugging the glass body, scaled in Y
    // as the brew drips through (the stand-in glass is opaque, so the liquid is
    // drawn just outside its wall to read as "seen through the glass"). ──
    this.coffee = this.part(carafe, "CoffeeLevel", new vec3(DRIPPER_X, COUNTER_TOP_Y + LIQ_MIN, DRIPPER_Z))
    {
      const b = newBuilder(LAYOUT_PNC)
      lathe(b, [[CARAFE_R + 0.06, 0], [CARAFE_R + 0.06, 1]], 48, COFFEE_C)
      disc(b, CARAFE_R + 0.06, 1, 48, new vec4(COFFEE_C.x * 1.1, COFFEE_C.y * 1.1, COFFEE_C.z * 1.1, 1))
      this.render(this.coffee, b)
    }
    this.setCoffee(0)

    // ── Gooseneck kettle (stand-in for the real kettle in the user's hand) ──
    // Kettle (grab root at the body centre: collider + IK Interactable + Manipulation)
    //   > KettleTilt (pivot at the handle) > KettleMesh
    this.kettle = this.part(root, "Kettle", KETTLE_REST)
    this.kettleTiltSo = global.scene.createSceneObject("KettleTilt")
    this.kettleTiltSo.setParent(this.kettle)
    this.kettleTiltSo.getTransform().setLocalPosition(GRIP.sub(BODY_C))
    const mesh = global.scene.createSceneObject("KettleMesh")
    mesh.setParent(this.kettleTiltSo)
    mesh.getTransform().setLocalPosition(GRIP.uniformScale(-1))
    {
      const b = newBuilder(LAYOUT_PNC)
      lathe(b, [[4.0, 0], [4.6, 0.9], [4.6, 8.8], [3.7, 10.8], [2.3, 11.9]], 40, STEEL_C)
      disc(b, 4.0, 0.02, 40, STEEL_C)
      lathe(b, [[2.3, 11.9], [2.1, 12.5], [0.5, 13.1]], 32, STEEL_C)
      lathe(b, [[0.6, 13.0], [0.6, 13.7], [0.0, 14.1]], 16, KNOB_C)
      // gooseneck spout from the low front (-X, toward the dripper) up to a fine tip
      tube(b, smooth([
        new vec3(-4.2, 2.0, 0), new vec3(-6.0, 3.6, 0), new vec3(-7.0, 6.6, 0),
        new vec3(-7.4, 10.0, 0), new vec3(-8.4, 12.6, 0), SPOUT_TIP,
      ], 5), 0.55, 0.28, 10, STEEL_C)
      // handle arching out the back (+X)
      tube(b, smooth([
        new vec3(4.4, 2.6, 0), new vec3(7.0, 4.2, 0), new vec3(7.6, 7.6, 0),
        new vec3(6.0, 10.4, 0), new vec3(3.4, 11.2, 0),
      ], 5), 0.6, 0.6, 10, KNOB_C)
      this.render(mesh, b)
    }
    const col = this.kettle.createComponent("Physics.ColliderComponent") as ColliderComponent
    const shape = Shape.createBoxShape()
    shape.size = new vec3(17, 15, 10)
    col.shape = shape
    this.kettle.createComponent(Interactable.getTypeName())
    const manip = this.kettle.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation
    manip.setCanRotate(false)
    manip.setCanScale(false)
    manip.onManipulationStart.add(() => { this.manipHeld = true; this.grabCount++; print("[StandIn] kettle grabbed") })
    manip.onManipulationEnd.add(() => { this.manipHeld = false; print("[StandIn] kettle released") })

    // ── Water stream: unit cylinder (y 0..-1) scaled to the drop height each frame ──
    this.stream = this.part(root, "WaterStream", POUR_TIP)
    {
      const b = newBuilder(LAYOUT_PNC)
      flatLathe(b, [[1, -1], [1, 0]], 16, STREAM_C)
      this.render(this.stream, b)
    }
    this.stream.enabled = false

    // ── Splash: small crown ring where the stream meets the coffee bed (unit radius ~1.6) ──
    this.splash = this.part(root, "WaterSplash", new vec3(DRIPPER_X, BED_Y, DRIPPER_Z))
    {
      const b = newBuilder(LAYOUT_PNC)
      flatLathe(b, [[0.9, 0.05], [1.25, 0.4], [1.6, 0.05]], 24, STREAM_C)
      this.render(this.splash, b)
    }
    this.splash.enabled = false

    this.createEvent("OnStartEvent").bind(() => { this.cam = this.findCamera(null) })
    // LateUpdate: runs after IK has moved the grabbed kettle this frame.
    this.createEvent("LateUpdateEvent").bind(() => this.onUpdate())
  }

  /**
   * LEAF test hook: simulate the hand holding the kettle so its spout tip sits at
   * `rel` (cm, relative to the cone rim centre). null releases it.
   */
  public holdTipAt(rel: vec3 | null): void {
    this.holdTip = rel
  }

  private rim(): vec3 {
    return this.cone.getTransform().getWorldPosition().add(new vec3(0, CONE_H, 0))
  }

  /** Spout tip offset from the kettle root for a given tilt. */
  private tipOffset(angle: number): vec3 {
    return GRIP.sub(BODY_C).add(quat.fromEulerAngles(0, 0, angle).multiplyVec3(SPOUT_TIP.sub(GRIP)))
  }

  private onUpdate(): void {
    const dt = getDeltaTime()
    this.clock += dt
    const bloom = (global as any).bloom as BloomState | undefined
    const brewing = !!bloom && bloom.phaseName === "brew"
    const showMe = !!bloom && !bloom.coachMode
    const autoPour = showMe && brewing && bloom!.stepKind === "pour" && !bloom!.paused
    const kt = this.kettle.getTransform()
    const rim = this.rim()

    this.held = this.manipHeld || this.holdTip !== null
    let pos = kt.getWorldPosition()
    let targetAngle = 0
    let pouring = false
    let flow = 0

    if (this.held) {
      if (this.holdTip) {
        pos = rim.add(this.holdTip).sub(this.tipOffset(this.angle))
      } else if (this.cam) {
        // Preview assist: a mouse has 2 DOF, so keep the grabbed kettle on the
        // vertical plane through the dripper (the cursor ray decides where on it).
        const c = this.cam.getTransform().getWorldPosition()
        const d = pos.sub(c)
        if (Math.abs(d.z) > 1e-3) {
          const t = (rim.z - c.z) / d.z
          if (t > 0) pos = c.add(d.uniformScale(t))
        }
      }
      // keep the held kettle within arm's reach of the dripper (and above the counter)
      pos.x = Math.min(rim.x + 45, Math.max(rim.x - 35, pos.x))
      pos.y = Math.min(rim.y + 35, Math.max(COUNTER_TOP_Y + BODY_C.y, pos.y))
      if (this.holdTip === null) pos.z = rim.z
      const tip = pos.add(this.tipOffset(this.angle))
      const rel = tip.sub(rim)
      const off = Math.sqrt(rel.x * rel.x + rel.z * rel.z)
      const r = this.overDripper ? OVER_EXIT_R : OVER_ENTER_R
      this.overDripper = off < r && rel.y > -1 && rel.y < OVER_MAX_H
      if (this.overDripper) {
        flow = flowFromHeight(rel.y)
        const n = (flow - FLOW_MIN) / (FLOW_MAX - FLOW_MIN)
        targetAngle = HELD_TILT_MIN + (HELD_TILT_MAX - HELD_TILT_MIN) * n
      }
      this.angle += (targetAngle - this.angle) * Math.min(1, dt * 6)
      pouring = this.overDripper && this.angle > HELD_TILT_MIN * 0.85
    } else {
      this.overDripper = false
      // Not held: "show me" auto pour, otherwise back to rest.
      targetAngle = autoPour ? POUR_TILT : 0
      const goal = autoPour ? POUR_TIP.sub(this.tipOffset(POUR_TILT)) : KETTLE_REST
      const k = Math.min(1, dt * 4)
      this.angle += (targetAngle - this.angle) * k
      pos = vec3.lerp(pos, goal, k)
      pouring = autoPour && this.angle > POUR_TILT * 0.93
      flow = 5
    }
    kt.setWorldPosition(pos)
    kt.setWorldRotation(quat.quatIdentity())
    this.kettleTiltSo.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, this.angle))
    this.kettleTilt = this.angle / HELD_TILT_MAX
    this.spoutTip = pos.add(this.tipOffset(this.angle))

    // Stream: from the live spout tip down to the coffee bed; thicker when faster.
    this.streamVisible = pouring
    this.stream.enabled = pouring
    this.splash.enabled = pouring
    if (pouring) {
      const tip = this.spoutTip
      const len = Math.max(0.5, tip.y - BED_Y)
      const w0 = (0.4 + 0.04 * flow) * STREAM_THICK   // v8: 2.5x thicker than v5
      const w = w0 * (1 + 0.18 * Math.sin(this.clock * 23) + 0.08 * Math.sin(this.clock * 41))
      const st = this.stream.getTransform()
      st.setWorldPosition(tip)
      st.setWorldRotation(quat.quatIdentity())
      st.setWorldScale(new vec3(w, len, w))
      // splash ring on the bed under the stream, gently pulsing
      const sp = this.splash.getTransform()
      const ss = w0 * (1 + 0.12 * Math.sin(this.clock * 17))
      sp.setWorldPosition(new vec3(tip.x, BED_Y + 0.05, tip.z))
      sp.setWorldRotation(quat.quatIdentity())
      sp.setWorldScale(new vec3(ss, 1 + 0.3 * Math.sin(this.clock * 29), ss))
    }

    // Coffee level: follows water poured so far, lagging (drip-through).
    if (!bloom || bloom.phaseName === "place" || bloom.phaseName === "recipe") {
      this.coffeeLevel = 0
      this.lastBrewT = 0
    } else {
      const dBrew = Math.max(0, bloom.brewT - this.lastBrewT)
      this.lastBrewT = bloom.brewT
      const goal = bloom.totalG > 0 ? Math.min(1, bloom.pouredG / bloom.totalG) : 0
      this.coffeeLevel += (goal - this.coffeeLevel) * Math.min(1, dBrew / DRIP_LAG_S)
      if (bloom.phaseName === "done") this.coffeeLevel = Math.max(this.coffeeLevel, goal)
    }
    this.setCoffee(this.coffeeLevel)
  }

  private findCamera(parent: SceneObject | null): SceneObject | null {
    const n = parent ? parent.getChildrenCount() : global.scene.getRootObjectsCount()
    for (let i = 0; i < n; i++) {
      const so = parent ? parent.getChild(i) : global.scene.getRootObject(i)
      if (so.getComponent("Component.Camera")) return so
      const r = this.findCamera(so)
      if (r) return r
    }
    return null
  }

  private setCoffee(level: number): void {
    const h = (LIQ_MAX - LIQ_MIN) * level
    this.coffee.enabled = h > 0.05
    this.coffee.getTransform().setLocalScale(new vec3(1, Math.max(0.01, h), 1))
  }

  private part(parent: SceneObject, name: string, pos: vec3): SceneObject {
    const so = global.scene.createSceneObject(name)
    so.setParent(parent)
    so.getTransform().setWorldPosition(pos)
    return so
  }

  private render(so: SceneObject, b: MeshBuilder): void {
    const rmv = so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    rmv.mesh = b.getMesh()
    rmv.mainMaterial = STANDIN_MAT
    b.updateMesh()
  }
}
