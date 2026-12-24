# Christmas party implementation

Stages 1–11 are complete. Stage 12 optional polish is deferred.

Each checkpoint reran the Node regressions and an isolated headless Edge suite on port 8847. That suite uses a fresh browser profile and does not write the party save. Physical HDMI placement, fullscreen, viewing distance, launcher double-click, actual chip inventory, and cash handoff still need a host rehearsal.

## Completed

- 1 Foundation — original theme, shared sprites, admin and TV pages, loopback launcher.
- 2 Storage — versioned save, V1 migration, backup, JSON import/export, failed-write warning.
- 3 Sync — exclusive admin writer, BroadcastChannel, storage-event fallback, TV reload.
- 4 Library — players, editable starter games, temporary teams, Korean introductions.
- 5 Scoring — six modes, ties, sit-outs, team snapshots, grouped history, corrections, undo.
- 6 Live play — private drafts, review, confirm and reveal, leaderboard.
- 7 Poker — configurable chips, buy-ins, inventory warnings, hand and rule screens.
- 8 Settlement — private counts, exact cash reconciliation, quarter-dollar discrepancy block, payment checklist.
- 9 Graph — chronological SVG graph, repeated game bands, playback controls, static refresh.
- 10 Finale — final ranks, podium, winner, private prize reveal.
- 11 Offline and rehearsal — local fonts, 16-player layout bounds at 720p and 1080p, cold local load, restore, custom buy-in, stock warning, and quota failure.

## Latest checks

- `node --test tests/*.test.mjs`: 12 passed.
- `node tests/browser.mjs`: passed with no page or console errors.
- Port 8000 served the admin page, TV page, and local font stylesheet.

## Decisions

- Returning to a game keeps its evening scoring exposure. Budgets are warnings only.
- Tied placements receive the full shared points and the next rank is skipped.
- Team winners each receive the full configured points.
- Poker stays separate from Christmas points. Chip exchanges are not tracked, so denomination differences are advisory. Cash must still balance exactly.
- Manual scoring uses the individual adjustment fields.
- A player who already has history is archived rather than deleted.
- Reduced motion and reload show the resting graph or result instead of replaying the animation.

## Known issues and manual checks

- Confirm poker chip colours, quantities, stock, and blinds against the physical set.
- Review starter game scores and Korean copy before guests arrive.
- Rehearse Open TV, HDMI fullscreen, Netflix switching, and reading the TV from across the room.
- With 16 players, settlement and leaderboard text is smaller. The party layout is intended for about 6–10 people.
- Chip counts left after buy-ins are estimates if the bank exchanges denominations.
- Early cash-out is not supported.
- `start-party.bat` was checked by serving the same loopback port, not by double-clicking the file.
- Stage 12 remains optional: avatars, music, random teams, extra awards, and extra decoration.
