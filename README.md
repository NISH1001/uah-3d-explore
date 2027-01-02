# UAH Explore

Walk, bike or skate around a 3D model of the University of Alabama in Huntsville campus, right in the browser. Unofficial, and built from public map data.

**Play it: https://nishparadox.com/uah-explore/** (works on computers and phones; the first load is about 17 MB)

![Rockets and visitors in the Rocket Park](docs/figures/rocket-park.webp)

| | |
| --- | --- |
| ![The campus from above, with its lakes, lawns and buildings](docs/figures/birds-eye.webp) The campus from above | ![The Duck Pond with trees and clouds mirrored in it](docs/figures/duck-pond.webp) The Duck Pond |
| ![Cars parked in front of a campus building](docs/figures/campus.webp) The campus | ![The Space Shuttle Pathfinder on its stands](docs/figures/shuttle.webp) Space Shuttle Pathfinder |
| ![Under the engines of the Saturn V](docs/figures/saturn-v.webp) Under the Saturn V | ![The payload operations room with its flags](docs/figures/mission-control.webp) Payload operations |
| ![The main hall with its rockets](docs/figures/main-hall.webp) The main hall | ![The entrance of the planetarium](docs/figures/planetarium.webp) The planetarium |

All pictures are from the game.

## What is in it

- NSSTC / Cramer Research Hall, the campus lakes with moving water, Holmes Avenue bridge, the main entrance and the parking lots
- The new Raymond B. Jones Engineering Building by the Duck Pond, and full parking lots with EV chargers around the Student Services Building
- Traffic on Sparkman Drive that obeys its signals, a push-button crosswalk with a countdown, and a garbage truck that comes by now and then
- People with their own routines: they walk, chat, cross the road, go in and out of the building and visit the skull table
- Two floors of NSSTC: walk in through the doors, past people working at their desks, down the halls, straight in on the second floor from the west yard or the northwest entrance, and up by the stairs or an elevator
- People as agents: ask them to fetch somebody, phone somebody, look into a room, talk something over in a group or sit down, and they do it and tell you what came of it. They remember you, know each other, form groups of up to five, and find things to do by themselves
- Phones: they call each other, and you can call any of them from anywhere
- Olin B. King Technology Hall across Sparkman Drive, with its bike rack and parking lots
- Traffic lights and crosswalks where Sparkman Drive meets Technology Drive, Knowledge Drive and Bradford Drive, with walk buttons and a flashing no-right-turn sign
- Cars you can drive, sit in and honk, with Full Self-Driving (FSD): pick a place and the car takes you there, signals, gets into the turn lane, stops at the lights and parks
- Friends ride along: phone them or say “come with me” from the car, and they get in, talk on the way and tell you when there is no seat left
- People own things: ask to borrow a car or a scooter, or ask a friend with a car to come and pick you up
- Students who come and go at Technology Hall, cross with the walk signal and ride bicycles to the lake
- Computers at the desks: a real small Linux system that runs in the page, and a simple web browser
- A pine grove with concrete benches and tables by the Duck Pond, an old picnic table behind the NSSTC, and an old tree to meditate under, alone or with somebody
- The University Fitness Center from the inside: scan your card at the turnstile, use the treadmills and exercise bikes, do yoga on a mat, change the lights and fans in the class room, and see the weight room, the courts and the track upstairs
- A bigger map: Summer Crossing and Nexus on Holmes, Sparkman Drive down to the interstate, Technology Drive, Huntsville Landing and the U.S. Space & Rocket Center
- The U.S. Space & Rocket Center from the inside: the museum halls, a planetarium, space station cabins, the Saturn V hall and the Rocket Park, with visitors walking around
- The Student Services Building's back entrance, the plaza behind it and the Charger Union
- Nessa, the cat who runs the front lobby. Pet her, play ball with her, or be her for a while
- Mallards and geese on the lakes, songbirds and crows in the trees, and turtles: they all keep out of your way
- A generator yard with a gate you can push open, and stones to skip on the lakes

## Controls

| Key | Action |
| --- | --- |
| W A S D, mouse | move, look |
| Shift, Space | faster, jump |
| O | use or talk: a small menu for whatever is in front of you, such as a person, a car or a computer |
| C | self: where you are, who is near, your last talks and calls, and what you can do |
| M | map and travel |
| P | pet Nessa, when she is near |
| F | in a car: Full Self-Driving; by the water: skip a stone |
| W, S, Space | on a treadmill or an exercise bike: faster, slower, get off |
| H | honk, while driving |
| ? | all keys |
| Esc | pause |

"What they remember" in a person's menu shows their talks, what they keep in mind and who they know. Doors open by themselves as you walk up to them.

On a phone or tablet, touch controls appear by themselves. The left stick walks (push past the ring to run) and the view follows you; the right stick, or a drag anywhere, looks around. The pause screen can take the right stick away. Tap the ground to walk there. One large button does whatever fits the moment. In a car there are Go and Brake pedals. To try this on a computer, add `?touch` to the address.

## NPC Agent Mode

Without it, people understand plain requests such as "bring Cipher here" or "call Dot", and speak written lines. To let them think for themselves, turn on NPC Agent Mode on the start screen, or press K while playing, and enter the address of an OpenAI-style chat completions service, your key and, if you like, a model. The key and the conversations stay in your browser tab and are forgotten when you close it; they are sent only to the address you entered. There is a limit on requests per visit, which you can change. Without a service, people use their written lines. Some services turn away requests from web pages (CORS): run the game on your own computer for those, or put `tools/relay-worker.js` on a free Cloudflare Worker and enter its address.

People remember you between visits: what you talked about, who is friends with whom, and what they promised to do. If you have been here before, the start screen offers **Continue**, which puts you back where you were, or **Start fresh**, which forgets all of it. This is kept in your browser only. Your API key is not part of it and is gone when you close the tab.

The service has to accept requests from web pages. For one that does not, run the game on your own computer with `npm run dev`, which passes the requests on.

What people do among themselves, unasked, may use at most 30% of the request limit you set, and never more than 150 requests. The settings show the tokens used, and the cost once you enter the price of your model.

## Computers at the desks

The Linux system is fetched only when somebody first opens it, and everything in it is forgotten when the page closes. On this website it has no network. When you run the game on your own computer with `npm run dev` and open it at `localhost`, you can switch the internet on for it, and `wget` and `apk` reach public websites through the small helper in `linux-net.js`. The browser next to it searches Wikipedia and Mwmbl, and shows sites that allow being shown inside another page. Those requests go straight from your browser to the sites you open. Sites that do not allow it open in a real tab.

## Run it

Needs Node.js 20.19 or newer.

    npm install
    npm run dev

## Deploy it

The game is a static site: no server code and no database. `npm run build` writes everything to `dist/`, and any static host can serve that folder, including from a subfolder. Opening `dist/index.html` by double-clicking does not work, because browsers block loading models from `file://`; use `npx vite preview` to try the build locally.

**GitHub Pages (how the live site is hosted, free for public repos).** The `gh-pages` branch holds the finished site. GitHub Actions keeps it up to date (`.github/workflows/site.yml`): every pull request to `main` is built and checked, and everything that arrives on `main` is built, checked, published and tagged with the version in `package.json`. A change to the game needs a higher version there, or the check stops. The work is done in `tools/site.mjs`; to use it for a copy of your own, change `SITE_URL` in the workflow and give your `gh-pages` branch a locked file of your own (`tools/lock.mjs`, `tools/send-lock.mjs`).

**Cloudflare Pages (free, also works with a private repo).** Create a Pages project, connect the repository, and set the build command to `npm run build` and the output directory to `dist`.

## How heavy it is

Measured with v0.14.0 on an Apple M3 Max with 36 GB, in Chrome at 1280 x 720 with an empty cache. These are rough numbers; other computers and phones will differ.

| | Campus | Rocket Center | Campus at phone size |
| --- | --- | --- | --- |
| Ready to play after | 6.0 s | 5.9 s | 5.2 s |
| Downloaded before the start | 17 MB | 17 MB | 17 MB |
| Downloaded after 17 seconds | 20 MB | 23 MB | 20 MB |
| Frames a second | 60 | 60 | 60 |
| Memory of the game's own data (script heap) | 181 MB | 212 MB | 160 MB |
| Memory the page really holds | 1.2 GB | 1.3 GB | 1.1 GB |
| Memory the graphics process really holds | 2.3 to 2.5 GB | 2.6 to 2.7 GB | 1.6 to 1.7 GB |

The whole game is 52 MB on the server. The campus is loaded before the start; the Rocket Center and its rooms are fetched when you come near them, and their memory is given back about a minute after you leave: pictures, shapes and the game's own data then take 1.3 GB instead of 1.8 GB with v0.13.6, and 0.7 GB instead of 1.1 GB at phone size. In Firefox a first visit starts after 6 to 8 seconds and goes on building shaders for a minute or so; until then some things look plain. "Phone size" is a phone's screen on the same computer, not a phone's slower chip. The two memory numbers are what macOS counts as really held (`tools/footprint.mjs`). Earlier versions of this table showed another count, which left out most of the graphics, so they can't be compared.

Measure it yourself with `tools/benchmark.mjs`; `AGENTS.md` says what else to test before a pull request.

## How it is built

- `src/`: the game, using Three.js for graphics and Rapier for physics
- `src/places/rocket-center/`: everything only the U.S. Space & Rocket Center needs: its buildings, their insides, the park and the tour
- `public/`: models and map data the game loads
- `models/`: the original models. `npm run models` makes the small copies in `public/models/`; after changing one figure, `npm run models -- NAME` redoes only that one
- All people, vehicles and buildings are generated 3D models. There are no photos of people in this repo.
- The rooms inside NSSTC are a simplified version for the game, not an accurate plan of the building.
- `tools/`: Blender and Python scripts that generated the models and map data. Some of their source data, such as the lidar scan, is not in this repo; it is only needed to regenerate the map, not to build or run the game.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, version numbers and what to test before a pull request.

## License

- **Code:** [GNU AGPL 3.0](LICENSE). Use it, learn from it and change it; if you publish or host a changed version, share its source under the same license.
- **Models and pictures:** [CC BY-NC-SA 4.0](LICENSE-ASSETS). Give credit, no commercial use, share changes under the same license.
- **Music:** all rights reserved.

Map data and other people's software keep their own licenses; see [LICENSE-ASSETS](LICENSE-ASSETS) and the credits below.

Copyright (C) 2026 NISH1001

## Credits

The Linux system in `public/vm/` is other people's free software (unkernel, Linux, BusyBox, Alpine Linux) under its own licences, listed with links to the source code in `public/vm/LICENSES.txt`.

Map © OpenStreetMap contributors (ODbL). Terrain and aerial imagery: USGS, USDA NAIP. Not affiliated with or endorsed by UAH.

## Acknowledgements

- To my friends, who motivated me to keep working on this, and who tolerated the flood of screenshots during development.
- To Nessa, my cat, who supervised the whole development from the couch and my lap.
