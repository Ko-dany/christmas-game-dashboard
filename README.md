# Christmas Party Dashboard

Vanilla HTML, CSS, and JavaScript for a Christmas party. The laptop page is the English admin console. The TV page is a Korean read-only presentation. Both pages share one local origin so scores, drafts, poker records, and the chosen TV screen stay in this browser profile.

The original Christmas pixel theme is preserved: snow, trees, gifts, cream panels, player colours, ranking cards, crown, and trophy.

## Launch

1. Double-click `start-party.bat`, or run `python -m http.server 8000 --bind 127.0.0.1` in this folder.
2. Use the admin page at `http://127.0.0.1:8000/`.
3. Click **Open TV**, move that window to the HDMI display, and fullscreen it.
4. Leave the launcher window open for the whole party.

Always use the same port and the same browser profile. `file://` will not synchronize the two windows. A second admin window opens read-only.

## Party flow

1. Add players and review the game library. Starter games and point values are editable.
2. Start a game, set sit-outs or temporary teams, and show the Korean introduction, rules, scoring, or teams on the TV.
3. Use **Waiting** while people play or while Netflix is on the television.
4. Enter results privately, review the point changes, then **Confirm & Reveal**.
5. Correct or undo a published round from History. Corrections stay in the original place in the evening.
6. After the Christmas games, use Results for the score graph, podium, winner, and prize reveals.

Draft scores and unfinished poker counts stay on the laptop until you reveal them.

## Poker

Poker is independent of Christmas points. The provisional setup is a $10 CAD buy-in, $0.25/$0.50 blinds, and 13 chips worth $10. Confirm the real chips before play.

Record buy-ins as money is collected. At the end, enter each player's chip counts. Settlement cannot be revealed unless every count is complete and cash collected equals cash owed. A $0.25 difference blocks settlement.

## Backup

Use **Backup** to export JSON before breaks and after settlement. Import can restore a party backup or the original scoreboard format. The original `xmas-scoreboard-v1` data is left in place when it is migrated.

Fonts, sprites, and scripts are local. The app can run with the network disconnected after this folder is available.

## Tests

```text
node --test tests/*.test.mjs
node tests/browser.mjs
```

The browser suite expects Microsoft Edge and a local server on port 8847. It uses an isolated browser profile and does not write the party save.
