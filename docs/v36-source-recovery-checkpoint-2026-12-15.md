# V36 source recovery checkpoint — 2026-12-15

## Scope and source
- Write branch: `task/game-engine` only.
- V36 baseline: deployment `dpl_2XrRgxn2dbfNaQ8cPuVfh8DHmdY8`, state READY.
- V36 deployment file inventory: 142/142 entries; complete tree.
- Acceptance brief read from `feature/forest-blockout` (read-only), blob `d3adb9ff8f5610ac746316e863b69cada013f4bc`.
- Current task branch HEAD at checkpoint: `76472d8196b0da6e75960be8937b447dfec2025d`.

## Exact files recovered
Five previously missing source files were fetched from the V36 deployment, base64-decoded, and independently SHA-1 checked against their deployment file UIDs before being written to this branch:

| File | Bytes | SHA-1 / Vercel UID | Result |
|---|---:|---|---|
| `src/3d-lab/entrance-state.mjs` | 560 | `b26f333de5cf35de68dea636193b5c466c5590c6` | match |
| `src/3d-lab/live-frame-loop.mjs` | 646 | `c122b81d9de4fcad372258dd5663f7c2292b1f4d` | match |
| `src/3d-lab/bundle-assets.mjs` | 249 | `fd05d9923d4075b36bb2b0cc1543529618fabfcd` | match |
| `src/3d-lab/performance-review.mjs` | 881 | `38023704907403451153e2a1e5958b0a14d5165f` | match |
| `src/3d-lab/animal-reaction.js` | 1,177 | `242bbc72716d14ef4579bb793fae003d62a30879` | match |

No source transformations were applied. Optional asset flags remain false until the relevant licensed assets are actually installed and validated.

## Verification
- Added `tests/v36-recovered-engine-modules.test.js`.
- Local Node test run: **6/6 passed** (entrance readiness/reduced motion, frame-loop fault recovery, frame timing statistics, transient animal reaction state, and conservative optional-asset flags).
- This is unit coverage of the five recovered modules only. It is not a V36 application build, browser/WebGL smoke test, visual comparison, or performance certification.

## Remaining recovery blockers
The first-pass list in `docs/v36-source-recovery.md` still has seven files not recovered intact:
- `src/3d-lab/garden.js` — response truncated.
- `src/3d-lab/realistic-water.js` — response truncated/not intact.
- `src/3d-lab/review-guard.mjs` — response truncated.
- `src/3d-lab/animation-review.mjs` — response truncated.
- `src/3d-lab/surface-detail.mjs` — response truncated.
- `src/3d-lab/scan-shore.js` — response truncated.
- `src/3d-lab/render-frame-probe.js` — response truncated.

The complete transitive graph is still not recovered. The V36 deployment inventory contains additional assets, package/build files and modules absent from this task branch; a full dependency/import and asset/license audit remains required. Do not treat the five-file recovery as a runnable V36 checkout.

## PR / deployment safety
- Existing PR #19 (roadmap) and PR #20 (garden-only preview) remain open against `integration/15-preview-entrypoint`; neither was edited or merged.
- PR #20 has a Vercel bot preview comment, so its branch is demonstrably associated with preview generation. This task did not push to that branch or invoke any deployment action.
- No PR was opened for this task branch. No merge, rebase, force-push, main/integration/other-task write, Portfolio edit, or deployment was performed.

## Next gate
Recover the seven remaining source files intact (especially the large scene and water modules), then obtain and verify the remaining V36 dependency/asset graph before attempting a clean build and browser/WebGL smoke test. Until then, no claim of a restored runnable V36 scene or rendered visual QA is made.


## Follow-up retrieval attempt — 2026-12-15 13:50 ICT
Re-read the current task branch and the latest acceptance brief before continuing. Current write-branch HEAD before this note: `aabec721b13f44f55fb2c616d9a1b268612dd30f`. The latest `feature/forest-blockout` acceptance brief still names V36 deployment `dpl_2XrRgxn2dbfNaQ8cPuVfh8DHmdY8` as the source baseline. No source was copied from another branch.

The seven remaining files above were retried individually through the Vercel deployment-file content endpoint. All seven responses were explicitly marked `truncated: true` and their base64 data ended with a truncation marker; omitted base64 characters ranged from 220 to 2,200. They cannot be decoded or SHA-1 verified as complete files. The large `garden.js` and `realistic-water.js` responses are likewise unusable. No partial response was written into the repository.

A fresh path comparison against the 142-entry V36 deployment inventory found only five files already staged at their exact `src/...` deployment paths on this task branch (the five checksum-verified recoveries above). The remaining deployment tree has not been reconstructed in place; root-level candidate modules and the V21 archive are not substitutes for exact V36 source. This confirms the task branch is still not a complete V36 checkout. The seven files remain the immediate blocking set; the remaining transitive assets, entrypoint and build inputs also need recovery and checksum audit.

PR safety recheck: PR #19 (`docs/garden-pond-roadmap`) and PR #20 (`feature/garden-only-preview`) remain open against `integration/15-preview-entrypoint`; neither targets `task/game-engine` and neither was modified. The current task branch tree has no `.github/workflows` directory. No PR, merge, rebase, force-push or deployment was created or triggered.

**Result:** no new V36 source recovery, build, browser/WebGL render, or performance result in this pass. The hard blocker is complete-file retrieval from Vercel: the available content response is truncated before the source can be verified. Continue only when an intact source export or range-capable retrieval channel is available; do not fabricate replacements.
