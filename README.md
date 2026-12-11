# Enchanted Garden: Secrets of the Eight Dragons
Independent private browser game. Portfolio 2D and Portfolio 3D are read-only source references; do not modify or deploy either from this repository.

## Alpha scope (2026-12-11)
- Single-player only, one compact garden approximately 30 x 30 world units, no extra biomes.
- Explore: freely view nature, day/night and garden events.
- Adventure: target 30 treasures and 8 dragon guardians; start with a small playable hunt, expand by updates.
- Shared scene, no duplicate assets. No mandatory login, multiplayer, live game server or paid service.
- Reuse procedural garden from Portfolio 3D after auditing imports, licenses and optional missing assets. Baseline: bcec42ac2d76f662f010a48a206107d86ac068cc2cf00a4358fa2e8467d9c5c0. No source migration completed in this commit.
- Versioned save interface: IndexedDB, downloadable JSON backup/import, future cloud-save adapter. Save stable item IDs, quests, guardians, play time, position and mode. Save failure must be visible. Do not silently reset unsupported saves.
- Later: Supabase Auth + PostgreSQL per-player save rows (RLS owner-only), explicit import of guest progress, revision-based conflicts. No credentials in client or Git.
- R2 for licensed GLB/glTF, compressed textures and audio only when needed. Keep large binaries out of Git; manifest versions and licenses. Load shared core assets first, lazy-load optional models and use LOD/instancing. No R2 or Supabase resources provisioned now.

## Current implementation
Portable progress schema and IndexedDB adapter, Node unit tests. Not yet wired to a game UI. No browser QA, deployment, cloud storage or new game world yet.

## Development log
- 2026-12-11: create develop branch; define compact offline-first alpha; implement save format and storage interface.
- Next milestone: migrate complete source module graph from the 3D garden, retain procedural fallback, replace review UI with two modes, add click-to-collect prototype and integrate save status.
- Then: keyboard/touch walking and collision, accessible hints, dragon choreography, lighting, test real FPS and load time, then Preview release.

Run `npm test` (Node 20+). No dependency installation required for these pure-state tests.
