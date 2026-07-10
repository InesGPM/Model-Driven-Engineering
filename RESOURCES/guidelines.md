# Project Development Guidelines & AI Working Log

## Purpose

This document is the single, authoritative place to:

- Capture project instructions, conventions, and references.
- Maintain a living plan with progress tracking.
- Record decisions (what we chose, why, and what we rejected).
- Provide stable context for AI-assisted work (so the AI can act consistently).

## Audience

Humans (developers/reviewers) and AI assistants working in this repository.

## How to use this document

1. Before starting a new task, read: **Current Goals**, **Constraints**, and **Open Questions**.
2. While working, update: **Progress Tracker** and **Decision Log**.
3. After finishing a task, add: references/links, artifacts produced, and next steps.

## Ground rules (applies to humans + AI)

- Keep entries short, factual, and dated.
- Prefer **why** over long narrative: capture the rationale in 1–3 bullets.
- If a requirement is ambiguous, write the assumption explicitly in **Open Questions**.
- Don’t overwrite history: append new entries; strike-through only if needed.
- Use consistent names for folders and artifacts (see **Repository Map**).

## Repository map (where things belong)

| Folder                | What belongs there                                     |
| --------------------- | ------------------------------------------------------ |
| `01_domain_analysis/` | Problem statement, glossary, user stories, constraints |
| `02_metamodels/`      | Ecore/metamodel work and evolution notes               |
| `03_sirius/`          | Sirius viewpoint / modeling editor artifacts           |
| `04_evl/`             | EVL constraints and validation rules                   |
| `05_etl/`             | ETL transformations                                    |
| `06_egl/`             | EGL generators (text/code generation)                  |
| `07_verification/`    | Verification approach, checklists, evidence            |
| `08_tests/`           | Test cases and test data                               |
| `09_ai_usage/`        | AI prompts, usage notes, and reproducibility           |
| `RESOURCES/`          | Shared templates, guidelines, supporting material      |

---

## Current goals (living)

### Project goal (1–2 sentences)

- Design and implement a complete MDE pipeline for **StoryFlowDSL** that lets non-programmer authors model interactive branching narratives (scenes grouped in chapters, choices with effects, characters, inventory/variable-driven conditions, and typed endings) and automatically generates runnable/usable artifacts and verification inputs.

### Success criteria (measurable)

- The repository contains both metamodels (high-level + pivot) as EMF/Ecore and at least two example instances for each metamodel.
- High-level instances can be created using the Sirius graphical editor (not by hand-editing XMI).
- EVL validation includes ≥6 non-trivial constraints and produces a report with at least one failing example.
- ETL transforms the high-level story models into pivot models with traceability evidence.
- EGL generates at least one main artifact (e.g., HTML/JS story runner or gamebook) from pivot models and includes an execution/validation demonstration.
- Formal verification is demonstrated with NuSMV or TINA, including a property list and at least one counterexample with analysis.
- The test suite meets minimum counts for all four required categories (T1–T4) and includes per-test documentation and evidence.

### Non-goals (explicitly out of scope)

- Building a full-featured game engine or editor beyond the required Sirius graphical editor.
- Supporting arbitrary scripting/programming inside scenes (keep semantics declarative and model-driven).

### Constraints (hard requirements)

- Tooling (project specification): Eclipse IDE with EMF + Epsilon (EOL/ETL/EVL/EGL/EUnit) + Sirius Workbench; and NuSMV (2.x) or TINA (3.x) for formal verification.
- Submission (project specification): final submission via GitHub by 21 May 2026, 23:59; in-person presentation workshop on 26 May 2026.
- Workshop attendance is mandatory for **both** group members. Unjustified absence cancels that member's project grade (spec §5, §8).
- Self-containment: evaluator must import Eclipse projects and run the full pipeline with **no additional manual steps** (spec §6). README must encode this.
- Repository structure (project specification): folders `01_domain_analysis` … `09_ai_usage` plus `report.pdf`, `slides.pdf`, and `README.txt` at the root.
- Group composition: 2 members; registered on Moodle end of first week.

### Assumptions (validated)

- Follow **StoryFlowDSL (Domain 2)** proposal as baseline scope.
- Advanced mechanic = **Inventory / Variable / Ability** system (state-dependent narratives with guarded transitions), **augmented with a `DiceCheck`** on choices for probabilistic, skill-biased gating. Decided in `01_domain_analysis/domain_analysis.md` §1.3. See Decision Log 2026-04-24 entries.

### Open questions / ambiguities

- _None currently open._ Add new entries as they arise using:
  - **[YYYY-MM-DD] Question:** …
  - **Context:** …
  - **Proposed options:** …
  - **Owner / deadline:** …

---

## Domain: StoryFlowDSL (project specification “Domain 2”)

### Summary

StoryFlowDSL targets **interactive branching narratives**. This implementation: scenes, choices, state-dependent progression (items / variables / abilities / conditions / effects), **characters** (typed by role — protagonist, NPC, antagonist — and referenced as scene speakers), **chapters** as scene groupings, typed **endings** (success/failure/neutral), and a **DiceCheck** mechanic on choices for probabilistic, skill-biased resolution.

### Key concepts (this implementation)

Mirrors `01_domain_analysis/domain_analysis.md` §1.3 (authoritative UML there).

- **Story** (root container) — `title`, `author`, `description` (synopsis for generated front-page)
- **Chapter** — ordered grouping of Scenes; pure container, no runtime effect (flattened in ETL)
- **Scene** — `id`, `title` (short label for editor/HTML header), `text` (narrative body, multi-paragraph); `StartScene` and `EndScene` specialisations; optional `speaker: Character`
- **EndScene** — carries `outcome: {Success, Failure, Neutral}`
- **Choice** — `text` (option label); navigates to a Scene; guarded by Conditions (implicit AND); can trigger `Effect`s when taken; optionally carries a `DiceCheck` (alternative resolution path); contained **ordered** in `Scene.choices` (deterministic generation)
- **Character** — narrative entity; `type: CharacterType ∈ {Protagonist, NPC, Antagonist}` marks the role (player character identified by `type = Protagonist`); referenced as `Scene.speaker` for dialogue. No independent state → no state-space blow-up.
- **StateProperty** (abstract) — three concrete kinds (semantically distinct):
  - **Item** — boolean inventory flag (held / not held). Ex: keys, evidence.
  - **Variable** — typed narrative / world / relational state. `type: {Int, Bool}`, `initialValue`, optional `min`/`max` bounds. Ex: `trust` between characters, `alarm_raised`, `time_of_day`. _Not_ for intrinsic character attributes.
  - **Ability** — Protagonist attribute (skill/stat). `initialValue`, `min`, `max`. Primary use: modifier in `DiceCheck`; may also be referenced by `Condition` or mutated by `Effect` (experience gain). Ex: `perception`, `strength`.
- **Condition** (checks a StateProperty via an operator; conjunction of multiple Conditions on a Choice is AND)
- **Effect** (modifies a StateProperty; attachable to `Scene` entry **or** `Choice` taking)
- **DiceCheck** — probabilistic gate on a `Choice` (`sides`, `diceCount`, `difficulty`, `operator`); references an `Ability` (`modifiedBy`) as the skill modifier biasing the roll. Adds probabilistic branching to the pivot and verification models.

### Example scenario (this implementation)

Detective mystery: player explores rooms, collects evidence items ("Motive Diary", "Murder Weapon"). The "Accuse Suspect" choice is guarded by a Condition requiring both items in inventory. Wrong order or missing evidence blocks the path; EVL + verification detect unreachable or softlock branches. (See `01_domain_analysis/domain_analysis.md` §1.2 Use Case 2.)

### Suggested pivot language

A **directed graph / transition system** where nodes are scenes and edges are guarded transitions, with optional action effects.

### Candidate domain rules (good EVL targets)

- Exactly one start scene.
- Scene identifiers are unique.
- Every choice targets an existing scene.
- Ending scenes have no outgoing transitions (choices).
- Conditions reference only declared StateProperties (Items/Variables).
- Effects reference only declared StateProperties (whether attached to Scene or Choice).
- Variable initial values respect declared bounds (when `min`/`max` set).
- Character names unique; every `Scene.speaker` references a declared Character; exactly one Character has `type = Protagonist`.
- Chapter names unique; every Scene belongs to exactly one Chapter.
- At least one EndScene has `outcome = Success` (makes "successful-ending reachable" satisfiable).
- `Scene.title` non-empty; `Scene.text` non-empty (authoring completeness).
- `Variable` of `type = Bool` has `initialValue ∈ {0,1}`; numeric bounds not set for Bool vars.
- `DiceCheck` fields are well-formed: `sides ≥ 2`, `diceCount ≥ 1`, `difficulty` reachable given `[diceCount, diceCount × sides + Ability.max]` range; `modifiedBy` references a declared `Ability` (not `Variable`, not `Item`).
- `Ability` respects its declared bounds: `min ≤ initialValue ≤ max`; bounds mandatory for NuSMV finite encoding.
- At least one reachable EndScene has `outcome = Success` (playability invariant).

_(Full traceability table below — rules R1…R12.)_

### Suggested properties (validation and/or verification targets)

- Locked scenes are never entered without the required item.
- At least one successful ending path exists.
- No choice leads to an undefined scene.

### Possible generated artifacts (examples)

- HTML website with linked pages.
- JavaScript interactive story runner.
- LaTeX / PDF gamebook.
- JSON story graph.
- NuSMV model.

### Possible verification properties (examples)

- Every non-ending scene has at least one outgoing path.
- All declared endings are reachable from the start.
- No unintended infinite loops exist.

### Recommended scope (this implementation)

Scenes + choices + **Inventory/Variable mechanic** (guarded transitions + effects), plus HTML/JS story runner generation and core graph + reachability verification.

---

## Plan & progress tracker (living)

### Plan overview (keep coarse-grained)

Weights from spec §7 — prioritise high-weight phases when cutting scope.

| #   | Phase                      | Weight  | Priority                        |
| --- | -------------------------- | ------- | ------------------------------- |
| 1   | Domain analysis            | 10%     | normal                          |
| 2   | Metamodel(s)               | 10%     | normal                          |
| 3   | Sirius editor              | 10%     | normal                          |
| 4   | EVL validation             | 10%     | normal                          |
| 5   | ETL transformation(s)      | **15%** | **high**                        |
| 6   | EGL generation             | 10%     | normal                          |
| 7   | Verification + evidence    | **15%** | **high**                        |
| 8   | Tests + sample models      | 5%      | normal (but T4 differentiating) |
| —   | Report + slides + AI usage | 15%     | high                            |

### Progress tracker (update frequently)

Legend: **[ ]** not started, **[~]** in progress, **[x]** done

#### Milestones (from the project specification)

Today = 2026-04-23. Deadline = 2026-05-21. ~4 weeks left → tight. Dates below are internal targets; 1-day slack before each gate.

- [x] W1 target **2026-04-27** — Domain analysis deliverables (1.1–1.7) complete; advanced-mechanic decision locked
- [x] W2 target **2026-05-04** — Metamodelling: both `.ecore`, ≥2 `.xmi` per metamodel, justification doc all complete (2026-05-05, +1d slip)
- [x] W3 target **2026-05-14** — Sirius editor working + EVL (≥6 constraints) + validation report
- [x] W4 target **2026-05-13** — ETL transformation complete + pivot models generated + traceability evidence
- [x] W5 target **2026-05-18** — EGL generation **done** (2026-05-15); formal verification **done** (2026-05-19, +1d slip); full test suite (T1–T4) still open
- [ ] W6 target **2026-05-20** — `report.pdf`, `slides.pdf`, `README.txt`, `ai_usage_report.pdf` final; self-contained import test passes
- [ ] **2026-05-21 23:59** — GitHub final submission (spec §6)
- [ ] **2026-05-26** — Presentation workshop (both members mandatory)

#### Phase 0 — Setup (repo + tools)

- [x] Confirm mandatory tools available: Eclipse + EMF + Epsilon + Sirius; and NuSMV 2.x or TINA 3.x.
- [x] Keep repository structure aligned with the required ZIP/GitHub structure.

#### Phase 1 — Domain analysis (`01_domain_analysis/`)

- [x] 1.1 Domain definition + stakeholder analysis (scope, actors, examples, counter-examples)
- [x] 1.2 Use case scenarios (3–5)
- [x] 1.3 Domain concept model (UML class diagram or concept map)
- [x] 1.4 Feature model (optional but recommended)
- [x] 1.5 Domain constraints and rules (natural language semantic invariants)
- [x] 1.6 Functional requirements (5–10, derived from use cases)
- [x] 1.7 Non-functional requirements (3–6: usability/safety/maintainability/traceability)

#### Phase 2 — Metamodelling (`02_metamodels/`)

- [x] High-level language metamodel (`.ecore`) reflects domain concepts — `02_metamodels/story_flow_dsl.ecore` (14 EClasses, 5 EEnums; Chapter mandatory containment; `DiceCheck.modifiedBy` `1..1 → Ability`; `DiceCheck.failureTarget` `1..1 → Scene`).
- [x] Pivot language metamodel (`.ecore`) supports computation + verification — `story_flow_eclipse/model/story_flow_pivot.ecore` (+ `.genmodel`; representation folded into existing `story_flow_dsl.aird` as a second `DRepresentationDescriptor`, since a Sirius modeling project allows only one main aird). Move to `02_metamodels/` before submission.
- [x] Example instances: ≥2 `.xmi` for each metamodel — `story_flow_eclipse/model/instances/{highlevel,pivot}/{UC1_crossroads,UC5_dice_search}.xmi`; each declares `xsi:schemaLocation` pointing to its `.ecore` via relative path (self-resolving, no plugin registration required). Move to `02_metamodels/` before submission.
- [x] Design-choice justification document — `02_metamodels/design_justification.md` (1–2 pages: language boundary, decisions H1–H13 + P1–P8, high-level→pivot mapping, example coverage, intentional omissions). Full decision log retained as Appendix A of this guidelines file.

#### Phase 3 — Graphical editor / Sirius (`03_sirius/`)

- [x] Sirius project with `.odesign`
- [x] Palette + notation cover the main domain concepts
- [x] Demonstration: Phase 2 instances created **exclusively** with the graphical editor

#### Phase 4 — EVL validation (`04_evl/`)

- [x] EVL file(s) with ≥6 non-trivial constraints (structural + semantic)
- [x] Validation report including at least one deliberately invalid model

#### Phase 5 — M2M transformation / ETL (`05_etl/`)

- [x] ETL file: complete transformation covering all concepts — `story_flow_eclipse/model/StoryFlow2Pivot.etl`. Rules: `StoryToTransitionSystem`, abstract `AbstractScene` + `RegularScene` / `StartSceneToState` / `EndSceneToState`, `SimpleChoice` / `DiceSuccessChoice` / `DiceFailureChoice`, `ConditionToGuardAtom`, `EffectToUpdate`, `ItemToBoolVar`, `BoolVariableToBoolVar`, `IntVariableToIntVar`, `AbilityToIntVar`. Enum mapping helpers (`mapOutcome`, `mapOperator`, `mapAction`).
- [x] Generated pivot models for the Phase 2 examples — `story_flow_eclipse/model/instances/pivot/generated/{UC1_crossroads, UC5_dice_search}.xmi`; both load against `story_flow_pivot.ecore` and feed Phase 6 EGL without further editing.
- [x] Traceability evidence — `05_etl/traceability.md` (metamodel-level mapping table, naming-convention trace links, per-instance state/transition/variable trace tables, oracle vs generated diff).

#### Phase 6 — M2T generation / EGL (`06_egl/`)

- [x] EGL template(s) covering the main domain artifact — `index.egl` + `story.js.egl` driven by `generate.egx` (2 EGX rules). Idiomatic split: structural loops/conditionals in templates, primitives only in `helpers.eol` (`jsonEsc`, `varKind`, `initValStr`, `hasOutcome`).
- [x] Generated artifacts produced from pivot models — runner generated for both pivot examples (`output/The Crossroads/`, `output/The Hidden Note/`); both `index.html` open and play in a browser.
- [x] Execution demonstration — runtime behaviour described in `06_egl/README.md`; manual play confirmed for deterministic branching (UC1) + dice resolution + scene-entry effects (UC5).

#### Phase 7 — Formal verification (`07_verification/`)

- [x] EGL template generating verification tool input — `story_flow_eclipse/transformations/verification/{generate.egx, templates/Pivot2SMV.egl, templates/helpers.eol}`. Emits P1, P2, P3, P4, P5 as CTLSPEC clauses. Encoding strategy + helper contracts documented inline in `Pivot2SMV.egl` header. Verified on NuSMV 2.7.1.
- [x] Property specification list (NL + CTL) — `07_verification/properties.md`. Covers P1–P5 with traceability back to R1–R16, per-instance status table, and counterexample analyses.
- [x] Verification results + counterexamples — 4 NuSMV runs captured under `story_flow_eclipse/transformations/verification/runs/` (UC1 Crossroads 5/5, UC5 Hidden Note 6/6, Haunted Mansion 11/13, hand-authored T4 backup 3/5). **2 organic counterexamples** on Haunted Mansion (`EF mystery_solved`=FALSE; `AG EF terminal`=FALSE — softlock) + **1 hand-authored backup** (`counterexamples/T4_unreachable_success.{xmi,smv,run.txt}`). Sync into `07_verification/` folder pending.

#### Phase 8 — Test suite (`08_tests/`)

Required categories (with minimum counts):

- [x] T1 Positive (≥3): T1_01 UC1_crossroads, T1_02 UC5_dice_search, T1_03 Market Day. Full pipeline (M1, EVL, ETL, EGX, NuSMV, EGL) + per-stage screenshots in `08_tests/T1_positive/<test>/evidence/`. T1_03 EVL screenshot still to capture (minor).
- [x] T2 Metamodel failure (≥2): T2_01 Scene without `id`; T2_02 Story without `chapters`. Screenshots in `08_tests/T2_metamodel/<test>/evidence/`.
- [x] T3 EVL failure (≥3): T3_01 two_starts (R1), T3_02 end_with_choice (R4), T3_03 impossible_dice (R13). Screenshots in `08_tests/T3_evl/<test>/evidence/`.
- [x] **T4 Semantic / formal-verification failure (≥2) — PRIORITY**: T4_01 haunted_mansion (organic, 2 counterexamples on one run: `EF mystery_solved`=FALSE + `AG EF terminals`=FALSE; screenshots in `evidence/`); T4_02 unreachable_success (hand-authored minimal backup; canonical evidence is `07_verification/counterexamples/T4_02_unreachable_success.run.txt`).

Per test case evidence:

- [x] Include the `.xmi` model — all `.xmi` files live under their canonical homes (`02_metamodels/instances/highlevel/` or `07_verification/counterexamples/` for T4_02); each test folder's `description.txt` quotes the exact path.
- [x] Include a `.txt` describing what it verifies and the expected result — `description.txt` per folder.
- [x] Include evidence of outcome (screenshot or tool output) — per-test screenshots in `evidence/` + NuSMV stdouts under `07_verification/runs/`.

#### Phase 9 — AI usage reporting (`09_ai_usage/`)

Log table, column schema, and reflection prompts live in `09_ai_usage/ai_usage_report.md` (single source of truth — do not duplicate here).

- [x] AI usage report working source: `09_ai_usage/ai_usage_report.md` (table + reflection prompts present)
- [ ] Append a new row per distinct AI usage as work happens (do not batch at end)
- [ ] Fill 5 reflection prompts (spec §9.3) before submission
- [ ] Convert `.md` → `.docx` or `.pdf` for final submission (spec §9.2 mandates docx/pdf)

#### Final submission artifacts (root)

- [ ] `report.pdf` (final project report)
- [ ] `slides.pdf` (presentation slides)
- [ ] `README.txt` (import + pipeline execution instructions; evaluator can reproduce without manual steps)

### Next actions (max 5)

- [x] **Phase 8 done (2026-05-20)** — 10 tests scaffolded + run + evidence captured. Spec-folder migration complete (see Open Notes §"Canonical folder syncs"). Only T1_03 EVL screenshot pending (minor).
- **[by 2026-05-21 23:59]** Phase 9 PDF + report.pdf + slides.pdf + README.txt + final ZIP per spec §6.
- **[before submission]** Sync `story_flow_eclipse/transformations/verification/{output, runs, counterexamples, templates}` → `07_verification/` per spec layout.
- Append AI usage rows to `09_ai_usage/ai_usage_report.md` as interactions happen.

### Open notes — evidence, screenshots and submission housekeeping

Separate from implementation status. Deferrable items, handled manually
before the final submission. Grouped by type.

#### Evidence captures (screenshots / tool output)

- [ ] **Phase 5 — ETL:** optional screenshot of an ETL run + generated
      pivot diff, attached under `05_etl/`.
- [ ] **Phase 6 — EGL runner:** screenshots of the generated runner
      (start scene, success ending, failure ending, dice resolution) into
      `06_egl/evidence/`; reference them from `06_egl/README.md`.
- [ ] **Phase 8 — Tests:** each `08_tests/` test folder needs an
      `.xmi`, a `.txt` description, and a screenshot / tool-output capture
      of the outcome.

#### Canonical folder syncs

All Phase-2/4/5/6 artifacts currently live under `story_flow_eclipse/`
(Eclipse modeling project) for editing convenience. Before final
submission, copy each artifact into its spec-mandated folder so the
evaluator finds the expected layout without having to navigate the
Eclipse project.

- [x] Sync `story_flow_eclipse/` working copies into the spec-mandated folders (2026-05-20). Done:
      `02_metamodels/` (ecore + genmodel × 2 + highlevel + pivot instances);
      `04_evl/story_flow.evl`; `05_etl/StoryFlow2Pivot.etl` (+ `evidence/ETL_run_notes.txt`);
      `06_egl/{templates, generate.egx, output/<story_id>/}`;
      `07_verification/{templates, generate.egx, output/, runs/, counterexamples/}`.
      Naming unified: `UC1_crossroads`, `UC5_dice_search`, `haunted_mansion`,
      `T1_03_market_day`, `T2_01_*`, `T2_02_*`, `T3_01_two_starts`, `T3_02_end_with_choice`,
      `T3_03_impossible_dice`, `T4_02_unreachable_success`. `story_flow_eclipse/`
      retains original filenames for Eclipse compatibility.

#### Document conversions

- [ ] **Phase 9 — AI usage report:** convert
      `09_ai_usage/ai_usage_report.md` → `.docx` or `.pdf` (spec §9.2).
- [ ] **Phase 9 — Reflection prompts:** fill the 5 reflection prompts
      before conversion (spec §9.3).

#### Root submission artifacts

- [ ] `report.pdf` — final project report.
- [ ] `slides.pdf` — presentation slides.
- [ ] `README.txt` — import + pipeline execution instructions for the
      evaluator (spec §6 self-containment).

### Traceability: rule → EVL → verification property

Maintain this table across Phases 1/4/7. Every domain rule (1.5) must map to an EVL constraint or a verified property (or both, if structural + behavioural).

| ID  | Domain rule (1.5, NL)                                                                                                                                        | EVL constraint (Phase 4)                                                                                                    | Verification property (Phase 7, CTL/LTL)   | Notes                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------ | --------------------- |
| R1  | Exactly one start scene                                                                                                                                      | `Story.self.scenes->select(s                                                                                                | s.isStart)->size() = 1`                    | —                                                      | structural            |
| R2  | Scene identifiers unique                                                                                                                                     | `Scene.allInstances->forAll(…unique id)`                                                                                    | —                                          | structural                                             |
| R3  | Every choice targets an existing scene                                                                                                                       | `Choice.target.isDefined()`                                                                                                 | `AG (choice → target ∈ scenes)`            | both                                                   |
| R4  | Ending scenes have no outgoing transitions                                                                                                                   | `EndScene.allInstances->forAll(e                                                                                            | e.choices->isEmpty())`                     | —                                                      | structural            |
| R5  | Conditions reference only declared StateProperties                                                                                                           | `Condition.checks ∈ Story.defines`                                                                                          | —                                          | semantic                                               |
| R6  | Effects reference only declared StateProperties                                                                                                              | `Effect.modifies ∈ Story.defines`                                                                                           | —                                          | semantic                                               |
| R7  | Int Variables with bounds: `initialValue ∈ [min,max]`                                                                                                        | `Variable.type=Int ∧ min.isDefined() ⇒ initialValue ∈ [min,max]`                                                            | —                                          | semantic                                               |
| R8  | Character names unique; `Scene.speaker` refers to declared Character; exactly one `type = Protagonist`                                                       | `Character.name unique ∧ Scene.speaker ∈ Story.characters ∧ Character.allInstances->select(c                                | c.type=Protagonist)->size()=1`             | —                                                      | semantic              |
| R9  | Every Scene belongs to exactly one Chapter; Chapter names unique                                                                                             | `Scene.chapter unique + defined`                                                                                            | —                                          | structural                                             |
| R10 | At least one EndScene has `outcome = Success`                                                                                                                | `EndScene.allInstances->exists(e                                                                                            | e.outcome=Success)`                        | —                                                      | semantic (enables P5) |
| R11 | Authoring completeness: `Scene.title` and `Scene.text` non-empty                                                                                             | `Scene.title.size()>0 ∧ Scene.text.size()>0`                                                                                | —                                          | structural                                             |
| R12 | Variable typing: Bool vars have `initialValue ∈ {0,1}` and no numeric bounds                                                                                 | `Variable.type=Bool ⇒ initialValue ∈ {0,1} ∧ min.isUndefined() ∧ max.isUndefined()`                                         | —                                          | semantic                                               |
| R13 | `DiceCheck` well-formed: `sides ≥ 2 ∧ diceCount ≥ 1 ∧ difficulty ∈ [diceCount, diceCount×sides + Ability.max]`; `modifiedBy` references a declared `Ability` | `DiceCheck.allInstances->forAll(d\| d.sides>=2 ∧ d.diceCount≥1 ∧ d.modifiedBy.isDefined() ∧ d.modifiedBy.isKindOf(Ability))` | —                                          | semantic                                               |
| R14 | `Ability` respects bounds: `min ≤ initialValue ≤ max`; `min`/`max` mandatory                                                                                 | `Ability.allInstances->forAll(a\| a.min.isDefined() ∧ a.max.isDefined() ∧ a.min ≤ a.initialValue ∧ a.initialValue ≤ a.max)` | —                                          | semantic (mirrors R7 for Variable)                     |
| R15 | A `Choice` using `DiceCheck` requires at least one `Ability` declared                                                                                        | `Choice.allInstances->select(c\|c.dice.isDefined())->forAll(c\| Ability.allInstances->notEmpty())`                          | —                                          | semantic (mirrors feature-model cross-tree constraint) |
| R16 | A `Choice` using `Condition` requires at least one `StateProperty` declared                                                                                  | `Choice.allInstances->select(c\|c.conditions->notEmpty())->forAll(c\| StateProperty.allInstances->notEmpty())`              | —                                          | semantic (mirrors feature-model cross-tree constraint) |
| P1  | Every non-ending scene has an outgoing path                                                                                                                  | —                                                                                                                           | `AG (state = s → EX TRUE)` per non-terminal `s`                    | verification-only — emitted by `Pivot2SMV.egl` |
| P2  | All endings reachable from start                                                                                                                             | —                                                                                                                           | `EF (state = t)` per terminal `t`                                  | verification-only — emitted; Haunted Mansion CEX 1: `EF mystery_solved` = FALSE |
| P3  | No unintended infinite loops                                                                                                                                 | —                                                                                                                           | `AG EF (state = t1 \| ... \| state = tn)` over all terminals       | verification-only — emitted; Haunted Mansion CEX 2: FALSE (garden→library softlock) |
| P4  | Locked scenes never entered without required item                                                                                                            | —                                                                                                                           | `AG (state = locked → (g1) \| ... \| (gk))` per state whose every incoming transition is guarded | verification-only — emitted (Haunted Mansion: `AG (state = mystery_solved → clues_found >= 2)` vacuous) |
| P5  | At least one **successful** ending is reachable                                                                                                              | —                                                                                                                           | `EF (state = s1 \| ... \| state = sm)` over Success terminals      | verification-only (depends on R10) — emitted; UC1, UC5, Haunted Mansion all hold |

---

## Decision log (append-only)

### Template

```text
- [YYYY-MM-DD] Decision: <short title>
  Context: <what triggered this decision>
  Chosen option: <what we decided>
  Rationale: <1–3 bullets>
  Alternatives considered: <short list>
  Consequences / follow-ups: <what changes because of this>
  Artifacts touched: <folders/files>
```

### Entries

- **[2026-05-19] Phase 7 closed.** Pivot → NuSMV generator emits P1–P5 (template `Pivot2SMV.egl` + `helpers.eol`, EGX `generate.egx`). 4 pivot models verified on NuSMV 2.7.1 (UC1 5/5, UC5 6/6, Haunted Mansion 11/13, T4 backup 3/5). Two organic counterexamples surfaced in Haunted Mansion — `mystery_solved` dead Success ending (clues_found never mutated; wrong stateProperty index) and `garden → library` softlock (library’s only outgoing requires the unreachable guard). Hand-authored `T4_unreachable_success.{xmi,smv}` as a minimal backup. Cleanest path for P5 was making `outcome="Success"` explicit in high-level XMIs — EMF default-value heuristic was hiding intent from ETL’s `eIsSet` copy. P3 encoded as `AG EF terminal_disjunction` (CTL only, no fairness), P4 restricted to states whose *every* incoming transition is guarded (avoids trivial-false). Artifacts: `07_verification/properties.md`, `07_verification/tbd.md`, `story_flow_eclipse/transformations/verification/{templates, runs, counterexamples, output}`. Sync to `07_verification/` deferred to submission housekeeping.

- **[2026-04-17] Initialize guidelines log.** Chose `RESOURCES/guidelines.md` as single living log (single source of truth → less drift, better AI consistency). Rejected: per-phase docs, wiki notes.

- **[2026-04-17] Domain = StoryFlowDSL (spec Domain 2).** Base scope + suggested properties on the official spec to keep deliverables traceable and avoid over-scoping. Rejected: custom domain diverging from the proposal.

- **[2026-04-23] Advanced mechanic = Inventory/Variable system.** Chose `Item` + `Variable` + `Condition` + `Effect` (guarded transitions) as the state-dependent core. Discrete state → clean NuSMV encoding; supports inventory-gated + threshold use cases. _Superseded 2026-04-24: dice re-added on top of this core._ Artifacts: `01_domain_analysis/domain_analysis.md` §1.1, §1.3.

- **[2026-04-23] UML refinements (6 single-field changes, no state-space impact):**
  1. `Choice 1 *— * Effect` — per-choice mutations (needed for shared-target patterns like "consume key on unlock choice").
  2. `Variable.type: {Int, Bool}` — explicit typing → cleaner EGL + NuSMV `VAR`.
  3. `Variable.min`/`max` (optional) — bounded range → finite NuSMV state.
  4. `Scene.title: String` — label distinct from `text`; used by Sirius + HTML header.
  5. `Scene.choices` ordered containment — deterministic HTML button order.
  6. `Story.description: String` — front-page synopsis.

  Deferred: `ConditionGroup` for OR-semantics (duplicate-Choice workaround suffices). Rejected: media/localisation (out of scope). Traceability: R7 (bounds), R11 (non-empty text), R12 (Bool typing). Artifacts: `01_domain_analysis/domain_analysis.md` §1.3.

- **[2026-04-23] Scope broadened: Character, Chapter, typed Ending.**
  - `Character` — cast only, no independent state (zero state-space cost for NPCs); protagonist optional.
  - `Chapter` — structural grouping, flattened by ETL (no model-checker impact).
  - `EndScene.outcome ∈ {Success, Failure, Neutral}` — upgrades P5 from heuristic to checkable CTL `EF (ending ∧ outcome=Success)`.

  Rejected: Dice Rule (complexity jump — _reversed 2026-04-24_); state-bearing Characters (per-character state → NuSMV blow-up). Traceability: R8–R10. Artifacts: `01_domain_analysis/domain_analysis.md` §1.3.

- **[2026-04-24] Reintroduce `DiceCheck`; protagonist via `Character.type`; enum classes dropped from UML.**
  - **Adds:** `DiceCheck` (`sides`, `diceCount`, `difficulty`, `operator`) as 0..1 containment on `Choice` (`alternativeTo`); optional `modifiedBy → StateProperty` (expected: `Variable` = skill modifier).
  - **Replaces:** `Story --> 0..1 Character : protagonist` → `Character.type: CharacterType ∈ {Protagonist, NPC, Antagonist}`. Protagonist uniqueness now enforced by EVL.
  - **Removes from UML:** standalone `EndingOutcome` + `VariableType` classes. Attributes still typed against them → declared as `EEnum` in Ecore.
  - **Cosmetic:** `Scene→Choice` label `offers` → `provides`.

  Rationale: dice = standard narrative primitive, NuSMV non-determinism encoding is cheap; `Character.type` removes redundant association; enum-as-`EEnum` keeps typing without diagram clutter. Rejected: keep dice excluded; keep both `Story.protagonist` + `Character.type` (two sources of truth); `DiceCheck <: Condition` (different semantics — sampled resolution vs boolean guard, breaks EVL rule shape).

  Traceability: R8 updated (protagonist uniqueness via `type`); new R13 (DiceCheck well-formedness). Follow-ups: Phase 2 metamodel declares `CharacterType` + keeps `EndingOutcome`/`VariableType` as `EEnum`; pivot metamodel encodes probabilistic resolution (baseline = non-determinism, stretch = PCTL if tool available); Phase 7 strategy for DiceCheck; metamodel justification doc records enum-as-primitive. Artifacts: `01_domain_analysis/domain_analysis.md`, `RESOURCES/guidelines.md`.

- **[2026-04-24] Split `Ability` out of `Variable` as a third `StateProperty` subclass.**
  - **Rationale:** `Variable` was overloaded to cover both narrative/world/relational state (e.g. `trust`, `alarm_raised`) _and_ character skills (e.g. `perception`). These are semantically distinct — a `trust` value between Trainee and Coach (UC4) is **not** an ability check. Splitting clarifies authoring intent and tightens `DiceCheck.modifiedBy` (now `→ Ability` rather than `→ StateProperty`): a dice modifier is, by definition, a skill.
  - **Changes:** UML gains `Ability {initialValue, min, max}` + inheritance `StateProperty <|-- Ability`; `DiceCheck.modifiedBy` multiplicity tightened towards `Ability`; concept dictionary refined (Variable = world/relational state only); new Use Case 5 ("Skill-Based Dice Check with Ability Modifier") exercises the pattern.
  - **Rejected:** keep `Variable` overloaded (loses authoring clarity, muddies EVL rules); tie `Ability` to `Character` as `Character *-- Ability` (per-character abilities → NuSMV blow-up; Protagonist is unique so flat encoding is sufficient).
  - **Traceability:** R13 refined (modifier is `Ability`, no longer "if set"); new R14 (Ability bounds), R15 (DiceCheck requires Ability), R16 (Condition requires StateProperty).
  - **Follow-ups:** Phase 2 metamodel must declare `Ability` EClass; Phase 4 EVL must add R14–R16; Phase 6 EGL/HTML runner must evaluate `roll + ability.value` at DiceCheck resolution.
  - **Artifacts:** `01_domain_analysis/domain_analysis.md` §1.2 (UC5), §1.3 (UML + dictionary), §1.4 (StateProperties OR group includes Abilities; `DiceRule requires Abilities` cross-tree).

- **[2026-04-24] §1.4 Feature model completed; §1.5–§1.7 drafted.**
  - **§1.4:** feature diagram with ● mandatory / ○ optional / ◇ OR / ◆ XOR; `StateProperties` optional (UC1 has none); `Protagonist` mandatory but `NPC`/`Antagonist` optional (not OR — a single-protagonist story is valid); Choice sub-features (`Condition`, `SideEffect`, `DiceRule`) all independently optional (UC1 Choices carry none); 3 explicit cross-tree requires: `Condition → StateProperties`, `SideEffect → StateProperties`, `DiceRule → Abilities`.
  - **§1.5:** structural + character + state-property + condition + effect + dice constraints, plus cross-tree semantic constraints mirrored from the feature model, plus quality constraints (reachability, non-empty text, distinct labels).
  - **§1.6:** 10 FRs (FR1–FR10), each derivable from UC1–UC5.
  - **§1.7:** NFRs grouped under Usability, Safety & Correctness, Maintainability, Traceability, Consistency.
  - **Known open issues (tracked in Next actions):** (i) `Chapters` mandatory-vs-optional between §1.4 feature model and §1.5 "every Scene belongs to exactly one Chapter"; (ii) DiceCheck modifier required-vs-optional between §1.4 (`requires`), §1.3 UML (`0..1`), and §1.6 FR9 ("optional"); (iii) minor naming/typo cleanup.
  - **Artifacts:** `01_domain_analysis/domain_analysis.md` §§1.4–1.7.

- **[2026-05-05] Phase 2 Eclipse integration — single aird + portable xmi.**
  - **Single aird** (Sirius modeling-project constraint: one main representations file). Pivot folded into existing `story_flow_dsl.aird`: pivot ecore + genmodel added to `<semanticResources>`, second `DRepresentationDescriptor` (`name="story_flow_pivot"`) and second `DSemanticDiagram` appended in same `DAnalysis` / `DView`.
  - **`name=` on `DSemanticDiagram` removed** — Sirius rejects it ("value not legal"), name is derived from the descriptor.
  - **All 4 `.xmi` instances now carry `xsi:schemaLocation`** mapping the `nsURI` to the relative `.ecore` path (`../../story_flow_dsl.ecore` or `../../story_flow_pivot.ecore`). Makes instances self-resolving in a workspace without requiring `Register EPackages…` or generated EMF plugins — portable across machines.
  - **`.genmodel` added for pivot** (`story_flow_pivot.genmodel`) mirroring dsl genmodel; enables Java code generation if/when needed for ETL helpers.
  - **Artifacts:** `story_flow_eclipse/model/{story_flow_dsl.aird, story_flow_pivot.ecore, story_flow_pivot.genmodel, instances/**.xmi}`.

- **[2026-05-05] Phase 2 complete — pivot metamodel + xmi instances + justification doc.**
  - **Pivot:** `02_metamodels/story_flow_pivot.ecore`. Root `TransitionSystem`; states + transitions + variables; `TransitionKind ∈ {Deterministic, DiceSuccess, DiceFailure}` encodes dice as **non-determinism** (decision **P1=a**, baseline; PCTL/probabilistic = stretch only). Pivot defines own enums (self-contained for verification).
  - **Pivot semantics chosen for simplicity (P2/P3/P5):**
    - State vector = current `State` + one slot per `StateVar` (`BoolVar` | `IntVar`). Item → BoolVar; Bool Variable → BoolVar; Int Variable + Ability → IntVar.
    - Drop Chapter (flattened) and Character (no behavioural state) in pivot. EGL reads only the pivot; speakers/characters are not rendered by the runner.
    - Multiple Conditions on a Choice (AND) → flat `Transition.guards : GuardAtom[*]` (implicit AND, no `Guard` wrapper class).
    - Scene-entry Effects → `State.onEntry : Update[*]` (avoids start-state edge case where no transition exists). Choice-take Effects → `Transition.updates`.
    - Initial state via `TransitionSystem.initial : State[1]` ref + `StateVar` carries its own `initialValue` (no separate `Binding` class).
  - **High-level patch (H9):** `DiceCheck.failureTarget : Scene[1]` added. Required by UC5 ("success → HiddenNoteFound, failure → NothingHere"). `Choice.target` carries success branch; `failureTarget` carries failure branch.
  - **Instances:** UC1 Crossroads (no state, deterministic) + UC5 Dice Search (Ability, DiceCheck, scene-entry Effect) at both abstraction levels. UC2/UC4 deferred to Phase 8 test suite.
  - **Artifacts (working location, Eclipse project; will move to `02_metamodels/` before submission):** `story_flow_eclipse/model/story_flow_dsl.ecore` (updated with `failureTarget`), `story_flow_eclipse/model/story_flow_pivot.ecore` (new), `story_flow_eclipse/model/instances/highlevel/{UC1_crossroads,UC5_dice_search}.xmi`, `story_flow_eclipse/model/instances/pivot/{UC1_crossroads,UC5_dice_search}.xmi`. Justification doc folded into Appendix A of `RESOURCES/guidelines.md` (single source of truth for project decisions).

- **[2026-05-05] Phase 2 high-level metamodel locked; open ambiguities (i)+(ii) resolved.**
  - **(i) Chapter is mandatory.** `Story *-- Chapter[1..*] *-- Scene[1..*]` (containment). Single-chapter stories use one default Chapter; ETL flattens. Removes §1.5 conditional "if Chapters are defined…". §1.4 feature model + §1.5 + Rationale updated.
  - **(ii) `DiceCheck.modifiedBy` is mandatory `1..1 → Ability`.** Aligns with §1.3 UML, R13, Concept Dictionary ("Always references an Ability"). FR9 wording ("Ability modifier") stands; the modifier itself is required when a DiceCheck is declared.
  - **Other locked decisions:** `EndingOutcome`, `CharacterType`, `VariableType` declared as `EEnum`; new `Operator` enum `{EQ, NEQ, LT, LE, GT, GE}`; new `ActionType` enum `{SET, ADD, SUBTRACT}` (Item operations expressed as `SET 1`/`SET 0`); `Scene.id` as `EString` with `iD=true`; `Condition.value` and `Effect.value` as `EString` (uniform across Item/Variable/Ability); `Variable.min`/`max` as `EIntegerObject` (nullable, optional); `Ability.min`/`max` mandatory `EInt`; `Scene.choices` ordered containment; `Chapter.scenes` ordered containment; `Chapter.order` mandatory.
  - **Artifacts:** `02_metamodels/storyflow.ecore` (created); `01_domain_analysis/domain_analysis.md` §§1.4, 1.5 updated.

- **[2026-05-11] Phase 4 EVL constraints implemented.**
  - **Context:** Phase 4 requires EVL constraints covering structural and semantic domain rules.
  - **Chosen option:** Implement `story_flow.evl` over the high-level DSL metamodel (`story_flow_dsl.ecore`).
  - **Rationale:** EVL must validate author-facing StoryFlowDSL models before ETL; the high-level metamodel contains the concepts that need validation.
  - **Notes:** Removed the redundant EndScene reachability check, keeping general scene reachability and reachable successful ending. Fixed the EVL `title` access issue with a helper operation.
  - **Artifacts touched:** `story_flow_eclipse/model/story_flow.evl`.

- **[2026-05-11] Phase 4 validation evidence completed.**
  - **Context:** The validation report must include results from running EVL on valid and deliberately invalid models.
  - **Chosen option:** Test two valid models and three invalid models.
  - **Results:** `UC1_crossroads.xmi` and `UC5_dice_search.xmi` passed. `invalid_two_starts.xmi`, `invalid_end_with_choice.xmi`, and `invalid_impossible_dice.xmi` failed as expected.
  - **Rationale:** Valid models show that correct stories are accepted; invalid models show that structural and semantic errors are detected before ETL.
  - **Artifacts touched:** `04_evl/validation.md`, `04_evl/evidence/`, `story_flow_eclipse/model/instances/highlevel/invalid/`.

- [2026-05-14] Phase 3 Sirius: visual notation design for StoryFlowDSL editor.
  Context: needed a graphical notation covering all metamodel concepts legible at a glance
  without inspector for rapid authoring review.
  Chosen option: Chapters as grey flat containers; Scenes as colour-coded sub-containers
  (yellow=Start, blue=regular, dark green=Success, red=Failure, orange=Neutral); story-level
  state elements (Character, Variable, Ability, Item) as labelled nodes outside chapters;
  four edge types distinguished by colour and line style (brown solid=normal choice,
  green dashed=dice success, red dashed=dice failure, purple dashed=guarded/condition);
  EffectNode as small yellow rectangle nested inside its owning Scene.
  Short inline prefixes ([SUCCESS], [FAIL], [if], [fx]) encode structure in labels without
  requiring the author to open Properties View for routine review.
  Artifacts: Story_Flow_S3/description/Story_Flow_S3.odesign, 03_sirius/sirius_editor.md.

- [2026-05-14] Phase 3 Sirius: key structural decisions — Scene as container, Condition as edge.
  Context: two Sirius constraints drove architectural choices.
  (1) subNodeMappings cannot contain further subNodeMappings, so EffectNode could not be nested
  inside a SceneNode. Solution: Scene promoted to subContainerMapping (FlatContainerStyleDescription);
  scene creation tools changed to ContainerCreationDescription accordingly.
  (2) Condition is owned by Choice, so a floating diamond node had no reliable
  semanticCandidatesExpression path (3-level navigation fails). Solution: Condition rendered as
  ConditionEdge with domainClass=story_flow_dsl::Condition; source/target derived via
  eContainer() chain. Same pattern applied to DiceCheck (DiceFailureEdge). Both approaches
  allow clicking the edge to view and edit the nested element's properties directly in the
  Properties View, matching the interaction model authors expect.
  Artifacts: Story_Flow_S3/description/Story_Flow_S3.odesign.

- [2026-05-13] Phase 5 ETL: high-level → pivot transformation complete.
  Context: Phase 5 requires an ETL transformation covering all domain
  concepts, generated pivot models for the Phase 2 examples, and
  traceability evidence (spec §4 Phase 5).
  Chosen option: single `story_flow_eclipse/model/StoryFlow2Pivot.etl`
  with one rule per source/target pair, abstract `AbstractScene`
  factored out, three Choice rules dispatched on the presence of a
  `DiceCheck` (`SimpleChoice` / `DiceSuccessChoice` / `DiceFailureChoice`),
  `StateProperty` subclasses each mapped to the appropriate pivot
  variable kind (`Item` / Bool `Variable` → `BoolVar`, Int `Variable`
  / `Ability` → `IntVar`). Enum literal mapping handled by three small
  `mapOutcome` / `mapOperator` / `mapAction` operations because the
  pivot redeclares its enums (decision P8).
  Outputs: `story_flow_eclipse/model/instances/pivot/generated/`
  `{UC1_crossroads, UC5_dice_search}.xmi`; both load cleanly against
  the pivot ecore and feed Phase 6 EGL without further editing.
  Traceability: identifiers preserved verbatim (`Scene.id` =
  `State.id`, `Choice.text` → `Transition.label` with `(success)` /
  `(failure)` suffix on dice branches, `StateProperty.name` =
  `StateVar.name`); see `05_etl/traceability.md` for the
  metamodel-level mapping table + per-instance trace tables comparing
  generated output to the hand-written oracle XMI.
  Artifacts: `story_flow_eclipse/model/StoryFlow2Pivot.etl`,
  `story_flow_eclipse/model/instances/pivot/generated/*.xmi`,
  `05_etl/traceability.md`.

- [2026-05-15] Phase 6 EGL: HTML/JS story runner generator complete.
  Context: Phase 6 requires EGL templates producing artifacts from the pivot
  model + an execution demonstration. Spec §… requires "at least one main
  artifact"; project goal lists an HTML/JS interactive story runner as a
  primary example.
  Chosen option: Two-template EGX pipeline (`generate.egx`) emitting
  `index.html` (HTML shell + inline CSS) and `story.js` (self-contained
  IIFE: pivot data literal + runtime + renderer) per `TransitionSystem`.
  Templates drive iteration with `[% for %]` / `[% if %]` blocks;
  `helpers.eol` carries only four primitives (`jsonEsc`, `varKind`,
  `initValStr`, `hasOutcome`). No structural rendering in EOL.
  Runtime: state machine boots from `TransitionSystem.initial`,
  deterministic transitions become buttons (disabled on guard failure),
  paired `DiceSuccess` + `DiceFailure` become a single `[dice]` button
  resolved by `Math.random() < 0.5`, terminal states show outcome badge
  - Restart. Scene-entry effects + transition updates applied in turn;
    variables surfaced in a debug strip.
    Pivot metamodel patch: `State.outcome` made `unsettable="true"` so EMF
    only serialises explicitly authored outcomes and `eIsSet` is reliable
    on reload (removes EMF's first-literal default trap). EGL gates
    outcome rendering on `hasOutcome(s)`.
    Scope cut: initially considered a Mermaid `stateDiagram-v2` graph
    generator and a printable gamebook generator. Dropped both — spec
    requires at least one main artifact; the interactive runner is the
    highest-value deliverable and avoids template-count overhead.
    Generated outputs verified by manual play of `output/The Crossroads/`
    (deterministic two-path branching) and `output/The Hidden Note/`
    (dice + perception variable + scene-entry effect).
    Pending: sync working copy under `story_flow_eclipse/transformations/egl/`
    into canonical `06_egl/`; optional execution-demo screenshots.

- [2026-05-14] Phase 3 Sirius: palette tooling covering full metamodel.
  Context: all domain concepts must be creatable from the palette without hand-editing XMI.
  Chosen option: 8 creation tools (Chapter, StartScene, Scene, EndScene, Character, Ability,
  Variable, Item); 4 edge tools (Choice, Condition, Dice Success Path, Dice Failure Path);
  1 node tool (Scene Entry Effect targeting the clicked SceneContainer via var:container).
  DiceCheck workflow: two-step (Success Path first, then Failure Path sets failureTarget on
  the existing DiceCheck). Condition workflow: single draw creates Choice+Condition; properties
  editable via Properties View click; choice text editable via double-click direct edit on label.
  Demonstrated on two instances created exclusively with the editor: UC1_demo.xmi (minimal)
  and TEST_haunted_mansion_demo.xmi (full coverage).
  Artifacts: Story_Flow_S3/description/Story_Flow_S3.odesign, 03_sirius/sirius_editor.md,
  story_flow_eclipse/model/instances/highlevel/{UC1_demo,TEST_haunted_mansion_demo}.xmi,
  03_sirius/{UC1_demo.png, Mansion_demo.png}.

---

## References (curated)

### How to add a reference

- Use a stable identifier (paper/title/spec name) and a link if available.
- Note what it is used for (1 line) and which phase it affects.

### References

- **MDE Group Project Specification — v1.0 (April 2026).** Primary source for required phases, deliverables, submission structure, test suite, AI usage reporting, and the StoryFlowDSL domain proposal (Domain 2).  
  File: [MDE_Group_Project_Specification - v1.0.pdf](MDE_Group_Project_Specification%20-%20v1.0.pdf)

- Eclipse Epsilon documentation: https://eclipse.org/epsilon
- Eclipse Sirius documentation: https://eclipse.sirius.io/doc/
- NuSMV: https://nusmv.fbk.eu/
- TINA: http://www.laas.fr/tina/

---

## AI usage notes (for reproducibility)

### Working style for AI assistance

- Always ground work in the current plan and constraints.
- If something is missing (requirements, examples, expected output), ask.
- Prefer minimal, verifiable increments and record each notable decision in the Decision Log.

### Prompt snippets (optional)

- TODO: Add project-specific prompt snippets under `09_ai_usage/` and link them here.

---

## Appendix A — Phase 2 Metamodelling Design Justification

This appendix records the design rationale behind the StoryFlowDSL **high-level** metamodel (`story_flow_dsl.ecore`) and **pivot** metamodel (`story_flow_pivot.ecore`), the boundary between them, and the key decisions taken in Phase 2.

The single source of truth for the domain remains `01_domain_analysis/domain_analysis.md` §1.3 (UML class diagram). All metamodelling decisions trace back to that diagram and to the rule traceability table earlier in this document.

> **Working location:** during Phase 2 the artefacts live under `story_flow_eclipse/model/` (Eclipse project) for editing convenience: `story_flow_dsl.ecore`, `story_flow_pivot.ecore`, `instances/highlevel/{UC1_crossroads,UC5_dice_search}.xmi`, `instances/pivot/{UC1_crossroads,UC5_dice_search}.xmi`. They will be moved to `02_metamodels/` before submission.

### A.1 Two-language design

| Aspect                  | High-level (`story_flow_dsl.ecore`)                                                                | Pivot (`story_flow_pivot.ecore`)                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Audience                | Narrative designers (non-programmers)                                                              | ETL / EGL / formal verification toolchain                                                                 |
| Vocabulary              | Story, Chapter, Scene, Choice, Character, Item, Variable, Ability, Condition, Effect, DiceCheck    | TransitionSystem, State, Transition, GuardAtom, Update, BoolVar, IntVar                                   |
| Editor                  | Sirius graphical editor (Phase 3)                                                                  | None — generated by ETL only (Phase 5)                                                                    |
| Probabilistic semantics | Declarative (`DiceCheck` carries dice/difficulty/operator/modifier)                                | Encoded as **non-deterministic branching** (`TransitionKind ∈ {Deterministic, DiceSuccess, DiceFailure}`) |
| Authoring conveniences  | Chapter grouping, Character roles, narrative metadata (title/author/description, Scene.title/text) | Dropped — not needed for verification                                                                     |
| Verification target     | Cannot be model-checked directly                                                                   | Direct mapping to NuSMV finite-state model                                                                |

**Why split?** A single metamodel forces a compromise between authoring ergonomics (rich vocabulary, narrative metadata) and verification efficiency (small finite state space, transition-based semantics). The pivot is a deliberate semantic narrowing: it keeps only what affects reachability and state evolution, so the NuSMV encoder has nothing redundant to translate.

### A.2 Boundary: what each language owns

**High-level owns:**

- **Authoring metadata** — `Story.title/author/description`, `Scene.title/text`, `Character.description`, `Item.description`. None influence transition semantics.
- **Authoring structure** — `Chapter` grouping, `Scene.speaker` (dialogue attribution).
- **Domain typing** — `VariableType ∈ {Int, Bool}`, `CharacterType ∈ {Protagonist, NPC, Antagonist}`, three distinct `StateProperty` subclasses (`Item`, `Variable`, `Ability`).
- **Probabilistic intent** — `DiceCheck { sides, diceCount, difficulty, operator, modifiedBy, failureTarget }` declares the dice mechanic verbatim, so the EGL/HTML runner can render the actual roll.

**Pivot owns:**

- **Operational state** — `State` (= scene), `Transition` (guarded edge with updates), `StateVar` (variable slot).
- **Computational semantics** — `GuardAtom` (AND-conjoined), `Update` (state mutation), `Transition.kind` (probabilistic branching as non-determinism).
- **Verification anchors** — `State.terminal`, `State.outcome` (preserved for property P5 "successful ending reachable").

**Lost (intentionally) in pivot:**

- Chapter — flattened (no runtime effect).
- Character — flattened (no behavioural state; dropped by ETL and not rendered by the HTML runner).
- Item / Variable / Ability distinction — collapsed to `BoolVar` / `IntVar` (Item → BoolVar, Bool Variable → BoolVar, Int Variable + Ability → IntVar). Original kind preserved in trace links (Phase 5).
- Story metadata routing: `Story.title` is preserved in pivot as `TransitionSystem.name` (rendered as runner page title); `Scene.title` is preserved as `State.label` (rendered as scene heading). `Story.author`, `Story.description`, and `Scene.text` are dropped at ETL and not rendered by the runner.

### A.3 Key design decisions

#### A.3.1 High-level metamodel

| ID  | Decision                                                                                      | Rationale                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1  | `Story` is root container with `chapters`, `characters`, `stateProperties`.                   | EMF requires single containment root. Characters and StateProperties are story-scoped (referenced from many Scenes/Choices/Conditions); the only viable owner is `Story`.                                           |
| H2  | `Chapter` is **mandatory** (`Story → Chapter[1..*] → Scene[1..*]`).                           | Resolves §1.4-vs-§1.5 ambiguity. Single-chapter stories use one default Chapter; ETL flattens, so no runtime cost.                                                                                                  |
| H3  | `StartScene` and `EndScene` are subclasses of `Scene`.                                        | Mirrors §1.3 UML. EVL can target subclass directly (R1, R4). `EndScene.outcome` is class-local.                                                                                                                     |
| H4  | `Scene.id` declared with `iD=true`.                                                           | Modeled identifier, enables stable cross-references in XMI and Sirius. EVL R2 enforces global uniqueness (Ecore iD only enforces uniqueness across loaded model — kept as defence-in-depth).                        |
| H5  | `Choice.target` is a non-containment reference (`1..1 → Scene`).                              | Choices form a graph, not a tree. Containment would force tree topology.                                                                                                                                            |
| H6  | Three `StateProperty` subclasses (`Item`, `Variable`, `Ability`).                             | Decision 2026-04-24: semantic split clarifies authoring (world state vs character skill) and tightens `DiceCheck.modifiedBy` typing.                                                                                |
| H7  | `Variable.min/max` use `EIntegerObject` (nullable); `Ability.min/max` use `EInt` (mandatory). | Variable bounds optional per §1.3 ("optional `min`/`max`"); Ability bounds mandatory per R14 (NuSMV needs finite range). Nullable boxed type is the standard EMF pattern for optional primitives.                   |
| H8  | `DiceCheck.modifiedBy` is `1..1 → Ability` (mandatory).                                       | Resolves §1.3-vs-§1.6 ambiguity. Concept Dictionary: "Always references an Ability". R13 + decision 2026-04-24.                                                                                                     |
| H9  | `DiceCheck.failureTarget` added as `1..1 → Scene` (new in 2026-05-05).                        | UC5 explicitly distinguishes success vs failure scenes ("HiddenNoteFound" vs "NothingHere"). `Choice.target` carries the success branch; `failureTarget` makes the failure branch explicit and metamodel-checkable. |
| H10 | Common `Operator` enum reused by `Condition` and `DiceCheck`.                                 | Both are comparison operations against an integer; using one enum avoids drift.                                                                                                                                     |
| H11 | `ActionType` enum kept minimal: `{SET, ADD, SUBTRACT}`.                                       | Item operations expressed as `SET 1` / `SET 0` (Item is a Bool flag); Variable/Ability use `ADD`/`SUBTRACT`. EVL R12 enforces Bool typing; ETL maps to pivot Updates.                                               |
| H12 | `Condition.value` and `Effect.value` typed as `EString`.                                      | Single uniform value carrier across Item (Bool), Variable (Int/Bool), Ability (Int). EVL enforces type-compatibility at the value site.                                                                             |
| H13 | Containment ordering: `Chapter.scenes`, `Scene.choices` ordered.                              | Authoring order = generation order (deterministic HTML button order, deterministic NuSMV transition order).                                                                                                         |

#### A.3.2 Pivot metamodel

| ID  | Decision                                                                                                                         | Rationale                                                                                                                                                                                                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | DiceCheck encoded as **non-deterministic branching** (`TransitionKind ∈ {Deterministic, DiceSuccess, DiceFailure}`).             | Per guidelines: "baseline = non-determinism, stretch = PCTL". A non-deterministic NuSMV `case` covers reachability properties (P5: at-least-one-Success-ending-reachable) without needing a probabilistic model checker. Probabilistic encoding deferred as stretch. |
| P2  | State vector = current `State` + one slot per `StateVar` (`BoolVar` or `IntVar`).                                                | Simplest correct shape. Item collapses to `BoolVar`; Bool Variable → `BoolVar`; Int Variable + Ability → `IntVar`. NuSMV `VAR` declarations map 1-to-1.                                                                                                              |
| P3  | Drop Chapter and Character in pivot.                                                                                             | Chapter has no runtime effect (flattened). Character has no behavioural state (zero state-space cost = zero verification value). Speakers re-injected by EGL using the high-level model directly (traceability).                                                     |
| P4  | `State.outcome` and `State.terminal` preserved.                                                                                  | Required for verification property P5: `EF (terminal ∧ outcome=Success)`. Without `outcome` on the pivot state, NuSMV cannot express the property.                                                                                                                   |
| P5  | Initial state encoded as `TransitionSystem.initial : State[1]` + `StateVar` carries its own `initialValue`.                      | Simplest correct encoding. No separate `Binding` class — variables and the entry state are independent containers.                                                                                                                                                   |
| P6  | Scene-entry effects map to `State.onEntry : Update[*]`.                                                                          | Avoids the start-state edge case (no incoming transition). Choice-take effects map to `Transition.updates`. Clean 1-to-1 from high-level.                                                                                                                            |
| P7  | Multiple `Condition`s on a Choice (AND-conjoined) map to `Transition.guards : GuardAtom[*]` (implicit AND).                      | Mirrors §1.3 "implicit AND" semantics; flattening avoids a redundant `Guard` wrapper class.                                                                                                                                                                          |
| P8  | Pivot defines its own enums (`EndingOutcome`, `Operator`, `ActionType`, `TransitionKind`) rather than importing from high-level. | Pivot is meant to be a self-contained verification artifact — it should not depend on the authoring-language package URI. Literal names match high-level for clean ETL traceability.                                                                                 |

### A.4 High-level → pivot mapping (preview for Phase 5 ETL)

| High-level concept           | Pivot concept                                                                                                               | Notes                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `Story`                      | `TransitionSystem`                                                                                                          | metadata copied into target name; description dropped         |
| `Chapter`                    | — (flattened)                                                                                                               | scenes hoisted to TransitionSystem.states                     |
| `Scene` (regular / Start)    | `State { terminal = false }`                                                                                                | `StartScene` → set as `TransitionSystem.initial`              |
| `EndScene`                   | `State { terminal = true, outcome = … }`                                                                                    | `outcome` copied verbatim                                     |
| `Scene.onEntry : Effect`     | `State.onEntry : Update`                                                                                                    | per-update mapping                                            |
| `Choice` (no DiceCheck)      | one `Transition { kind = Deterministic }`                                                                                   | guards = conditions, updates = onTake                         |
| `Choice` (with DiceCheck)    | two transitions: `kind = DiceSuccess` (target = `Choice.target`), `kind = DiceFailure` (target = `DiceCheck.failureTarget`) | non-deterministic split; DiceCheck params kept in trace links |
| `Character`, `Scene.speaker` | — (dropped)                                                                                                                 | not rendered by the runner                                    |
| `Item`                       | `BoolVar { initialValue = false }`                                                                                          | "held" semantics                                              |
| `Variable { type = Bool }`   | `BoolVar`                                                                                                                   |                                                               |
| `Variable { type = Int }`    | `IntVar`                                                                                                                    | bounds copied if present, else widened by ETL                 |
| `Ability`                    | `IntVar`                                                                                                                    | bounds always present (R14)                                   |
| `Condition`                  | `GuardAtom` on the owning `Transition`                                                                                      | implicit AND                                                  |
| `Effect` (on Choice)         | `Update` on the owning `Transition`                                                                                         |                                                               |
| `Effect` (on Scene)          | `Update` on `State.onEntry`                                                                                                 |                                                               |

### A.5 Example instances

Two scenarios per metamodel cover the variability axes (no-state vs full-state, deterministic vs probabilistic):

| Instance                                                           | Use case                | Exercises                                                                                                                                                                 |
| ------------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `story_flow_eclipse/model/instances/highlevel/UC1_crossroads.xmi`  | UC1 — minimal branching | Story / Chapter / StartScene / EndScene{Success,Failure} / deterministic Choices. **No** StateProperty, **no** DiceCheck.                                                 |
| `story_flow_eclipse/model/instances/highlevel/UC5_dice_search.xmi` | UC5 — skill-biased dice | Ability (`perception`), DiceCheck with `modifiedBy` + `failureTarget`, scene-entry Effect (`ADD perception 1` on success scene), Protagonist character, dialogue speaker. |
| `story_flow_eclipse/model/instances/pivot/UC1_crossroads.xmi`      | UC1 pivot               | TransitionSystem with 3 states + 2 deterministic transitions.                                                                                                             |
| `story_flow_eclipse/model/instances/pivot/UC5_dice_search.xmi`     | UC5 pivot               | TransitionSystem with 4 states, IntVar (`perception`), 2 dice transitions (Success/Failure split) + 1 deterministic, `State.onEntry` update on the success state.         |

UC2 (inventory-gated) and UC4 (variable-driven trust) are deferred to the Phase 8 test suite, where they will exercise EVL constraints and verification properties beyond the metamodelling scope.

### A.6 What is intentionally **not** in either metamodel

- **OR-semantics for Conditions.** AND-only by design; OR achieved by duplicating the Choice with alternative guards (decision 2026-04-23). Avoids adding a `ConditionGroup` class.
- **Per-character state.** Abilities are tied to the Protagonist conceptually but live at the Story level structurally — single-protagonist assumption keeps the encoding flat.
- **Media / localisation.** Out of scope (decision 2026-04-23).
- **Probabilistic transition weights in pivot.** Deferred to stretch goal; baseline non-determinism is sufficient for the required reachability properties.
