// StandInV60.ts — PREVIEW STAND-IN. Builds a counter, a glass carafe and a
// ceramic V60 cone at real size from code (no generated meshes needed).
// On real glasses this whole object would be deleted: the user's real dripper
// replaces it and the "Place here" pinch drops the anchor on it.

import {
  CARAFE_H, CARAFE_R, CONE_BOTTOM_R, CONE_H, CONE_TOP_R, COUNTER_TOP_Y, DRIPPER_X, DRIPPER_Z,
  LAYOUT_PNC, box, disc, lathe, newBuilder,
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

@component
export class StandInV60 extends BaseScriptComponent {
  /** The cone object Bloom anchors to (public so Bloom/LEAF can find it). */
  public cone!: SceneObject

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
