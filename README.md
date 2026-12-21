# Christmas Game Scoreboard

A pixel art scoreboard for Christmas party games. Enter scores for each round to automatically calculate total scores and rankings.
This static site runs on HTML, CSS, and JavaScript with no build tools required.

## Run
- Open `index.html` directly in a browser, or run `python3 -m http.server 8000` in this folder and visit http://localhost:8000.

## Project Structure
```
index.html      Markup, pixel sprites (<symbol>), and background decorations
css/style.css   Styles (color tokens are defined as :root variables)
js/app.js       State management, rendering, input handling, and persistence
```

## Common Customizations
- Colors and sizing: `:root` variables in `css/style.css`; overall sizing is controlled by `html{font-size:clamp(...)}`
- Default player count and names: `defaultState()` in `js/app.js`
- Maximum players and rounds: `MAXP` and `MAXR` in `js/app.js`
- Color palette: the `COLORS` array
- Pixel art: `<symbol>` elements near the top of `index.html` (one SVG coordinate unit equals one pixel)
- Fonts: Google Fonts (Press Start 2P and Noto Sans KR). For offline use, download the font files and replace them with `@font-face` declarations.

## Data Persistence
Scores are saved automatically in the browser's `localStorage` under the key `xmas-scoreboard-v1`. Data is available only in the same browser.
Change the key to start with a fresh scoreboard.

## Deployment
Deploy the entire folder to any static hosting provider.
- GitHub Pages: Push the repository, then go to Settings → Pages.
- Netlify / Vercel / Cloudflare Pages: Drag and drop the folder (no build command; use `/` as the output directory).
