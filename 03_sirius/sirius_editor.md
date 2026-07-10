# Phase 3 — Graphical Editor (Sirius)

## 1. Overview

This document describes the Sirius-based graphical editor developed for the StoryFlowDSL high-level language. The editor allows narrative authors to create and edit interactive branching story models visually, without hand-editing XMI files. It is implemented as an Eclipse plug-in project (`Story_Flow_S3`) containing an `.odesign` viewpoint specification file.

The editor covers all major concepts of `story_flow_dsl.ecore`: Story, Chapter, Scene (and its subtypes StartScene, EndScene), Choice, DiceCheck, Condition, Character, and the three StateProperty subclasses (Variable, Ability, Item), as well as Effect.

---

## 2. Viewpoint and Diagram

| Property | Value |
|---|---|
| Viewpoint name | `storyflow` |
| Diagram name | `StoryFlowDiagram` |
| Root domain class | `story_flow_dsl::Story` |
| Metamodel | `story_flow_dsl.ecore` |
| File extension | `.xmi` |

A `StoryFlowDiagram` is created on a `Story` instance and shows the complete narrative structure: chapters containing scenes, transitions between scenes via choices, and the story-level state (characters, variables, abilities, items).

---

## 3. Visual Notation

### 3.1 Containers

| Element | Visual | Label |
|---|---|---|
| **Chapter** | Grey flat container | `Chapter: <name>` |

Chapters are the primary structural containers. All scenes and their effects are displayed inside their owning chapter.

### 3.2 Scene Nodes (inside Chapter)

Scenes are displayed as resizable flat containers (sub-containers) inside the chapter. The colour encodes the scene subtype and, for `EndScene`, the narrative outcome. Any `onEntry` effects appear as small yellow nodes **inside** the scene container.

| Scene type | Colour | Label |
|---|---|---|
| `Scene` (regular) | Light blue | `<title>` or `<title> [fx]` if it has entry effects |
| `StartScene` | Light yellow | `<title>` or `<title> [fx]` |
| `EndScene` — `Success` | Dark green (white text) | `<title>` |
| `EndScene` — `Failure` | Red (white text) | `<title>` |
| `EndScene` — `Neutral` | Orange | `<title>` |

Conditional styles are evaluated in order: Success → Failure → Neutral (catch-all), so every `EndScene` receives exactly one colour. If `outcome` is unset, the default enum value (`Success`) applies and the node renders in dark green.

If a scene has one or more `onEntry` effects, its label gains a `[fx]` suffix (e.g. `The Dark Corridor [fx]`), providing at-a-glance visibility of entry-triggered state mutations.

### 3.3 Story-level State Nodes (outside Chapter)

These nodes float at the diagram level (owned by the Story root) and represent the shared narrative state available to all scenes:

| Element | Colour | Icon | Label |
|---|---|---|---|
| **Character** | Light green | magician | `Character: <name>` |
| **Variable** | Yellow | panel | `Var: <name>` |
| **Ability** | Light purple | skill | `Ability: <name>` |
| **Item** | Light red | key | `Item: <name>` |

### 3.4 Effect Nodes (inside Scene)

`EffectNode` elements are displayed as small yellow rectangles **nested inside** their owning scene container. This makes the ownership unambiguous at a glance.

| Element | Shape | Colour | Label format |
|---|---|---|---|
| **EffectNode** | Rectangle | Light yellow (dark brown border) | `[fx] <action> <property>=<value>` |

Example label: `[fx] ADD perception=1`

Detailed editing of `action`, `value`, and `modifies` is done via the Properties View (Semantic tab).

### 3.5 Edges

Edges represent transitions between scenes. The line style and colour communicate the type of transition at a glance:

| Edge | Line style | Colour | Label | Domain class |
|---|---|---|---|---|
| **Choice (normal)** | Solid | Dark brown | `<choice text>` | `Choice` with empty `conditions` (the `ChoiceEdge` AQL filter `c.conditions->isEmpty()` excludes guarded choices; dice-only choices share this mapping but switch to the dashed-green style below via a conditional rule) |
| **Choice (dice success)** | Dashed | Dark green | `[SUCCESS] <choice text>` | Same `ChoiceEdge` mapping, conditional style on `self.dice <> null` |
| **Dice failure path** | Dashed | Red | `[FAIL] <choice text>` | `DiceCheck` |
| **Guarded choice** | Dashed | Purple | `[if] <property> <op> <value> \| <choice text>` | `Condition` |

The `ChoiceEdge` uses `Choice.target` as target. The `DiceFailureEdge` uses `DiceCheck.failureTarget`. The `ConditionEdge` maps directly to the `Condition` domain object: clicking it in the Properties View shows `checks`, `operator`, and `value` directly, and double-clicking the label edits the parent choice text inline.

A choice with a `DiceCheck` always produces **two visible edges**: a green dashed one (success) and a red dashed one (failure), making the probabilistic branching fully explicit in the diagram.

A guarded choice renders as a **purple dashed edge** whose label embeds both the condition and the choice text, for example: `[if] clues_found GE 2 | Reveal the mystery`.

---

## 4. Palette Tools

All tools are grouped under the **StoryFlow Tools** section in the Sirius palette.

### 4.1 Creation Tools

| Tool label | Type | Creates | Placed in |
|---|---|---|---|
| **Chapter** | Container creation | `story_flow_dsl::Chapter` | Story (diagram background) |
| **Start Scene** | Container creation | `story_flow_dsl::StartScene` | Chapter container |
| **Scene** | Container creation | `story_flow_dsl::Scene` | Chapter container |
| **End Scene** | Container creation | `story_flow_dsl::EndScene` | Chapter container |
| **Character** | Node creation | `story_flow_dsl::Character` | Story (diagram background) |
| **Ability** | Node creation | `story_flow_dsl::Ability` | Story (diagram background) |
| **Variable** | Node creation | `story_flow_dsl::Variable` | Story (diagram background) |
| **Item** | Node creation | `story_flow_dsl::Item` | Story (diagram background) |

### 4.2 Edge Tools

| Tool label | Type | Creates | Usage |
|---|---|---|---|
| **Choice** | Edge creation | `story_flow_dsl::Choice` | Draw from source scene to target scene |
| **Condition** | Edge creation | `story_flow_dsl::Choice` + `story_flow_dsl::Condition` | Draw from source to target; creates a guarded purple dashed edge |
| **Dice Success Path** | Edge creation | `story_flow_dsl::Choice` + `story_flow_dsl::DiceCheck` | Draw from source scene to the success-target scene |
| **Dice Failure Path** | Edge creation | Sets `DiceCheck.failureTarget` on the last choice of the source scene | Draw from source scene to the failure-target scene |

**Workflow for DiceCheck:** first use "Dice Success Path" (source → success scene), then "Dice Failure Path" (same source → failure scene). Refine `sides`, `diceCount`, `difficulty`, `operator`, `modifiedBy` via Properties View → Semantic tab.

**Workflow for Condition:** use "Condition" to draw from source to target. After creation, click the purple dashed edge — the Properties View shows the `Condition` properties directly (`checks`, `operator`, `value`). Double-click the edge label to edit the choice text inline.

### 4.3 Effect Tool

| Tool label | Creates | Attached to | Notes |
|---|---|---|---|
| **Scene Entry Effect** | `story_flow_dsl::Effect` on `Scene.onEntry` | The scene container the user clicks inside | Click inside the target scene; refine `action`, `value`, `modifies` in Properties View |

**Recommended workflow:** click directly inside the scene container where the entry effect should appear. The tool creates the effect on that scene's `onEntry` reference. The effect node appears as a small yellow rectangle inside the scene.

---

## 5. Design Decisions

**Why are Scenes represented as sub-containers (FlatContainerStyleDescription) rather than plain nodes?**
Sirius `subNodeMappings` cannot contain further `subNodeMappings` — only `containerMappings` support nesting. Representing scenes as sub-containers (`subContainerMappings`) allows `EffectNode` to be nested visually inside its owning scene, making ownership unambiguous without relying on label prefixes or floating elements. The trade-off is that scene creation tools must be `ContainerCreationDescription` rather than `NodeCreationDescription`.

**Why does ConditionEdge map directly to `Condition` instead of `Choice`?**
Mapping the purple dashed edge to the `Condition` domain object means a single click in the diagram selects the Condition, and its properties (`checks`, `operator`, `value`) appear immediately in the Properties View — the same interaction pattern as clicking the red DiceFailureEdge to see DiceCheck properties. If the edge were mapped to `Choice`, the user would need to navigate the Model Explorer tree to reach the nested Condition. The label `[if] checks op value | choice text` keeps the choice context visible without requiring a separate selection. Double-click direct edit on the label allows editing the parent Choice's text inline.

**Why two separate edges for DiceCheck (success and failure)?**
The `Choice.target` already provides the success path and is naturally rendered as a ChoiceEdge. The `DiceCheck.failureTarget` is an additional reference that would be invisible without an explicit edge mapping. Adding a distinct red dashed edge makes the probabilistic branching immediately apparent, matching the domain semantics: every dice-gated choice always has exactly two outcomes.

**Conditional label suffixes (`[if]`, `[SUCCESS]`, `[FAIL]`, `[fx]`).**
Rather than hiding information in the Properties View, short inline prefixes communicate structural information at a glance. This supports rapid authoring review without requiring the author to inspect each element individually.

**Conditional styles evaluated in declaration order.**
Sirius applies the first matching conditional style. The EndScene styles are ordered Success → Failure → Neutral so that the orange catch-all only fires when neither Success nor Failure matches, preventing miscolouration.

---

## 6. How to Open the Editor

1. Import the `Story_Flow_S3` plug-in project into Eclipse (File → Import → Existing Projects into Workspace).
2. Launch a runtime Eclipse instance (Run As → Eclipse Application).
3. In the runtime, import the `story_flow_eclipse` project.
4. Open `model/story_flow_dsl.aird`.
5. In the Model Explorer, right-click on a Story instance → New Representation → StoryFlow Diagram.
6. The editor opens with the StoryFlow Tools palette on the right.

---

## 7. Usage Demonstration

Two instances were created exclusively using the graphical editor (palette tools + Properties View — no hand-editing of XMI). The XMI files are stored in `story_flow_eclipse/model/instances/highlevel/` and the corresponding diagram screenshots are in `03_sirius/`.

---

### UC1 — The Crossroads (`UC1_demo.xmi`)

Minimal branching story with no state, demonstrating the core scene and choice creation workflow.

- 1 Chapter container
- 1 StartScene (yellow), 1 EndScene Success (dark green), 1 EndScene Failure (red)
- 2 solid brown ChoiceEdges: "Take the left path", "Take the right path"
- 1 Character node (green): `Wanderer`

Screenshot: `03_sirius/UC1_demo.png`

---

### TEST — The Haunted Mansion (`TEST_haunted_mansion_demo.xmi`)

Full-feature coverage: all scene types, all edge types, multiple state elements, entry effects.

- 1 Chapter container with 10 scene sub-containers
- 1 StartScene (yellow), 4 regular Scenes (light blue, 2 with `[fx]` suffix), 2 EndScene Success (dark green), 2 EndScene Failure (red), 1 EndScene Neutral (orange)
- All edge types visible simultaneously:
  - Brown solid: normal choices (e.g. `Explore the garden`, `Enter the corridor`)
  - Green dashed: `[SUCCESS] Escape through the window`
  - Red dashed: `[FAIL] Escape through the window`
  - Purple dashed: `[if] clues_found GE 2 | Reveal the mystery`, `[if] lantern EQ 1 | Read the forbidden tome`
- 2 EffectNode rectangles (yellow) inside `Moonlit Garden [fx]` and `The Library [fx]`
- Story-level state nodes: 3 Character (green), 2 Ability (purple), 2 Item (light red), 1 Variable (yellow)

Screenshot: `03_sirius/Mansion_demo.png`
