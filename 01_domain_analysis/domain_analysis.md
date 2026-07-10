# Phase 1: Domain Analysis

## 1.1 Domain definition and stakeholder analysis: 
Requirement description:
> scope, actors, examples, and counter-examples of what is inside and outside the domain

### Domain Definition and Scope

The StoryFlowDSL domain focuses on the formal specification and generation of interactive branching narratives. It provides authors with a high-level language to design narrative structures, enabling them to ensure consistency and playability—properties that are notoriously difficult to guarantee manually in large story graphs.

To maintain a balanced scope that is non-trivial but achievable, this specific implementation will focus on state-dependent narratives driven by an Inventory/Variable/Ability system. 

The DSL will model the narrative as a directed graph where progression is governed by guarded transitions. This allows for rich storytelling mechanics while providing a clear mathematical basis (state-transition) for the pivot language and formal verification.

### Stakeholder Analysis

Definitions for Domain Stakeholders:

- **Primary stakeholders**: actors who **directly use** the system/language to achieve their goals (the system is built “for them”).
- **Secondary stakeholders**: actors who **support, maintain, validate, integrate, or operationalize** the results, but are not the main direct users.
- **Indirect stakeholders**: actors **affected by outcomes** (quality, safety, usability) but who do not directly use the DSL/tooling.


#### Domain stakeholders (StoryFlowDSL)

**A1. Direct DSL users (primary)**
- **Narrative designers:** Create stories (scenes, choices, endings) and define branching logic (conditions, inventory/variables). They need domain vocabulary and a graphical editor to model story graphs without programming.

**A2. Artifact consumers (secondary)**
- **Game developers:** Consume generated artifacts (the HTML/JS runner emitted by EGL) and integrate them into games, apps, or publishing pipelines.

**A3. Quality & validation roles (secondary)**
- **QA testers:** Validate playability and detect narrative bugs (dead ends, unreachable endings, broken locks). They benefit from automated validation (EVL) and formal verification (NuSMV) as evidence that certain classes of issues (e.g., softlocks) are absent.
- **Accessibility reviewers (optional):** Ensure the interactive narrative is accessible (e.g., navigability, readability, alternative text for generated UI). In this course project, this role is typically covered indirectly via requirements/checklists rather than a dedicated person.

**A4. End beneficiaries (indirect)**
- **End users (players/readers):** Do not use the DSL directly but experience the final interactive narrative; they are impacted by consistency, clarity, and the absence of softlocks/unreachable endings.

**A5. Community/extensibility (indirect)**
- **Modders/community authors:** Extend stories or adapt generated artifacts. They benefit from having a clear model (XMI) and a generated runner whose embedded `STORY = { ... }` data literal is easy to inspect and regenerate.
- **Educators/researchers:** Use the pipeline and artifacts as a case study for DSL engineering, verification, and reproducibility.

### Examples (Inside the domain)
- **Item Gated Adventure** - A detective story where the player must explore rooms, gather evidence (Inventory Items), and confront a suspect. The option to "Accuse the Suspect" only appears if the "Murder Weapon" and "Motive Diary" items have been collected. This maps perfectly to verifying that locked scenes are never entered without the required item.
- **Medical Simulation** - A medical training scenario where a student makes sequential choices to treat a patient. Variable track patient health condition, treatment and intervention options are based on certain thresholds.

### Counter-examples (Outside the domain)
-  **Physic-Base Climber** - A game relying on physics simulation, continuous spatial movement, collision detection falls outside the domain, and state based decisions.
- **RPG Combat System** - A game featuring turn based combat, and complex enemy AI behaviour, while it involves state transitions and item gated progressions it combines elements out of the narrative focused verification scope of this project language system.



## 1.2 Use Case Scenarios: 
Requirement description:
> 3 to 5 representative use cases describing the situation, the configuration, and the expected behavior.

### Use Case 1: Structuring a Basic Branching Narrative
- **Situation:** A narrative designer wants to create a simple story where a reader reaches a crossroad and must choose between a left path or a right path, each leading to a different narrative outcome.
- **Configuration:** The author creates a Story model with 1 Start Scene ("Crossroads"), 2 Ending Scenes ("Safe Village" and "Wolf Lair"), and 2 Choices attached to the Start Scene pointing to the respective target scenes.
- **Expected behavior:** The DSL validates this as a structurally sound graph (no dead ends, unique identifiers). The generated artifact (e.g., HTML runner) displays the first scene with two clickable choices; clicking a choice navigates the user to the corresponding outcome scene.

### Use Case 2: Inventory-Gated Progression
- **Situation:** An author is designing a detective mystery. The player cannot confront the suspect unless they have previously searched the study and found the "Motive Diary".
- **Configuration:** The author creates an Inventory Item "Motive Diary". A Scene "Search Study" grants this item upon entry. A separate Scene "Interrogation" contains a Choice "Accuse Suspect", which is guarded by a Condition requiring the "Motive Diary" to be present in the inventory.
- **Expected behavior:** In the generated artifact, the "Accuse Suspect" choice is disabled (greyed out) when the player reaches the "Interrogation" scene without having visited the "Search Study". Furthermore, if there is no path to "Search Study" first, the verification step flags the "Accuse Suspect" path as structurally unreachable.

### Use Case 3: Detecting Unreachable Narrative Branches (Validation)
- **Situation:** A game developer makes an accidental omission while editing a complex medical simulation, creating an ending "Patient Recovers" scene but forgetting to point any choices to it. 
- **Configuration:** A Story model containing an Ending Scene "Patient Recovers", but no Choice in any other Scene specifies it as a target destination.
- **Expected behavior:** During the validation phase, the EVL (Epsilon Validation Language) rules flag the "Patient Recovers" scene as an "orphan node" (unreachable). The author receives an error/warning report before artifact generation, ensuring the broken narrative is not published.

### Use Case 4: A Mentor, a Trainee, and a Hard Conversation
- **Situation:** An author writes a short training story in two chapters. A young trainee meets a veteran coach and every reply either earns the coach's trust or loses it. At the end of the second chapter the trainee must have earned enough trust to have a successful outcome; otherwise, the story ends in failure.
- **Configuration:** Two Characters: `Trainee` (protagonist) and `Coach` (the speaker of the dialogue scenes). One Variable `trust: Int [0..10]`, starting at 5. Scenes are split across Chapter 1 ("First Meeting") and Chapter 2 ("The Pitch"). Each reply Choice adjusts `trust` via an effect. The closing Scene offers two Choices guarded by `trust ≥ 7`, leading to two EndScenes one with `outcome = Success`, one with `outcome = Failure`.
- **Expected behavior:** EVL checks that characters and the protagonist are declared, chapters are unique and cover every Scene, `trust`'s initial value sits within its bounds, and at least one ending is a `Success`.

### Use Case 5: Skill-Based Dice Check with Ability Modifier
- **Situation:** A detective-story author wants searching a dimly-lit study to be *uncertain*: whether the detective spots a hidden note depends on their `perception` skill plus a bit of luck — not a guaranteed outcome. With practice, perception should also grow.
- **Configuration:** One Character: `Detective` (Protagonist). One Ability `perception: Int [0..6]`, `initialValue = 3`. A Scene `search_study` (titled "Search the Study") offers a Choice "Perception the bookshelf DC" carrying a `DiceCheck`: `diceCount = 1`, `sides = 20`, `difficulty = 12`, `operator = ≥`, `modifiedBy = perception`. The Choice navigates to Scene `hidden_note_found` (Success) and Scene `nothing_here` (Neutral) as `failureTarget`; on success, an `onEntry` Effect on `hidden_note_found` increments `perception` by 1 (capped by `max`). A separate Choice "Leave the study" navigates to `left_study` (Neutral) without any guard.
- **Expected behavior:** At runtime, the HTML runner resolves the DiceCheck as a non-deterministic Success/Failure split (the pivot drops the dice arithmetic, so the runner uses a 50/50 coin flip rather than evaluating `1d20 + perception` against `12`). EVL validates that (a) `perception` is declared as an `Ability`, (b) both target Scenes (`hidden_note_found`, `nothing_here`) exist, (c) the `Effect` respects `perception.max`, and (d) the success branch is satisfiable in principle (C16: `difficulty ≤ diceCount × sides + Ability.max`). NuSMV then verifies branch reachability qualitatively in CTL via the non-deterministic encoding.

## 1.3 Domain Concept Model:
Requirement description:
> UML class diagram or concept map with the main entities, attributes, and relationships.

The following UML class diagram models the primary domain concepts of the StoryFlowDSL, focusing on the scene graph, choices, and state-based progression (Inventory/Variables).

```mermaid
classDiagram
    direction TB

    %% Core Narrative Structure
    class Story {
        +String title
        +String author
        +String description
    }

    class Chapter {
        +String name
        +Integer order
    }

    class Scene {
        +String id
        +String title
        +String text
    }

    class StartScene {
    }

    class EndScene {
        +EndingOutcome outcome
    }

    class Choice {
        +String text
    }

    class Character {
        +String name
        +CharacterType type
        +String description
    }

    %% State and Logic
    class StateProperty {
        <<abstract>>
        +String name
    }

    class Item {
        +String description
    }

    class Variable {
        +VariableType type
        +Integer initialValue
        +Integer min
        +Integer max
    }

    class Ability {
        +Integer initialValue
        +Integer min
        +Integer max
    }

    class Condition {
        +Operator operator
        +String value
    }

    class Effect {
        +ActionType action
        +String value
    }

    %% Dice Mechanic
    class DiceCheck {
        +Integer sides
        +Integer diceCount
        +Integer difficulty
        +Operator operator
    }

    %% Relationships
    Story "1" *-- "*" Chapter : organises
    Chapter "1" *-- "*" Scene : contains
    Story "1" *-- "*" StateProperty : defines
    Story "1" *-- "*" Character : declares

    Scene <|-- StartScene
    Scene <|-- EndScene
    Scene "*" --> "0..1" Character : speaker

    Scene "1" *-- "*" Choice : provides (ordered)
    Choice "*" --> "1" Scene : navigatesTo

    Choice "1" *-- "*" Condition : isGuardedBy
    Condition "*" --> "1" StateProperty : checks

    Choice "1" *-- "0..1" DiceCheck : alternativeTo
    DiceCheck "*" --> "1" Ability : modifiedBy

    Scene "1" *-- "*" Effect : onEntry
    Choice "1" *-- "*" Effect : onTake
    Effect "*" --> "1" StateProperty : modifies

    StateProperty <|-- Item
    StateProperty <|-- Variable
    StateProperty <|-- Ability
```

### Concept Dictionary
- **Story**: Root container for the interactive narrative. Holds `title`, `author`, and a short `description` (synopsis surfaced in generated artifacts).
- **Chapter**: Ordered grouping of Scenes for authoring structure. Pure container — flattened by ETL into the pivot transition system (no runtime effect).
- **Scene**: Narrative node with `id` (unique), short `title` (label for editor/HTML header), and `text` (multi-paragraph narrative body).
- **StartScene / EndScene**: Specialised Scenes. Start = unique entry point. End = terminal; carries `outcome`.
- **EndingOutcome**: `Success | Failure | Neutral` — enables typed verification properties (e.g., "a Success ending is reachable").
- **Choice**: Ordered branching option on a Scene; has `text` (player-visible label), navigates to a target Scene, can be guarded by Conditions (AND-conjunction), and can trigger Effects when taken. A Choice may optionally carry a `DiceCheck` as an alternative resolution path.
- **Character**: Narrative entity. Story declares the full cast. `type: CharacterType` classifies each character (e.g., `Protagonist | NPC | Antagonist`) — the player role is marked via `type` rather than a dedicated reference. NPCs appear as `Scene.speaker` and carry no independent state (keeps NuSMV state space bounded).
- **CharacterType**: Enumeration tagging the narrative role of a Character. Exactly one character of `type = Protagonist` is expected (see R8′ in traceability).
- **StateProperty**: Abstract parent of game-state entities. Three concrete kinds: `Item` (boolean possession), `Variable` (narrative/world/relational state), `Ability` (character attribute used in skill checks).
- **Item**: Boolean inventory flag (held / not held). Typical use: keys, evidence, quest items.
- **Variable**: Typed *narrative/world/relational* state. `type: Int | Bool`; `initialValue`; optional `min`/`max` bounds for `Int` (bounds enable finite NuSMV encoding). Models things that change as the story unfolds and the **world/relationships** evolve — e.g., `trust` between two characters, `alarm_raised` flag, `time_of_day`, `gold`. Not intended for intrinsic character attributes (those are `Ability`).
- **Ability**: Character attribute — a bounded integer capturing a skill/stat of the Protagonist (e.g., `perception`, `strength`, `persuasion`). `initialValue`, `min`, `max`. Conceptually tied to the Protagonist (single-protagonist assumption keeps the encoding flat: an `Ability` named `perception` is *the protagonist's* perception). Primary use: modifier in `DiceCheck`, but may also appear in `Condition` (non-probabilistic skill gate) or be mutated by `Effect` (experience gain).
- **Condition**: Guard on a Choice — applies an `operator` against a StateProperty with a `value`. Multiple Conditions on one Choice are conjoined (AND). OR-semantics achieved by duplicating the Choice with alternative guards.
- **Effect**: State mutation (`action` + `value` applied to a StateProperty). Attachable to Scene entry **or** Choice taking.
- **DiceCheck**: Probabilistic gate attached to a Choice. Rolls `diceCount` dice of `sides` faces and compares the result against `difficulty` using `operator`. Always references an `Ability` (`modifiedBy`) whose current value is added to the roll (skill-biased check). In the pivot, a DiceCheck is encoded as a non-deterministic Success/Failure branch (`DiceSuccess` / `DiceFailure` transitions) — the arithmetic parameters are dropped, so standard NuSMV checks branch reachability qualitatively in CTL. Quantitative probabilistic verification (PCTL) is out of scope.

## 1.4 Feature Model:
Requirement description:
> feature diagram capturing domain variability.

The following feature model captures the variability of the StoryFlowDSL domain: which concepts must appear in every well-formed story (mandatory), which are optional authoring conveniences, which form OR/XOR groups, and which cross-tree dependencies must hold.

### Feature Diagram

```mermaid
graph TD
    Story["Story (root)"]:::root

    %% Mandatory top-level features
    Story --> Char["Characters ●"]:::mand
    Story --> Chap["Chapters ●"]:::mand
    Story --> ST["StateProperties ○"]:::opt
    Story --> NS["NarrativeStructure ●"]:::mand
    


    %% NarrativeStructure children
    NS --> End["EndScene ● (1..*)"]:::mand
    NS --> Scene["Scene ● (1..*)"]:::mand
    NS --> Start["StartScene ● (1)"]:::mand

    Scene --> Choice["Choice ● (1..*)"]:::mand

    %% EndingOutcome — XOR
    End --> Succ["Success ◆"]:::xor
    End --> Fail["Failure ◆"]:::xor
    End --> Neut["Neutral ◆"]:::xor

    %% Characters — Protagonist mandatory, NPC/Antagonist optional
    Char --> NPC["NPC ○"]:::opt
    Char --> Ant["Antagonist ○"]:::opt
    Char --> Prot["Protagonist ●"]:::mand

    %% StateProperties — OR (at least one if selected)
    ST --> Abil["Abilities ◇"]:::or
    ST --> Item["Item ◇"]:::or
    ST --> Var["Variable ◇"]:::or
    

    %% SideEffect — OR
    SE --> EffScene["onSceneEntry ◇"]:::or
    SE --> EffChoice["onChoiceTaken ◇"]:::or

    %% Choice sub-features (all optional)
    Choice --> SE["SideEffect ○ "]:::opt
    Choice --> DC["DiceRule ○ "]:::opt
    Choice --> Condition["Condition ○  "]:::opt

    Condition -. requires .-> ST
    DC -. requires .-> Abil
    SE -. requires .-> ST

    %% Styles
    classDef root fill:#fff,stroke:#000,stroke-width:2px
    classDef mand fill:#cfe8ff,stroke:#1f5f9a,stroke-width:1.5px
    classDef opt fill:#fff2cc,stroke:#b58900,stroke-width:1.5px
    classDef or fill:#e2f5d7,stroke:#4c8c2b,stroke-width:1.5px
    classDef xor fill:#f9d2e4,stroke:#a53a6f,stroke-width:1.5px
```

**Legend.** ● mandatory · ○ optional · ◇ OR-group member (≥1 must be selected if the parent is selected) · ◆ XOR-group member (exactly one must be selected).

### Feature Outline (textual tree)

```
Story [root, mandatory]
├── NarrativeStructure  [mandatory]
│   ├── StartScene      [mandatory, exactly 1]
│   ├── Scene           [mandatory, 1..*]
│   │   └── Choice      [mandatory, 1..*]
│   │       ├── Condition    [optional]
│   │       ├── SideEffect   [optional]
│   │       │   ├── onSceneEntry   [OR]
│   │       │   └── onChoiceTaken  [OR]
│   │       └── DiceRule     [optional]
│   └── EndScene        [mandatory, 1..*]
│       └── EndingOutcome  [XOR]
│           ├── Success
│           ├── Failure
│           └── Neutral
├── Characters          [mandatory]
│   ├── Protagonist     [mandatory, exactly 1]
│   ├── NPC             [optional]
│   └── Antagonist      [optional]
├── StateProperties     [optional]
│   ├── Item            [OR]
│   ├── Variable        [OR]
│   └── Abilities       [OR]
└── Chapters            [mandatory, 1..*]
    └── Scene            [contained, 1..*]
```

## Cross-tree Constraints

- **DiceRule requires Abilities** — a DiceRule is resolved as `roll + modifier`, where the modifier is always an Ability (skill-biased check); declaring a DiceRule therefore obliges the author to declare at least one Ability.

- **Condition requires StateProperties** — a guard is always evaluated against some StateProperty (Item, Variable, or Ability); using Condition therefore implies StateProperties is also present with at least one member.

- **SideEffect requires StateProperties** — an effect mutates a StateProperty; without a declared Item, Variable, or Ability there is nothing to modify.


## Rationale for Key Choices

- **StateProperties is optional, not mandatory.**  
  Use Case 1 ("Crossroads") is a valid StoryFlowDSL instance with zero declared state — a plain branching narrative needs only Scenes, Choices, a Start, and an End. Forcing state declarations would rule it out.

- **Three distinct StateProperty kinds (Item / Variable / Abilities), joined by OR.**  
  They are semantically different: Item is boolean possession (keys, evidence), Variable is narrative/world/relational state (e.g. trust, alarm_raised), and Abilities are Protagonist skills used as DiceRule modifiers (e.g. perception). Real narratives combine them freely — UC2 uses Items, UC4 uses a Variable, UC5 uses an Ability.

- **Only the Protagonist is a mandatory character; NPC and Antagonist are optional, not OR.**  
  Exactly one Character of type Protagonist is expected (traceability R8′). NPCs and Antagonists are authoring conveniences (speakers, adversaries); a story with only the Protagonist is legitimate, so they must not be forced via OR semantics.

- **All three Choice sub-features are independently optional.**  
  A Choice can carry none (simple branching, UC1), only a Condition (state-gated, UC2/UC4), only a SideEffect (pure state mutation), only a DiceRule (probabilistic), or any combination. Modelling them as OR would wrongly forbid the simple Choice case.

- **EndingOutcome is XOR.**  
  Each EndScene carries exactly one outcome classification, which keeps verification properties crisp (e.g. "at least one reachable Success ending exists").

- **Chapters is mandatory.**  
  Chapter is the structural container of Scenes (`Story *-- Chapter *-- Scene`). Single-chapter stories use one default Chapter (e.g. `"Main"`); the pivot flattens them so there is no runtime cost. Mandatory containment removes the §1.5 ambiguity ("if Chapters are defined…") and aligns the metamodel with the §1.3 UML.

- **DiceRule requires Abilities is drawn explicitly.**  
  Because this design treats the modifier as integral to a DiceRule (not an optional sub-feature), a DiceRule that could not reference any declared Ability would be semantically incomplete — hence the hard cross-tree constraint.


## 1.5 Domain Constraints and Rules

The following semantic invariants must hold for any valid StoryFlowDSL model.

### Core Structural Constraints

- A Story must contain exactly one StartScene.
- A Story must contain at least one EndScene.
- Every Scene must have a unique identifier.
- Every non-ending Scene must provide at least one Choice.
- EndScene must not provide any outgoing Choices.
- Every Choice must navigate to an existing Scene.
- All Scenes must be reachable from the StartScene.
- All EndScenes must be reachable from the StartScene.
- Every Scene must belong to exactly one Chapter (Chapter is the mandatory containment parent of Scene).

### Character Constraints

- Exactly one Character must be of type Protagonist.
- Every referenced Character must be declared in the Story.

### StateProperty Constraints

- All StateProperties must have unique names.
- A Variable must respect its declared bounds: min ≤ initialValue ≤ max.
- An Ability must respect its declared bounds: min ≤ initialValue ≤ max.

### Condition Constraints

- Every Condition must reference an existing StateProperty.
- The value used in a Condition must be compatible with the type of the referenced StateProperty.
- A Choice may only be available if all its Conditions evaluate to true.

### Effect Constraints

- Every Effect must reference an existing StateProperty.
- Effects must not produce values outside the allowed bounds of the target Variable or Ability.
- Effects attached to a Scene are triggered upon entering the Scene.
- Effects attached to a Choice are triggered when the Choice is taken.

### DiceCheck Constraints

- DiceCheck must have valid parameters: sides ≥ 2 and diceCount ≥ 1.
- The difficulty value must be consistent with the dice range.
- Every DiceCheck must reference a declared Ability.

### Cross-tree Semantic Constraints

- A Choice using Condition requires that StateProperties are declared.
- A Choice using DiceCheck requires that at least one Ability is declared.

### Additional Quality Constraints

- No infinite loops without exit paths should exist.
- Every declared EndScene should be reachable.
- Scenes should contain non-empty text.
- Choices in the same Scene should have distinct labels.
- A Chapter must contain at least one Scene.
- At least one reachable EndScene must have outcome = Success.
- A DiceCheck must be satisfiable: difficulty ≤ diceCount × sides + Ability.max, so the success branch is reachable in principle.

## 1.6 Functional Requirements

- **FR1 — Define an interactive story structure:** The language must allow authors to define a Story with metadata such as title, author, and description.

- **FR2 — Define narrative scenes and endings:** The language must allow authors to define StartScenes, regular Scenes, and EndScenes, including scene identifiers, titles, text, and ending outcomes.

- **FR3 — Define branching choices between scenes:** The language must allow each non-ending Scene to provide one or more Choices that navigate to target Scenes.

- **FR4 — Define chapter-based organisation:** The language must allow authors to organise Scenes into ordered Chapters, while preserving the narrative graph structure.

- **FR5 — Define characters:** The language must allow authors to declare Characters, including exactly one Protagonist.

- **FR6 — Define state properties:** The language must allow authors to define StateProperties, including Items, Variables, and Abilities.

- **FR7 — Define guarded choices:** The language must allow authors to attach Conditions to Choices so that choices are only available when the required StateProperties satisfy the specified condition.

- **FR8 — Define state-changing effects:** The language must allow authors to attach Effects to Scene entry or Choice selection, modifying Items, Variables, or Abilities.

- **FR9 — Define dice-based checks:** The language must allow authors to define DiceChecks using dice count, sides, difficulty, operator, and a mandatory Ability modifier.

- **FR10 — Support generation and verification:** The language must provide enough information to generate playable artifacts, such as an HTML/JS runner, and to derive a graph-based pivot model for validation and verification.

## 1.7 Non-functional Requirements

### Usability

- The language should be easy to use by non-programmer narrative designers.
- Models should remain understandable even for large story graphs.
- The graphical editor should allow intuitive creation and modification of story structures.
- The model elements (Scenes, Choices, Conditions) should be clearly identifiable and understandable.

### Safety and Correctness

- The system must detect invalid models before code generation (e.g., broken references, unreachable scenes).
- The DSL must prevent inconsistent state usage, such as undefined variables or invalid conditions.
- Validation mechanisms must ensure that the generated story is structurally correct and playable.

### Maintainability

- The metamodel should be modular and extensible, allowing future features to be added.
- The separation between high-level language and pivot model should support easy evolution of transformations.
- The system should allow incremental changes without requiring full redesign of the model.

### Traceability

- Generated artifacts (the HTML/JS runner) must correspond clearly to the original DSL model.
- It should be possible to trace generated elements back to their source (Scenes, Choices, Conditions).
- Transformations should preserve the semantic meaning of the original model.

### Consistency

- The system must ensure that all references between elements (Scenes, Choices, StateProperties) remain consistent.
- The DSL must enforce naming and structural consistency across the model.


