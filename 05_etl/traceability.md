# Phase 5 — ETL Traceability Evidence

Required by spec §4 Phase 5: "Traceability: trace links or explicit documentation".

This document serves as explicit documentation. The transformation in `StoryFlow2Pivot.etl` preserves identifiers verbatim, so per-element trace links are derivable by name without a separate trace model.

---

## 1. Metamodel-level mapping

The full source-to-pivot rule mapping table is maintained in **`02_metamodels/design_justification.md` §4**. This document only adds per-instance trace evidence on top.

---

## 2. Naming-convention trace links

The transformation preserves identifiers and labels, so any pivot element can be traced back to its high-level origin by inspection alone:

| High-level identifier | Pivot identifier | Preserved by |
|---|---|---|
| `Scene.id` | `State.id` | direct copy |
| `Scene.title` | `State.label` | direct copy |
| `Choice.text` | `Transition.label` (with " (success)" / " (failure)" suffix for dice branches) | direct copy + suffix |
| `StateProperty.name` (Item / Variable / Ability) | `StateVar.name` | direct copy |
| `EndScene.outcome` literal | `State.outcome` literal | name-based mapping (`mapOutcome`) |
| `Operator` literal | `Operator` literal | name-based mapping (`mapOperator`) |
| `ActionType` literal | `ActionType` literal | name-based mapping (`mapAction`) |

---

## 3. Per-instance trace evidence

### 3.1 UC1 — Crossroads

**Source:**    `02_metamodels/instances/highlevel/UC1_crossroads.xmi`  
**Generated:** `02_metamodels/instances/pivot/UC1_crossroads.xmi`  
**Oracle (hand-written reference):** `story_flow_eclipse/model/instances/pivot/UC1_crossroads.xmi` (Eclipse working tree; not migrated)

#### State traces

| High-level Scene | Pivot State | Type | Trace |
|---|---|---|---|
| `crossroads` (StartScene, "The Crossroads") | `crossroads` (State, label="The Crossroads") | initial, non-terminal | `StartSceneToState`; designated as `TransitionSystem.initial` |
| `safe_village` (EndScene, outcome=Success) | `safe_village` (State, terminal=true, outcome=Success†) | terminal | `EndSceneToState`; outcome mapped 1-to-1 |
| `wolf_lair` (EndScene, outcome=Failure) | `wolf_lair` (State, terminal=true, outcome=Failure) | terminal | `EndSceneToState`; outcome mapped 1-to-1 |

† `outcome="Success"` is omitted in serialisation because Success is the default (first) literal of the EEnum and EMF omits defaults

#### Transition traces

| High-level Choice | Pivot Transition | Trace |
|---|---|---|
| `crossroads.choices[0]` ("Take the left path", target=safe_village) | Transition (kind=Deterministic, label="Take the left path", source=crossroads, target=safe_village) | `SimpleChoice`; no dice, no conditions, no onTake |
| `crossroads.choices[1]` ("Take the right path", target=wolf_lair) | Transition (kind=Deterministic, label="Take the right path", source=crossroads, target=wolf_lair) | `SimpleChoice`; no dice, no conditions, no onTake |

#### Variable traces

UC1 has no `StateProperty`; pivot has no `<variables>`.

#### Dropped (intentionally per design)

| Dropped | Reason |
|---|---|
| `Story.title` ("The Crossroads") | retained as `TransitionSystem.name`; metadata fields `author`, `description` not preserved |
| `Chapter "Main"` | flattened; scenes hoisted into states |
| `Character "Wanderer"` (Protagonist) | no behavioural state; dropped by ETL and not rendered by the HTML runner |

### 3.2 Haunted Mansion (T4_01 fixture)

**Source:**    `02_metamodels/instances/highlevel/haunted_mansion.xmi`
**Generated:** `02_metamodels/instances/pivot/haunted_mansion.xmi`

#### State traces

| High-level Scene                            | Pivot State                                                          | Type                  | Trace |
|---|---|---|---|
| `entrance` (StartScene, "Grand Entrance")   | `entrance` (State, label="Grand Entrance")                            | initial, non-terminal | `StartSceneToState`; designated as `TransitionSystem.initial` |
| `garden` (Scene, onEntry=[ADD courage 1])   | `garden` (State, onEntry=[Update courage ADD 1])                      | non-terminal          | `RegularScene`; entry effect preserved (P6) |
| `library` (Scene, onEntry=[ADD perception 1])| `library` (State, onEntry=[Update perception ADD 1])                 | non-terminal          | `RegularScene`; entry effect preserved |
| `corridor` (Scene)                          | `corridor` (State)                                                    | non-terminal          | `RegularScene` |
| `study` (Scene)                             | `study` (State)                                                       | non-terminal          | `RegularScene` |
| `escaped` (EndScene, outcome=Success)       | `escaped` (State, terminal=true, outcome=Success)                     | terminal              | `EndSceneToState` |
| `mystery_solved` (EndScene, outcome=Success)| `mystery_solved` (State, terminal=true, outcome=Success)              | terminal              | `EndSceneToState` |
| `captured` (EndScene, outcome=Failure)      | `captured` (State, terminal=true, outcome=Failure)                    | terminal              | `EndSceneToState` |
| `lost` (EndScene, outcome=Failure)          | `lost` (State, terminal=true, outcome=Failure)                        | terminal              | `EndSceneToState` |
| `dawn` (EndScene, outcome=Neutral)          | `dawn` (State, terminal=true, outcome=Neutral)                        | terminal              | `EndSceneToState` |

#### Transition traces (10)

| High-level Choice | Pivot Transition(s) | Trace |
|---|---|---|
| `entrance → garden`   ("Explore the garden")                                      | Transition (Deterministic) | `SimpleChoice` |
| `entrance → corridor` ("Enter the corridor")                                      | Transition (Deterministic) | `SimpleChoice` |
| `entrance → dawn`     ("Wait outside till dawn")                                  | Transition (Deterministic) | `SimpleChoice` |
| `entrance → study`    ("Go straight to the study")                                | Transition (Deterministic) | `SimpleChoice` |
| `garden   → library`  ("Enter the library")                                       | Transition (Deterministic) | `SimpleChoice` |
| `library  → mystery_solved` ("Reveal the mystery", cond: clues_found ≥ 2)         | Transition (Deterministic, guards=[GuardAtom clues_found GE 2]) | `SimpleChoice` + `ConditionToGuardAtom` |
| `corridor → library`  ("Use the Lantern…", cond: lantern = 1)                     | Transition (Deterministic, guards=[GuardAtom lantern EQ 1]) | `SimpleChoice` + `ConditionToGuardAtom` |
| `corridor → lost`     ("Wander in the dark")                                      | Transition (Deterministic) | `SimpleChoice` |
| `study    → escaped`  ("Courage DC", dice=1d6 ≥ 3, modifiedBy=courage, failureTarget=captured) — success branch | Transition (DiceSuccess→escaped) | `DiceSuccessChoice` |
| `study    → captured` — failure branch of the same DiceCheck                      | Transition (DiceFailure→captured) | `DiceFailureChoice` |

#### Variable traces (5)

| High-level StateProperty                            | Pivot StateVar                                  | Trace |
|---|---|---|
| `courage` (Ability, initial=2, max=5)                | `courage` (IntVar, initial=2, min=0, max=5)      | `AbilityToIntVar` |
| `perception` (Ability, initial=1, max=5)             | `perception` (IntVar, initial=1, min=0, max=5)   | `AbilityToIntVar` |
| `clues_found` (Variable Int, min=0, max=3)           | `clues_found` (IntVar, initial=0, min=0, max=3)  | `IntVariableToIntVar` |
| `silver_key` (Item)                                  | `silver_key` (BoolVar, initial=FALSE)            | `ItemToBoolVar` |
| `lantern` (Item)                                     | `lantern` (BoolVar, initial=FALSE)               | `ItemToBoolVar` |

#### Dropped (intentionally)

| Dropped | Reason |
|---|---|
| `Story.author`, `Story.description` | not preserved in pivot; runner does not render them |
| `Scene.text` (all scenes)            | not preserved in pivot; runner displays `State.label` (= `Scene.title`) only |
| `Chapter "Mansion"`                  | flattened |
| Characters (Explorer / Lady Grey / Head Butler) | no behavioural state; not rendered by the runner |
| DiceCheck params (`sides`, `diceCount`, `difficulty`, `operator`, `modifiedBy`) | decision P1: dice encoded as non-determinism; arithmetic consumed by EGL |

#### Trace-verified verification outcome

This is the T4_01 fixture: passes EMF + EVL but NuSMV detects 2 defects
(see `07_verification/runs/haunted_mansion.run.txt`). Trace shows the
root cause: `clues_found` has no `Effect` updating it, so the
`library → mystery_solved` guard `clues_found ≥ 2` is unsatisfiable —
`mystery_solved` is dead code, and `garden → library` becomes a softlock.

---

### 3.3 Market Day (T1_03 fixture)

**Source:**    `02_metamodels/instances/highlevel/T1_03_market_day.xmi`
**Generated:** `02_metamodels/instances/pivot/T1_03_market_day.xmi`

#### State traces

| High-level Scene                               | Pivot State                                                | Type                  | Trace |
|---|---|---|---|
| `square` (StartScene, "The Town Square")       | `square` (State, label="The Town Square")                  | initial, non-terminal | `StartSceneToState`; designated as `TransitionSystem.initial` |
| `stall`  (Scene, "Trader's Stall", onEntry=[ADD gold 1]) | `stall` (State, onEntry=[Update gold ADD 1])      | non-terminal          | `RegularScene`; entry effect preserved |
| `leave_with_purchase` (EndScene, outcome=Success)| `leave_with_purchase` (State, terminal=true, outcome=Success) | terminal           | `EndSceneToState` |
| `exit_market` (EndScene, outcome=Neutral)       | `exit_market` (State, terminal=true, outcome=Neutral)      | terminal              | `EndSceneToState` |

#### Transition traces (3)

| High-level Choice | Pivot Transition | Trace |
|---|---|---|
| `square → stall`  ("Visit the stall")                                       | Transition (Deterministic) | `SimpleChoice` |
| `square → exit_market` ("Leave the market")                                 | Transition (Deterministic) | `SimpleChoice` |
| `stall  → leave_with_purchase` ("Leave with a purchase", cond: gold ≥ 1)    | Transition (Deterministic, guards=[GuardAtom gold GE 1]) | `SimpleChoice` + `ConditionToGuardAtom` |

#### Variable traces (1)

| High-level StateProperty                                | Pivot StateVar                                | Trace |
|---|---|---|
| `gold` (Variable Int, initial=0, min=0, max=3)           | `gold` (IntVar, initial=0, min=0, max=3)       | `IntVariableToIntVar`; bounds copied verbatim |

#### Dropped (intentionally)

| Dropped | Reason |
|---|---|
| `Story.author`, `Story.description` | not preserved in pivot; runner does not render them |
| `Scene.text` (all scenes)            | not preserved in pivot; runner displays `State.label` (= `Scene.title`) only |
| `Chapter "Main"`                    | flattened |
| `Character "Trader"` (Protagonist)  | no behavioural state; not rendered by the runner |

#### Trace-verified verification outcome

All 5 pipeline stages pass for this instance — see
`07_verification/runs/T1_03_market_day.run.txt` (7/7 PASS, including the
P4 invariant `AG (state = leave_with_purchase -> gold >= 1)` that fires
because `leave_with_purchase` is locked).

---

### 3.4 UC5 — Dice Search

**Source:**    `02_metamodels/instances/highlevel/UC5_dice_search.xmi`  
**Generated:** `02_metamodels/instances/pivot/UC5_dice_search.xmi`  
**Oracle (hand-written reference):** `story_flow_eclipse/model/instances/pivot/UC5_dice_search.xmi` (Eclipse working tree; not migrated)  

#### State traces

| High-level Scene | Pivot State | Type | Trace |
|---|---|---|---|
| `search_study` (StartScene, "Search the Study", speaker=Detective) | `search_study` (State, label="Search the Study") | initial, non-terminal | `StartSceneToState`; speaker dropped |
| `hidden_note_found` (EndScene, outcome=Success, onEntry=[ADD perception 1]) | `hidden_note_found` (State, terminal=true, outcome=Success†, onEntry=[Update perception ADD 1]) | terminal | `EndSceneToState`; entry effect preserved on terminal state per design (P6) |
| `nothing_here` (EndScene, outcome=Neutral) | `nothing_here` (State, terminal=true, outcome=Neutral) | terminal | `EndSceneToState` |
| `left_study` (EndScene, outcome=Neutral) | `left_study` (State, terminal=true, outcome=Neutral) | terminal | `EndSceneToState` |

#### Transition traces

| High-level Choice | Pivot Transition(s) | Trace |
|---|---|---|
| `search_study.choices[0]` ("Perception the bookshelf DC", target=hidden_note_found, dice={1d20, difficulty=12, operator=GE, modifiedBy=perception, failureTarget=nothing_here}) | Transition (kind=DiceSuccess, label="Perception the bookshelf DC (success)", source=search_study, target=hidden_note_found) **+** Transition (kind=DiceFailure, label="Perception the bookshelf DC (failure)", source=search_study, target=nothing_here) | `DiceSuccessChoice` + `DiceFailureChoice`, one Choice → two transitions |
| `search_study.choices[1]` ("Leave the study", target=left_study) | Transition (kind=Deterministic‡, label="Leave the study", source=search_study, target=left_study) | `SimpleChoice` |

‡ `kind="Deterministic"` omitted in serialisation (default first literal); semantically present.

#### Variable traces

| High-level StateProperty | Pivot StateVar | Trace |
|---|---|---|
| `perception` (Ability, initialValue=3, min=0, max=6) | `perception` (IntVar, initialValue=3, min=0§, max=6) | `AbilityToIntVar`; bounds copied verbatim |

§ `min="0"` omitted in serialisation (EInt default 0); semantically present.

#### Dropped (intentionally per design)

| Dropped | Reason |
|---|---|
| `Story.author`, `Story.description` | not preserved in pivot; runner does not render them |
| `Scene.text` (all scenes)            | not preserved in pivot; runner displays `State.label` (= `Scene.title`) only |
| `Chapter "Main"` | flattened |
| `Character "Detective"` (Protagonist) and `Scene.speaker` reference | dropped; not rendered by the runner |
| `DiceCheck.sides`, `DiceCheck.diceCount`, `DiceCheck.difficulty`, `DiceCheck.operator` | by design (P1): pivot encodes dice as non-determinism; arithmetic params are consulted only by EVL R13 (well-formedness check). The HTML runner resolves the paired DiceSuccess/DiceFailure transitions as a 50/50 coin flip and does not read the high-level model. |
| `DiceCheck.modifiedBy` (link to `perception`) | same as above |
| `DiceCheck.failureTarget` (the reference itself) | content used by ETL to set the `DiceFailure` transition's `target`; the link itself is not preserved as a structural feature |

---

## 4. Validation evidence

### 4.1 UC1 generated vs oracle

| Aspect | Match |
|---|---|
| Number of states (3) | ✓ |
| Number of transitions (2) | ✓ |
| `initial` reference (`crossroads`) | ✓ |
| Terminal flag on EndScenes | ✓ |
| Outcome on `wolf_lair` (`Failure`) | ✓ |
| Outcome on `safe_village` (`Success`) | ✓ (omitted as default literal) |
| Source/target hrefs on transitions | ✓ (iD-based vs XPath, equivalent) |
| Story metadata dropped | ✓ |
| No variables | ✓ |
| No DiceCheck transitions | ✓ |

Semantically equivalent to oracle.

### 4.2 UC5 generated vs oracle

| Aspect | Match |
|---|---|
| Number of states (4) | ✓ |
| Number of transitions (3) | ✓ |
| Dice Choice produces exactly 2 transitions | ✓ |
| `DiceSuccess` target = `Choice.target` (`hidden_note_found`) | ✓ |
| `DiceFailure` target = `DiceCheck.failureTarget` (`nothing_here`) | ✓ |
| Simple Choice produces 1 deterministic transition | ✓ |
| Entry effect preserved on terminal state | ✓ |
| IntVar `perception` with bounds | ✓ (`min=0` omitted as default) |
| `xsi:type="story_flow_pivot:IntVar"` (abstract resolved) | ✓ |
| Character / speaker / chapter / dice params dropped | ✓ |

Semantically equivalent to oracle.

---
