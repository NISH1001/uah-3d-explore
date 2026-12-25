# UAH 3D Explore

Walk, bike or skate around a 3D model of the University of Alabama in Huntsville campus, right in the browser. Unofficial, and built from public map data.

## What is in it

- NSSTC / Cramer Research Hall, the campus lakes with moving water, Holmes Avenue bridge, the main entrance and the parking lots
- Traffic on Sparkman Drive that obeys its signals, a push-button crosswalk with a countdown, and a garbage truck that comes by now and then
- People with their own routines: they walk, chat, cross the road, go in and out of the building and visit the skull table
- A generator yard with a gate you can push open, ducks, turtles, stones to throw and a ball to kick

## Controls

| Key | Action |
| --- | --- |
| W A S D, mouse | move, look |
| Shift, Space | faster, jump |
| 1 2 3 | walk, bicycle, skateboard |
| G or click | push the walk button at the crossing |
| M | map and travel |
| T, V | time of day, camera view |
| F, B | throw a stone, drop a ball |
| Esc | pause |

## Run it

Needs Node.js 20.19 or newer.

    npm install
    npm run dev

## Deploy it

The game is a static site: no server code and no database. `npm run build` writes everything to `dist/`, and any static host can serve that folder, including from a subfolder. Opening `dist/index.html` by double-clicking does not work, because browsers block loading models from `file://`; use `npx vite preview` to try the build locally.

**Cloudflare Pages (free, works with a private repo).** In the Cloudflare dashboard choose Workers & Pages, create a Pages project, connect this repository, and set:

- Build command: `npm run build`
- Output directory: `dist`

Every push to `main` then updates the site.

**GitHub Pages (free for public repos).** Publish the contents of `dist/` on a `gh-pages` branch and select that branch under Settings > Pages.

## How it is built

- `src/`: the game, using Three.js for graphics and Rapier for physics
- `public/`: models and map data the game loads
- `tools/`: Blender and Python scripts that generated the models and map data. Some of their source data, such as the lidar scan, is not in this repo; it is only needed to regenerate the map, not to build or run the game.

## Credits

Map © OpenStreetMap contributors (ODbL). Terrain and aerial imagery: USGS, USDA NAIP. Not affiliated with or endorsed by UAH.
