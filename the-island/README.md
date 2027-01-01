# The Island

Eighty people survive the wreck of the *Meridian*. What they do next is up to them. The Island is a living simulation that runs in the browser: every person is drawn, walks, works, talks, remembers, and has reasons for what they do. There is no script and no language model; everything comes from the rules in `js/sim`.

Leave it alone and history happens: a camp becomes a town, towns found other towns, houses rise and fall, and what is done stays done. Or step in as a god and ruin everything on purpose.

![The first morning](screenshots/1-opening-island.jpg)

## Run it

Needs Node 20 or later. Nothing to install and nothing to build.

```
cd the-island
npm start
```

Then open http://localhost:8080. Use `PORT=3000 npm start` for another port.

## Three ways to watch

Chosen when an island begins, and changeable at any time in the menu.

- **Observer**: no powers and no goals. This is the default.
- **God**: eighteen powers, kind and otherwise. Power comes back by itself, and never using it costs nothing. An unused god leaves exactly the history an observer would see.
- **Bloodline**: follow one person's descendants. The goals are only hopes; missing them has no penalty.

## Reading the history

The history button opens the turning points, a map of the island with a slider through the years, what each town knows, and the full record. Jump ahead fifty years and the summary shows the island before and after.

## Controls

| | |
|---|---|
| Move and zoom | Drag, scroll or pinch; arrow keys, `+` and `-`; `0` for the whole island |
| Follow someone | Click them |
| Time | Space pauses; `1`, `2`, `3` set the speed; "Jump ahead" skips a month, a year, ten years or fifty |
| Follow the drama | `F` lets the camera find what matters |
| Search | `/` |

A year is 36 days: nine to a season, three to a month. Saves stay in your browser; the menu can also copy a save as text and load one from a file. Open `/?seed=anything` for a particular island.

## Tests

```
npm test            # everything
npm run test:sim    # the simulation only, no browser needed
npm run test:history # 150 years untouched on four seeds, printing each one's turning points
npm run test:ui     # the three modes, desktop, phone, tablet and a crowd of 160 (needs Playwright)
npm run screenshots # captures the views in screenshots/
```

The browser tests skip themselves if Playwright is missing. To add it: `npm install --no-save playwright && npx playwright install chromium`.

## Artwork

The pictures in `js/render/art/` were rendered from low-poly Blender models. The game does not need Blender to run, and the menu can switch back to the hand-drawn look. To rebuild them:

```
npm run art:test    # the style-test models, as .glb files and pictures from every side
npm run art:game    # every picture the game uses
```

See [assets/blender/README.md](assets/blender/README.md).

## Deploy

The site is plain static files: `index.html`, `css/` and `js/`. Upload this folder to any static host with no build command, and with this folder as the publish directory. For example, `npx netlify-cli deploy --prod --dir=.` or `npx wrangler pages deploy . --project-name=the-island`.

## How it is put together

- `js/sim` is the world and the people. It has no browser code, and the same seed always gives the same history for the same steps.
- `js/render` paints the terrain once, draws everything else each frame, and lowers its resolution on slow machines.
- `js/ui` is the panels, relationship web, family tree, history and saves.
- `js/main.js` keeps time and moves the camera.
