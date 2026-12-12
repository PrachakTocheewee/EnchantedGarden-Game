# V37 — approved environment brief (2026-12-12)
Scope: EnchantedGarden-Game only, feature/forest-blockout. Preserve V36 visuals until tested replacements are ready. Keep production https://enchantedgarden-preview.vercel.app/ available without sign-in. Do not modify either portfolio or the 2D RPG. Freeze dragon models, morph and choreography until user reviews the finished environment; existing dragons remain.

## Acceptance
1. Layout: two equally prominent but distinct sakura flanking the Dragon Gate; move maple to the former sakura location (swap); preserve ginkgo. Check gate framing at eye level, 45 degrees and top-down 90 degrees. Wind and falling petals, including some on pond.
2. Light: remove artificial lanterns; visible sun and moon with Bangkok-time positions and natural shadows; daylight through foliage; night mainly moonlight plus fireflies, glowing mushrooms and moss. Continuous time transition; no excessive bloom. Sky 360°, moving clouds, distributed stars; preserve five-point star style. Moon/sun reflect appropriately on water.
3. Water: natural headwater to waterfall and pond; variable river width, depth and flow, visible sediment/pebbles, underwater plants, mossy banks, roots, ferns, clover, small fish and dragonflies. Top-down composition as important as eye-level. No repeated grid texture; transparent pond, animated waterfall foam and mist, caustics and wakes. Preserve existing 3m max pond depth.
4. Koi: 12 distinct individuals including one solid white and one solid black; varied fins/body/pattern/size, natural turns, depth, no collisions or surfacing above water, avoid repetitive circles; keep dragon roster at eight pending approval.
5. Flora: improved realistic lavender, clover and dandelions, varied water lilies by size/colour/bloom, other aquatic plants, bark, roots, leaf shape and dense yet irregular canopy. Wind animation. Preserve scenic clearings and current map scope.
6. Wildlife: birds perch, fly and rest; rabbits stop, hop and change direction; butterflies land, fireflies and dragonflies move naturally. No repetitive circular routes.
7. Garden vibrance: V36 +20% becomes relative 0% default, range -50..+50, reset to 0%, persist on device; water, koi and sky unchanged.
8. QA: test daytime/nighttime, top-down/45°/eye-level, all current controls, Chromium and WebKit with iPhone 13 viewport; measure real FPS and verify optional models/texture fallbacks. Avoid releasing visual regressions. Do not claim visual acceptance without screenshots and animation checks.

## Current integration checkpoint
The branch has portable modules environment-v37.mjs and garden-vibrance.mjs and accompanying tests. The complete V36 renderer/module graph is not yet in this repository; retrieve an intact copy of the exact deployed source, audit imports/assets, then wire these modules into scene rendering and QA. These profiles alone do not implement or validate the actual visuals. No release of V37 until the integration and browser tests pass.
