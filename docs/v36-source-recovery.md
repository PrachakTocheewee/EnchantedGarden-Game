# V36 source recovery audit — 2026-12-14

## Scope and safety
- Repository: `PrachakTocheewee/EnchantedGarden-Game`
- Write target: `task/game-engine` only.
- Audited task branch HEAD before this change: `e8a15fbae79a7b1126a39fd40961e467ab172b70` (parent `130259df9c7b19df2d7ac2b3a04429b2c6fa6902`).
- Read-only deployment baseline: Vercel deployment `dpl_2XrRgxn2dbfNaQ8cPuVfh8DHmdY8` (V36, READY; deployment file listing returned 142 files, complete).
- Acceptance source read-only: `docs/V37-acceptance.md` on `feature/forest-blockout`, blob `d3adb9ff8f5610ac746316e863b69cada013f4bc`. No writes to that branch.
- No merge, rebase, PR, deploy, Portfolio edit, or changes to other task branches.

## Findings
The task branch is a patch/staging repository, not a runnable copy of V36. Its recursive Git tree contains 27 tracked files; it does not contain the V36 renderer entry graph or its full asset set. The V36 deployment file listing is complete (142 paths; not a partial listing). The deployment source endpoint returned a truncated base64 payload for the large `src/3d-lab/garden.js` file (82,680 characters omitted), so that response cannot be decoded or used as an intact source file. Do not write this truncated response into the repository.

The deployment's `garden.js` prefix exposes these direct runtime imports. The following 12 files are present in the V36 deployment tree but absent from `task/game-engine` at the audited HEAD, and therefore form a first-pass recovery gate:

| V36 path | Deployment file UID | Why it blocks exact recovery |
|---|---|---|
| `src/3d-lab/garden.js` | `c6b32fccc7f2a28494091aa5cfc036f577cac0a4` | Main scene composition; payload truncated |
| `src/3d-lab/realistic-water.js` | `a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22` | Water renderer integration; exact source not staged |
| `src/3d-lab/entrance-state.mjs` | `b26f333de5cf35de68dea636193b5c466c5590c6` | Entry/loader state contract |
| `src/3d-lab/live-frame-loop.mjs` | `c122b81d9de4fcad372258dd5663f7c2292b1f4d` | Frame lifecycle and animation loop |
| `src/3d-lab/review-guard.mjs` | `a6002d20e95071f4e13a2ab62ba96ddf3b1fa7b4` | Review/readiness instrumentation |
| `src/3d-lab/bundle-assets.mjs` | `fd05d9923d4075b36bb2b0cc1543529618fabfcd` | Asset URL/path resolution |
| `src/3d-lab/animation-review.mjs` | `86fbbc2998493e8dd32046c483fbe89f781eee9b` | Animation evidence capture |
| `src/3d-lab/performance-review.mjs` | `38023704907403451153e2a1e5958b0a14d5165f` | Runtime performance probes |
| `src/3d-lab/surface-detail.mjs` | `fe55008f9e990940ef00c9e7f1d0576c35ef5d08` | Ground/wet-surface material detail |
| `src/3d-lab/scan-shore.js` | `27acc31291f0f98b83bfcd2f5b40a45a7c9f8762` | Scanned shoreline asset integration |
| `src/3d-lab/animal-reaction.js` | `242bbc72716d14ef4579bb793fae003d62a30879` | Wildlife reaction behavior |
| `src/3d-lab/render-frame-probe.js` | `7e15d00b4f75dcb5b0c281863ba8e5c9d889a856` | Frame-time diagnostics |

UIDs above are Vercel deployment file identifiers, **not verified content SHA-1 digests**. They must not be represented as checksum verification. No content checksum is claimed in this audit.

Other V36 paths are also absent from the task branch; this 12-file list is only the first blocking slice, not a complete dependency manifest. The deployment file tree includes binary assets (GLB/JPG/PNG) and package/build inputs that still require a complete transitive import and asset audit. In particular, a successful file listing does not prove the deployment source is recoverable or buildable.

## Retrieval and verification status
- V36 deployment file tree: retrieved, 142/142 entries, not truncated.
- Main `garden.js` content: retrieval attempted; response truncated, rejected as unusable.
- Exact `realistic-water.js` content: not yet recovered as an intact file.
- SHA-1 verification of recovered source files: **not performed**; no digest claim.
- Source staging/build: **not performed**; there is no complete V36 source tree in this branch.
- Browser/WebGL smoke test and rendered-scene comparison: **not performed**.
- No FPS, VRAM, or device-compatibility claim.

## Safe next recovery path
1. Obtain an intact V36 source archive/export or fetch each large deployment source file through a range-capable source channel. Do not use a truncated deployment response.
2. Verify each recovered text/binary file against its V36 deployment digest where the digest is available; record both deployment UID and independently computed SHA-1.
3. Recover the complete transitive import graph and all referenced assets, including package/lock/build inputs, before creating an isolated staging copy.
4. Run install/build and browser/WebGL smoke tests only after the source graph is complete. Keep staging isolated on `task/game-engine`; never replace V36 with V21 or an incomplete fallback.

## Checkpoint
This document records a verified source-access blocker and the exact first-pass missing paths. It does **not** constitute V36 recovery, build success, visual QA, or acceptance of the game scene.
