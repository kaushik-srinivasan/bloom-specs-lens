import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {BloomAttentionScenario} from "./BloomAttentionScenario"
import {BloomBetweenPoursScenario} from "./BloomBetweenPoursScenario"
import {BloomCoachCentreScenario} from "./BloomCoachCentreScenario"
import {BloomCoachSlowerScenario} from "./BloomCoachSlowerScenario"
import {BloomCoachFillScenario} from "./BloomCoachFillScenario"
import {BloomCoachTargetScenario} from "./BloomCoachTargetScenario"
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
    {id: "bloom-6-coach-fill", typename: BloomCoachFillScenario.getTypeName()},
    {id: "bloom-7-coach-slower", typename: BloomCoachSlowerScenario.getTypeName()},
    {id: "bloom-8-coach-centre", typename: BloomCoachCentreScenario.getTypeName()},
    {id: "bloom-9-coach-target", typename: BloomCoachTargetScenario.getTypeName()},
  ]
}
