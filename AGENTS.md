# Notes for agents

## Room numbers stay local

Never put real room numbers on the public site or in the public repo. Showing them in local builds is fine.

- Numbers live only in `rooms.local.json` and `rooms2.local.json`. All `*.local.*` files must stay out of git.
- The public site shows only the kind of room, such as "Office" or "Conference room".
- Don't write room numbers in `src/`, `public/`, `tools/`, `index.html`, `README.md`, commit messages or release notes.
- Before every release, search the files to be published and the built `dist/` for room numbers, and stop if any turn up.

## Branches

- Every new feature starts on its own new branch from `main`: `feature/<slug>`.
- Every bug fix starts on its own new branch from `main`: `bugfix/<slug>`.
- A hotfix is a small, urgent repair of the live game: `hotfix/<slug>`, from `main`, with a pull request like the others. It holds nothing but the repair, and it goes before everything else.
- No other kinds of branches. `<slug>` is short, lowercase and joined with hyphens, such as `feature/car-radio`, `bugfix/balcony-door` or `hotfix/black-screen`.
- The repo is public, and so is every pushed branch: branch names, commits and pull requests follow the same privacy rules as the code. Run the privacy checks before the first push of a branch.

## Version numbers

- **A new area on the map raises the middle number**, and the last one starts again at 0: `0.13.2` becomes `0.14.0`.
- **Everything else raises only the last number**: fixes, patches, faster loading, improvements to a place that is there already. `0.13.1` becomes `0.13.2`.
- A release with both counts as a new area.
- A change to how the whole game works may raise the middle number too, if the owner says so: `0.14.0` is the one that loads and frees areas by itself.
- Changes only to documents, such as `README.md` or this file, need no new version.
- The first number stays 0 until the owner says otherwise.

## Publishing

- Merging a pull request into `main` publishes the site: `.github/workflows/site.yml` builds it, puts it on `gh-pages` and tags the version. Don't publish by hand, and never force-push `gh-pages`.
- Raise the version in `package.json` and `package-lock.json` whenever `src/`, `public/` or `index.html` changes. The check stops otherwise.
- GitHub sees only what is public, so two things stay on this computer and come before the first push of a branch: the privacy checks and the full game tests, in Chrome and in Firefox.
- `data/locked.bin` is never in `main`. Each publish keeps the one that is on `gh-pages`. A new one goes out by itself: the owner runs `node tools/lock.mjs again room.local.json` in a Terminal of their own, then `node tools/send-lock.mjs room.local.json`. Never ask for the passphrase.
- `dev/` on `gh-pages` is a separate test version, and publishing leaves it alone.

## Where the code is

`src/` is grouped by what a file is for. Put a new file into the folder that fits, and don't leave files loose in `src/`.

| Folder | What is in it |
|---|---|
| `src/core/` | The start and the loop (`main.js`), what is kept between visits, loading, regions and areas, physics |
| `src/render/` | Everything that keeps drawing fast: what is left out, put to sleep, drawn in one go, or made ready before it is seen |
| `src/world/` | Ground, water, trees, and the parts every building and room is made of |
| `src/roads/` | The net of roads for driving, lanes, paint, crossings, signs and traffic lights |
| `src/vehicles/` | Driving, cruise control, Full Self-Driving, other cars, bicycles and scooters |
| `src/people/` | Figures, what they sense, think, say and do, and how they find their way |
| `src/animals/` | The cat, birds, the heron, squirrels |
| `src/player/` | You: moving, touch controls, actions, being led somewhere |
| `src/ui/` | Keys, menus, the map, search, the phone, names over heads, `style.css` |
| `src/audio/` | Music and sounds |
| `src/computer/` | The computers on desks: the desktop, terminal, Linux, browser, screens, the television |
| `src/activities/` | Things to do: golf, climbing, working out, the canteen, coffee, the picnic |
| `src/places/campus/` | The campus: NSSTC inside and out, the other buildings, the lakes, the streets on campus |
| `src/places/town/` | The town east, west and south of campus, with the apartments |
| `src/places/midcity/` | The MidCity District, its shops and University Drive on the way there |
| `src/places/highway/` | Highway 255, Wynn Drive, Old Madison Pike, Sparkman Drive south and the wall of Interstate 565 |
| `src/places/rocket-center/` | The Rocket Center |

- A file that belongs to one place goes under `src/places/`, even when it is about cars or people there. A rule that holds everywhere goes into the folder of its kind.
- Import with a path from the file itself (`../world/town.js`). When you move a file, change every import of it, and every mention of its path in `tools/` and in this file.
- Private files (`*.local.*`) stay in the top folder of the repo, not in `src/`.

## Adding a new place

1. **Collect sources first.** Official floor plans and maps, OpenStreetMap, public aerial images, then photos. Newer beats older: places get rebuilt. Write down what is known and what is a guess, and ask the owner about the guesses.
2. **Photos are for looking only.** Never put them into the repo or use them as textures. Look for size, order, color and light in them, not for things to copy.
3. **Get the layout right before the looks.** Walls, doors, stairs and floor heights at true size, then walk through it the way a visitor would. Then light and surfaces, then small things, then people.
4. **One area, one folder or file.** Use `src/places/rocket-center/` as the model. Reuse what is there: `litroom.js` (rooms with baked light), `museumdoors.js` (glass doors), `visitors.js` (people), `hallmesh.js` (surfaces).
5. **Connect it.** A name on the map, places the guide can lead to, paths from the nearest street, and a way out again.
6. **Make it a region from the first day.** This is required, not a later improvement: go through "Checklist for every new area" below before you open a pull request. A pull request without it is not ready.
7. **Leave out** logos, real posters, license plates, parcel labels, papers and faces. Plain lettering is fine.

## People

- All names in the game are nicknames. Real names, workplaces, team names and private stories never go into the repo.
- A person's look, habits and lines are made up or approved by the owner.

## Working together

- Start from the newest `main` and merge it into your branch often. The longer a branch waits, the harder it gets.
- Two people or agents never change the same area at the same time. Say in the pull request which files belong to it.
- Fix bugs before adding new things.
- Small pull requests: one place or one fix. Say what changed, what was tested, the numbers before and after, and what is still open.
- Only the owner decides when something is merged into `main`, because that publishes the site.
- Delete the branch after it is merged. Never delete `gh-pages`: it is the website.
- Agents: at most one test browser and one server at a time on the owner's computer, and close them when done.
- "Pages build and deployment: cancelled" on GitHub is normal when a second run for the same version succeeded.

## Mistakes to learn from

- **A doorway needs a hole in every layer.** The planetarium was closed by its outer wall and by the ribs on it, while the inner wall was open. After changing any wall, walk through all doors near it.
- **What hangs overhead must not block the ground.** One box around a big exhibit makes invisible walls. Use several, only where somebody would bump into it.
- **Two surfaces in the same place flicker.** Keep a few millimetres between them, or leave one out.
- **Phones count differently.** Very bright values turn into infinity there and make everything black. The sky is capped for that reason (`src/core/main.js`).
- **Changing the picture size empties the canvas.** Do it right before drawing, or one blank picture shows.
- **Jumping by map is not walking.** Whoever jumps arrives before anything is loaded. Test it for every place.
- **Long searches freeze the game.** Looking for a way is spread over many frames, and a place that can't be reached is the slowest case.
- **Asking the graphics chip makes some browsers wait.** In Firefox every `getQueryParameter` and `readPixels` stops the script until the chip answers. Ask rarely, measure how long an answer takes, and ask less often where it is slow (`src/render/hidden.js`, `src/world/water.js`).
- **What goes through the whole world must rest.** A search through all things in every picture is invisible in Chrome and a tenth of the time in Firefox. Do it in pieces, and begin again only after a while or when somebody has moved (`due()` in `src/render/asleep.js`).
- **A test can be wrong too.** Look at a picture before believing a number, and set everything back between two runs.

## Keeping the game fast

The map keeps growing, and it must still run on a phone. Whatever is added costs nothing until somebody is near it, and nothing again after they have left. Follow these rules for every new building, room or area:

- **Fetch it when somebody comes near.** A new area is a file of its own with its own models, loaded with `import()`. Nothing of it goes into the start of the game. Examples: `src/places/rocket-center/rockethall.js` (the insides of two buildings, one of them room by room).
- **Let it go again.** Whoever walks away frees it: geometries, pictures and bodies. When, is not decided by the area: see "Every new area is a region" below.
- **Draw only what can be seen.** Walls hide a lot, but the graphics chip doesn't know. From inside, the outside is drawn only through windows and doors (`src/places/campus/outlook.js`), and rooms only when a doorway shows them.
- **Three steps of detail.** Far away a plain shape, near by the full one, small things only close up. Many alike things (trees, chairs, cars) are one instanced or merged mesh.
- **Build in small pieces.** Work that takes longer than a few milliseconds is spread over several frames (`rest()` in `museumkit.js`, generators in `guide.js`). No frame may freeze the picture.
- **Light is worked out beforehand.** Rooms get their light from Blender (`node tools/bake_room.mjs <room>`), not from extra lamps. Only the sun casts moving shadows.
- **Reuse materials.** Every new kind of material is another shader, and those are built on a first visit. Make them ready before they are seen (`src/render/firstlook.js`).
- **People's figures come after the start** (`People.made`, `later`, `arrive` in `src/people/people.js`): everybody lives on bare bones until the model is there, and `p.coming` says so. Whatever needs the figure itself (bones, mesh, clothes) asks `p.whenHere(f)`. Nobody gets a figure in plain sight close by.
- **Nothing waits for a shader, and nothing is missing.** On a first visit the browser still has to build them. Until a shader is there, large things wear a plain look in one colour (`src/render/ready.js`). A material whose own colour says nothing, such as water, the sky or a ground whose picture is only a key, needs `plain_` (a colour) or `key_` (turns the key into colours). To see it, start with a browser profile that has never seen the game and jump somewhere at once: no black sky, no holes, no garish stripes.
- **Browsers that can't say when a shader is ready** (no `KHR_parallel_shader_compile`; Firefox is one) build one at a time, the most conspicuous first (`src/render/onebyone.js`). Each one stops the picture for about an eighth of a second there, so every shader saved counts double. Ask for the feature, never for the browser's name.
- **Small files.** Models are packed (`npm run models`), pictures are WebP, and phones get smaller ones.
- **Doors stay shut until the room behind them is there**, so that nobody walks into an empty shell. Whoever is inside can always get out.
- **Walls are known before they are drawn.** After changing a room of the museum run `node tools/museum_solids.mjs`, or the guide leads people through walls.

### Checklist for every new area

Required for every new building, room, street, park or district, whoever makes it. Copy the list into the pull request and tick it off. The sections below explain each point.

**Loading and freeing**

- [ ] It is registered as a region: `regions.add(...)` for the inside of a building, `areas.add(...)` for anything outdoors. A large area is several regions: squares of about 300 m outdoors, single rooms or halls inside.
- [ ] Its code comes with `import()`, its models and pictures are fetched in `load`, and nothing of them is fetched at the start of the game.
- [ ] `load` stops for `await job.rest()`, or the generator for `yield`, wherever it has worked for a few milliseconds.
- [ ] `unload` gives everything back, also after only half of it was loaded: shapes, pictures, sounds, timers and listeners. `areas.add(...)` does this by itself for the groups it was given. What others use as well is told to `lasting()`.
- [ ] It has no distances, timers or memory limits of its own. Those are in `src/core/regionrules.js`.
- [ ] Nothing of it is loaded while one stands where the game starts. Look at `game.regions.list.filter(r => r.state)` in the console there, and compare it with `main`. A long area, such as a street, comes closer to the campus than one thinks: Wynn Drive did this at first, and cost every visitor a tenth of the speed in Firefox.
- [ ] Something simple stands in for it from afar, and the seams to its neighbours show no gap and no step.

**Always in memory, so keep it small**

- [ ] Height of the ground, outlines of the streets, paths, names and places for the guide. Nobody may fall, and the guide and the self-driving car must find their way, before the area is loaded.
- [ ] Streets join the net of `src/roads/roads.js` at the same points as the streets that are there, with the lane's distance from the middle line (`off`), a speed (`v`) and `one` for one-way streets. Traffic lights are in `TOWN` in `src/roads/townlights.js`. The net leaves out points within ten metres of the edge of the ground: a road that runs on into the next ground says `across`.
- [ ] Moving cars and people of its own are made when somebody comes near for the first time, and stand still while nobody is there (`src/vehicles/waycars.js`, `src/people/waywalkers.js`).
- [ ] Lane lines are measured on a picture from above and compared with the game from above before they count as done.

**Drawing**

- [ ] The inside is hidden while nobody can see it (`group.visible = false`).
- [ ] Things of which there are many are instanced or merged, and have a far distance at which they go.
- [ ] Materials that are there are used again. New ones are few, and those with a strange colour of their own have `plain_` or `key_`.
- [ ] Pictures painted once are made with `later()`, `letgo()` or `atlas()`, with a width and height that 4 goes into.

**What then happens by itself**

Don't build these again, and don't add a case for your area to them. They work for every area and know none by name:

| File | What it does |
|---|---|
| `src/core/regions.js`, `src/core/areas.js` | Load what is near, a little in each picture, and free it about a minute after the last visitor has left |
| `src/render/asleep.js` | Takes hidden shapes and pictures off the graphics chip and brings them back before they are seen |
| `src/render/farground.js` | Keeps smaller pictures of ground that is far away |
| `src/render/squeeze.js` | Turns painted pictures into the chip's own formats, a quarter of the size |
| `src/render/hidden.js`, `src/render/sight.js` | Leave out what is behind something else, and shadows nobody sees |
| `src/render/cells.js`, `src/render/plainer.js` | Cut large groups into parts by place, and draw lighter copies further away |
| `src/render/still.js` | Skips the work for things that never move |
| `src/render/warm.js`, `src/render/ready.js`, `src/render/onebyone.js` | Get shaders ready before they are seen, also in Firefox |

If your area is slow although the list is ticked, improve the shared file for everybody. Never write a special rule for one building.

**Proof, in the pull request**

- [ ] `node tools/visits.mjs <address> "<place>"`, also with `--phone`: at most 20 MB more after the third visit than after the first.
- [ ] `await c.speed()` in the area, and on the campus compared with `main`: the campus is no slower and holds no more.
- [ ] Chrome **and** Firefox, at a computer's and a phone's size. Firefox needs more script time for each draw call, so many small meshes hurt there first.
- [ ] One trip with the self-driving car and one with the guide, to the area and back, if it can be reached that way.

### Every new area is a region

`src/core/regions.js` alone decides what is in memory. An area never loads or frees itself, and has no distances or timers of its own. It registers once:

```js
regions.add({ name: 'My place', gap: p => metres, load: async job => {}, unload: () => {}, size: () => MB });
```

- `gap` is the distance from a point, 0 inside. `inside: true` for the inside of a building. Parts of an area, such as rooms, are regions with `within: 'My place'`. The other options are explained at the top of the file.
- `load` works in pieces with `await job.rest()` between them, and gives shapes to the graphics chip with `await job.draw(...)`. It can be stopped at each of these, so `unload` must cope with half an area. `drop()` in the same file takes a group off the chip.
- The world must work without it: ground, paths and walls that guide and people need stay in memory, and stay small.
- **A piece of the outdoors** (streets, houses, trees, a park) goes through `areas.add(...)` in `src/core/areas.js`: a list of spots from which it is seen, and a generator that builds it bit by bit, with a `yield` wherever it may pause. Examples: `src/places/campus/campusareas.js`, `src/places/campus/chargerpark.js`. The insides of the Fitness Center and the café are in `src/places/campus/insides.js`.
- Shapes that several areas use, such as the model of a tree, are told to `lasting()` in `src/core/areas.js`. Without it they lose their points everywhere as soon as one of the areas goes.
- What other files read from an area (paths, names, trunks of trees, the ground under it) is made at the start, not inside the generator.
- The inside of a building only has to be hidden while nobody is near (`group.visible = false`). `src/render/asleep.js` does the rest for every building: shapes and pictures that are hidden and far away leave the graphics chip after a minute and are back before they are seen. It knows no building by name or place, and it has to stay that way (`node tools/asleep_test.mjs`). Signs made with `later()` in `src/render/letgo.js` can be painted again and look the same each time.
- Pictures that are painted once (`later()`, `letgo()`, `atlas()` in `src/render/letgo.js`) go into the graphics chip's own formats by themselves a few seconds later and take a quarter of the room (`src/render/squeeze.js`, `node tools/squeeze_test.mjs`). So use these for every painted picture that is not changed again, with a width and height that 4 goes into, and don't use them for one that is.
- All numbers are in `src/core/regionrules.js`. Change them only with measurements.
- After a change to either file run `node tools/regions_test.mjs`. In the browser `c.regions()` of `tools/check.js` shows what is there and why.

### Limits for a new area

1. **Before anybody comes near:** at most a stand-in that shows from afar: 100 kB to fetch, 5 MB of memory, 5,000 triangles, no more than 5 shaders. The start of the game fetches nothing else of it.
2. **On arrival:** at most 3 MB to fetch, no single file over 1 MB.
3. **While somebody is there:** at most 150 MB of pictures, 60 MB of shapes and 30 MB of script; half of that on a phone.
4. **After leaving:** it all goes after about a minute, and at most 10 MB stay. Distances and time are in `src/core/regionrules.js`.
5. **In one view:** at most 300 draw calls and 1.5 million triangles, shadows included.
6. **Shaders:** at most 10 new ones. Use the materials that are there.
7. **Test it:** `node tools/visits.mjs <address> "<place>"` goes there, leaves and comes back three times, on a computer's screen and with `--phone` on a phone's. After the third time at most 20 MB more may be held than after the first.

## Tests before a pull request

There is no automatic game test, so do these by hand or with a browser script, and write the results in the pull request. Test one thing at a time: one browser, one server. Several at once slow each other down and give wrong numbers.

Start `npm run dev`, open the game and wait until the area has loaded. In the browser's console:

```js
const c = await import('/tools/check.js')
await c.all()                    // frames, longest frame, triangles, memory
await c.walk(x, z, X, Z)         // metres left; under .5 means it got there
await c.leak(x, z)               // goes there and away four times; memory must not add up
```

What to test:

1. **Walking.** Every new door, stair and hallway in both directions, also with the bicycle and skateboard where they are allowed. Walk against walls, rails and glass: they must stop you. Look for invisible walls and for places one can fall through.
2. **The guide.** Ask to be led to each new place from outside, from next door and from far away. Then ask to be led out again.
3. **Arriving early.** Jump to the place with the map right after the start. Nobody may fall, stand in an empty shell or see a blank picture.
4. **Looks.** Pictures from several spots, close and far, at all three times of day. Look for flickering surfaces, gaps, floating things and cut-off signs.
5. **Phone.** The same at phone size with `?touch` at the end of the address, and on a real phone where possible.
6. **Browsers.** Chrome and Firefox. No errors in the console.
7. **Old places.** Visit the campus, the café and the Fitness Center again, not only what is new.
8. **Privacy.** See below. Nothing is pushed before this test is clean.

### The privacy test

The repo and every pushed branch are public, and what was pushed once can't be taken back for sure.

```
npm run build
node tools/privacy.mjs
```

- It searches the files in git, the commit messages since `main` and the built `dist/` for home folders, e-mail addresses, keys, `*.local.*` files and pictures with camera data, which may hold the place where they were taken.
- Put your own words into `private.local.txt`, one on each line: real names, home addresses, room numbers, project and team names. The file stays out of git. Without it the test says that those were not looked for, and then it is not finished.
- Look at the new pictures and signs yourself too: no real people, license plates, papers or room numbers. A script can't see that.
- If it finds something, don't push. Take it out of the commits as well, not only out of the newest files. If it was pushed already, tell the owner at once.

## Measure before and after

Take the numbers on `main` first and then on your branch, on the same computer, in the same place and window size. Put both in the pull request.

| What | How | Goal |
|---|---|---|
| Total size and start code | `npm run build`, then `node tools/size.mjs` (the file explains how to compare) | Start code hardly grows; a new area adds only what it needs |
| Frames a second | `c.speed()`, standing and while turning | 60 on a computer, and no slower than `main` on a phone |
| Longest frame, hitches | `c.speed(15000)` while walking into the new area | No frame over 50 ms; explain any that remain |
| Triangles and draw calls | `c.speed()` at the busiest spot | Inside and in new areas 1 to 2 million triangles at most; on the open campus no more than on `main` |
| Memory near and far | `c.leak(x, z)` | After the second round the numbers stay about the same |
| Memory after leaving | `node tools/visits.mjs` | At most 20 MB more after the third visit than after the first |
| Memory far away | `c.memory()` on the campus right after the start | About the same as on `main` |
| Loading time | From the click on start to the first picture, and from arriving to the area being there; with an empty cache and with a full one | Start no slower than `main` |

If a number gets clearly worse, fix that first, or say in the pull request why it is worth it.

### The benchmark

`tools/benchmark.mjs` takes the numbers of the table "How heavy it is" in the README: loading time, download, frames and the memory that the page and the graphics process really hold. The first lines of the file say how to start it.

- Run it on `main` and on your branch before every pull request that touches `src/`, `public/` or `index.html`, two or three times each, and put both results in the pull request.
- Compare only runs from the same computer with nothing else busy. The memory of the two processes can still differ by 0.2 GB between two runs, so go by the script heap first, and call the others worse only when every run says so.
- A new area must not change the numbers of the campus. If it does, something of it is loaded too early.
- With every release, bring the README's table up to date, with the version and the computer.
- The memory is the footprint that macOS counts (`tools/footprint.mjs`); other systems have no such number yet, and the table says so. Until v0.13.2 it came from `ps`, which counted 0.4 GB of Chrome's own program code into the page, left out most of the graphics memory and jumped by 1 GB whenever the system packed memory away. Don't compare old and new numbers.
- In v0.13.2 the page and the graphics process together hold about 3.6 GB on the campus and 4.0 to 4.5 GB after a visit to the Rocket Center. That is a lot for a phone, so bringing it down is welcome.

For reference, v0.13.0 against v0.12.1: 50.1 MB in total (43.5 before), 3.02 MB of start code compressed (2.86 before), 60 frames a second with 0.5 to 0.9 million triangles in the Rocket Center.
Going to the museum and away four times, Chrome's `heapMB` was 1140, 1167, 1156 and 1176 there, and shaders and textures stayed the same from the second round on. `heapMB` jumps a little between two looks, because the browser cleans up when it likes.
