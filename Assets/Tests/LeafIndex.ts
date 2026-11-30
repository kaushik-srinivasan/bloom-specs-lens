import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {BloomAttentionScenario} from "./BloomAttentionScenario"
import {BloomBetweenPoursScenario} from "./BloomBetweenPoursScenario"
import {BloomPauseDoneScenario} from "./BloomPauseDoneScenario"
import {BloomPlaceScenario} from "./BloomPlaceScenario"
import {BloomStartScenario} from "./BloomStartScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "bloom-1-place", typename: BloomPlaceScenario.getTypeName()},
    {id: "bloom-2-start", typename: BloomStartScenario.getTypeName()},
    {id: "bloom-3-between-pours", typename: BloomBetweenPoursScenario.getTypeName()},
    {id: "bloom-4-attention", typename: BloomAttentionScenario.getTypeName()},
    {id: "bloom-5-pause-done", typename: BloomPauseDoneScenario.getTypeName()},
  ]
}
