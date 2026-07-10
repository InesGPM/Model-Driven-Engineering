# Phase 6 — EGL Generation

Generates a runnable HTML + JavaScript interactive story runner from
pivot models (`story_flow_pivot.ecore` instances produced by Phase 5
ETL).

## Output

For each `TransitionSystem` in the input model, two files under
`output/<TransitionSystem.name>/`:

| File         | Content                                                       |
| ------------ | ------------------------------------------------------------- |
| `index.html` | Static page: `#app` container + inline CSS, loads `story.js`  |
| `story.js`   | Self-contained IIFE: pivot data literal + runtime + renderer  |

Open `index.html` in a browser to play the story.

## Files

```
06_egl/
├── generate.egx          # EGX orchestrator (2 rules)
├── templates/
│   ├── helpers.eol       # 5 primitives: htmlEsc, jsonEsc, varKind, initValStr, hasOutcome
│   ├── index.egl         # HTML shell
│   └── story.js.egl      # data literal + runtime
└── output/
    ├── UC1_crossroads/     # UC1 generated runner
    ├── UC5_dice_search/    # UC5 generated runner
    ├── haunted_mansion/    # T4_01 fixture runner
    └── T1_03_market_day/   # T1_03 fixture runner
```

A working copy lives at `story_flow_eclipse/transformations/egl/` so
the EGX run config resolves model paths inside the Eclipse modeling
project. EGX names each output folder from `TransitionSystem.name`
("The Crossroads", "The Hidden Note", "The Haunted Mansion",
"Market Day"); the spec-folder copies are renamed to story-id form
for consistency with the rest of the submission (`UC1_crossroads`,
`UC5_dice_search`, `haunted_mansion`, `T1_03_market_day`).

## How it works

- `generate.egx` fires two rules per `TransitionSystem`: one builds
  `index.html` from `index.egl`, the other builds `story.js` from
  `story.js.egl`.
- `index.egl` is near-static HTML.
- `story.js.egl` emits a `const STORY = { ... }` data literal using
  `[% for %]` / `[% if %]` blocks over `ts.states`, `ts.transitions`,
  `ts.variables`. The JS runtime that consumes it (state machine,
  button rendering, dice 50/50, restart) is static text in the same
  template.
- `helpers.eol` only carries primitives: JSON escape, variable kind
  string, initial-value string, and an `eIsSet`-based outcome check.

## Runtime behaviour

- Boots from `TransitionSystem.initial`.
- Renders `State.label` as scene heading; lists outgoing transitions
  in container order.
- `Deterministic` transition → one button. Disabled if any guard
  fails.
- Paired `DiceSuccess` + `DiceFailure` from the same source state →
  one `[dice]` button. On click, `Math.random() < 0.5` routes to the
  success or failure target.
- Terminal states show the `outcome` badge (Success / Failure /
  Neutral) and a Restart link.
- `State.onEntry` updates apply on entering a state;
  `Transition.updates` apply when the transition is taken.
- A small variable strip at the bottom shows current state-variable
  values (debug aid).

## Run in Eclipse

1. Open the workspace with Epsilon (Core + Development Tools, EGL/EGX).
2. Right-click
   `story_flow_eclipse/transformations/egl/generate.egx` →
   **Run As → EGX Transformation** (create config if needed).
3. **Models** tab → **Add… → EMF Model**:
   - Metamodel file: `story_flow_eclipse/model/story_flow_pivot.ecore`
   - Model file: any pivot XMI, e.g.
     `story_flow_eclipse/model/instances/pivot/generated/UC1_crossroads.xmi`
   - Read on load: ✅, Store on disposal: ❌, Expand: ✅
4. Run. Output appears at
   `story_flow_eclipse/transformations/egl/output/<TransitionSystem.name>/`.
5. Repeat for the second pivot XMI.

Double-click the generated `index.html` to play. No server needed
(if `file://` JS is blocked, run `python3 -m http.server` in the
output folder).

## Notes

- Pivot encodes dice as non-deterministic `DiceSuccess` / `DiceFailure`
  branching (decision P1). Dice parameters (sides, difficulty,
  modifier) are dropped by the ETL, so the runner resolves dice as a
  uniform 50/50 coin flip rather than `roll + ability − difficulty`.
- `State.outcome` is declared `unsettable="true"` in the pivot ecore
  so EMF only serializes the attribute when it was explicitly set.
  The `hasOutcome(s)` helper checks `s.eIsSet(...)`, so terminal
  states without an authored outcome do not silently surface as
  Success (the first `EEnum` literal).
- Single artifact kind by choice — the runner is the highest-value
  deliverable; Mermaid graph and printable gamebook generators were
  considered and dropped to keep scope minimal. Spec §… requires "at
  least one main artifact".
