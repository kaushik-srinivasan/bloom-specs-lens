// Bloom.ts — glance-free V60 pour-over coach for Specs (eyes stay on the pour).
//
// Flow: PLACE ("Place here" marker on the cone) -> RECIPE (card: Light/Bold,
// "coach my pour" / "show me", demo speed, Start) -> BREW (timed steps: spiral,
// ring, target label, carafe line, ticks/chime, edge arrow, small Pause) -> DONE
// ("Done - m:ss" card + Brew again; fades after 20 s) -> RECIPE.
//
// Coach mode (default): the user holds the kettle. Bloom estimates the flow from
// the spout height above the rim (lower = faster, ~2-12 g/s) and integrates it
// while the stream lands in the cone. The ring fills from the estimated grams,
// "stop" + chime when the step target is reached, and live cues ("slower",
// "faster", "centre") coach the pour. It is an estimate, not a scale.
// Show-me mode: the stand-in kettle pours by itself and the ring follows time.
//
// Everything after placement is parented to one BrewAnchor that is dropped on the
// V60 cone, so walking around keeps it on the cone at real size.

import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {Switch} from "UIKit.lspkg/Scripts/Components/Switch/Switch"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {
  CARAFE_H, CARAFE_R, CONE_H, CONE_TOP_R, LAYOUT_PN, RIM_WORLD, annulusArc, band, clearBuilder,
  flowFromHeight, fmtTime, newBuilder, spiralRibbon,
} from "./BloomLayout"

const GLOW_MAT = requireAsset("../Materials/BloomGlow.mat") as Material
const TICK_SFX = requireAsset("../Audio/tick.wav") as AudioTrackAsset
const CHIME_SFX = requireAsset("../Audio/chime.wav") as AudioTrackAsset
const ATTN_SFX = requireAsset("../Audio/attention.wav") as AudioTrackAsset

// ── Recipes ─────────────────────────────────────────────────────────────────
type StepKind = "pour" | "wait" | "drawdown"
interface Step {kind: StepKind; start: number; end: number; target: number; label: string}
interface Recipe {id: string; title: string; total: number; dose: number; steps: Step[]}

function recipe(id: string, title: string, dose: number, t1: number, t2: number, t3: number,
    end: number): Recipe {
  const steps: Step[] = [
    {kind: "pour", start: 0, end: 10, target: t1, label: `pour to ${t1} g`},
    {kind: "wait", start: 10, end: 45, target: t1, label: "wait - let it bloom"},
    {kind: "pour", start: 45, end: 75, target: t2, label: `pour to ${t2} g`},
    {kind: "wait", start: 75, end: 90, target: t2, label: "wait - next pour"},
    {kind: "pour", start: 90, end: 115, target: t3, label: `pour to ${t3} g`},
    {kind: "drawdown", start: 115, end, target: t3, label: "wait (drawdown)"},
  ]
  return {id, title, total: t3, dose, steps}
}

export const RECIPES: Recipe[] = [
  recipe("light", "Light 15:250", 250 / 15, 50, 150, 250, 180),
  recipe("bold", "Bold 18:270", 270 / 18, 60, 165, 270, 195),
]

// ── Tunables ────────────────────────────────────────────────────────────────
const DEMO_SPEED = 3
const WARN_S = 3            // tick-tick / amber / pre-pour window (brew seconds)
const DONE_FADE_S = 20      // done card fades if ignored (real seconds)
const VIEW_HALF_ANGLE = 20  // dripper counts as "in view" within this cone (deg)

// Sizes (cm), relative to the rim centre.
const SPIRAL_R = 4          // ~8 cm across
const SPIRAL_Y = 1.2        // just above the rim
const RING_R = 8            // ~16 cm across
const RING_W = 1.8          // thick enough to read from ~100 cm at a shallow angle (iter 4: +50%)
// Ring + spiral tilt toward the user (far side up) so they read from eye height
// instead of collapsing into a thin ellipse. Still centred on the dripper.
const GUIDE_TILT_DEG = 16
// Layout is sized for the Specs preview FOV (~33 x 40 deg in a portrait panel):
// at ~100 cm everything below sits within about +/-26 cm of the dripper.
const LABEL_POS = new vec3(-4, 8.5, 0)       // above the ring, nudged left so the held kettle never covers it
const CARD_POS = new vec3(-18, -3, 3)        // left of the dripper
// v3: Pause moved LEFT of the dripper - the held kettle now occupies the right side.
const PAUSE_POS = new vec3(-17, -9, 3)
// Coaching cue: left of the spiral, big and bright, one at a time.
const CUE_POS = new vec3(-14, 2.5, 4)
const CENTRE_TOL = 2.5      // cm off the cone centre before "centre"
const PACE_TOL = 0.3        // +/-30% of the step's pace before "slower"/"faster"
const CUE_DEBOUNCE = 0.4    // s a condition must hold before its cue shows
const CUE_LINGER = 1.5      // s a corrected cue lingers (dimmed) before fading
const GREEN_S = 1.5         // ring flashes green this long when the target is reached
const EARLY_EST_G = 5       // below this many estimated grams in a pour step the sub-line says "pouring..."
// v8: Done card centred over the dripper rim, at the "pour to N g" label height (LABEL_POS.y + 2.4).
const DONE_POS = new vec3(0, LABEL_POS.y + 2.4, 0)
const CARD_W = 15

// Colours (additive display: bright and saturated, never dark).
const WHITE = new vec4(1, 1, 1, 1)
const DIM_TXT = new vec4(1, 1, 1, 0.9)    // v3: small labels brighter
const GREEN = new vec4(0.45, 1.0, 0.55, 1)
const CUE_C: {[k: string]: vec4} = {
  slower: new vec4(1.0, 0.62, 0.3, 1),
  faster: new vec4(0.55, 0.95, 1.0, 1),
  centre: new vec4(1.0, 0.75, 0.2, 1),
  stop: GREEN,
}
const CYAN = new vec4(0.55, 0.95, 1.0, 1)
const SPIRAL_C = new vec4(0.8, 1.0, 1.0, 1)   // near-white cyan: brightest thing in view
const AMBER = new vec4(1.0, 0.7, 0.15, 1)
const PAUSED_C = new vec4(0.75, 0.75, 0.8, 1)
// Edge arrow: head-locked at ARROW_DIST, offset ~7 deg sideways / ~5 deg vertically
// so it sits inside the (narrow) Specs display, not at the camera FOV edge.
const ARROW_C = new vec4(1.0, 0.78, 0.2, 1)
const ARROW_DIST = 50
const ARROW_EDGE_X = 6
const ARROW_EDGE_Y = 3      // v8: 2x arrow + label; pulled in so the label stays on the display when pointing down
const ARROW_SIZE = 2        // v8: arrow + label scale (2x the v7 size)

// Text roles: Text.size -> em height ~ size * 0.0625 cm. Target label ~2 cm.
const GLYPH_CM_PER_SIZE = 3.0 / 48
// Measured in preview: world Text renders ~half the em height assumed above,
// so every role is scaled up to stay readable from ~100 cm (and in a 1080p video).
const TEXT_SCALE = 1.8
const SMALL = 1.3   // v3: small labels (hints, countdown, Pause, arrow label) 1.3x

enum Phase {Place, Recipe, Brew, Done}

/** A glow mesh with its own material clone so alpha/colour can be animated. */
class Glow {
  so: SceneObject
  mat: Material
  rmv: RenderMeshVisual
  b: MeshBuilder
  alpha = 0
  target = 0
  color = WHITE
  constructor(parent: SceneObject, name: string, pos: vec3) {
    this.so = global.scene.createSceneObject(name)
    this.so.setParent(parent)
    this.so.getTransform().setLocalPosition(pos)
    this.rmv = this.so.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    this.mat = GLOW_MAT.clone()
    this.mat.mainPass.blendMode = BlendMode.PremultipliedAlpha
    this.mat.mainPass.twoSided = true
    this.mat.mainPass.depthWrite = false
    this.rmv.mainMaterial = this.mat
    this.b = newBuilder(LAYOUT_PN)
    this.rmv.mesh = this.b.getMesh()
    this.apply()
  }
  commit(): void { this.b.updateMesh() }
  step(dt: number, rate = 4): void {
    const k = Math.min(1, dt * rate)
    this.alpha += (this.target - this.alpha) * k
    if (Math.abs(this.target - this.alpha) < 0.003) this.alpha = this.target
    this.apply()
  }
  snap(a: number): void { this.alpha = a; this.target = a; this.apply() }
  apply(): void {
    const a = this.alpha * this.color.w
    // premultiplied
    this.mat.mainPass.baseColor = new vec4(this.color.x * a, this.color.y * a, this.color.z * a, a)
    this.so.enabled = this.alpha > 0.004
  }
}

@component
export class Bloom extends BaseScriptComponent {
  // ── Public state (read by LEAF scenarios) ──
  public phase: Phase = Phase.Place
  public phaseName = "place"
  public recipeId = "light"
  public demoSpeed = false
  public paused = false
  /** Pace model (not a measurement): water the user should have poured by now, and the recipe total. */
  public pouredG = 0
  public totalG = 0
  public brewT = 0           // brew clock (s), frozen while paused
  public wallT = 0           // real seconds since Start, includes pauses
  /** Total brew time for the Done card: brew clock + real time spent paused. */
  public totalT = 0
  public stepIndex = -1
  public stepKind = ""
  public targetText = ""
  public countdownText = ""
  public ringFrac = 0
  public ringAmber = false
  public spiralAlpha = 0
  public ringAlpha = 0
  public arrowVisible = false
  public dripperInView = true
  public tickCount = 0
  public chimeCount = 0
  public attentionCount = 0
  public doneText = ""
  // ── Coach mode (pour estimate) ──
  public coachMode = true
  /** Estimated water poured so far (g): integral of the estimated flow while the stream is on the cone. */
  public estG = 0
  public flowGps = 0
  public kettleHeld = false
  public pouringOnCone = false
  public spoutOffCm = 0
  public spoutHeightCm = 0
  public offCentre = false
  /** Cue on screen ("" when hidden) and the condition currently true. */
  public cueText = ""
  public cueWanted = ""
  public cueAlpha = 0
  public ringGreen = false
  public targetReachedCount = 0
  /** Test hook: when > 0 replaces the brew speed multiplier (LEAF only). */
  public timeScaleOverride = 0

  private root!: SceneObject
  private anchor!: SceneObject
  private cam: SceneObject | null = null
  private marker!: SceneObject
  private markerRing!: Glow
  private markerText!: Text
  private markerHover = false
  private placing = false
  private spiral!: Glow
  private spiralHalo!: Glow
  private ringTrack!: Glow
  private ringFill!: Glow
  private carafeLine!: Glow
  private labelRoot!: SceneObject
  private targetLabel!: Text
  private countdownLabel!: Text
  private card!: SceneObject
  private lightBtn!: Button
  private boldBtn!: Button
  private demoSwitch!: Switch
  private coachBtn!: Button
  private coachLabel!: Text
  private modeHint!: Text
  private cueRoot!: SceneObject
  private cueLabel!: Text
  private cueArrow!: Glow
  private cueShown = ""
  private cueCand = ""
  private cueCandT = 0
  private cueClearT = 0
  private spoutRel = vec3.zero()
  private reachedSteps = new Set<number>()
  private greenUntil = 0
  private pauseRoot!: SceneObject
  private pauseLabel!: Text
  private restartBtnSo!: SceneObject
  private doneCard!: SceneObject
  private doneLabel!: Text
  private arrow!: Glow
  private arrowLabelSo!: SceneObject
  private arrowLabel!: Text
  private tickAudio!: AudioComponent
  private chimeAudio!: AudioComponent
  private attnAudio!: AudioComponent

  private lastFillSegs = -1
  private lastTickKey = ""
  private chimedSteps = new Set<number>()
  private attnSteps = new Set<number>()
  private doneTimer = 0
  private clock = 0
  private cardTween: {so: SceneObject; from: number; to: number; t: number; dur: number}[] = []

  onAwake(): void {
    ThemeService.getInstance().setTheme(System3)
    this.root = this.getSceneObject()
    ;(global as any).bloom = this

    this.tickAudio = this.audio("TickAudio", TICK_SFX)
    this.chimeAudio = this.audio("ChimeAudio", CHIME_SFX)
    this.attnAudio = this.audio("AttentionAudio", ATTN_SFX)

    this.buildMarker()

    this.anchor = this.obj(this.root, "BrewAnchor")
    this.anchor.getTransform().setWorldPosition(RIM_WORLD)
    this.buildGuides()
    this.buildLabel()
    this.buildCue()
    this.buildRecipeCard()
    this.buildPause()
    this.buildDoneCard()
    this.anchor.enabled = false

    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  // ── Construction ──────────────────────────────────────────────────────────

  private obj(parent: SceneObject, name: string, pos?: vec3): SceneObject {
    const so = global.scene.createSceneObject(name)
    so.setParent(parent)
    if (pos) so.getTransform().setLocalPosition(pos)
    return so
  }

  private audio(name: string, track: AudioTrackAsset): AudioComponent {
    const a = this.obj(this.root, name).createComponent("Component.AudioComponent") as AudioComponent
    a.audioTrack = track
    a.volume = 0.8
    return a
  }

  private txt(host: SceneObject, s: string, size: number, w: number, color: vec4,
      align = HorizontalAlignment.Center, weight = 600): Text {
    const t = host.createComponent("Component.Text") as Text
    t.text = s
    t.depthTest = true
    t.size = Math.round(size * TEXT_SCALE)
    t.weight = weight
    const h = size * GLYPH_CM_PER_SIZE * 1.4
    t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2)
    t.horizontalOverflow = HorizontalOverflow.Overflow
    t.horizontalAlignment = align
    t.verticalAlignment = VerticalAlignment.Center
    t.textFill.mode = TextFillMode.Solid
    t.textFill.color = color
    return t
  }

  private button(parent: SceneObject, name: string, label: string, pos: vec3, w: number, h: number,
      labelSize: number, onPress: () => void): Button {
    const host = this.obj(parent, name, pos)
    const b = host.createComponent(Button.getTypeName()) as Button
    b.size = new vec3(w, h, 1)
    b.setVariant({style: "Prism"})   // bright glassy fill: reads on the additive display
    const lt = this.txt(this.obj(host, "Label", new vec3(0, 0, 1.0)), label, labelSize, w - 1, WHITE)
    lt.depthTest = false   // v3.1: never clipped by the Prism glass (Pause label was cut)
    b.onTriggerUp.add(() => onPress())
    return b
  }

  private buildMarker(): void {
    // Floats just above the cone rim. Pinch it (IK Interactable) to anchor.
    this.marker = this.obj(this.root, "PlaceMarker")
    this.marker.getTransform().setWorldPosition(RIM_WORLD.add(new vec3(0, 6, 0)))
    this.markerRing = new Glow(this.marker, "MarkerRing", vec3.zero())
    annulusArc(this.markerRing.b, 3.2, 4.0, 1, 64)
    this.markerRing.commit()
    this.markerRing.color = CYAN
    this.markerRing.snap(0.9)
    // Ring faces the user (rotate the XZ annulus up into the XY plane).
    this.markerRing.so.getTransform().setLocalRotation(quat.fromEulerAngles(Math.PI / 2, 0, 0))
    const tHost = this.obj(this.marker, "MarkerText", new vec3(0, 7.5, 0))
    tHost.createComponent("Component.Canvas")
    this.markerText = this.txt(tHost, "Place here", 46, 24, WHITE)
    const sub = this.obj(this.marker, "MarkerHint", new vec3(0, 4.7, 0))
    sub.createComponent("Component.Canvas")
    this.txt(sub, "pinch to anchor on the dripper", 26 * SMALL, 42, DIM_TXT, HorizontalAlignment.Center, 600)

    const col = this.marker.createComponent("Physics.ColliderComponent") as ColliderComponent
    const sphere = Shape.createSphereShape()
    sphere.radius = 5
    col.shape = sphere
    this.marker.createComponent(Interactable.getTypeName())
  }

  private buildGuides(): void {
    const guides = this.obj(this.anchor, "Guides")
    guides.getTransform().setLocalRotation(quat.fromEulerAngles(GUIDE_TILT_DEG * Math.PI / 180, 0, 0))
    // Spiral: glowing pour path just above the rim, plus a soft halo.
    this.spiralHalo = new Glow(guides, "SpiralHalo", new vec3(0, SPIRAL_Y - 0.02, 0))
    spiralRibbon(this.spiralHalo.b, 0.4, SPIRAL_R, 2.5, 1.5, 220)
    this.spiralHalo.commit()
    this.spiralHalo.color = new vec4(CYAN.x, CYAN.y, CYAN.z, 0.35)
    this.spiral = new Glow(guides, "Spiral", new vec3(0, SPIRAL_Y, 0))
    spiralRibbon(this.spiral.b, 0.4, SPIRAL_R, 2.5, 0.6, 220)
    this.spiral.commit()
    this.spiral.color = SPIRAL_C

    // Progress ring around the dripper at rim height.
    this.ringTrack = new Glow(guides, "ProgressRingTrack", new vec3(0, 0, 0))
    annulusArc(this.ringTrack.b, RING_R - RING_W / 2, RING_R + RING_W / 2, 1, 128)
    this.ringTrack.commit()
    this.ringTrack.color = new vec4(1, 1, 1, 0.28)
    this.ringFill = new Glow(guides, "ProgressRing", new vec3(0, 0.05, 0))
    this.ringFill.color = CYAN

    // Carafe level line: a faint band around the carafe, height set per step.
    this.carafeLine = new Glow(this.anchor, "CarafeLine", new vec3(0, -(CONE_H + CARAFE_H), 0))
    band(this.carafeLine.b, CARAFE_R + 0.25, -0.15, 0.15, 64)
    this.carafeLine.commit()
    this.carafeLine.color = new vec4(1, 1, 1, 0.6)
  }

  private buildLabel(): void {
    this.labelRoot = this.obj(this.anchor, "TargetLabelRoot", LABEL_POS)
    this.labelRoot.createComponent("Component.Canvas")
    // Centred above the ring; ~2.9 cm target line, ~2 cm countdown.
    const t = this.obj(this.labelRoot, "TargetLabel", new vec3(0, 2.4, 0))
    this.targetLabel = this.txt(t, "", 64, 40, WHITE, HorizontalAlignment.Center, 800)
    const c = this.obj(this.labelRoot, "CountdownLabel", new vec3(0, -2.3, 0))
    this.countdownLabel = this.txt(c, "", 40 * SMALL, 50, WHITE, HorizontalAlignment.Center, 700)
    this.labelRoot.enabled = false
  }

  private buildRecipeCard(): void {
    this.card = this.obj(this.anchor, "RecipeCard", CARD_POS)
    this.card.createComponent("Component.Canvas")
    const plate = this.card.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    const bw = CARD_W - 1.5
    plate.size = new vec2(CARD_W, 28)
    plate.cornerRadius = 1.4
    plate.backgroundColor = new vec4(0.14, 0.14, 0.16, 1)
    const content = this.obj(this.card, "Content", new vec3(0, 0, 0.6))
    this.txt(this.obj(content, "Title", new vec3(0, 12.0, 0)), "Bloom  ·  V60", 30, bw, WHITE)
    this.txt(this.obj(content, "Hint", new vec3(0, 9.9, 0)), "pick a recipe, then Start", 16 * SMALL, bw, DIM_TXT,
      HorizontalAlignment.Center, 600)
    this.lightBtn = this.button(content, "LightButton", "Light 15:250", new vec3(0, 6.8, 0), bw, 3.5, 27,
      () => this.selectRecipe("light"))
    this.boldBtn = this.button(content, "BoldButton", "Bold 18:270", new vec3(0, 2.9, 0), bw, 3.5, 27,
      () => this.selectRecipe("bold"))
    this.lightBtn.setIsToggleable(true)
    this.boldBtn.setIsToggleable(true)

    // Mode: "coach my pour" (you hold the kettle; Bloom estimates the pour) vs "show me" (auto).
    this.coachBtn = this.button(content, "CoachToggle", "coach my pour", new vec3(0, -1.0, 0), bw, 3.3, 25,
      () => this.setCoachMode(!this.coachMode))
    this.coachBtn.setIsToggleable(true)
    this.coachLabel = this.coachBtn.getSceneObject().getChild(0).getComponent("Component.Text") as Text
    this.modeHint = this.txt(this.obj(content, "ModeHint", new vec3(0, -3.6, 0)), "", 15 * SMALL, bw, DIM_TXT,
      HorizontalAlignment.Center, 600)

    const row = this.obj(content, "DemoSpeedRow", new vec3(0, -6.6, 0))
    this.txt(this.obj(row, "Label", new vec3(-2.6, 0, 0)), "demo speed 3x", 22 * SMALL, 9, WHITE,
      HorizontalAlignment.Left, 600)
    const swHost = this.obj(row, "DemoSpeedSwitch", new vec3(4.6, 0, 0.3))
    this.demoSwitch = swHost.createComponent(Switch.getTypeName()) as Switch
    // Prism style (pre-init; no public setter): the default Flat style is a dark
    // pill that disappears on the additive display.
    ;(this.demoSwitch as unknown as {_styleSystem3: string})._styleSystem3 = "Prism"
    this.demoSwitch.size = new vec3(5.2, 2.6, 1)
    this.demoSwitch.onFinished.add((on: boolean) => { this.demoSpeed = on })

    this.button(content, "StartButton", "Start", new vec3(0, -10.9, 0), bw, 4.3, 34, () => this.startBrew())
    this.syncMode()
  }

  private buildCue(): void {
    // One big, bright coaching cue next to the spiral ("slower" / "faster" /
    // "centre" + arrow / "stop"), shown only while pouring.
    this.cueRoot = this.obj(this.anchor, "CoachCue", CUE_POS)
    const th = this.obj(this.cueRoot, "CueText")
    th.createComponent("Component.Canvas")
    this.cueLabel = this.txt(th, "", 78, 16, WHITE, HorizontalAlignment.Center, 800)
    this.cueArrow = new Glow(this.cueRoot, "CueArrow", new vec3(0, -3.9, 0.1))
    // arrow pointing +X in the cue's XY plane (~3.4 cm)
    this.cueArrow.b.appendVerticesInterleaved([
      1.9, 0, 0, 0, 0, 1,
      -0.4, 1.4, 0, 0, 0, 1,
      -0.4, -1.4, 0, 0, 0, 1,
      -0.4, 0.45, 0, 0, 0, 1,
      -1.6, 0.45, 0, 0, 0, 1,
      -1.6, -0.45, 0, 0, 0, 1,
      -0.4, -0.45, 0, 0, 0, 1,
    ])
    this.cueArrow.b.appendIndices([0, 1, 2, 3, 4, 5, 3, 5, 6])
    this.cueArrow.commit()
    this.cueArrow.color = CUE_C.centre
    this.cueArrow.snap(0)
    this.cueRoot.enabled = false
  }

  private buildPause(): void {
    this.pauseRoot = this.obj(this.anchor, "PauseRoot", PAUSE_POS)
    this.pauseRoot.createComponent("Component.Canvas")
    const pb = this.button(this.pauseRoot, "PauseButton", "", new vec3(0, 0, 0), 10, 4.3, 26 * SMALL,
      () => this.togglePause())
    pb.opacity = 0.9
    this.pauseLabel = pb.getSceneObject().getChild(0).getComponent("Component.Text") as Text
    this.pauseLabel.text = "Pause"
    this.pauseLabel.textFill.color = DIM_TXT
    const rb = this.button(this.pauseRoot, "RestartButton", "Restart", new vec3(0, -4.6, 0), 9, 3.8, 24 * SMALL,
      () => this.goRecipe())
    this.restartBtnSo = rb.getSceneObject()
    this.restartBtnSo.enabled = false
    this.pauseRoot.enabled = false
  }

  private buildDoneCard(): void {
    this.doneCard = this.obj(this.anchor, "DoneCard", DONE_POS)
    this.doneCard.createComponent("Component.Canvas")
    const plate = this.doneCard.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    plate.size = new vec2(CARD_W, 10)
    plate.cornerRadius = 1.5
    plate.backgroundColor = new vec4(0.14, 0.14, 0.16, 1)
    const content = this.obj(this.doneCard, "Content", new vec3(0, 0, 0.6))
    this.doneLabel = this.txt(this.obj(content, "DoneLabel", new vec3(0, 2.3, 0)), "Done - 0:00", 38, CARD_W - 1.5, WHITE)
    this.button(content, "BrewAgainButton", "Brew again", new vec3(0, -2.0, 0), CARD_W - 2, 3.8, 28, () => this.goRecipe())
    this.doneCard.enabled = false
  }

  private buildArrow(): void {
    // Head-locked chevron just inside the Specs display edge, parented to the
    // camera, with a "dripper" label that stays upright under it.
    const parent = this.cam ?? this.root
    this.arrow = new Glow(parent, "EdgeArrow", new vec3(0, 0, -ARROW_DIST))
    // triangle pointing +Y in the camera XY plane (built in XZ then rotated); ~4 cm x ARROW_SIZE
    const b = this.arrow.b
    const s = ARROW_SIZE
    b.appendVerticesInterleaved([
      0, 0, -2.8 * s, 0, 1, 0,
      -2.0 * s, 0, 1.2 * s, 0, 1, 0,
      2.0 * s, 0, 1.2 * s, 0, 1, 0,
      0, 0, 0.0, 0, 1, 0,
    ])
    b.appendIndices([0, 1, 3, 0, 3, 2])
    this.arrow.commit()
    this.arrow.color = ARROW_C
    this.arrow.mat.mainPass.depthTest = false
    this.arrowLabelSo = this.obj(this.arrow.so, "EdgeArrowLabel")
    this.arrowLabelSo.createComponent("Component.Canvas")
    this.arrowLabel = this.txt(this.arrowLabelSo, "dripper", 24 * SMALL * ARROW_SIZE, 14 * ARROW_SIZE, ARROW_C, HorizontalAlignment.Center, 700)
    this.arrowLabel.depthTest = false
    this.arrow.snap(0)
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  private onStart(): void {
    this.cam = this.findCamera(null)
    this.buildArrow()
    const it = this.marker.getComponent(Interactable.getTypeName()) as Interactable
    it.onTriggerStart.add(() => this.place())
    it.onHoverEnter.add(() => { this.markerHover = true })
    it.onHoverExit.add(() => { this.markerHover = false })
    this.setPhase(Phase.Place)
    print("[Bloom] ready - pinch 'Place here' on the V60")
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

  private findByName(parent: SceneObject | null, name: string): SceneObject | null {
    const n = parent ? parent.getChildrenCount() : global.scene.getRootObjectsCount()
    for (let i = 0; i < n; i++) {
      const so = parent ? parent.getChild(i) : global.scene.getRootObject(i)
      if (so.name === name) return so
      const r = this.findByName(so, name)
      if (r) return r
    }
    return null
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /** Pinch on "Place here": drop the anchor on the cone's rim. */
  public place(): void {
    if (this.phase !== Phase.Place || this.placing) return
    const cone = this.findByName(null, "V60Cone")
    const rim = cone ? cone.getTransform().getWorldPosition().add(new vec3(0, CONE_H, 0)) : RIM_WORLD
    this.anchor.getTransform().setWorldPosition(rim)
    print(`[Bloom] anchored at ${rim}`)
    // Switch phase a beat later so the pinch can finish on the marker
    // (disabling it inside onTriggerStart swallows the trigger-end event).
    this.placing = true
    const ev = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    ev.bind(() => { this.placing = false; this.goRecipe() })
    ev.reset(0.25)
  }

  public selectRecipe(id: string): void {
    this.recipeId = id
    print(`[Bloom] recipe ${id}`)
  }

  public setDemoSpeed(on: boolean): void {
    this.demoSpeed = on
    if (this.demoSwitch.isOn !== on) this.demoSwitch.isOn = on
  }

  /** Card toggle: "coach my pour" (default) vs "show me" (automatic kettle, time-driven ring). */
  public setCoachMode(on: boolean): void {
    if (this.phase === Phase.Brew) return
    this.coachMode = on
    this.syncMode()
    print(`[Bloom] mode ${on ? "coach" : "show me"}`)
  }

  private syncMode(): void {
    if (!this.coachLabel) return
    this.coachLabel.text = this.coachMode ? "coach my pour" : "show me (auto)"
    this.modeHint.text = this.coachMode ? "grab the kettle  ·  estimate, not a scale" : "the kettle pours by itself"
    if (this.coachBtn.isOn !== this.coachMode) this.coachBtn.isOn = this.coachMode
  }

  public startBrew(): void {
    if (this.phase !== Phase.Recipe) return
    this.brewT = 0
    this.pouredG = 0
    this.wallT = 0
    this.totalT = 0
    this.paused = false
    this.stepIndex = -1
    this.lastTickKey = ""
    this.chimedSteps.clear()
    this.attnSteps.clear()
    this.lastFillSegs = -1
    this.estG = 0
    this.flowGps = 0
    this.reachedSteps.clear()
    this.greenUntil = 0
    this.targetReachedCount = 0
    this.setPhase(Phase.Brew)
    print(`[Bloom] start ${this.recipeId} demo=${this.demoSpeed} mode=${this.coachMode ? "coach" : "show me"}`)
  }

  public togglePause(): void {
    if (this.phase !== Phase.Brew) return
    this.paused = !this.paused
    this.pauseLabel.text = this.paused ? "Resume" : "Pause"
    this.restartBtnSo.enabled = this.paused
    print(`[Bloom] paused=${this.paused}`)
  }

  public goRecipe(): void {
    this.paused = false
    this.setPhase(Phase.Recipe)
  }

  private setPhase(p: Phase): void {
    this.phase = p
    this.phaseName = ["place", "recipe", "brew", "done"][p]
    this.marker.enabled = p === Phase.Place
    this.anchor.enabled = p !== Phase.Place
    this.labelRoot.enabled = p === Phase.Brew
    this.pauseRoot.enabled = p === Phase.Brew
    this.restartBtnSo.enabled = false
    if (this.pauseLabel) this.pauseLabel.text = "Pause"
    this.fadeCard(this.card, p === Phase.Recipe)
    this.fadeCard(this.doneCard, p === Phase.Done)
    if (p !== Phase.Brew) {
      this.spiral.target = 0
      this.spiralHalo.target = 0
      this.carafeLine.target = 0
      this.ringFrac = 0
      this.ringAmber = false
      this.setFill(0, CYAN)
      this.stepIndex = -1
      this.stepKind = ""
      this.targetText = ""
      this.countdownText = ""
      this.offCentre = false
      this.ringGreen = false
    }
    // Ring track: faint "here's your dripper" in recipe, gone when done.
    this.ringTrack.target = p === Phase.Recipe || p === Phase.Brew ? 1 : 0
    this.ringFill.target = p === Phase.Brew ? 1 : 0
    if (p === Phase.Done) this.doneTimer = 0
  }

  private fadeCard(so: SceneObject, show: boolean): void {
    const t = so.getTransform()
    const cur = so.enabled ? t.getLocalScale().x : 0.001
    const to = show ? 1 : 0.001
    this.cardTween = this.cardTween.filter((c) => c.so !== so)
    if (Math.abs(cur - to) < 0.01 && so.enabled === show) return
    if (show) so.enabled = true
    this.cardTween.push({so, from: Math.max(0.001, cur), to, t: 0, dur: 0.35})
  }

  // ── Per-frame ─────────────────────────────────────────────────────────────

  private onUpdate(): void {
    const dt = getDeltaTime()
    this.clock += dt
    this.stepTweens(dt)
    this.syncRecipeButtons()
    this.faceUser()

    if (this.phase === Phase.Place) {
      const pulse = 0.75 + 0.25 * Math.sin(this.clock * 3)
      const s = this.markerHover ? 1.25 : 1.0
      this.markerRing.so.getTransform().setLocalScale(vec3.one().uniformScale(s * (0.95 + 0.05 * pulse)))
      this.markerRing.snap(this.markerHover ? 1 : pulse)
    } else if (this.phase === Phase.Brew) {
      this.updateBrew(dt)
    } else if (this.phase === Phase.Done) {
      this.doneTimer += dt
      if (this.doneTimer >= DONE_FADE_S) this.goRecipe()
    }
    if (this.phase !== Phase.Brew) { this.cueWanted = ""; this.offCentre = false }
    this.updateCue(dt)

    // spiral slow rotation (pour circle); turns amber while the stream is off-centre
    const sc = this.offCentre ? AMBER : SPIRAL_C
    if (this.spiral.color !== sc) {
      this.spiral.color = sc
      this.spiralHalo.color = new vec4(sc.x, sc.y, sc.z, 0.35)
    }
    const rot = quat.fromEulerAngles(0, -this.clock * 0.7, 0)
    this.spiral.so.getTransform().setLocalRotation(rot)
    this.spiralHalo.so.getTransform().setLocalRotation(rot)

    this.spiral.step(dt, 3)
    this.spiralHalo.target = this.spiral.target
    this.spiralHalo.step(dt, 3)
    this.ringTrack.step(dt)
    this.ringFill.step(dt)
    this.carafeLine.step(dt)
    this.arrow.step(dt, 8)
    this.spiralAlpha = this.spiral.alpha
    this.ringAlpha = this.ringFill.alpha
    this.arrowVisible = this.arrow.target > 0.5
  }

  private updateBrew(dt: number): void {
    const r = RECIPES.find((x) => x.id === this.recipeId) ?? RECIPES[0]
    const speed = this.timeScaleOverride > 0 ? this.timeScaleOverride : (this.demoSpeed ? DEMO_SPEED : 1)
    this.wallT += dt
    if (!this.paused) this.brewT += dt * speed
    this.totalT += this.paused ? dt : dt * speed

    const streaming = this.sensePour(dt, speed)

    const end = r.steps[r.steps.length - 1].end
    this.totalG = r.total
    if (this.brewT >= end) {
      this.pouredG = this.coachMode ? this.estG : r.total
      this.brewT = end
      this.play(this.chimeAudio, "chime")
      this.doneText = `Done - ${fmtTime(this.totalT)}`
      this.doneLabel.text = this.doneText
      this.setPhase(Phase.Done)
      print(`[Bloom] ${this.doneText}`)
      return
    }

    let i = r.steps.findIndex((s) => this.brewT >= s.start && this.brewT < s.end)
    if (i < 0) i = r.steps.length - 1
    const s = r.steps[i]

    // Step transition: chime + fade the spiral when a pour ends.
    if (i !== this.stepIndex) {
      const prev = this.stepIndex >= 0 ? r.steps[this.stepIndex] : null
      if (prev && prev.kind === "pour" && !this.chimedSteps.has(this.stepIndex)) {
        this.chimedSteps.add(this.stepIndex)
        this.play(this.chimeAudio, "chime")
      }
      this.stepIndex = i
      this.stepKind = s.kind
      print(`[Bloom] step ${i} ${s.kind} ${s.label}`)
    }

    const remaining = s.end - this.brewT
    const frac = (this.brewT - s.start) / (s.end - s.start)
    const next = r.steps[i + 1]
    const prePour = s.kind !== "pour" && !!next && next.kind === "pour" && remaining <= WARN_S
    const warnEnd = s.kind === "pour" && remaining <= WARN_S

    // Ticks at each whole brew-second in the last WARN_S seconds.
    if (warnEnd || prePour) {
      const mark = Math.ceil(remaining)
      const key = `${i}:${mark}`
      if (mark <= WARN_S && key !== this.lastTickKey && !this.paused) {
        this.lastTickKey = key
        this.play(this.tickAudio, "tick")
      }
    }

    // Is the dripper in view?
    this.dripperInView = this.isDripperInView()
    // Arrow stays up while a pour is starting or running and the dripper is out of view.
    const attentionWindow = prePour || s.kind === "pour"
    if (prePour && !this.dripperInView && !this.attnSteps.has(i + 1)) {
      this.attnSteps.add(i + 1)
      this.play(this.attnAudio, "attention")
    }
    this.updateArrow(attentionWindow && !this.dripperInView)

    let label: string
    let sub: string
    let color = CYAN
    let ringA = 1
    let fill = frac
    let want = ""
    this.offCentre = false
    if (s.kind === "pour" && this.coachMode) {
      // ── Coach: ring fills from the estimated grams toward the step target ──
      this.spiral.target = 1
      const prevT = i > 0 ? r.steps[i - 1].target : 0
      const stepG = s.target - prevT
      const pace = stepG / (s.end - s.start)          // g per brew-second
      fill = Math.min(1, Math.max(0, (this.estG - prevT) / stepG))
      const reached = this.estG >= s.target - 0.5
      if (reached && !this.reachedSteps.has(i)) {
        this.reachedSteps.add(i)
        this.chimedSteps.add(i)       // no second chime when the step's time ends
        this.targetReachedCount++
        this.greenUntil = this.clock + GREEN_S
        this.play(this.chimeAudio, "chime")
        print(`[Bloom] target ${s.target} g reached (est ${this.estG.toFixed(1)} g) - stop`)
      }
      label = reached ? "stop" : s.label
      const left = `${fmtTime(remaining)} left`
      // Early in a pour the estimate is too small to be meaningful: say "pouring..." until 5 g.
      sub = !this.kettleHeld && !reached && this.estG < prevT + 1
        ? `grab the kettle  ·  ${left}`
        : this.estG - prevT < EARLY_EST_G
          ? `pouring...  ·  ${left}`
          : `~${Math.round(this.estG)} g (est.)  ·  ${left}`
      this.pouredG = this.estG
      if (this.clock < this.greenUntil) color = GREEN
      else if (warnEnd && !reached) color = AMBER
      this.setCarafeLevel(r, s.target, 1)
      // Live cues (only while pouring, one at a time): stop > centre > slower > faster.
      if (streaming && !this.paused) {
        this.offCentre = this.spoutOffCm > CENTRE_TOL
        if (reached) want = "stop"
        else if (this.offCentre) want = "centre"
        else if (this.flowGps > pace * (1 + PACE_TOL)) want = "slower"
        else if (this.flowGps < pace * (1 - PACE_TOL)) want = "faster"
      }
    } else if (s.kind === "pour") {
      // ── Show me: the kettle pours by itself, the ring follows time ──
      this.spiral.target = 1
      label = s.label
      const prevT = i > 0 ? r.steps[i - 1].target : 0
      sub = `pace +${s.target - prevT} g in ${fmtTime(s.end - s.start)}  ·  ${fmtTime(remaining)} left`
      this.pouredG = prevT + (s.target - prevT) * Math.min(1, Math.max(0, frac))
      if (warnEnd) color = AMBER
      this.setCarafeLevel(r, s.target, 1)
    } else {
      this.spiral.target = prePour ? 1 : 0
      ringA = prePour ? 0.8 : 0.4
      if (prePour && next) {
        label = next.label
        sub = `starts in ${fmtTime(remaining)}`
        color = AMBER
        this.setCarafeLevel(r, next.target, 0.7)
      } else {
        label = s.label
        sub = s.kind === "drawdown" ? `done in ${fmtTime(remaining)}` : fmtTime(remaining)
        this.pouredG = this.coachMode ? this.estG : s.target
        this.carafeLine.target = 0
      }
    }
    if (this.paused) {
      color = PAUSED_C
      sub = `paused  ·  ${sub}`
    }
    this.cueWanted = want
    this.ringFill.target = ringA
    this.ringAmber = color === AMBER
    this.ringGreen = color === GREEN
    this.ringFrac = fill
    this.setFill(fill, color)
    if (label !== this.targetText) { this.targetText = label; this.targetLabel.text = label }
    if (sub !== this.countdownText) { this.countdownText = sub; this.countdownLabel.text = sub }
  }

  /**
   * Read the kettle (stand-in: global.standIn; on device this would be the
   * tracked hand holding the kettle) and integrate the estimated flow while the
   * stream lands in the cone. Returns true while the kettle is pouring.
   */
  private sensePour(dt: number, speed: number): boolean {
    const k = (global as any).standIn as {held: boolean; streamVisible: boolean; spoutTip: vec3} | undefined
    this.kettleHeld = !!k && k.held
    const streaming = !!k && k.streamVisible
    let flowRaw = 0
    if (streaming) {
      const rel = k!.spoutTip.sub(this.anchor.getTransform().getWorldPosition())
      this.spoutRel = rel
      this.spoutHeightCm = rel.y
      this.spoutOffCm = Math.sqrt(rel.x * rel.x + rel.z * rel.z)
      flowRaw = flowFromHeight(rel.y)
    }
    // water doesn't start/stop instantly
    this.flowGps += (flowRaw - this.flowGps) * Math.min(1, dt * 6)
    if (!streaming && this.flowGps < 0.05) this.flowGps = 0
    this.pouringOnCone = streaming && this.spoutOffCm < CONE_TOP_R - 0.3
    // flow is in grams per brew-second, so demo speed scales it with the clock
    if (this.coachMode && this.pouringOnCone && !this.paused) this.estG += this.flowGps * dt * speed
    return streaming
  }

  /** One cue at a time: debounced in, lingers dimmed for CUE_LINGER s once corrected, then fades. */
  private updateCue(dt: number): void {
    const want = this.cueWanted
    if (want !== this.cueCand) { this.cueCand = want; this.cueCandT = 0 } else this.cueCandT += dt
    const debounce = want === "stop" ? 0 : CUE_DEBOUNCE
    if (want !== "" && want !== this.cueShown && this.cueCandT >= debounce) {
      this.cueShown = want
      this.cueLabel.text = want
      this.cueRoot.enabled = true
      print(`[Bloom] cue ${want}`)
    }
    let target = 0
    if (this.cueShown !== "" && want === this.cueShown) {
      target = 1
      this.cueClearT = 0
    } else if (this.cueShown !== "") {
      this.cueClearT += dt
      target = this.cueClearT < CUE_LINGER ? 0.55 : 0
    }
    const rate = target > this.cueAlpha ? 10 : 4
    this.cueAlpha += (target - this.cueAlpha) * Math.min(1, dt * rate)
    if (target === 0 && this.cueAlpha < 0.02) {
      this.cueAlpha = 0
      if (this.cueShown !== "") { this.cueShown = ""; this.cueRoot.enabled = false }
    }
    this.cueText = this.cueAlpha > 0.05 ? this.cueShown : ""
    if (this.cueShown === "") return
    const c = CUE_C[this.cueShown] ?? WHITE
    this.cueLabel.textFill.color = new vec4(c.x, c.y, c.z, this.cueAlpha)
    // "centre": arrow points from the stream toward the cone centre, in the user's view
    if (this.cueShown === "centre" && this.cam) {
      const d = this.anchor.getTransform().getWorldPosition().sub(this.cam.getTransform().getWorldPosition())
      const away = new vec3(d.x, 0, d.z).normalize()
      const right = away.cross(vec3.up())
      const corr = new vec3(-this.spoutRel.x, 0, -this.spoutRel.z)
      const sx = corr.dot(right)
      const sy = corr.dot(away)
      this.cueArrow.so.getTransform().setLocalRotation(quat.fromEulerAngles(0, 0, Math.atan2(sy, sx)))
      this.cueArrow.snap(this.cueAlpha)
    } else {
      this.cueArrow.snap(0)
    }
  }

  private setFill(frac: number, color: vec4): void {
    const segs = Math.round(Math.min(1, Math.max(0, frac)) * 128)
    if (segs !== this.lastFillSegs) {
      this.lastFillSegs = segs
      clearBuilder(this.ringFill.b)
      if (segs > 0) annulusArc(this.ringFill.b, RING_R - RING_W / 2, RING_R + RING_W / 2, segs / 128, 128)
      this.ringFill.commit()
    }
    if (this.ringFill.color !== color) { this.ringFill.color = color; this.ringFill.apply() }
  }

  private setCarafeLevel(r: Recipe, target: number, alpha: number): void {
    // Rough coffee level: water minus what the grounds hold (~2x dose), mapped
    // onto the carafe body (~9.5 cm usable).
    const absorb = 2 * r.dose
    const f = Math.max(0, target - absorb) / Math.max(1, r.total - absorb)
    const y = -(CONE_H + CARAFE_H) + 0.7 + 9.0 * f
    this.carafeLine.so.getTransform().setLocalPosition(new vec3(0, y, 0))
    this.carafeLine.target = alpha
  }

  private isDripperInView(): boolean {
    if (!this.cam) return true
    const ct = this.cam.getTransform()
    const p = ct.getInvertedWorldTransform().multiplyPoint(this.anchor.getTransform().getWorldPosition())
    if (p.z >= 0) return false
    const off = Math.sqrt(p.x * p.x + p.y * p.y)
    return Math.atan2(off, -p.z) * (180 / Math.PI) < VIEW_HALF_ANGLE
  }

  private updateArrow(show: boolean): void {
    this.arrow.target = show ? 1 : 0
    if (!show || !this.cam) return
    const ct = this.cam.getTransform()
    const p = ct.getInvertedWorldTransform().multiplyPoint(this.anchor.getTransform().getWorldPosition())
    let dx = p.x
    let dy = p.y
    const len = Math.sqrt(dx * dx + dy * dy)
    if (len < 1e-3) { dx = 0; dy = -1 } else { dx /= len; dy /= len }
    const t = this.arrow.so.getTransform()
    // Inside the display FOV, on the side toward the dripper.
    t.setLocalPosition(new vec3(dx * ARROW_EDGE_X, dy * ARROW_EDGE_Y, -ARROW_DIST))
    // built in XZ pointing -Z; tip up into XY (+Y), then spin to point along (dx, dy)
    const tilt = quat.fromEulerAngles(Math.PI / 2, 0, 0)
    const spin = quat.fromEulerAngles(0, 0, Math.atan2(dy, dx) - Math.PI / 2)
    const rot = spin.multiply(tilt)
    // gentle pulse (~1.2 Hz): brightness + size
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 7.5)
    t.setLocalScale(vec3.one().uniformScale(1 + 0.12 * pulse))
    this.arrow.color = new vec4(ARROW_C.x, ARROW_C.y, ARROW_C.z, 0.7 + 0.3 * pulse)
    t.setLocalRotation(rot)
    // label: undo the arrow's rotation so it stays upright, below the arrow
    const inv = rot.invert()
    const lt = this.arrowLabelSo.getTransform()
    lt.setLocalRotation(inv)
    lt.setLocalPosition(inv.multiplyVec3(new vec3(0, -4.2 * ARROW_SIZE, 0)))
    this.arrowLabel.textFill.color = new vec4(ARROW_C.x, ARROW_C.y, ARROW_C.z, this.arrow.alpha)
  }

  private play(a: AudioComponent, what: string): void {
    if (what === "tick") this.tickCount++
    else if (what === "chime") this.chimeCount++
    else this.attentionCount++
    try {
      if (a.isPlaying()) a.stop(false)
      a.play(1)
    } catch (e) {
      print(`[Bloom] audio ${what} failed: ${e}`)
    }
    print(`[Bloom] sfx ${what}`)
  }

  private stepTweens(dt: number): void {
    for (const c of this.cardTween) {
      c.t += dt
      const k = Math.min(1, c.t / c.dur)
      const e = k * k * (3 - 2 * k)
      const s = c.from + (c.to - c.from) * e
      c.so.getTransform().setLocalScale(vec3.one().uniformScale(s))
      if (k >= 1 && c.to < 0.01) c.so.enabled = false
    }
    this.cardTween = this.cardTween.filter((c) => c.t < c.dur)
  }

  private syncRecipeButtons(): void {
    const lightOn = this.recipeId === "light"
    if (this.lightBtn.isOn !== lightOn) this.lightBtn.isOn = lightOn
    if (this.boldBtn.isOn !== !lightOn) this.boldBtn.isOn = !lightOn
    if (this.coachBtn.isOn !== this.coachMode) this.coachBtn.isOn = this.coachMode
  }

  /** Yaw cards and labels to face the user (stay level). */
  private faceUser(): void {
    if (!this.cam) return
    const camPos = this.cam.getTransform().getWorldPosition()
    for (const so of [this.card, this.doneCard, this.labelRoot, this.pauseRoot, this.marker, this.cueRoot]) {
      if (!so.enabled) continue
      const t = so.getTransform()
      const d = camPos.sub(t.getWorldPosition())
      d.y = 0
      if (d.length < 1e-3) continue
      t.setWorldRotation(quat.lookAt(d.normalize(), vec3.up()))
    }
  }
}
