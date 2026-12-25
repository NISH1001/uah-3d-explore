# UAH 3D Explore

Walk, bike or skate around a 3D model of the University of Alabama in Huntsville campus, right in the browser. Unofficial, and built from public map data.

**Play it: https://nishparadox.com/uah-3d-explore/** (works on computers and phones; the first load is about 20 MB)

## What is in it

- NSSTC / Cramer Research Hall, the campus lakes with moving water, Holmes Avenue bridge, the main entrance and the parking lots
- The new Raymond B. Jones Engineering Building by the Duck Pond, and full parking lots with EV chargers around the Student Services Building
- Traffic on Sparkman Drive that obeys its signals, a push-button crosswalk with a countdown, and a garbage truck that comes by now and then
- People with their own routines: they walk, chat, cross the road, go in and out of the building and visit the skull table
- The ground floor of NSSTC: walk in through the doors, past people working at their desks, and down the halls
- Nessa, the cat who runs the front lobby. Pet her, play ball with her, or be her for a while
- A generator yard with a gate you can push open, ducks, turtles, stones to skip on the lakes

## Controls

| Key | Action |
| --- | --- |
| W A S D, mouse | move, look |
| Shift, Space | faster, jump |
| Shift+Control (Mac), or tap Shift twice and hold | sprint |
| 1 2 3 | walk, bicycle, skateboard |
| G or click | push the walk button at the crossing |
| O | talk to someone, and again to keep talking; open a door; pet Nessa |
| B, C | near Nessa: throw her ball, be Nessa (C again to go back) |
| M | map and travel: jump to a room or place, or be walked there, with an option to show where people are |
| T, V | time of day, camera view |
| F | skip a stone, when you are by the water |
| Esc | pause |

On a phone or tablet, touch controls appear by themselves: the left thumb walks (push further to run, all the way out to sprint), dragging anywhere else looks around, and a button shows up to talk to someone nearby or to push the walk button at the crossing. Tap the small map to travel. Time of day and camera view are in the pause menu. To try this on a computer, add `?touch` to the address.

## Run it

Needs Node.js 20.19 or newer.

    npm install
    npm run dev

## Deploy it

The game is a static site: no server code and no database. `npm run build` writes everything to `dist/`, and any static host can serve that folder, including from a subfolder. Opening `dist/index.html` by double-clicking does not work, because browsers block loading models from `file://`; use `npx vite preview` to try the build locally.

**GitHub Pages (how the live site is hosted, free for public repos).** The `gh-pages` branch holds the contents of `dist/`. To update the site, run the build and publish the new `dist/` to that branch:

    npm run build
    npx gh-pages -d dist --nojekyll

**Cloudflare Pages (free, also works with a private repo).** Create a Pages project, connect the repository, and set the build command to `npm run build` and the output directory to `dist`.

## How it is built

- `src/`: the game, using Three.js for graphics and Rapier for physics
- `public/`: models and map data the game loads
- All people, vehicles and buildings are generated 3D models. There are no photos of people in this repo.
- The rooms inside NSSTC are a simplified version for the game, not an accurate plan of the building.
- `tools/`: Blender and Python scripts that generated the models and map data. Some of their source data, such as the lidar scan, is not in this repo; it is only needed to regenerate the map, not to build or run the game.

## Credits

Map © OpenStreetMap contributors (ODbL). Terrain and aerial imagery: USGS, USDA NAIP. Not affiliated with or endorsed by UAH.
