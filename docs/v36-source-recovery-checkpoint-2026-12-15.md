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
