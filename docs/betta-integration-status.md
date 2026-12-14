# Betta renderer candidate — integration status

## Candidate work

- Reuses the established 16 Betta splendens profiles (8 male, 8 female).
- Reuses \`betta-anatomy.mjs\` for the body, seven fins and eye geometry.
- Reuses \`betta-materials.mjs\` skin/fin microdetail, packed into one 128×256 atlas per fish.
- Produces one merged draw mesh per fish. Fin/body motion uses one shared time uniform and a vertex attribute; no per-frame CPU vertex upload.
- Uses explicit pond callbacks (\`depthAt\`, \`flowAt\`, \`clearanceAt\`) so placement cannot silently assume that the separate 600 m layout is the live V36 pond.
- Has disposal and optional selection metadata.

## Not yet integrated into the live game

The repository branch does not currently contain the recovered V36 runtime entrypoint or its water profile at \`3d-lab/garden.js\`, \`3d-lab/realistic-water.js\`, and \`3d-lab/forest-water-profile.js\`. The manifest describes 142 original source files, but the checked-in \`recovery/v36/3d-lab\` folder currently contains only three recovered support files. The exact runtime dimensions, depth function, flow function, and waterfall-clearance callback therefore cannot yet be wired safely.

The betta candidate is deliberately excluded from \`tools/stage-v36-combined.mjs\`. It is not included in a game build, and no deployment is performed. Once the exact V36 source is restored, implement and review the pond adapter against that source before adding the renderer to the game loop.

## Verification scope

The candidate tests cover profile counts, injected-pond placement, local swim paths, atlas construction, shader injection, selection metadata, and resource disposal. They do not compile the shader on a GPU, render a screenshot, measure FPS, or prove runtime integration.
