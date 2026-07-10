# Phase 8 — Test suite

## Layout (self-contained per spec §6.1)

Each test folder holds: `.xmi` model (renamed to test ID) +
`description.txt` + `evidence/` (screenshot) + (for T1 + T4)
`nusmv.run.txt` (tool output). Canonical copies of every artefact also
live under `02_metamodels/`, `06_egl/`, `07_verification/`; the per-test
files here are copies for spec-compliant self-containment.

```
08_tests/
├── README.md
├── T1_positive/                                                # ≥3 required
│   ├── T1_01_UC1_crossroads/        UC1_crossroads.xmi  description.txt  nusmv.run.txt  evidence/
│   ├── T1_02_UC5_dice_search/       UC5_dice_search.xmi description.txt  nusmv.run.txt  evidence/
│   └── T1_03_market_day/            T1_03_market_day.xmi description.txt nusmv.run.txt  evidence/
├── T2_metamodel/                                               # ≥2 required
│   ├── T2_01_scene_missing_id/         T2_01_scene_missing_id.xmi      description.txt  evidence/
│   └── T2_02_story_missing_chapters/   T2_02_story_missing_chapters.xmi description.txt evidence/
├── T3_evl/                                                     # ≥3 required
│   ├── T3_01_two_starts/               T3_01_two_starts.xmi        description.txt  evidence/
│   ├── T3_02_end_with_choice/          T3_02_end_with_choice.xmi   description.txt  evidence/
│   └── T3_03_impossible_dice/          T3_03_impossible_dice.xmi   description.txt  evidence/
└── T4_verification/                                            # ≥2 required (PRIORITY)
    ├── T4_01_haunted_mansion/          haunted_mansion.xmi            description.txt  nusmv.run.txt  evidence/
    └── T4_02_unreachable_success/      T4_02_unreachable_success.xmi  T4_02_unreachable_success.smv  description.txt  nusmv.run.txt  evidence/
```

## Naming convention (applied to all migrated copies)

- **UC/T prefix uppercase, story name lowercase:** `UC1_crossroads`,
  `T1_03_market_day`, `T4_02_unreachable_success`.
- **`haunted_mansion`** (TEST_/_demo dropped on migration).
- **T3 cases prefixed:** `T3_01_two_starts`, `T3_02_end_with_choice`,
  `T3_03_impossible_dice` (sources under `story_flow_eclipse/` retain
  the `invalid_*` names for backward compatibility with the modelling
  project; spec-folder copies use the unified names).
- **SMV + run.txt** share the basename (e.g., `UC1_crossroads.smv` +
  `UC1_crossroads.run.txt`).
- **Screenshots** named by stage:
    01_EMF.png, 02_EVL.png, 03_ETL.png (optional), 04_NUSMV.png,
    04_NUSMV_LOGS.png, 05_EGL.png.
  T2 uses `01_EMF_error.png`; T3 uses `02_EVL_violation.png`.

## Canonical artefact roots

- High-level instances : `02_metamodels/instances/highlevel/`
- Pivot instances      : `02_metamodels/instances/pivot/`
- EVL constraints       : `04_evl/story_flow.evl`
- ETL transformation   : `05_etl/StoryFlow2Pivot.etl`
- EGL templates        : `06_egl/templates/` + `06_egl/generate.egx`
- EGL HTML runners     : `06_egl/output/<story_id>/`
- NuSMV generator      : `07_verification/templates/Pivot2SMV.egl` +
                         `07_verification/generate.egx`
- NuSMV inputs         : `07_verification/output/<story_id>.smv`
- NuSMV stdout         : `07_verification/runs/<story_id>.run.txt`
- Hand-authored T4     : `07_verification/counterexamples/T4_02_unreachable_success.*`

## Coverage summary

| Category | Cases | Spec min | Status |
| -------- | ----- | -------- | ------ |
| T1 Positive               | 3 | ≥3 | ✓ |
| T2 Metamodel failure      | 2 | ≥2 | ✓ |
| T3 EVL failure            | 3 | ≥3 | ✓ |
| T4 Verification failure   | 2 | ≥2 | ✓ (1 organic + 1 minimal) |

## Per-rule traceability

| Rule | Test | Category |
| ---- | ---- | -------- |
| R1   | T3_01_two_starts                  | T3 |
| R4   | T3_02_end_with_choice             | T3 |
| R13  | T3_03_impossible_dice             | T3 |
| P2   | T4_01_haunted_mansion             | T4 (`EF mystery_solved` FALSE) |
| P2   | T4_02_unreachable_success         | T4 (`EF secret_treasure` FALSE) |
| P3   | T4_01_haunted_mansion             | T4 (softlock) |
| P5   | T4_02_unreachable_success         | T4 (Success terminal unreachable) |

Positive cases (T1) exercise the happy path across all of P1–P5 (UC1,
UC5, Market Day). See `07_verification/properties.md` for the property
catalogue.

## Runbook

For the per-phase procedure to import the projects and run each pipeline
stage (EVL, ETL, EGL, NuSMV), see the root `README.txt`, Section 4. Each
test is reproduced by applying that procedure to the model named in the
test's `description.txt`.

## Open items

- T4_02 evidence/ is empty (only NuSMV `run.txt` covers it; screenshot still optional).
