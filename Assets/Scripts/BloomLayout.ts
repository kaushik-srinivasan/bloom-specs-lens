// BloomLayout.ts — shared world layout (cm) and small mesh helpers for Bloom.
//
// World frame: DeviceTracking(World) puts the user's eyes at the origin looking
// down -Z at session start. The stand-in counter sits ~60 cm in front of the user
// and below eye level so the cone's coffee bed is ~18 deg below the horizon:
// "down at the coffee bed, a bit below eye level" while staying inside the view.

export const DRIPPER_X = 0
export const DRIPPER_Z = -100
// Counter top relative to eye height: set ~100 cm away with the rim ~30 cm below
// the eyes (~5 deg under the default preview camera's 12 deg downward gaze), so
// the dripper sits just below centre and the card + Pause fit the Specs FOV.
export const COUNTER_TOP_Y = -55

export const CARAFE_H = 15        // carafe ~15 cm tall
export const CARAFE_R = 6.5       // body radius
export const CONE_H = 10          // V60 cone height above the carafe lip
export const CONE_TOP_R = 6       // 12 cm across the top
export const CONE_BOTTOM_R = 2

/** World position of the centre of the V60 rim (where everything is anchored). */
export const RIM_WORLD = new vec3(DRIPPER_X, COUNTER_TOP_Y + CARAFE_H + CONE_H, DRIPPER_Z)

// ── Mesh helpers ────────────────────────────────────────────────────────────

export const LAYOUT_PNC = [
  {name: "position", components: 3},
  {name: "normal", components: 3, normalized: true},
  {name: "color", components: 4},
]

export const LAYOUT_PN = [
  {name: "position", components: 3},
  {name: "normal", components: 3, normalized: true},
]

// Baked lighting for the unlit stand-in: ambient + one soft key light, so the
// props read as 3D without depending on scene lights (an unlit face on an
// additive display is black, i.e. invisible).
const KEY = new vec3(0.35, 0.85, 0.4).normalize()
export function shade(c: vec4, nx: number, ny: number, nz: number): number[] {
  const d = Math.max(0, nx * KEY.x + ny * KEY.y + nz * KEY.z)
  const k = 0.62 + 0.38 * d
  return [c.x * k, c.y * k, c.z * k, c.w]
}

export function newBuilder(layout: any[]): MeshBuilder {
  const b = new MeshBuilder(layout)
  b.topology = MeshTopology.Triangles
  b.indexType = MeshIndexType.UInt16
  return b
}

export function clearBuilder(b: MeshBuilder): void {
  const ic = b.getIndicesCount()
  if (ic > 0) b.eraseIndices(0, ic)
  const vc = b.getVerticesCount()
  if (vc > 0) b.eraseVertices(0, vc)
}

/**
 * Surface of revolution around +Y. profile = [radius, y] pairs bottom->top.
 * Smooth normals from the profile slope. Optional per-vertex colour.
 */
export function lathe(b: MeshBuilder, profile: number[][], segs: number, color?: vec4): void {
  const base = b.getVerticesCount()
  const data: number[] = []
  const idx: number[] = []
  const rows = profile.length
  for (let i = 0; i < rows; i++) {
    const [r, y] = profile[i]
    const a = profile[Math.max(0, i - 1)]
    const c = profile[Math.min(rows - 1, i + 1)]
    const dr = c[0] - a[0]
    const dy = c[1] - a[1]
    // outward normal in (r, y) plane
    let nr = dy
    let ny = -dr
    const len = Math.sqrt(nr * nr + ny * ny) || 1
    nr /= len
    ny /= len
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2
      const cs = Math.cos(th)
      const sn = Math.sin(th)
      data.push(r * cs, y, r * sn, nr * cs, ny, nr * sn)
      if (color) data.push(...shade(color, nr * cs, ny, nr * sn))
    }
  }
  const stride = segs + 1
  for (let i = 0; i < rows - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const v0 = base + i * stride + s
      const v1 = v0 + 1
      const v2 = v0 + stride
      const v3 = v2 + 1
      idx.push(v0, v2, v1, v1, v2, v3)
    }
  }
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Flat disc (cap) facing +Y at height y. */
export function disc(b: MeshBuilder, r: number, y: number, segs: number, color?: vec4): void {
  const base = b.getVerticesCount()
  const data: number[] = [0, y, 0, 0, 1, 0]
  if (color) data.push(...shade(color, 0, 1, 0))
  for (let s = 0; s <= segs; s++) {
    const th = (s / segs) * Math.PI * 2
    data.push(r * Math.cos(th), y, r * Math.sin(th), 0, 1, 0)
    if (color) data.push(...shade(color, 0, 1, 0))
  }
  const idx: number[] = []
  for (let s = 0; s < segs; s++) idx.push(base, base + 2 + s, base + 1 + s)
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Axis-aligned box centred at c with size s. */
export function box(b: MeshBuilder, c: vec3, s: vec3, color?: vec4): void {
  const hx = s.x / 2, hy = s.y / 2, hz = s.z / 2
  const faces: [number[], number[][]][] = [
    [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
    [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]]],
    [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
    [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
    [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]],
    [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]],
  ]
  for (const [n, q] of faces) {
    const base = b.getVerticesCount()
    const data: number[] = []
    for (const p of q) {
      data.push(c.x + p[0], c.y + p[1], c.z + p[2], n[0], n[1], n[2])
      if (color) data.push(...shade(color, n[0], n[1], n[2]))
    }
    b.appendVerticesInterleaved(data)
    b.appendIndices([base, base + 1, base + 2, base, base + 2, base + 3])
  }
}

/**
 * Flat annulus arc in the XZ plane (facing +Y), from angle 0 (far side, -Z, i.e.
 * "12 o'clock" seen from above by the user) sweeping CLOCKWISE seen from above
 * (towards +X) by frac*2PI.
 */
export function annulusArc(b: MeshBuilder, rIn: number, rOut: number, frac: number,
    segsFull: number, y = 0): void {
  const segs = Math.max(1, Math.ceil(segsFull * Math.min(1, frac)))
  const sweep = Math.PI * 2 * Math.min(1, frac)
  const base = b.getVerticesCount()
  const data: number[] = []
  const idx: number[] = []
  for (let s = 0; s <= segs; s++) {
    const a = (s / segs) * sweep
    const sx = Math.sin(a)
    const cz = -Math.cos(a)
    data.push(sx * rIn, y, cz * rIn, 0, 1, 0)
    data.push(sx * rOut, y, cz * rOut, 0, 1, 0)
  }
  for (let s = 0; s < segs; s++) {
    const v = base + s * 2
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2)
  }
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Thin ribbon along an Archimedean spiral in the XZ plane (facing +Y). */
export function spiralRibbon(b: MeshBuilder, r0: number, r1: number, turns: number,
    width: number, steps: number, y = 0): void {
  const base = b.getVerticesCount()
  const data: number[] = []
  const idx: number[] = []
  const thMax = turns * Math.PI * 2
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const th = t * thMax
    const r = r0 + (r1 - r0) * t
    // taper the inner end so it starts as a point
    const w = width * Math.min(1, t * 6) * 0.5
    const x = Math.sin(th) * r
    const z = -Math.cos(th) * r
    data.push(Math.sin(th) * (r - w), y, -Math.cos(th) * (r - w), 0, 1, 0)
    data.push(Math.sin(th) * (r + w), y, -Math.cos(th) * (r + w), 0, 1, 0)
    if (x === Infinity || z === Infinity) break
  }
  for (let i = 0; i < steps; i++) {
    const v = base + i * 2
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2)
  }
  b.appendVerticesInterleaved(data)
  b.appendIndices(idx)
}

/** Vertical band (open cylinder) of radius r between y0 and y1. */
export function band(b: MeshBuilder, r: number, y0: number, y1: number, segs: number): void {
  lathe(b, [[r, y0], [r, y1]], segs)
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec - 1e-6))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r < 10 ? "0" : ""}${r}`
}

// ── Pour flow model (coach mode) ──────────────────────────────────────────
// Estimated flow from the spout's height above the cone rim: a lower (steeper)
// gooseneck pour is faster. 2 cm -> 12 g/s, 12 cm -> 2 g/s, linear, clamped.
// This is an estimate, not a measurement: Bloom has no scale.
export const FLOW_H_MIN = 2
export const FLOW_H_MAX = 12
export const FLOW_MAX = 12
export const FLOW_MIN = 2
export function flowFromHeight(h: number): number {
  const k = Math.min(1, Math.max(0, (h - FLOW_H_MIN) / (FLOW_H_MAX - FLOW_H_MIN)))
  return FLOW_MAX + (FLOW_MIN - FLOW_MAX) * k
}
/** Spout counts as "over the dripper" (kettle tilts) inside this horizontal radius (enter/exit, cm). */
export const OVER_ENTER_R = 8
export const OVER_EXIT_R = 10
/** Max spout height above the rim that still counts as a pour (cm). */
export const OVER_MAX_H = 22
