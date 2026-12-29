# Beyond Limits — QA Testing Project

A practical software quality report for the live browser portfolio.

## Scope

Game rules, rendering compatibility, character asset loading, UI navigation, and basic regression checks. Test results below come from the existing automated game-logic, model-loading, and road-benchmark scripts, rerun on 29 December 2026, and a desktop browser verification of the published landing page.

| ID | Test scenario | Expected behavior | Result |
| --- | --- | --- | --- |
| QA-01 | Open homepage | Professional portfolio loads before game | Pass (browser) |
| QA-02 | Select Explore game | Loader completes; Neo City starts | Pass (browser) |
| QA-03 | Return to portfolio | Homepage opens from the game | Pass (browser) |
| QA-04 | Switch graphics setting | Controls respond; movement remains independent of graphics quality | Pass (simulation) |
| QA-05 | Cast magic | Sphere forms, projectile fires, recovery follows | Pass (simulation) |
| QA-06 | Solar charge | Energy recovery and beam timing function | Pass (simulation) |
| QA-07 | Move | Character animation phase advances | Pass (simulation) |
| QA-08 | Clear and enter all gates | All eight portfolio gates unlock after guards are defeated | Pass (simulation) |
| QA-09 | Traverse portals | City, solar and astral realms are reachable | Pass (simulation) |
| QA-10 | Restart game | Mission state, movement and gates reset | Pass (simulation) |
| QA-11 | Load GLB character | 11 joint groups, 101,616 vertices and 33 draw batches load | Pass (mock WebGL) |
| QA-12 | Render road atlas | Software atlas covers the road while the camera moves | Pass (isolated CPU test) |

## Regression execution

From the repository root, run:

```sh
node game-logic.cjs
node model-loading.cjs
node road-benchmark.cjs
```

A test failure should be reported with a reproducible set of steps, actual vs expected behavior, severity, device/browser, and supporting evidence.

## Defect report template

- Title and affected feature
- Environment and build
- Steps to reproduce
- Expected vs actual result
- Severity and priority
- Screenshot or console evidence
- Fix verification and regression outcome

## Limitations

Simulation and mock WebGL tests do not substitute for testing on every real phone or GPU. The browser verification was desktop-only. Performance depends on hardware and graphics settings; no universal frame-rate or device compatibility guarantee is made. No unobserved defect or security claim is asserted.
