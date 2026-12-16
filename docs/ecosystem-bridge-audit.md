# Water & Creatures renderer bridge — integration audit

Audit basis:
- Integration reference: `feature/forest-blockout`, acceptance document blob
  `1babae72f39a9f4cda85fdf2c1b567c1d9f5c84a`.
- Existing task adapter: `src/ecosystem/renderer-bridge.mjs`,
  blob `97e4cc29a68585afa78f065ae328042e6147c486`.
- Existing adapter tests: `tests/ecosystem/renderer-bridge.test.mjs`,
  blob `4fe3ecc47a36c6589ff9fb713a4dfc9011c5c5ad`.
- Integration reference modules inspected read-only:
  - `3d-lab/koi-native-swim.mjs` blob
    `9316a65f0d6f4400a54811ab8b7ae6a658eb72df`
  - `3d-lab/koi-microdetail.mjs` blob
    `0eb1a112acbe4c1e3ba8774b048ac1bb2e3659ac`
  - `3d-lab/betta-habitat.mjs` blob
    `25ac572a17c67e2d67baa1daccf0f3d6532085d6`
  - `3d-lab/shaders/sanctuary-water-optics.glsl` blob
    `564a6e1d9587939c8475a2fd42e136ab19f1a794`

## Findings

The task branch already contains a renderer bridge and lifecycle tests. Do not add
a second adapter or duplicate any fish, fauna, water surface, waterfall or shader.

The existing bridge is a renderer-boundary contract, not yet a proven binding to
the current integration modules. The audited integration modules expose these
actual interfaces:

| Existing module | Observed interface | Adapter implication |
|---|---|---|
| `koi-native-swim.mjs` | `create...` factory returns `{ fish, update(dt), setOwned(id, owned) }`; pose fields are metres and `owned` marks morph ownership | Bridge must receive the returned instance; only `owned === true` poses may be advanced by the koi rig |
| `koi-microdetail.mjs` | `createKoiMicroLibrary(THREE)` returns `get(kind)`, `apply(material, kind)`, `dispose()`; UV conventions are explicitly documented | Apply to existing koi body/fin materials only after UV validation; never apply to water material |
| `betta-habitat.mjs` | Exports profiles, habitat anchors and pure `bettaLocalPose(anchor, seconds, index)`; no `update` or `dispose` instance is exported | Current bridge's required `betta.update/dispose` is not directly compatible. A scene-owned betta controller/rig must be supplied; adapter must bind returned poses, not merely tick the profile module |
| `sanctuary-water-optics.glsl` | GLSL functions for normals, transmittance, Fresnel, caustics, bed and water radiance | Shader is source code, not an attachable JS instance; actual material/uniform owner must expose attach/detach |

The integration ref did not contain `3d-lab/fauna.mjs`,
`3d-lab/waterfall-fx.mjs`, `3d-lab/sanctuary-water-optics.mjs`,
`3d-lab/realistic-water.js` or `3d-lab/woodland-life.js` at those paths.
The acceptance document also records incomplete V36 renderer recovery.
Therefore no truthful claim can be made that the current adapter is mounted in
the actual WebGL scene.

## Required wiring sequence

1. Scene owner creates each native simulation/rig exactly once and passes the
   returned instances to the bridge.
2. Bind koi poses to existing body/fin rigs; keep morph-owned koi untouched.
3. Bind microdetail only to the existing koi skin and fin materials, using
   `body-u-length-v-wrap` and `fin-u-ray-v-root-edge` respectively. Preserve
   existing maps and vertex colours.
4. Add a betta controller that evaluates `bettaLocalPose` for the existing
   anchors and binds those poses to existing betta meshes. Do not create another
   population in the adapter.
5. Attach water optics through the existing water material owner, with the
   existing pond depth function and shader uniforms; do not create a parallel
   water surface.
6. Bind fauna and waterfall only when their actual scene-owned controller APIs
   are present. Unknown/missing systems must fail closed rather than fabricate
   fallback geometry.
7. Confirm UV, metres-to-world scale, underwater depth, LOD, morph ownership and
   disposal in the live WebGL scene. Unit tests alone do not pass visual QA.

## Verification status

- Existing adapter source and its Node test source were read and inspected.
- Integration modules above were read from `feature/forest-blockout` only.
- No files in the integration branch were changed.
- No build, Node test run, browser render, visual comparison or FPS measurement
  was performed in this audit environment.
- No deploy, merge, rebase or PR was performed.
