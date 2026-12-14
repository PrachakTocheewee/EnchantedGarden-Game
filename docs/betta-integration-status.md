# Betta renderer candidate — integration status

## Candidate work

- Reuses the established 16 Betta splendens profiles (8 male, 8 female).
- Reuses betta-anatomy.mjs for the body, seven fins and eye geometry.
- Reuses betta-materials.mjs skin/fin microdetail, packed into one 128×256 atlas per fish.
- Produces one merged draw mesh per fish. Fin/body motion uses one shared time uniform and a vertex attribute; no per-frame CPU vertex upload.
- Uses explicit V36 pond callbacks (depthAt, flowAt, clearanceAt) so placement is based on the live pond profile rather than the separate 600 m sanctuary layout.
- Marks fish through the original animal-reaction.js helper, so existing pointer picking and reaction pulses can be reused.
- Uses quality-tier texture atlases (Low 64², Medium 96², High 128²) and disables fish shadow casting/receiving on Low.
- Has disposal and optional selection metadata.

## V36 integration

tools/stage-v36-bettas.mjs is now the final step in tools/stage-v36-combined.mjs. It refuses unknown or modified inputs. It requires the original V36 garden SHA-1 and the navigation-stage backup, verifies the original V36 water/profile/interaction modules, copies the candidate dependencies, then patches only the exact garden lifecycle anchors:
- imports the original V36 water level, pond depth and headwater tests;
- creates 16 sheltered-margin anchors from the actual pond configuration and existing pathClear;
- creates the betta group after the original koi/water setup;
- updates the fish in the existing updateMotion() loop;
- disposes the group with the original world lifecycle.

The adapter does not enlarge the pond or alter koi/dragon routes. If the pond cannot safely fit all 16 fish, the original scene remains available and the betta group is skipped with a warning.

## Source and verification limits

The repository branch still does not contain the complete 142-file V36 runtime at its root; only three files are currently checked into recovery/v36/3d-lab. An earlier V21 source archive was found in the Library, and SHA-1 checks for the five core files (garden.js, realistic-water.js, forest-water-profile.js, animal-reaction.js, pond-basin.js) match the V36 manifest. Full combined staging still requires every manifest file to be recovered byte-for-byte.

The CI suite covers profile counts, injected-pond placement, local swim paths, atlas construction, shader injection, selection/reaction metadata, disposal, and V36 patch anchors. It does not compile the shader on a GPU, render screenshots, measure FPS, or prove browser performance. No deployment is performed.
