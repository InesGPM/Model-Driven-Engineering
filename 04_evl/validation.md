# Phase 4 - EVL Validation Report

## 1. Objective
This report documents the execution of `story_flow.evl` over valid and deliberately invalid StoryFlowDSL high-level models.

The EVL file validates structural and semantic constraints before ETL transformation.

## 2. EVL constraints implemented

| ID   | Constraint | Type | Expected purpose                                       |
|------|---|--|--------------------------------------------------------|
| C1   | ExactlyOneStartScene | Structural | A story has exactly one `StartScene`.                  |
| C2   | AtLeastOneEndScene | Structural | A story has at least one `EndScene`.                   |
| C3   | AtLeastOneSuccessfulEnding | Semantic/playability | At least one ending has `outcome = Success`.           |
| C4   | UniqueSceneIds | Structural | Scene identifiers are unique.                          |
| C5   | UniqueChapterNames | Structural | Chapter names are unique.                              |
| C6   | UniqueCharacterNames |  Structural | Character names are unique.                            |
| C7   | ExactlyOneProtagonist | Semantic | Exactly one character has `type = Protagonist`.        |
| C8   | UniqueStatePropertyNames | Structural/Semantic | Items, Variables and Abilities do not duplicate names. |
| C9   | AllScenesReachableFromStart | Structural/playability | No orphan scenes. Body also enforces `self.startScenes().size() = 1`, so models with zero or multiple StartScenes fire this rule in addition to C1 (visible in `T3_01_two_starts` output). |
| C10  | ChapterHasScenes | Structural | Checks that every Chapter contains at least one Scene, avoiding empty authoring containers. |
| C11  | NonEndingSceneHasChoices | Structural | Non-final scenes have outgoing choices.                |
| C12  | EndSceneHasNoChoices | Structural | End scenes are terminal.                               |
| C13  | Variable/Ability bounds constraints | Semantic | Initial values respect declared finite bounds.         |
| C14  | Condition type compatibility | Semantic | Guard values match Item/Variable/Ability type. ﹡       |
| C15  | Effect type compatibility | Semantic | Effect values/actions match target type.  ⁑            |
| C16  | DiceCheck constraints | Semantic | Dice parameters are valid and success is possible. ⁂   |
| C17  | ChoiceTargetBelongsToSameStory | Structural | Checks that every Choice points to a Scene that belongs to the same Story, preventing broken or external navigation links. |
| C18  | ConditionReferencesDeclaredStateProperty | Semantic | Checks that every Condition refers to a StateProperty declared in the Story, so guards cannot depend on undefined Items, Variables or Abilities. |
| C19  | EffectReferencesDeclaredStateProperty | Semantic | Checks that every Effect modifies a StateProperty declared in the Story, so effects cannot update undefined state. |
| C20  | SpeakerMustBeDeclaredInStory | Semantic | Checks that every Scene speaker is a Character declared in the same Story. |
| C21  | NonEmptySceneTitleAndText | Structural/authoring | Checks that every Scene has a non-empty title and narrative text, so generated stories are readable. |
| C22  | BoolVariableTyping | Semantic | Checks that Bool Variables use 0/1 values and do not define numeric min/max bounds. |
| C23  | ReachableSuccessfulEnding | Semantic/playability | Checks that at least one Success EndScene is reachable from the StartScene, not merely declared. |
| C24  | DistinctChoiceLabelsInSameScene | Structural/authoring | Checks that Choices offered by the same Scene have distinct labels, avoiding duplicate buttons/options in the generated story. |



*﹡- Checks that each Condition uses a value and operator that make sense for the referenced StateProperty. For example, Items and Bool Variables should be checked with 0/1 values, while Int Variables and Abilities can use numeric comparisons.*

*⁑ - Checks that each Effect changes its target StateProperty in a valid way. Items and Bool Variables should only be set to 0 or 1, while Int Variables and Abilities may use numeric SET, ADD or SUBTRACT effects.*

*⁂ - Checks that each DiceCheck is playable: it must use valid dice parameters, reference an Ability, define a failure target, and have a difficulty that can actually be reached. For example, `1d6 + perception(max 2) >= 20` is invalid because the maximum possible result is only 8, making success impossible.*


## 3. Models tested

Canonical models referenced below live under
`02_metamodels/instances/highlevel/`.

| Model | Expected result | Actual result | Evidence |
|---|---|---|---|
| `UC1_crossroads.xmi` | Pass | Pass | Validation view empty; no EVL errors or critiques reported. |
| `UC5_dice_search.xmi` | Pass | Pass | Validation view empty; no EVL errors or critiques reported. |
| `haunted_mansion.xmi` | Pass | Pass | Validation view empty; structurally valid and EVL-clean (defects surface only at NuSMV — see T4_01). |
| `T1_03_market_day.xmi` | Pass | Pass | Validation view empty. |
| `T3_01_two_starts.xmi` | Fail EVL | Fail EVL | Validation view reports `A Story must contain exactly one StartScene.`, plus reachability errors: `All Scenes must be reachable from the StartScene.` and `At least one Success EndScene must be reachable from the StartScene.` |
| `T3_02_end_with_choice.xmi` | Fail EVL | Fail EVL | Validation view reports `EndScene 'bad_end' must not provide outgoing Choices.` |
| `T3_03_impossible_dice.xmi` | Fail EVL | Fail EVL | Validation view reports `DiceCheck is impossible to satisfy: difficulty is greater than the maximum possible roll plus Ability.max.` |

## 4. Deliberately invalid model analysis

### 4.1 `T3_01_two_starts.xmi`
Expected EVL failure:

```text
A Story must contain exactly one StartScene.
```

### 4.2 `T3_02_end_with_choice.xmi`
Expected EVL failure:

```text
EndScene '<id>' must not provide outgoing Choices.
```

### 4.3 `T3_03_impossible_dice.xmi`
Expected EVL failure:

```text
DiceCheck is impossible to satisfy.
```

## 5. Conclusion
The EVL validation covers 36 atomic EVL constraints (grouped into 24 logical rules above), spanning both structural invariants and semantic domain rules. Several entries in the table (C13, C14, C15, C16) expand to multiple atomic constraints in `story_flow.evl` (e.g., C13 splits into separate Int Variable and Ability bounds checks; C16 splits into satisfiability + failure-target + ability-declared + parameter-positive + dice-requires-ability checks).
