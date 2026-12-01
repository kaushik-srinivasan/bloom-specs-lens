// StandInV60.ts — PREVIEW STAND-IN. Builds a counter, a glass carafe and a
// ceramic V60 cone at real size from code (no generated meshes needed).
// On real glasses this whole object would be deleted: the user's real dripper
// replaces it and the "Place here" pinch drops the anchor on it.

import {
  CARAFE_H, CARAFE_R, CONE_BOTTOM_R, CONE_H, CONE_TOP_R, COUNTER_TOP_Y, DRIPPER_X, DRIPPER_Z,
  LAYOUT_PNC, box, disc, lathe, newBuilder, shade,
} from "./BloomLayout"

// Vertex-coloured UberUnlit (Vertex Color -> Base Color, two-sided); shading is baked.
const STANDIN_MAT = requireAsset("../Materials/StandInUnlit.mat") as Material

// Mid-to-light tones: the Specs display is additive, so a near-black prop would
// vanish. These read clearly in the preview.
const COUNTER_C = new vec4(0.62, 0.52, 0.42, 1)
const COUNTER_EDGE_C = new vec4(0.5, 0.41, 0.33, 1)
const GLASS_C = new vec4(0.62, 0.74, 0.8, 1)
const LID_C = new vec4(0.35, 0.3, 0.28, 1)
const CERAMIC_C = new vec4(0.94, 0.93, 0.9, 1)
const BED_C = new vec4(0.48, 0.32, 0.2, 1)
const STEEL_C = new vec4(0.8, 0.82, 0.85, 1)
const KNOB_C = new vec4(0.36, 0.33, 0.31, 1)
const WATER_C = new vec4(0.82, 0.93, 1.0, 1)
const COFFEE_C = new vec4(0.6, 0.36, 0.18, 1)

// ── Kettle poses (preview payoff) ──
// Spout tip in kettle-local space (kettle origin = centre of its base).
const SPOUT_TIP = new vec3(-10.2, 13.6, 0)
const KETTLE_REST = new vec3(DRIPPER_X + 27, COUNTER_TOP_Y, DRIPPER_Z - 3)
const POUR_TILT = 30 * Math.PI / 180          // tilt toward the dripper (about +Z)
// Where the spout tip should hang while pouring: just above the cone, a touch right.
const POUR_TIP = new vec3(DRIPPER_X + 4, COUNTER_TOP_Y + CARAFE_H + CONE_H + 3.5, DRIPPER_Z)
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
}

@component
export class StandInV60 extends BaseScriptComponent {
  /** The cone object Bloom anchors to (public so Bloom/LEAF can find it). */
  public cone!: SceneObject
  /** Preview payoff, exposed for LEAF: kettle tilt 0..1, stream shown, carafe level 0..1. */
  public kettleTilt = 0
  public streamVisible = false
  public coffeeLevel = 0

  private kettle!: SceneObject
  private stream!: SceneObject
  private coffee!: SceneObject
  private lastBrewT = 0
  private clock = 0

  onAwake(): void {
    const root = this.getSceneObject()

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

    // ── Gooseneck kettle (stand-in): body, lid + knob, thin curved spout, handle ──
    this.kettle = this.part(root, "Kettle", KETTLE_REST)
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
      this.render(this.kettle, b)
    }

    // ── Water stream: unit cylinder (y 0..-1) scaled to the drop height each frame ──
    this.stream = this.part(root, "WaterStream", POUR_TIP)
    {
      const b = newBuilder(LAYOUT_PNC)
      lathe(b, [[1, -1], [1, 0]], 12, WATER_C)
      this.render(this.stream, b)
    }
    this.stream.enabled = false

    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  private onUpdate(): void {
    const dt = getDeltaTime()
    this.clock += dt
    const bloom = (global as any).bloom as BloomState | undefined
    const brewing = !!bloom && bloom.phaseName === "brew"
    const pouring = brewing && bloom!.stepKind === "pour" && !bloom!.paused

    // Kettle: ease toward pour pose (spout over the cone) or back to rest.
    const target = pouring ? 1 : 0
    this.kettleTilt += (target - this.kettleTilt) * Math.min(1, dt * 3)
    if (Math.abs(target - this.kettleTilt) < 0.002) this.kettleTilt = target
    const k = this.kettleTilt
    const e = k * k * (3 - 2 * k)
    const rot = quat.fromEulerAngles(0, 0, POUR_TILT * e)
    const pourBase = POUR_TIP.sub(quat.fromEulerAngles(0, 0, POUR_TILT).multiplyVec3(SPOUT_TIP))
    const pos = vec3.lerp(KETTLE_REST, pourBase, e).add(new vec3(0, Math.sin(Math.PI * e) * 3, 0))
    const kt = this.kettle.getTransform()
    kt.setWorldPosition(pos)
    kt.setWorldRotation(rot)

    // Stream: from the live spout tip down to the coffee bed, only when fully tilted.
    this.streamVisible = pouring && this.kettleTilt > 0.93
    this.stream.enabled = this.streamVisible
    if (this.streamVisible) {
      const tip = kt.getWorldTransform().multiplyPoint(SPOUT_TIP)
      const len = Math.max(0.5, tip.y - BED_Y)
      const w = 0.17 * (1 + 0.18 * Math.sin(this.clock * 23) + 0.08 * Math.sin(this.clock * 41))
      const st = this.stream.getTransform()
      st.setWorldPosition(tip)
      st.setWorldRotation(quat.quatIdentity())
      st.setWorldScale(new vec3(w, len, w))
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
