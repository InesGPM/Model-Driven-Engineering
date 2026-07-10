================================================================================
StoryFlowDSL - A Model-Driven Engineering Pipeline for Interactive Branching
Narratives
================================================================================

Authors : Ines Marques (igp.marques@campus.fct.unl.pt)
          Pedro Bingre Miguel (pb.miguel@campus.fct.unl.pt)
Course  : Model-Driven Engineering / Software Language Engineering
Domain  : StoryFlowDSL (specification Domain 2)

This project implements a complete MDE pipeline: a high-level DSL for authoring
interactive branching narratives, a Sirius graphical editor, EVL validation,
an ETL transformation to a verification pivot language, an EGL generator that
emits a runnable HTML/JavaScript story runner, and NuSMV formal verification.

--------------------------------------------------------------------------------
1. REQUIRED TOOLING
--------------------------------------------------------------------------------

  - Eclipse IDE for Java and DSL Developers (2023-09 or newer)
  - EMF (Eclipse Modeling Framework) - core + codegen
  - Epsilon (EOL / EVL / ETL / EGL / EGX) - install "Epsilon Core" and
    "Epsilon Core Development Tools" from the Epsilon update site
  - Sirius (Sirius Specifier and Runtime) - for the graphical editor
  - NuSMV 2.7.1 - command-line model checker (https://nusmv.fbk.eu)

--------------------------------------------------------------------------------
2. REPOSITORY LAYOUT
--------------------------------------------------------------------------------

  01_domain_analysis/    Domain analysis document (domain_analysis.pdf/.md)
  02_metamodels/         High-level + pivot Ecore metamodels and example XMI
  03_sirius/             Sirius plug-in project (Story_Flow_S3) + screenshots
  04_evl/                story_flow.evl + validation report
  05_etl/                StoryFlow2Pivot.etl + traceability report
  06_egl/                EGL/EGX templates + generated HTML/JS runners
  07_verification/       Pivot2SMV templates, generated .smv, NuSMV runs, CEX
  08_tests/              Test suite (T1 positive, T2-T4 negative) + evidence
  09_ai_usage/           AI usage report
  10_report/             Final report sources (LaTeX) and PDF
  report.pdf             Final project report (root)
  slides.pdf             Presentation slides (root)

  story_flow_eclipse/    Importable Eclipse modeling project. Holds the working
                         copies of all metamodels, instances, and Epsilon
                         transformations wired with run configurations. The
                         canonical, per-phase copies above are kept in sync.

--------------------------------------------------------------------------------
3. IMPORT (one time)
--------------------------------------------------------------------------------

  1. File -> Import -> General -> Existing Projects into Workspace.
  2. Select the repository root and import BOTH projects:
       - story_flow_eclipse   (modeling project: metamodels + transformations)
       - 03_sirius/Story_Flow_S3   (Sirius viewpoint plug-in)
  3. The XMI instances carry xsi:schemaLocation pointing to their .ecore via
     relative paths, so they resolve without registering EPackages manually.

No additional manual steps are required to run the pipeline below.

--------------------------------------------------------------------------------
4. RUNNING THE PIPELINE
--------------------------------------------------------------------------------

4.1 SIRIUS GRAPHICAL EDITOR (Phase 3)
  1. Right-click Story_Flow_S3 -> Run As -> Eclipse Application.
  2. In the runtime instance, import the story_flow_eclipse project.
  3. Open model/story_flow_dsl.aird.
  4. Model Explorer -> right-click a Story -> New Representation ->
     StoryFlow Diagram. The palette (StoryFlow Tools) appears on the right.

4.2 EVL VALIDATION (Phase 4)
  - Open a high-level instance, e.g.
    story_flow_eclipse/model/instances/highlevel/UC1_crossroads.xmi.
  - Run model/story_flow.evl against it (Run As -> EVL Validation, source
    metamodel story_flow_dsl.ecore). Violations appear in the Validation view.
  - See 04_evl/validation.md for the constraint catalogue (C1-C24) and the
    valid / deliberately invalid models exercised.

4.3 ETL TRANSFORMATION (high-level -> pivot, Phase 5)
  - Right-click story_flow_eclipse/model/StoryFlow2Pivot.etl ->
    Run As -> ETL Transformation (run config provided).
      Source metamodel : model/story_flow_dsl.ecore
      Target metamodel : model/story_flow_pivot.ecore
      Source model     : model/instances/highlevel/<name>.xmi
  - Generated pivot models are written to
    model/instances/pivot/generated/<name>.xmi.
  - See 05_etl/traceability.md for the mapping tables and oracle diff.

4.4 EGL CODE GENERATION (HTML/JS runner, Phase 6)
  - Right-click story_flow_eclipse/transformations/egl/generate.egx ->
    Run As -> EGX Transformation (run config provided).
      Metamodel  : model/story_flow_pivot.ecore
      Model      : model/instances/pivot/generated/<name>.xmi
  - Output: transformations/egl/output/<TransitionSystem.name>/
    (index.html + story.js). Canonical copies in 06_egl/output/.
  - Open index.html in a browser to play the story.

4.5 FORMAL VERIFICATION (NuSMV, Phase 7)
  - Generate .smv from a pivot model:
      Right-click transformations/verification/generate.egx ->
      Run As -> EGX Transformation. Output in
      transformations/verification/output/<name>.smv (canonical in
      07_verification/output/).
  - Check it from a terminal:
      NuSMV 07_verification/output/UC1_crossroads.smv
  - Properties P1-P5 (CTL) are documented in 07_verification/properties.md.
    Saved runs are in 07_verification/runs/ and counterexamples in
    07_verification/counterexamples/.

--------------------------------------------------------------------------------
5. TEST SUITE (Phase 8)
--------------------------------------------------------------------------------

  08_tests/ contains four categories, each with model, description.txt, and
  evidence:
    T1 positive (>=3), T2 metamodel failure (>=2), T3 EVL failure (>=3),
    T4 semantic/verification failure (>=2).
  Each test folder's description.txt names the exact model path and the
  expected outcome. See 08_tests/README.md for the full index. The procedure
  to reproduce any test is the per-phase runbook in Section 4 of this file.

--------------------------------------------------------------------------------
6. END-TO-END SMOKE TEST (UC1 Crossroads)
--------------------------------------------------------------------------------

  1. EVL: validate instances/highlevel/UC1_crossroads.xmi -> no violations.
  2. ETL: run StoryFlow2Pivot.etl -> instances/pivot/generated/
     UC1_crossroads.xmi.
  3. EGL: run egl/generate.egx -> output/The Crossroads/index.html; open and
     play.
  4. Verification: run verification/generate.egx -> UC1_crossroads.smv;
     "NuSMV UC1_crossroads.smv" reports all properties TRUE (5/5).
