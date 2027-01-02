import { Hidden } from '../render/hidden.js';
import { Unseen } from '../people/unseen.js';
import { Cycles } from '../vehicles/cycles.js';
import { Own } from '../people/own.js';
import { Breaks } from '../people/breaks.js';
import { TOOLS } from '../people/agent.js';
import { stage, ready, bytes, goesOn } from './loading.js';
import { Guide } from '../player/guide.js';
import { version } from '../../package.json';
import * as THREE from 'three';
import { ahead as shopSigns, built, gone, letgo } from '../render/letgo.js';
import { firstLook } from '../render/firstlook.js';
import { OneByOne } from '../render/onebyone.js';
import { Ready } from '../render/ready.js';
import { still } from '../render/still.js';
import { Warm } from '../render/warm.js';
import { spare } from '../render/spare.js';
import { Regions } from './regions.js';
import { Areas } from './areas.js';
import { insides } from '../places/campus/insides.js';
import { VisitorGate } from '../places/rocket-center/visitorgate.js';
import { Alternate } from '../render/alternate.js';
import { cells, tiles, strips, FarWoods } from '../render/cells.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { Terrain } from '../world/terrain.js';
import { buildGeneric } from '../world/buildings.js';
import { bake, Parked } from '../render/lean.js';
import { newCampus, buildJones, JONES, FRONT, jonesMap } from '../places/campus/jones.js';
import { buildTrees } from '../world/trees.js';
import { newBacklot, Backlot } from '../places/campus/backlot.js';
import { newPondedge, buildPondedge, solidPondedge } from '../places/campus/pondedge.js';
import { newTurtlebank, buildTurtlebank, solidTurtlebank, withBank } from '../places/campus/turtlebank.js';
import { Heron } from '../animals/heron.js';
import { buildLakewalk } from '../places/campus/lakewalk.js';
import { solidStanding } from '../world/standing.js';
import { thud } from '../audio/tone.js';
import { campusAreas } from '../places/campus/campusareas.js';
import { Asleep } from '../render/asleep.js';
import { FarGround } from '../render/farground.js';
import { Readback } from '../render/readback.js';
import { Squeeze } from '../render/squeeze.js';
import { CarLock } from '../vehicles/carlock.js';
import { Unlock } from './unlock.js';
import { LANDING_DOORS } from '../places/town/landing.js';
import { firmPorches, porchParts } from '../places/town/porches.js';
import { slim } from '../render/slim.js';
import { buildWaterways, solidWaterways } from '../world/waterways.js';
import { firm } from '../world/firm.js';
import { posts } from '../world/posts.js';
import { Squirrels } from '../animals/squirrels.js';
import { newRoundabout, buildRoundabout, solidRoundabout } from '../places/campus/roundabout.js';
import { buildSunken } from '../places/campus/sunken.js';
import { SWIRLL, newSwirll, buildSwirll, buildSwirllYard } from '../places/campus/swirll.js';
import { newWestwalk, buildWestwalk } from '../places/campus/westwalk.js';
import { newFrontwalk, buildFrontwalk } from '../places/campus/frontwalk.js';
import { buildGrove } from '../places/campus/grove.js';
import { buildOldTree, isOld } from '../places/campus/oldtree.js';
import { openOuter, treeBlocks, inOld } from '../places/town/outer.js';
import { newSSB, buildSSB, SSB } from '../places/campus/ssb.js';
import { newPlaza, SSB_BACK } from '../places/campus/ssbplaza.js';
import { newNorth, buildNorth, mine, UNION_DOOR } from '../places/campus/northside.js';
import { bayLines } from '../roads/bays.js';
import { openSouth } from '../places/town/south.js';
import { openUfc, joinUfc, growUfc, buildUfc, sheetOf, UFC_IDS, UFC_PLACES } from '../places/campus/ufcmap.js';
import { buildOkt, okt, OKT_DOOR, KING_DOOR } from '../places/campus/okt.js';
import { Lake, Fountain } from '../world/water.js';
import { Physics, soccerBall, STEP } from './physics.js';
import { Traffic, loadCars, evBay, evBay2, make as makeCar } from '../vehicles/traffic.js';
import { Crosswalk } from '../roads/crosswalk.js';
import { GarbageTruck } from '../vehicles/garbage.js';
import { buildBridge } from '../places/campus/bridge.js';
import { People, MAX_PEOPLE, CAST, KINDS, card } from '../people/people.js';
import { early, ahead } from './models.js';
import { Wide } from '../player/wide.js';
import { Passers } from '../people/passers.js';
import { keepClear, ownerTags, treesOffRoads } from '../vehicles/clear.js';
import { Commuter } from '../vehicles/commute.js';
import { Jazz } from '../audio/jazz.js';
import { Bubble } from '../people/bubble.js';
import { Labels } from '../ui/label.js';
import { Rounds } from '../people/rounds.js';
import * as speech from '../people/say.js';
const { slots, tick: soon } = speech;
import { Chat, chatUI } from '../people/chat.js';
import { Errands, agency, TALKS, ring } from '../people/errand.js';
import { Phone } from '../ui/phone.js';
import { Company } from '../people/company.js';
import { newPicnic, Picnic } from '../activities/picnic.js';
import { Chairs } from '../places/midcity/mcbrook.js';
import { Motes, shade, treePath, benchSpot } from '../people/calm.js';
import { Ties } from '../people/ties.js';
import { Graph } from '../people/graph.js';
import { Brains } from '../people/brain.js';
import { store } from './store.js';
import { LastVisit } from './lastvisit.js';
import { Aware } from '../people/aware.js';
import { Agents } from '../people/agent.js';
import { Listen } from '../ui/listen.js';
import { Menu } from '../ui/menu.js';
import { Mind } from '../people/mind.js';
import { Keys } from '../ui/keys.js';
import { sit } from '../people/sit.js';
import { Office } from '../people/office.js';
import { Screens } from '../computer/screens.js';
import { Desk } from '../computer/desk.js';
import { Nessa } from '../animals/nessa.js';
import { mapView } from '../ui/mapview.js';
import { Actions } from '../player/actions.js';
import { Drive } from '../vehicles/drive.js';
import { runTownLights } from '../roads/townlights.js';
import { openWay } from '../places/highway/wynnway.js';
import { openParkway } from '../places/highway/parkway.js';
import { WayCars } from '../vehicles/waycars.js';
import { WayWalkers } from '../people/waywalkers.js'; import { CarMirrors } from '../vehicles/carmirrors.js';
import { Charger } from '../vehicles/charger.js';
import { Fsd } from '../vehicles/fsd.js';
import { Rides } from '../vehicles/owner.js';
import { buildYard, buildBushes, buildRailing, buildGate, buildChargers, buildDumpsters, YardGate, RAIL, NORTH_FENCE, GATE_HEDGES } from '../places/campus/site.js';
import { Player } from '../player/player.js';
import { Character, outlineRes } from '../people/character.js';
import { cut, glaze } from '../render/cut.js';
import { HOLE, SIDE } from '../places/campus/upper.js';
import { openShell } from '../places/campus/floor3.js';
import { clear4 } from '../places/campus/floor4.js';
import { loadNSSTC } from '../places/campus/nsstc.js';
import { GARAGE, GARAGE_PLACES, newLot, buildGarage } from '../places/campus/garage.js';
import { Inside } from '../places/campus/inside.js';
import { touch, Near } from '../player/lite.js';
import { Touch, Spot, ground as hitGround } from '../player/touch.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildGrass, buildShore, buildBeds, Turtles } from '../world/nature.js';
import { Birds } from '../animals/birds.js';
import { toss } from '../people/throw.js';
import { newLanes, buildLanes } from '../roads/lanes.js';
import { RideChat } from '../vehicles/ridechat.js';
import { Tickets } from '../vehicles/tickets.js';
import { lately } from '../people/lately.js';
import { Idle } from './idle.js';
import { greetings } from '../people/greet.js';
import { Senses } from '../people/senses.js';
import { FloorPanel } from '../ui/panel.js';
import { Coffee } from '../activities/coffee.js';
import { Towels } from '../world/towels.js';
import { CoffeeRuns } from '../people/coffeeruns.js';
import { Hub } from '../places/campus/hub.js';
import { Trash } from '../world/trash.js';
import { RoomLights } from '../places/campus/meetroom.js';
import { SharedOffice, board } from '../places/campus/sharedoffice.js';
import { openBed, fillBed } from '../places/campus/balloons.js';
import { Satchel } from '../people/satchel.js';
import { newTurnLanes } from '../roads/turnlanes.js';
import { newWright, buildWright } from '../places/campus/wright.js';
import { openPark, joinPark, buildPark, PARK_PLACES } from '../places/campus/chargerpark.js';
import { ACU, newAcu, buildAcu, ACU_PLACES } from '../places/town/acu.js';
import { newTrack, trackKerb, TRACK_PLACES } from '../places/campus/track.js';
import { newOptics, buildOptics, OPTICS, MATERIALS } from '../places/campus/optics.js';
import { findPlace, asOkt } from '../ui/findplace.js';
import { newHawk, buildHawk } from '../places/campus/hawk.js';
import { newJunction, buildJunction } from '../places/campus/junction.js';
import { OfficeDay } from '../people/officeday.js';
import { clearPaths } from '../world/clearpaths.js';
import { newLibraryWalk, buildLibraryWalk } from '../places/campus/librarywalk.js';
import { newFront, buildFront } from '../places/campus/garagefront.js';
import { GarageCars } from '../vehicles/garagecars.js';
import { UfcLife } from '../people/ufclife.js';
import { openWest, joinWest, buildWest, WEST_IDS, WEST_PLACES } from '../places/town/westmap.js';
import { PANES } from '../places/rocket-center/rocketcenter.js';
import { useWarm } from '../places/rocket-center/detail.js';
import { Grounds } from '../places/rocket-center/grounds.js';
import { openEast, buildEast, inHouse, EAST_PLACES } from '../places/town/eastmap.js';
import { OPEN } from '../render/realstuff.js';
import { openMidcity, joinMidcity, Midcity, Both, MIDCITY_PLACES } from '../places/midcity/midcity.js';
import { Golf, golfSolid } from '../activities/golf.js';
import { levelGolf } from '../activities/golffield.js';
import { Climbing } from '../activities/climbing.js';
import { newHolmes } from '../places/campus/holmes.js';
import { FitRoom } from '../places/campus/fitroom.js';
import { inFit, roomY } from '../places/campus/fitroute.js';
import { newCtc, back } from '../places/campus/ctc.js';
import { RocketHall, centerHouses, hallSpot, centerY, inCenter } from '../places/rocket-center/rockethall.js';
import { CafeRoom, CAFE_PLACES, cafeY, cafeSpot, inCafe } from '../places/campus/cafe.js';
import { Outlook, nsstcHouse, gymHouse } from '../places/campus/outlook.js';
import { Canteen } from '../activities/canteen.js';
import { within as fitInside, shell as fitShell } from '../places/campus/fitness.js';
import { openSparkman, joinSparkman, buildSparkman, liveSparkman } from '../places/campus/sparkman.js';
import { openCampusRoads, joinCampusRoads, buildCampusRoads } from '../places/campus/campusroads.js';
import { Afar } from '../render/afar.js';
import { pass, ready as carsReady, SHADE } from '../render/herd.js';
import { level, shadows, rooms as dimRooms, lit as shadowed } from '../render/sight.js';
import { distant, ground as plainGround, people as plainPeople, restore, sets as plainSets } from '../render/plainer.js';
import { Yoga } from '../people/yoga.js';
import { Workout } from '../activities/workout.js';
import { FitCourt, levelCourt, nameCourt, COURT_PLACES } from '../places/midcity/fitcourt.js';
document.getElementById('version').textContent = `v${version}`;

const $ = id => document.getElementById(id), canvas = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = !!import.meta.env.DEV !== /[?&]shaders/.test(location.search);      // asking a program for its errors makes the page wait up to 30 ms for it: only while developing. ?shaders turns it round
 } catch (e) {      // no graphics chip, or the browser may not use it
  const m = document.createElement('p'); m.id = 'no3d'; m.setAttribute('role', 'alert'); m.textContent = 'Your browser can’t show 3D right now. Turn on “graphics acceleration” (or “hardware acceleration”) in its settings and restart it, or try another browser or device.'; $('loading').replaceChildren(m); throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.debug.checkShaderErrors = import.meta.env.DEV;      // asking after every program how it went makes the page wait for the chip each time
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const spared = spare(renderer);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .1, 4000);
const U = { uTime: { value: 0 }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, amb: { value: new THREE.Color() } }; const dress = new Ready(renderer, U);

const sun = new THREE.DirectionalLight(); sun.castShadow = true; const SHADOW = touch ? 2048 : 4096, REACH = touch ? 60 : 95; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -.0003;
function thinShadow() { const M = sun.shadow.map = new THREE.WebGLRenderTarget(SHADOW, SHADOW, { format: THREE.RedFormat, generateMipmaps: false }), D = M.depthTexture = new THREE.DepthTexture(SHADOW, SHADOW, THREE.UnsignedIntType); D.format = THREE.DepthFormat; D.compareFunction = THREE.LessEqualCompare; D.minFilter = D.magFilter = THREE.LinearFilter; sun.shadow.camera.updateProjectionMatrix(); }      // as three.js would make it, but only the depth is ever read, so its color layer is as thin as it gets
{ const S = renderer.shadowMap, go = S.render; S.render = function (l, ...a) { const out = S.without?.filter(o => o.visible); if (out) { S.without = null; for (const o of out) o.visible = false; try { return S.render(l, ...a); } finally { for (const o of out) o.visible = true; } } if (!sun.shadow.map && S.enabled && (S.autoUpdate || S.needsUpdate) && l.includes(sun)) thinShadow(); return go.call(this, l, ...a); }; }
 sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 700 }); sun.shadow.camera.layers.enable(Math.log2(SHADE));
const hemi = new THREE.HemisphereLight(0xbfd8f2, 0x5a5a3a, .5); scene.add(sun, sun.target, hemi); scene.onBeforeRender = (r, s, c) => { pass.mirror = c.userData.mirror === true; pass.eye.setFromMatrixPosition(c.matrixWorld); }; scene.onAfterRender = restore;
// The sun's disc is brighter than a half-float can hold. Many phone chips store that as infinity, which spreads
// through the environment map and turns everything it lights black. The cap leaves room to add four texels together.
const sky = new Sky(), OUT = 'gl_FragColor = vec4( texColor, 1.0 );'; if (!sky.material.fragmentShader.includes(OUT)) console.error('Sky shader changed: the brightness cap is missing');
sky.material.fragmentShader = sky.material.fragmentShader.replace(OUT, 'gl_FragColor = vec4( min( texColor, vec3( 16000.0 ) ), 1.0 );'); sky.scale.setScalar(3500); sky.material.plain_ = 0x9fb4c8; scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene(); let env;
const TIMES = [      // each a step darker than the one before, in the shade as well
  { name: 'Morning', el: 34, az: 118, c: 0xfff1dc, i: 5.1, amb: [.50, .64, .82], fog: 0xa9c0d2, env: .37, tur: 2.2, ray: 1.1, exp: .5 },
  { name: 'Golden hour', el: 9, az: 252, c: 0xffb469, i: 3.0, amb: [.50, .47, .52], fog: 0xcdb193, env: .8, tur: 5, ray: 2.2, exp: .8 },
  { name: 'Dusk', el: 2.2, az: 262, c: 0xff7d45, i: .9, amb: [.24, .26, .40], fog: 0x66677f, env: 1.5, hemi: 1.1, tur: 6, ray: 3, exp: .95 },
];
let time = 0, lit = null;
function setTime(n) {
  time = n % TIMES.length; const t = TIMES[time], el = THREE.MathUtils.degToRad(t.el), az = THREE.MathUtils.degToRad(t.az);
  U.sun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  sun.color.set(t.c); sun.intensity = t.i; U.sunC.value.set(t.c).multiplyScalar(t.i); U.amb.value.setRGB(...t.amb);
  hemi.intensity = t.hemi ?? t.i * .12; scene.fog = new THREE.Fog(t.fog, 180, 1500); renderer.toneMappingExposure = t.exp;
  const u = sky.material.uniforms; u.rayleigh.value = t.ray; u.mieCoefficient.value = .004 * t.tur / 2; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(U.sun.value);
  env?.dispose(); skyScene.add(sky); env = pmrem.fromScene(skyScene, 0, .1, 5000); scene.add(sky); scene.environment = env.texture; scene.environmentIntensity = t.env; OPEN.eye = t.exp; lit?.(t.exp);
}

const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { bytes(performance.getEntriesByName(i.src)[0]?.decodedBodySize || 0); ok(i); }; i.onerror = no; i.src = src; });
const campus = Promise.all([
  fetch('data/world.json').then(r => r.json()), fetch('data/height.bin').then(r => r.arrayBuffer()), img('data/aerial.jpg'), img('data/surface.png'), fetch('data/outer.json').then(r => r.json()), fetch('data/south.json').then(r => r.json()), fetch('data/ufc.json').then(r => r.json()), fetch('data/west.json').then(r => r.json()), fetch('data/east.json').then(r => r.json()), fetch('data/sparkman.json').then(r => r.json()), fetch('data/wright.json').then(r => r.json()), fetch('data/park.json').then(r => r.json()), fetch('data/midcity.json').then(r => r.json()), fetch('data/wynnway.json').then(r => r.json()), fetch('data/parkway.json').then(r => r.json()), fetch('data/parklanes.json').then(r => r.json())]); const nsstcShade = new THREE.TextureLoader().loadAsync('models/nsstc_ao.webp'), needed = Promise.all([early(['nsstc', 'cars', 'figure', 'skulls', 'nessa']), nsstcShade]);
const [world, hbuf, photo, laser, outer, south, ufc, west, east, spark, streets, park, midcity, wynnway, parkway, parklanes] = await campus; needed.then(() => ahead([...new Set(['atlas', 'volt', 'pixel', 'token', ...KINDS, ...CAST])].map(n => 'people/' + n)));      // the people come while the campus is being built, and nobody waits for them (src/people/people.js)
const [ground, aerialImg, surface] = openSouth(world, openOuter(world, new Float32Array(hbuf), photo, laser, outer), south); await openUfc(world, ufc); await openEast(world, ufc, east); newCtc(world, ufc); newOptics(world); newAcu(world); newTrack(world, ground); newLot(world, ground); newSSB(world); newPlaza(world); newNorth(world); treesOffRoads(world); treePath(world);
newCampus(world); newPicnic(world); newBacklot(world, ground); newFrontwalk(world); newTurtlebank(world, ground); newPondedge(world, ground); newRoundabout(world); newWestwalk(world); newLanes(world); newTurnLanes(world); newWright(world); newFront(world); newHawk(world, ground); newJunction(world); newHolmes(world); newSwirll(world); clearPaths(world); newLibraryWalk(world); await openWest(world, west); await openSparkman(world, spark, west); await openCampusRoads(world, streets); await openPark(world, park); openWay(world, midcity, wynnway); openParkway(world, midcity, parkway, parklanes); await openMidcity(world, midcity, touch); levelCourt(midcity); levelGolf(midcity); const aerial = letgo(new THREE.Texture(aerialImg)); aerial.colorSpace = THREE.SRGBColorSpace; aerial.flipY = false; aerial.anisotropy = 8; aerial.needsUpdate = true;
const terrain = new Terrain(world, ground, aerial, surface); joinUfc(terrain, world, ufc, touch); joinWest(terrain, world, west, touch); joinCampusRoads(terrain, world, streets, touch); joinPark(terrain, world, park, touch); joinSparkman(terrain, world, spark, touch); await joinMidcity(terrain, world, midcity); scene.add(terrain.mesh);
await stage('Building NSSTC'); const NSSTC = 87457193, nsstc = await loadNSSTC(nsstcShade).then(async m => (clear4(m, await (await fetch('data/nsstc_inside.json')).json()), m)), hole = cut(nsstc, HOLE), side = glaze(nsstc, SIDE), bed = openBed(nsstc, await (await fetch('data/nsstc_inside.json')).json()), top3 = openShell(nsstc, ...await Promise.all(['inside', 'floor3'].map(async k => (await fetch(`data/nsstc_${k}.json`)).json()))), others = buildGeneric(world.buildings, new Set([NSSTC, JONES, SSB, ...mine, ...okt, SWIRLL, GARAGE, OPTICS, MATERIALS, ACU, ...UFC_IDS, ...WEST_IDS, ...east.buildings.map(b => b.id)])); others.add(buildJones(), buildSwirll(), buildOptics(terrain, world), buildAcu(terrain, touch)); const around = buildUfc(terrain, touch); scene.add(around); others.add(around.userData.solid, trackKerb(terrain)); { const g = buildEast(terrain, world, U, touch); scene.add(g); around.userData.next = g; } { const g = buildGarage(terrain, touch); scene.add(g); others.add(g.userData.solid); }
scene.add(nsstc, others, touch ? treeBlocks(world.trees.filter(t => inOld(t) && !isOld(t) && !t.pine && !t.own), terrain, U, touch, [160, 160]) : buildTrees(world.trees.filter(t => inOld(t) && !isOld(t) && !t.pine && !t.own), terrain, U), buildOldTree(world, terrain, U, touch));
await stage('Laying out the SSB plaza'); const plazaTrees = world.trees.slice(), north = buildNorth(terrain, touch); others.add(buildSSB()); scene.add(north, treeBlocks(world.trees.filter(t => !inOld(t) && !t.pine && !t.east && !t.own), terrain, U, touch));
await stage('Building King Technology Hall'); const hall = buildOkt(terrain, touch); scene.add(hall, bayLines(terrain, world)); const picnic = new Picnic(terrain, scene), backlot = new Backlot(terrain, scene, picnic), frontwalk = buildFrontwalk(terrain, U); scene.add(frontwalk); const pondedge = buildPondedge(terrain, world), turtlebank = scene.add(buildTurtlebank(terrain)).children.at(-1), lakewalk = scene.add(buildLakewalk(terrain)).children.at(-1), waterways = buildWaterways(terrain, U); scene.add(pondedge, waterways); const roundabout = buildRoundabout(terrain), westwalk = buildWestwalk(terrain, U), swirll = buildSwirllYard(terrain, U); scene.add(swirll); scene.add(roundabout, westwalk);
const bushes = buildBushes(terrain, GATE_HEDGES), yard = buildYard(terrain), railing = buildRailing(withBank(terrain), RAIL), fence = buildRailing(terrain, NORTH_FENCE), gate = buildGate(terrain), bridge = buildBridge(terrain.deck, terrain), bins = buildDumpsters(terrain), chargers = buildChargers(terrain, [0, 1, 2].map(evBay)); { const more = buildChargers(terrain, [0, 1, 2].map(evBay2)); chargers.add(more); chargers.userData.posts.push(...more.userData.posts); } scene.add(bridge, chargers, bins, yard, railing, fence, gate, bushes);
const lakes = world.water.map(w => new Lake(w, w.name === 'Duck Pond' ? withBank(terrain, true) : terrain, U, touch || w.small ? 512 : 1024)); lakes.forEach(l => { scene.add(l.mesh); if (!touch) l.watch(renderer); });
const pool = lakes[world.water.findIndex(w => w.small)], duck = lakes[world.water.findIndex(w => w.name === 'Duck Pond')];
const fountains = [[74.4, 114.4], [79.3, 252.9], [54, 2]].map(([x, z]) => new Fountain(duck, x, z, U)); fountains.push(new Fountain(lakes.find(l => l !== duck), 93, -228, U)); fountains.forEach(f => scene.add(f.mesh));
const grass = buildGrass(terrain, U, touch ? 26000 : 70000), shore = buildShore(world.water, terrain); scene.add(grass, growUfc(terrain, U, touch ? 26000 : 70000, grass), shore, buildBeds(terrain), buildGrove(world, terrain, U, grass));
const turtles = new Turtles(duck, scene, withBank(terrain, true)), heron = new Heron(scene, duck.level);
const apron = new THREE.Mesh(new THREE.RingGeometry(380, 3000, 64), new THREE.MeshStandardMaterial({ color: 0x4c5a31, roughness: 1 })); apron.rotation.x = -Math.PI / 2; apron.position.set(-20, -9, 5); scene.add(apron); const town = buildWest(terrain, world, west, U, touch, grass); scene.add(town); const ramps = buildSparkman(terrain, world, spark, U, touch); scene.add(ramps); const campusroads = buildCampusRoads(terrain, world, streets, U, touch); scene.add(campusroads); const ballpark = buildPark(terrain, world, park, U, touch); scene.add(ballpark); const midtown = new Midcity({ terrain, world, data: midcity, U, touch, grass, scene, say: t => guide.say(t) }); nameCourt(world);
await stage('Making the ground solid'); const rooted = world.trees.filter(t => !t.later), sunken = buildSunken(nsstc, terrain); scene.add(sunken); const physics = await Physics.create(terrain, [nsstc, sunken, others, yard, railing, fence, gate, bridge, chargers, bins, north, frontwalk.userData.solid, ...hall.userData.solid, campusroads.userData.solid, golfSolid()], rooted, lakes, scene), player = new Player(scene, terrain, physics, lakes); midtown.physics = physics; picnic.solid(physics); backlot.solid(physics); backlot.ready(); solidPondedge(pondedge, physics.world, RAPIER); solidTurtlebank(turtlebank, physics.world, RAPIER); physics.standing = solidStanding(physics, RAPIER, rooted); firm(physics.world, RAPIER); posts(physics, RAPIER); for (const [x, y, z, w, h, d] of lakewalk.userData.solids) physics.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z)); player.knock = thud; solidWaterways(waterways, physics.world, RAPIER); solidRoundabout(roundabout, physics.world, RAPIER); solidRoundabout(westwalk, physics.world, RAPIER); solidRoundabout(swirll, physics.world, RAPIER); scene.add(buildLanes(terrain, world, physics), buildWright(terrain, physics), buildFront(terrain, physics));
await stage('Parking the cars'); await loadCars();
await stage('Furnishing the rooms'); const indoors = player.indoors = await Inside.load(scene, physics); lit = e => indoors.light(e); lit(TIMES[time].exp); grass.userData.rooms(indoors.rooms());
let farwoods = null; if (!touch) { farwoods = new FarWoods(scene); tiles(240, terrain.mesh, ...terrain.mesh.children); { const all = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && (/^(bay lines|Lane paint|street lines)/.test(o.name) || /^(Streets east|Sparkman Drive south)/.test(o.parent.name))) all.push(o); }); strips(300, ...all); } cells(24000, ...scene.children.filter(o => o !== grass && o !== nsstc && o !== indoors.group && !o.isInstancedMesh)); }
else { tiles(240, terrain.mesh, ...terrain.mesh.children); cells(60000, ...scene.children.filter(o => o !== grass && o !== nsstc && o !== indoors.group && !o.isInstancedMesh)); }      // phones: only the ground and the largest sets, since every part is one more draw call
dimRooms(indoors.group, s => outlook.shows(s)); level(...scene.children.filter(o => o !== terrain.mesh && o !== nsstc && o !== indoors.group)); plainGround(terrain.mesh); plainSets(...scene.children.filter(o => o !== grass && o !== nsstc && o !== indoors.group));
still(around, around.userData.next, hall, town, ramps, campusroads, ballpark, others, nsstc, ...scene.children.filter(g => g.children[0]?.isLOD));
await carsReady(); const yardGate = new YardGate(yard, physics), traffic = new Traffic(world, terrain, physics, scene, touch ? 8 : 10), townlit = runTownLights(traffic), crosswalk = new Crosswalk(scene, terrain, physics, traffic), ramplife = liveSparkman(terrain, traffic, scene, ramps, makeCar, touch), hawk = buildHawk(terrain, physics, traffic, scene), crossing = buildJunction(terrain, scene), libwalk = scene.add(buildLibraryWalk(terrain)), truck = traffic.truck = new GarbageTruck(scene, terrain, physics, traffic, bins);
if (touch) { shore.castShadow = false; for (const f of [traffic.fleet, ...traffic.lots]) { f.wheels.forEach(m => m.castShadow = false); Object.values(f.sets).flat().forEach(m => m.castShadow &&= !!m.material.clearcoat); } }   // only car bodies cast shadows
const near = touch ? [new Parked(traffic.lots, scene, 70), new Near([shore], 50), new Near(bushes.children, 80)] : [new Parked(traffic.lots.filter(l => !l.far), scene, 900), new Parked(traffic.lots.filter(l => l.far), scene, 260)];
for (const g of [railing, fence, gate, bridge]) bake(g); bake(chargers, chargers.userData.posts.flatMap(p => [p.plug, p.hook])); bake(yard, yard.userData.gate.leaves.map(l => l.p));
const ballAt = (x, z, y = -99) => { const m = soccerBall(); m.position.set(x, terrain.floorAt(x, z, y) + .5, z); return physics.add(m, .13, { density: 45, bounce: .62, buoy: 3, kick: true }); };
await stage('Getting you dressed'); player.setCharacter(await Character.load('figure'));
const spawn = (...a) => player.place(...a);
let playing = false;
const PLACES = [['NSSTC front parking lot', -92, -116.5, -110, -138], ['UAH main entrance', 17.5, -98, 28.5, -108.5], ['Duck Pond', 20, 60, 60, 90], ['NSSTC front entrance', -114.6, -126, -115.6, -139], ['NSSTC back entrance', -70.5, -184.6, -84, -186.1], ['NSSTC northwest entrance (2nd floor)', -114.1, -169, -114.4, -161.4], ['Generator yard gate', -56.8, -183.2, -61, -183.45], ['Skull table', -118.4, -129.6, -118.6, -134], ['SSB EV chargers', 257, -199.5, 270, -203], ['SSB south lot', 258, -98, 268, -108], ['Jones Engineering Building', ...FRONT], ['Holmes Avenue bridge', 126, -343, 160, -366], ['Turtle railing', 52.5, -63.4, 52.5, -56], ['North lake', 38, -190, 90, -190], ['Shelby Center', 205, -285, 250, -320], ['SSB back plaza', ...SSB_BACK], ['Charger Union', ...UNION_DOOR], ...ACU_PLACES, ...TRACK_PLACES, ['Technology Hall front entrance', ...OKT_DOOR], ['Technology Hall back lot', -300, 474, -262, 484], ['Shelbie King Hall', ...KING_DOOR]];
{ const t = shade(world, (x, z) => terrain.heightAt(x, z)), [a] = t.spots, c = Math.cos(a.h), s = Math.sin(a.h); PLACES.splice(1, 0, ...PLACES.splice(PLACES.findIndex(p => p[0] === 'Technology Hall front entrance'), 1), ['Paradox’s tree', a.x - s * 2.6 + c * 2.6, a.z - c * 2.6 - s * 2.6, a.x, a.z], ['Lakeside tables', 98.5, 19.5, 108, 31]); PLACES.push(['SWIRLL', -203.8, -231, -218, -227], ...UFC_PLACES, ...CAFE_PLACES, ...GARAGE_PLACES, ...WEST_PLACES, ...MIDCITY_PLACES, ...COURT_PLACES, ...EAST_PLACES, ...PARK_PLACES); }      // in front of it and to the side, looking at whoever sits there
const boxes = new WeakMap(), inside = (p, x, z) => { let k = boxes.get(p), c = false; if (!k) boxes.set(p, k = [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]); if (x < k[0] || x > k[1] || z < k[2] || z > k[3]) return false; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const by = (o, x, z) => { const b = o.bounds ||= [0, 1].flatMap(k => [Math.min(...o.pts.map(p => p[k])), Math.max(...o.pts.map(p => p[k]))]); return x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]; };      // asked for every step of every path: first the box round a building, then its outline
// The buildings by square of 32 m, each in every square its box reaches into (2.3 m wider): `open` is asked for every metre of every way on foot, and going through all buildings of the map each time froze the game when a way was looked for.
let squares = null; const NONE = [], nearby = (x, z) => { const B = world.buildings; if (!squares || squares.n !== B.length) { const m = new Map(); for (const o of B) { by(o, 0, 0); const b = o.bounds; for (let i = Math.floor((b[0] - 2.3) / 32); i <= Math.floor((b[1] + 2.3) / 32); i++) for (let j = Math.floor((b[2] - 2.3) / 32); j <= Math.floor((b[3] + 2.3) / 32); j++) { const k = i * 4096 + j; m.get(k)?.push(o) || m.set(k, [o]); } } squares = { n: B.length, m }; } return squares.m.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) || NONE; };
const open = (x, z, path) => { if (!terrain.inside(x, z, 10)) return false;
  if (x > -130 && x < -121 && z > -137 && z < -116.5) return false;   // stairs and retaining walls
  const close = nearby(x, z).filter(o => { const b = o.bounds; return x > b[0] - 2.3 && x < b[1] + 2.3 && z > b[2] - 2.3 && z < b[3] + 2.3; });
  for (const [a, b] of [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]]) if (close.some(o => by(o, x + a, z + b) && inside(o.pts, x + a, z + b)) || inHouse(x + a, z + b) || physics.lakeAt(x + a, z + b)) return false; if (picnic.hit(x, z)) return false; if (path) return true; if (x > -67.5 && x < -59 && z > -188.2 && z < -176.6) return false; return !traffic.parked.some(c => Math.hypot(c.x - x, c.z - z) < 3) && !world.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.1); };
// Land on the nearest open, dry spot to the one asked for.
const landing = (x, z) => {
  if (roomY(x, z) !== undefined || cafeSpot(x, z) || hallSpot(x, z)) return [x, z];      // a room of the fitness center or a spot in the café, which have floors of their own
  let best = null; for (let r = 0; r < 160 && !best; r += 1.5) for (let i = 0, n = Math.max(1, Math.round(r * 2)); i < n; i++) { const a = i / n * 6.283, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (open(X, Z)) { best = [X, Z]; break; } } return best;
};
function travel(x, z, tx, tz) {
  if (grounds?.wait(x, z, () => travel(x, z, tx, tz), tx === undefined ? undefined : [tx, tz])) return null; guide?.stop(); const best = landing(x, z);
  if (best) spawn(best[0], best[1], tx === undefined ? player.yaw : Math.atan2(best[0] - tx, best[1] - tz)); return best;
}
let grounds = null, guide = null, thumbs = null, seek = null; const showMap = on => { seek?.clear(); if (on && nessa.driven) nessa.be(player); if (on && !$('map').classList.contains('big')) mapView.open(player.pos); $('map').classList.toggle('big', on); $('travel').hidden = !on; $('walkto').textContent = drive.on ? 'Drive there (FSD)' : 'Walk there'; { const I = $('seek'); if (I) { I.placeholder = drive.on ? 'Search where to drive' : 'Search a room or place'; I.setAttribute('aria-label', I.placeholder); } } document.body.classList.toggle('mapping', on); if (on && drive.on) (window.requestIdleCallback || setTimeout)(() => fsd.net()); /* the roads as self-driving knows them take a tenth of a second to lay out the first time: now, while the map is read, and not when a place is chosen */ if (on) { document.exitPointerLock?.(); thumbs?.reset(); } };
const startAt = i => { if (grounds?.wait(...PLACES[i].slice(1, 3), () => startAt(i), PLACES[i].slice(3, 5))) return; travel(...PLACES[i].slice(1)); player.intro = !playing; if (!playing) player.heading += 2.7; };
PLACES.forEach(([name], i) => { document.querySelector('#at select').add(new Option(asOkt(name), i)); const b = document.createElement('button'); b.textContent = asOkt(name); b.onclick = () => { startAt(i); showMap(false); canvas.focus(); }; document.querySelector('#travel .places').append(b); });
const seekStart = findPlace({ box: $('at'), id: 'seekat', select: document.querySelector('#at select'), flat: PLACES.map(([name]) => ({ name })), hint: () => '', close: () => {}, choose: i => { document.querySelector('#at select').value = i; startAt(i); seekStart.clear(true); $('go').focus(); } });
document.querySelector('#at select').onchange = e => startAt(+e.target.value);
$('map').onclick = e => { const r = $('map').getBoundingClientRect(); if (!$('map').classList.contains('big')) { if (touch) showMap(true); return; } const A = terrain.all, [mx, my] = mapView.at(e, r), x = A.x0 + mx / 1080 * A.w, z = A.z0 + my / 1080 * A.d; if (mapView.moved) return; if (drive.on) { showMap(false); return fsd.spot(x, z, () => travel(x, z)); } travel(x, z); showMap(false); canvas.focus(); };
const modeButtons = [...document.querySelectorAll('#modes button')]; player.onMode = m => modeButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); player.onMode('walk'); modeButtons.forEach(b => b.onclick = () => { player.setMode(b.dataset.mode); canvas.focus(); });
startAt(0); setTime(0);
await stage('Waking everybody up'); const people = await People.load(player.rig.root, scene, world, terrain, physics, traffic, open, indoors); traffic.people = people; midtown.meet(people); const commuter = traffic.guest = new Commuter(scene, world, physics, traffic, people.cast.find(p => p.kind === 'token'));
player.floor_ = (x, z) => roomY(x, z) ?? cafeY(x, z) ?? centerY(x, z); guide = new Guide(player, people, indoors, traffic, PLACES, landing);
{ const S = $('where'), all = [['Rooms in NSSTC', guide.rooms], ['Offices and labs, up to the door', guide.offices], ['Second floor: rooms', guide.rooms2], ['Second floor: offices and labs, up to the door', guide.offices2], ['Third floor: rooms', guide.rooms3], ['Fourth floor: rooms', guide.rooms4], ['Around campus', guide.places]], flat = []; for (const [label, list] of all) { const g = document.createElement('optgroup'); g.label = label; for (const t of list) { g.append(new Option(asOkt(t.name), flat.length)); flat.push(t); } if (list.length) S.append(g); }
  const go = how => { if (how === 'walk' && drive.on) { showMap(false); canvas.focus(); fsd.go(flat[+S.value]); if (playing) lock(); return; } guide[how](flat[+S.value]); showMap(false); canvas.focus(); if (playing) lock(); }; $('jumpto').onclick = () => go('jump'); $('walkto').onclick = () => go('walk');
  const kinds = new Map(all.flatMap(([label, list]) => list.map(t => [t, label.split(/[:,]/)[0]]))); seek = findPlace({ box: $('goto'), select: S, flat, hint: t => kinds.get(t), go, close: () => { showMap(false); canvas.focus(); } }); }
let saved = null; try { saved = localStorage.getItem('people'); } catch {}
// How fast you walk and run, on the start screen and in the pause menu.
const paces = [...document.querySelectorAll('.pace')], pace = k => { player.pace = k; for (const s of paces) { s.querySelector('input').value = k; s.querySelector('output').textContent = k === 1 ? 'Normal' : `${k}×`; } try { localStorage.setItem('pace', k); } catch {} };
{ let k = 1; try { k = +localStorage.getItem('pace') || 1; } catch {} pace(Math.min(2, Math.max(.6, k))); for (const s of paces) s.querySelector('input').oninput = e => pace(+e.target.value); }
const sliders = [...document.querySelectorAll('.people:not(.pace)')], crowd = n => { people.setCount(n); for (const s of sliders) { s.querySelector('input').value = n; s.querySelector('output').textContent = n ? `${n} + friends` : 'Nobody'; } try { localStorage.setItem('people', n); } catch {} };
sliders.forEach(s => { const i = s.querySelector('input'); i.max = MAX_PEOPLE; i.oninput = () => { crowd(+i.value); if (paused) tick(0); }; });

const bubble = new Bubble($('talk')), office = new Office(indoors, people, scene, touch), nessa = await stage('Finding Nessa').then(() => Nessa.load(scene, indoors));
// What can be done with things: src/player/actions.js. Cars: src/vehicles/drive.js.
const relock = () => { if (!touch && playing && !paused && !typing() && !mapOpen()) { canvas.focus(); lock(); } }, acts = new Actions({ player, camera, idle: () => !playing || paused || typing() || mapOpen() || !!people.talk || drive.on || !!drive.fading || nessa.driven || desk.still, unlock: () => { if (document.pointerLockElement) document.exitPointerLock(); }, back: relock }); acts.busy = () => !playing || paused || typing() || mapOpen(); addEventListener('keydown', e => { if (playing && !paused && keys.key_(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
const labels = new Labels(physics.world, camera), rounds = new Rounds(people, indoors, player);
const mirrors = new CarMirrors({ renderer, scene, touch }), charger = new Charger(chargers.userData.posts, traffic, t => drive.say(t, 6)), drive = new Drive({ mirrors, player, traffic, physics, terrain, scene, people, commuter, indoors, guide, charger, touch, parked: { rows: near.filter(n => n instanceof Parked).flatMap(n => n.rows), set x(v) { for (const n of near) if (n instanceof Parked) n.x = v; } }, renderer, cat: nessa, critters: () => turtles.list, busy: () => mapOpen() });
acts.add(p => drive.actions(p));
const fsd = new Fsd({ drive, traffic, terrain, world, physics, people, guide, player, touch, places: () => guide.places, unlock: () => { if (document.pointerLockElement) document.exitPointerLock(); }, back: relock, still: () => typing() || mapOpen() });
drive.walk = t => acts.open({ title: t.name, at: { x: player.pos.x, y: player.pos.y + 1, z: player.pos.z }, r: 1, actions: [{ label: 'Walk me there', run: () => guide.walk(t) }, { label: 'I will find it', run: () => {} }] });
traffic.way = new WayCars({ world, terrain, physics, scene, traffic, touch, drive }); const tagCars = ownerTags(scene, traffic.parked, commuter, card, terrain), rolling = []; const allCars = () => { rolling.length = 0; for (const c of traffic.moving) if (c.on !== false) rolling.push(c); rolling.push(...traffic.way.near(700)); for (const c of drive.left) rolling.push(c); if (commuter.on && commuter !== drive.car) rolling.push(commuter); if (traffic.visitors) rolling.push(...traffic.visitors); if (drive.on) rolling.push({ x: drive.x, y: drive.y, z: drive.z, h: drive.h, kind: drive.car.kind }); return rolling; };
acts.add(p => charger.actions(p)); acts.add(p => backlot.actions(p)); const jazz = new Jazz({ player, driving: () => drive.on }); acts.add(p => jazz.actions(p)); let chairs; acts.add(p => (chairs ||= new Chairs(terrain, picnic.company, s => picnic.taken(s))).actions(p));
acts.add(p => nessa.driven || !nessa.near(p) ? null : { title: 'Nessa', hint: 'play with Nessa', at: { x: nessa.pos.x, y: nessa.pos.y + .25, z: nessa.pos.z }, r: .35, actions: [{ label: 'Pet her', when: () => nessa.state !== 'leap', run: () => nessa.use(player.pos) }, { label: 'Roll the ball', run: () => nessa.play(player.pos, player.yaw) }, { label: 'Be Nessa', run: () => nessa.be(player) }] });
// COMPUTERS GO HERE: acts.add(p => { const list = computerActions(p); return list && { title: 'Computer', at: { x, y, z } of its screen, actions: list }; });
drive.invite = q => menu.order(q, 'Hop in, I’ll give you a ride.', { k: 'follow' }, ['Sure, coming!', 'Oh nice, thanks!', 'Shotgun!']);
const interact = () => desk.still ? desk.use() : drive.on ? drive.out() : people.talk ? people.next() : nessa.driven ? nessa.use(player.pos) : acts.use() || myself();
// Nothing to talk to or use: what you can do by yourself (src/ui/menu.js).
const alone = () => !guide.on && !acts.idle() && (!company.state || company.state === 'sit');
function myself(any) { if (!any && !alone() || drive.fading) return false; if (!drive.on) player.keys.clear(); return menu.self(); }
const stoneG = new THREE.IcosahedronGeometry(.07, 1), stoneM = new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: .9 });
const stone = () => { const m = new THREE.Mesh(stoneG, stoneM); m.castShadow = true; m.scale.set(1.15, .5, 1); return m; };
// It leaves the hand; seen through your own eyes there is no hand, so it leaves from the right.
const fling = (m, from) => { const d = camera.getWorldDirection(new THREE.Vector3()); if (!m) { m = stone(); from = player.pos.clone().addScaledVector(d, .5); from.y += 1.1; } m.position.copy(from); physics.add(m, .07, { density: 2500, bounce: .3, buoy: .4, life: 20, damp: .02, vel: { x: d.x * 16 + player.vel.x, y: d.y * 16 + 1.6, z: d.z * 16 + player.vel.z } }); };
const throwStone = () => toss(player, stone, fling);

const base = document.createElement('canvas'); base.width = base.height = touch ? 1080 : 2160; const bq = base.getContext('2d');
{ const lay = sheetOf(terrain, base); lay(aerialImg, terrain); for (const p of terrain.more) lay(p.air, p); } const toMap = (x, z) => [(x - terrain.all.x0) / terrain.all.w * 1080, (z - terrain.all.z0) / terrain.all.d * 1080];
for (const [list, col] of [[world.cleared.map(c => c.pts), '#56633f'], [[jonesMap.outline, jonesMap.low], '#cfd3d4']]) for (const p of list) { bq.fillStyle = col; bq.beginPath(); p.forEach(([x, z], i) => bq[i ? 'lineTo' : 'moveTo'](...toMap(x, z))); bq.fill(); }   // the photo is older than the new building
bq.setTransform(base.width / 1080, 0, 0, base.width / 1080, 0, 0); bq.font = '600 20px system-ui'; bq.textAlign = 'center'; bq.lineWidth = 4; bq.strokeStyle = '#000a'; bq.fillStyle = '#fff';
const label = b => b.id === 87457193 ? 'NSSTC (Cramer Hall)' : /Technology Hall/.test(b.name) ? asOkt(b.name) : b.id === 416214493 ? 'SWIRLL' : b.id === 413730426 ? 'Alabama Credit Union (ACU)' : b.name;
const mid = b => [b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length, b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length];
const size = b => Math.max(...b.pts.map(p => p[0])) - Math.min(...b.pts.map(p => p[0])), first = b => b.id === 87457193 ? 1e4 : /Technology Hall|Huntsville Landing|Rocket Center|Dollar/.test(b.name) ? 1e3 : size(b);
const signs = [...world.buildings, ...world.water].filter(b => b.name).sort((a, b) => first(b) - first(a)).map(b => { const t = label(b); return { t, at: toMap(...mid(b)), w: bq.measureText(t).width / 2 + 3 }; }), signed = new Map();
// The names keep their size when the map comes nearer, so more of them find room. The big ones first; what finds none stays off the sheet, and none hangs over its edge.
const signsAt = Z => { const k = Z.toFixed(1); if (signed.has(k)) return signed.get(k); const said = []; for (const { t, at: [x0, y], w: w0 } of signs) { const w = w0 / Z, x = Math.max(w, Math.min(1080 - w, x0)), free = d => !said.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y - d) < 19 / Z), d = [0, 14, -14, 26, -26].map(d => d / Z).find(free); if (d !== undefined) said.push([x, y + d, w, t]); } signed.set(k, said); return said; };
const mc = $('map').getContext('2d');
let names = false; try { names = localStorage.getItem('names') === '1'; } catch {} const nameBox = $('names'); nameBox.checked = names; nameBox.onchange = () => { names = nameBox.checked; try { localStorage.setItem('names', names ? 1 : 0); } catch {} canvas.focus(); };   // off to begin with, so you find people by exploring
mapView.bind($('map'), toMap, drawMap);
// How far it is to the nearest wall of an outline; nothing inside it.
function wallAt(l, x, z) {
  let m = 1e9, inn = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[j], u = l[i][0] - a, v = l[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); m = Math.min(m, Math.hypot(a + u * t - x, b + v * t - z)); if (b > z !== l[i][1] > z && x < a + u * (z - b) / v) inn = !inn; } return inn ? 0 : m;
}
function drawMap() {
  const big = $('map').classList.contains('big'), S = $('map').width = $('map').height = big ? 1080 : 360, [x, y] = toMap(player.pos.x, player.pos.z), edge = v => Math.max(S / 2, Math.min(1080 - S / 2, v)), mx = edge(x), my = edge(y);      // near the rim the small map stays on the sheet and the arrow moves
  if (big) { mapView.keep(); mc.fillStyle = '#4b5a35'; mc.fillRect(0, 0, S, S); mc.setTransform(mapView.z, 0, 0, mapView.z, 540 - mapView.x * mapView.z, 540 - mapView.y * mapView.z); } else mc.translate(S / 2 - mx, S / 2 - my); const Z = big ? mapView.z : 1; mc.drawImage(base, 0, 0, 1080, 1080);
  mc.font = `600 ${20 / Z}px system-ui`; mc.textAlign = 'center'; mc.textBaseline = 'alphabetic'; mc.lineWidth = 4 / Z; mc.strokeStyle = '#000a'; mc.fillStyle = '#fff'; { const [cx, cy, R] = big ? [mapView.x, mapView.y, 540 / Z] : [mx, my, S / 2]; for (const [a, b, w, t] of signsAt(Z)) if (Math.abs(a - cx) < R + w && Math.abs(b - cy) < R + 20) { mc.strokeText(t, a, b); mc.fillText(t, a, b); } }
  mc.font = `700 ${(big ? 17 : 24) / Z}px system-ui`; mc.textAlign = 'left'; mc.textBaseline = 'middle'; mc.lineJoin = 'round'; const put = []; if (names) for (const p of errands.everyone) if (p.name && p.on && (!p.hidden || p.inn || p.aboard || p.car)) { const [a, b] = toMap(p.pos.x, p.pos.z); let t = b; while (put.some(q => Math.abs(q[0] - a) < 90 / Z && Math.abs(q[1] - t) < 19 / Z)) t += 19 / Z; put.push([a, t]); mc.lineWidth = 4 / Z; mc.strokeStyle = '#000c'; mc.fillStyle = '#7fd4ff'; mc.beginPath(); mc.arc(a, b, (big ? 5 : 7) / Z, 0, 7); mc.stroke(); mc.fill(); mc.strokeText(p.name, a + 11 / Z, t); mc.fillText(p.name, a + 11 / Z, t); }   // where the regulars are
  fsd.sketch(mc, toMap, big); mc.translate(x, y); mc.scale(1 / Z, 1 / Z); mc.rotate(-(drive.on ? drive.h : player.yaw));
  mc.fillStyle = '#ffd23e'; mc.strokeStyle = '#000'; mc.lineWidth = 2; mc.beginPath(); mc.moveTo(0, -15); mc.lineTo(10, 11); mc.lineTo(0, 5); mc.lineTo(-10, 11); mc.closePath(); mc.fill(); mc.stroke();
  let best = '', d = 60; const mark = [['UAH main entrance', 24, -92, 32], ['Holmes Avenue', 149, -360, 26]].find(([, x, z, r]) => Math.hypot(x - player.pos.x, z - player.pos.z) < r); if (mark) best = mark[0]; else for (const b of [...world.buildings, ...world.water]) if (b.name) { const e = wallAt(b.pts, player.pos.x, player.pos.z); if (e < d) { d = e; best = label(b); } } $('place').textContent = best;
}

// Esc releases the mouse, and browsers often swallow that key press, so losing the mouse pauses as well.
let paused = false, pausedAt = 0;
const mapOpen = () => $('map').classList.contains('big');
const lock = (retry = true) => touch || canvas.requestPointerLock?.()?.catch?.(() => { if (retry) setTimeout(() => playing && !paused && !mapOpen() && lock(false), 1400); });   // browsers refuse for about a second after Esc
function pause(on) {
  if (!playing || paused === on) return; paused = on; $('paused').textContent = 'Paused'; player.keys.clear(); thumbs?.reset(); drag = false; $('pause').hidden = !on;
  if (on) { pausedAt = performance.now(); document.exitPointerLock?.(); $('resume').focus(); } else canvas.focus();
}
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !mapOpen()) { if (!typing() && performance.now() - Math.max(mind.at, keys.on ? 1e12 : keys.at, spoken.at, phone.at, carlock.on ? 1e12 : carlock.at, unlock.on ? 1e12 : unlock.at, desk.at, desk.pond.at, company.at, board.at, acts.on || fsd.open ? 1e12 : acts.at, fsd.at) > 700) pause(true); } else if (document.pointerLockElement && (paused || mapOpen() || desk.on)) document.exitPointerLock(); });
$('resume').onclick = () => { wide.enter(); pause(false); lock(); };
$('pausemap').onclick = () => { showMap(true); pause(false); };
const squirrels = new Squirrels({ scene, terrain, physics, player, camera, open: (x, z) => terrain.inside(x, z, 4) && !world.buildings.some(o => o.pts.length > 4 && inside(o.pts, x, z)) });
const birds = new Birds({ sun: U.sun, scene, terrain, lakes: lakes.filter(l => l !== pool), trees: world.trees, open, roof: (x, z) => world.buildings.some(o => inside(o.pts, x, z)), people: () => people.cast, touch, haunts: [[92, 26], [52.5, -57], [33, 64], [45, -190]], groves: [[-98, -160, 85], [100, 28, 42], [-125, -284, 30]] });
new Passers({ people, scene, terrain, physics, traffic, picnic, hall, touch, cars: () => allCars(), guide: () => guide });
new WayWalkers({ people, scene, physics, traffic, touch, cars: () => allCars(), trees: midcity.trees }); const ufclife = new UfcLife({ people, scene, physics, traffic, touch, all: () => allCars() }), garagecars = ufclife.cars = new GarageCars({ scene, physics, traffic, touch, camera, drive, life: ufclife, others: () => allCars(), tickets: () => tickets });
crowd(saved === null ? touch ? 8 : 24 : Math.min(MAX_PEOPLE, Math.max(0, +saved || 0)));
await people.about([player.pos, store.last?.you].filter(Boolean)); ready();      // only whoever stands near the place where one begins
const soonKeys = new Set(), wide = new Wide(touch, $('sideways')), enter = () => { playing = true; for (const k of soonKeys) player.keys.add(k); soonKeys.clear(); player.intro = false; player.heading = player.yaw; $('start').hidden = true; $('hud').hidden = false; canvas.focus(); };
// What needs the click itself (full screen, the mouse) is asked for at once. The start page stays, its button saying so, until there is a first picture behind it.
// Whoever starts at the Rocket Center keeps the start picture until its grounds are made and a few pictures of them are drawn, for 20 s at most (the dots on the button move meanwhile); keys held meanwhile (`soonKeys`) count from the start.
let drawnOnce = false, waiting = false, until = 0, calm = 0; const begin = old => { if (playing || waiting) return; wide.enter(); store.begin(); lock(); if (drawnOnce && !grounds?.goal) return enter(); waiting = true; if (grounds?.goal) { until = performance.now() + 20000; calm = 2; } const b = $(old ? 'again' : 'go'); b.textContent = grounds?.goal ? `Opening ${grounds.what} …` : 'Getting the view ready…'; b.setAttribute('aria-busy', 'true'); $('go').disabled = $('again').disabled = true; const no = () => { if (!waiting || drawnOnce) return; b.textContent = 'No picture yet. Load the page again'; b.removeAttribute('aria-busy'); b.disabled = false; b.onclick = () => location.reload(); }; const late = () => lane.busy ? setTimeout(late, 3000) : no(); setTimeout(late, 15000); if (renderer.getContext().isContextLost()) no(); else canvas.addEventListener('webglcontextlost', no, { once: true }); };
canvas.onclick = () => { if (!playing || touch) return; if (document.pointerLockElement) crosswalk.push(player.pos); else lock(); };
let drag = false; canvas.onpointerdown = () => drag = !touch; addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => { if (playing && (document.pointerLockElement || drag)) { player.yaw -= e.movementX * .0024; player.pitch = Math.min(1.2, Math.max(-1.2, player.pitch - e.movementY * .0022)); } });
// stones only where there is water to skip them on
nessa.folk = () => [...people.list, ...office.list]; nessa.onBe = on => { document.body.classList.toggle('cat', on); $('cat').hidden = !on; $('cat').querySelector('ul').replaceChildren(...(nessa.chores || []).map(([name, n, k]) => { const li = document.createElement('li'), v = document.createElement('span'); li.textContent = name; v.textContent = k >= n ? 'Done' : `${Math.floor(k)} / ${n}`; li.append(v); li.className = k >= n ? 'done' : ''; return li; })); };
const shoreline = p => [5, 10, 16].some(r => { for (let a = 0; a < 6.28; a += .52) if (physics.lakeAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)) return true; return false; }) || !!physics.lakeAt(p.x, p.z); let ashore = false, playful = false;
const options = () => { ashore = shoreline(player.pos); playful = nessa.near(player.pos, 4); };
// typing to people: src/people/chat.js
const errands = new Errands(people, office, indoors, guide, player), chat = new Chat(); errands.sit = sit; people.tree.bench = benchSpot(backlot, picnic); errands.motes = new Motes(); const ties = errands.ties = chat.ties = people.ties = office.ties = new Ties(() => errands.everyone, new Graph(() => errands.everyone, player)); errands.converse = (list, topic, on, look, o = {}) => chat.circle(list, topic, { scene: (p, t) => SCENE(p, t).replace(' A visitor to the campus is talking with you.', ''), places: errands.places().map(t => t.name), people: errands.everyone.filter(q => q.name && q.on && !q.car).map(q => q.name), on: () => on() && Math.hypot(list[0].pos.x - player.pos.x, list[0].pos.z - player.pos.z) < 60, look, ...o }); chat.tell = m => { const e = $('oops'); e.textContent = `Chat service: ${m}`; e.hidden = false; clearTimeout(chat.told); chat.told = setTimeout(() => e.hidden = true, 7000); }; const aware = errands.aware = new Aware(errands, indoors, guide, player, world.water); const SCENE = (p, text) => { return `It is ${TIMES[time].name.toLowerCase()}. ${aware.scene(p)} A visitor to the campus is talking with you. Right now you are ${errands.doing(p)}.${senses.text(p)}${lately(p)}${errands.knows(p, text)}`; }, agents = new Agents({ errands, chat, aware, ties, indoors, scene: (p, text) => SCENE(p, text).replace(' A visitor to the campus is talking with you.', '') }), listen = new Listen(ties, player), company = new Company({ people, errands, player, guide, cat: () => nessa.driven ? nessa : null, busy: () => !playing || paused || typing(), lock: () => { if (!touch && playing && !paused && !typing()) { canvas.focus(); lock(); } }, note: (p, a, b) => { chat.note(p, 'user', a); chat.note(p, 'assistant', b); } }), spoken = chatUI(chat, people, player, errands, SCENE, () => { if (document.pointerLockElement) document.exitPointerLock(); }, () => { if (!touch && playing && !paused) { canvas.focus(); lock(); } }, company, acts); Object.assign(slots, { M: errands, chat, nessa, time: () => `${TIMES[time].name}, ${timeNow()}` }); errands.picnic = people.picnic = picnic; Object.assign(picnic, { errands, company }); acts.add(p => picnic.actions(p)); picnic.seed(); people.onTalk = T => company.greet(T); people.onStop = () => spoken.close(); people.canChat = () => chat.on && agency(people.talk.p) >= TALKS; people.chatty = () => people.canChat() && spoken.open(); const phone = new Phone({ errands, people, player, aware, answer: spoken.answer, unlock: () => { if (document.pointerLockElement) document.exitPointerLock(); }, back: () => { if (!touch && playing && !paused) { canvas.focus(); lock(); } } }), typing = () => spoken.typing || phone.on || desk.on || mind.on || board.on, hand = { g: player.person, lookY: 0 }; $('pausephone').onclick = () => { pause(false); phone.open(); };
// the computers on the desks, and the time on them
const timeNow = () => { const m = [560, 1035, 1085][time] + Math.floor(U.uTime.value / 60); return `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${m % 1440 < 720 ? 'AM' : 'PM'}`; }, screens = errands.screens = new Screens({ indoors, office, people, player, clock: timeNow }), desk = new Desk({ indoors, people, player, guide, errands, aware, screens, turtles, clock: timeNow, unlock: () => { if (document.pointerLockElement) document.exitPointerLock(); }, back: relock });
// one menu for everything: src/ui/menu.js, what people remember: src/people/mind.js, all the keys: src/ui/keys.js
const freeMouse = () => { if (document.pointerLockElement) document.exitPointerLock(); }, mind = new Mind({ errands, aware, ties, chat, player, scene: p => SCENE(p), unlock: freeMouse, back: relock });
const press = code => { canvas.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code })), 120); };
const situation = () => [people.talk ? 'talk' : drive.host ? 'lift' : drive.on ? fsd.on ? 'fsd' : 'drive' : nessa.driven ? 'cat' : desk.still ? 'desk' : player.seat ? golf.on ? 'golf' : climb.on ? 'climb' : workout.state ? 'gym' : 'sit' : player.mode === 'walk' ? 'walk' : 'ride', ...(drive.on || nessa.driven || people.talk || desk.still ? [] : [playful && 'nessa', ashore && 'shore', crosswalk.sites.some(s => s.near(player.pos)) && 'button']), listen.hint && 'talks'].filter(Boolean);
const keys = new Keys({ now: situation, able: () => playing && !paused && !typing() && !mapOpen() && !fsd.open, unlock: freeMouse, back: relock, press, me: () => { if (nessa.driven) return false; if (acts.on && acts.now.self) acts.close(); else myself(true); return true; } }); keys.fill($('shortcuts').querySelector('div'), ['walk']);
const cycles = new Cycles(scene, player, terrain, t => drive.say(t, 4)); acts.add(() => cycles.menu()); const rides = new Rides({ drive, fsd, player, guide, errands, agents, charger, phone, traffic }), chatter = new RideChat({ drive, people, rides, places: () => guide.places }), senses = chat.senses = agents.senses = new Senses({ errands, aware, player, drive, rides, guide, traffic }), tickets = new Tickets({ drive, fsd, rides, traffic, scene, player }), _walk = people.standing = () => drive.standing(), carlock = drive.locks = new CarLock({ drive, player, phone, rides, unlock: () => { if (document.pointerLockElement) document.exitPointerLock(); }, back: relock }), menu = new Menu({ rides, acts, people, player, errands, indoors, crosswalk, desk, listen, chat, ties, spoken, mind, aware, calls: phone, say: t => drive.say(t, 4), doing: () => drive.host ? `riding with ${drive.host.p.name}` : drive.on ? fsd.on ? 'riding in a car that drives itself' : `driving, ${Math.round(Math.abs(drive.u) * 2.237)} mph` : desk.still ? 'sitting at a computer' : company.state && !company.bench && player.seat ? 'meditating' : player.seat ? 'sitting' : player.swim > .5 ? 'swimming' : guide.to ? `walking to ${guide.to.name}` : player.speed > .5 ? { walk: player.speed > player.walks + .6 ? 'running' : 'walking', bike: 'riding the bicycle', skate: 'skateboarding', scooter: 'riding a scooter' }[player.mode] : { walk: 'standing', bike: 'on the bicycle', skate: 'on the skateboard', scooter: 'on a scooter' }[player.mode], phone: () => phone.open(phone.newest), meditate: () => company.alone(), ashore: () => ashore, stone: throwStone, map: () => showMap(true), time: () => TIMES[time].name.toLowerCase(), nextTime: () => setTime(time + 1), agent: () => { pause(true); spoken.settings(); }, keysName: touch ? 'What your fingers do' : 'All keys', keys: () => keys.open() });
listen.ride = () => chatter.ride;
// what belongs to whom, and who is what to whom: src/people/own.js
const own = chat.own = slots.own = new Own({ errands, graph: ties.graph, indoors, player, chat, ties, people, aware, scene, order: (...a) => menu.order(...a), say: t => drive.say(t, 4) }); own.tools(TOOLS); player.offKick = S => own.off(S); player.roofed = () => { const c = player.cur; return !!unlock.inside || inFit(c) || inCafe(c) || inCenter(c) || !!indoors.within(c.x, c.z, c.y + .2); }; player.onRoof = () => drive.say('No riding inside. Take it out for a spin instead!', 3); acts.add(() => own.menu()); const brains = new Brains({ errands, agents, chat, ties, graph: ties.graph, own, player, people, acts, landing }); const breaks = new Breaks({ errands, agents }); greetings(rides); const idle = new Idle({ driven: () => guide.touring?.() || fsd.on, chat, playing: () => playing, paused: () => paused, open: () => typing() || mapOpen(), pause: () => { pause(true); $('paused').textContent = 'Paused while you were away'; }, say: (t, s) => drive.say(t, s) });
addEventListener('keydown', e => { if (e.code === 'Enter' && playing && !paused && people.talk && !typing()) { e.preventDefault(); e.stopImmediatePropagation(); spoken.open(); } });
if (touch) {
  document.body.classList.add('touch'); const goal = new Spot(scene), spot = (x, y) => {
    if (!player.grounded || nessa.driven || player.frozen || player.mode !== 'walk' || people.talk) return; const b = !acts.on && acts.best; if (b && !b.self) { const v = new THREE.Vector3(b.at.x, b.at.y, b.at.z).project(camera); if (v.z < 1 && Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y) < 64) return interact(); }      // a tap on whoever or whatever the button is for
    const p = hitGround(x, y, camera, physics, RAPIER); if (!p || physics.lakeAt(p.x, p.z)) return; const gym = inFit(p); if (player.seat) return player.seat.stand(); if (guide.walk({ name: 'that spot', x: p.x, z: p.z, f: errands.floor(p), indoor: indoors.within(p.x, p.z, p.y + .2), y: gym ? p.y : undefined, landing: (x, z) => gym || inCafe(p) || inCenter(p) || open(x, z, true) ? [x, z] : landing(x, z) })) { goal.at(p); } };
  thumbs = new Touch(canvas, player, () => playing && !paused && !mapOpen(), { driving: () => drive.on, tap: spot, busy: () => !!people.talk || !!guide.to }); thumbs.goal = goal;
  const tap = (id, f) => $(id).onclick = f, names = () => { $('ptime').textContent = `Time: ${TIMES[time].name}`; $('pview').textContent = `View: ${player.third ? 'behind' : 'own eyes'}`; $('pstick').textContent = `Look stick: ${thumbs.sticks ? 'on' : 'off, drag to look'}`; $('pwide').hidden = !wide.can; $('pwide').textContent = `Full screen: ${wide.on ? 'on' : 'off'}`; }; names(); tap('pwide', () => { wide.set(!wide.on); names(); }); tap('pstick', () => { thumbs.both(!thumbs.sticks, true); names(); });
  tap('menu', () => pause(true)); tap('closemap', () => showMap(false)); tap('act', () => { if ($('act').textContent === 'More') myself(true); else interact(); if (acts.on) thumbs.reset(); }); tap('be', () => nessa.be(player)); tap('type', () => spoken.open()); tap('horn', () => drive.honk());
  tap('ptime', () => { setTime(time + 1); names(); tick(0); }); tap('pview', () => { player.third = !player.third; names(); tick(0); });
  document.addEventListener('visibilitychange', () => document.hidden && pause(true));
}
let comboAt = -1e4;
addEventListener('keydown', e => { if (playing && !paused && !typing() && listen.key_(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); addEventListener('wheel', e => { if (playing && !paused) listen.wheel(e.deltaY); }, { passive: true });
addEventListener('keydown', e => { if (e.repeat && playing && !paused && drive.on && !drive.fading && !e.metaKey && !e.ctrlKey && !typing() && /^(?:Key[WASD]|Arrow\w+|Space)$/.test(e.code)) player.keys.add(e.code);      // still held after the keys were cleared, as by a fade
  if (waiting && !playing && /^(Key[WASD]|Arrow|Shift)/.test(e.code) && !typing()) soonKeys.add(e.code); if (!playing || e.repeat) return;
  if (e.code === 'Escape') { if (mapOpen()) showMap(false); else if (!paused) pause(true); else if (performance.now() - pausedAt > 250) pause(false); return; }
  if (paused) return;
  player.keys.add(e.code); if (drive.on && !drive.fading && !e.metaKey && !e.ctrlKey) { const q = !people.talk && (drive.beside() || [...rides.along].sort((a, b) => (a.aboard.back || 0) - (b.aboard.back || 0))[0]); if (e.code === 'KeyO' && people.talk) { e.preventDefault(); return people.next(); } if (q && e.code === 'Enter') { e.preventDefault(); player.keys.clear(); menu.talk(q); spoken.open(); return; } } if (drive.fading || drive.on && drive.key(e)) return; if (e.code === 'KeyC' && nessa.driven && nessa.be(player)) return;
  if (nessa.driven) { if (e.code === 'KeyO') nessa.use(); if (e.code === 'KeyB') nessa.play(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; }
  if (floors.key(e.code)) return;
  const M = { Digit1: 'walk', Digit2: 'bike', Digit3: 'skate', KeyE: { walk: 'bike', bike: 'skate', skate: 'walk', scooter: 'walk' }[player.mode] }[e.code]; if (M) player.setMode(M); if (e.code === 'KeyV') player.third = !player.third; if (e.code === 'KeyT') setTime(time + 1); if (e.code === 'KeyF' && ashore) throwStone(); if (e.code === 'KeyO') e.preventDefault(); if (e.code === 'KeyL') listen.toggle(); if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); phone.open(phone.newest); } if (e.code === 'KeyK') { pause(true); spoken.settings(); } if (e.code === 'KeyP' && !people.talk) nessa.use(player.pos); if (e.code === 'KeyO' && !e.repeat) interact(); if (e.code === 'KeyG') crosswalk.push(player.pos); if (e.code === 'KeyM') showMap(!$('map').classList.contains('big')); if (e.code === 'KeyN' && !company.offered) { const on = !(mapOpen() && names); nameBox.checked = on; nameBox.onchange(); if (on) showMap(true); } if (e.code === 'KeyB') nessa.play(player.pos, player.yaw); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { soonKeys.delete(e.code); if (e.key === 'Meta') return player.keys.clear(); player.keys.delete(e.code); });      // while Command is down a Mac never says that the other keys were let go
// + and - set how fast you walk; Shift runs, that much faster too.
addEventListener('keydown', e => { const d = { '+': 1, '=': 1, '-': -1, '_': -1 }[e.key]; if (!d || !playing || paused || player.mode !== 'walk' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return; e.preventDefault(); const k = Math.min(2, Math.max(.6, Math.round((player.pace + d * .1) * 10) / 10)); pace(k); drive.say(`Walking speed: ${k === 1 ? 'normal' : `${k}×`}`, 1.6); });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) comboAt = performance.now(); }); addEventListener('beforeunload', e => { if (playing && !paused && player.keys.has('KeyW') && performance.now() - comboAt < 1500) e.preventDefault(); });      // Command+Shift+W closes the window: ask first when it was meant as running
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { soonKeys.clear(); player.keys.clear(); });
function resize() { renderer.setSize(innerWidth, innerHeight, false); outlineRes.value.set(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; player.fov = Math.max(62, Math.min(80, 114.6 * Math.atan(.43 / camera.aspect))); camera.updateProjectionMatrix(); if (paused) renderer.render(scene, camera); } addEventListener('resize', resize); resize();

const hide = [...lakes.map(l => l.mesh), grass, indoors.group], frustum = new THREE.Frustum(), pm = new THREE.Matrix4(); let shaded = null, frame = 0, drawn = 0, shown = '', free = false, acc = 0;
lakes.forEach(l => { l.sphere = new THREE.Box3().setFromObject(l.mesh); }); const afar = new Afar(scene);
// Can something of radius r at this place be seen, or its shadow, or its reflection in a lake? The sun's own frustum is as wide as the shadow map; far mirrors only turn the height round.
const ball = new THREE.Sphere(), low = new THREE.Vector3(), sees = (x, y, z, r) => { ball.center.set(x, y, z); ball.radius = r; if (frustum.intersectsSphere(ball)) return true; low.set(x, y, z).applyMatrix4(sun.shadow.camera.matrixWorldInverse); if (Math.abs(low.x) < REACH + r + 6 && Math.abs(low.y) < REACH + r + 6) return true; for (const l of lakes) { ball.center.y = 2 * l.level - y; if (frustum.intersectsSphere(ball)) return true; } return false; };
function tick(dt) {
  dress.begin();
  company.update(dt); yoga.update(dt); workout.update(dt); court.update(dt); golf.update(dt); climb.update(dt); jazz.update();
  U.uTime.value += dt; acc += dt; while (acc >= STEP) { acc -= STEP; traffic.step(STEP, player); traffic.way.step(STEP, player); yardGate.step(STEP, player); grounds.update(player.pos, { step: STEP, player, driving: drive.on }); indoors.step(STEP, player); truck.step(STEP, player); commuter.step(STEP, player); garagecars.step(STEP, player); rides.step(STEP); guide.step(STEP); player.step(STEP); physics.step(player); } physics.render(acc / STEP); indoors.lifts.render(acc / STEP); traffic.render(acc / STEP, time); traffic.way.render(acc / STEP, time); ramplife.step(dt, player.cur); ramps.userData.update(player.cur); hawk.userData.update(); truck.render(acc / STEP); commuter.render(acc / STEP, time); garagecars.render(acc / STEP, time, camera);
  if (!free) player.update(dt, camera, acc / STEP); company.pose(U.uTime.value, !!people.talk); yoga.pose(U.uTime.value); workout.pose(U.uTime.value); court.pose(U.uTime.value); golf.pose(U.uTime.value); climb.pose(); if (player.rig) { hand.rig = player.rig; hand.calling = phone.calling; hand.dial = phone.dial; if (phone.dial && !(hand.tap > .05)) hand.tap = 1; ring(hand, dt, people); } else player.animate(0); if (nessa.driven && !free) nessa.camera(camera, player);
  drive.update(dt); fsd.update(dt); rides.update(dt, acc / STEP); chatter.update(dt); tickets.update(dt); cycles.update(); acts.update(dt); errands.update(dt); aware.cat = nessa; aware.update(dt); senses.update(dt); floors.update(); own.update(dt); if (playing) brains.update(dt); breaks.update(dt); agents.update(dt, player, !!people.talk); soon(dt); picnic.update(dt); listen.update(dt); people.hour = time; unseen.before(free || !!mirrors.seen || fit.here(camera.position) || unlock.home?.way?.k > 0, unlock.inside); people.update(dt, player, camera, U.uTime.value); keepClear(people.all, allCars(), dt); tagCars(player.pos, drive.on && drive.car); satchel.update(dt); office.update(dt, player, U.uTime.value); guide.ways.step(); day.update(dt); rounds.update(dt, U.uTime.value); labels.update([people.all, office.list, people.guests], player.pos); nessa.update(dt, player, U.uTime.value); unlock.update(camera); mind.update(dt); if (!(frame % 12)) { options(); keys.draw(); const r = player.roofed(); for (const b of modeButtons) if (b.dataset.mode !== 'walk') b.classList.toggle('no', r); } { const t = playing ? (crossing => people.talk ? people.hint(player) : desk.still ? desk.on ? '' : desk.hint() : nessa.driven ? nessa.hint(player.pos) : drive.hint(touch) || (drive.on || acts.on ? '' : company.hint(touch) && [company.hint(touch), company.state === 'sit' ? acts.hint : ''].filter(Boolean).join(' ') || guide.hint(touch) || crossing || acts.hint ))(crosswalk.update(player.pos).replace(/^Press G .*/, '')) : '', e = $('cross'); if (shown !== t) { shown = t; const [a] = touch ? Touch.hint(t) : [t]; e.textContent = a; e.hidden = !a; } if (touch) { const b = Touch.hint(t)[1] || (people.talk || acts.on || drive.fading ? '' : 'More'), a = $('act'); if (a.textContent !== b) { a.textContent = b; a.hidden = !b; } $('be').hidden = !nessa.driven; thumbs.update(dt); thumbs.goal.update(dt, !!guide.to); } $('type').hidden = !people.talk || !!people.talk.q || people.talk.live || people.talk.typing; }
  desk.update(dt); if (!free && desk.still) desk.view(dt, camera); if (!free && golf.on) golf.view(dt, camera); if (!free && climb.on) climb.view(dt, camera); indoors.view(camera, dt); indoors.clear(camera.position, player); camera.updateMatrixWorld(); trash.update(dt); study.update(dt); coffee.update(dt, camera); canteen.update(dt, camera); runs.update(dt, camera); screens.update(dt, camera, renderer); bubble.update(people.talk, player, camera); fountains.forEach(f => f.update()); if (Math.hypot(camera.position.x - 56, camera.position.z + 96) < 90) waterways.userData.splash(pool); birds.update(dt, U.uTime.value, player.pos); if (!unlock.inside) squirrels.update(dt); turtles.update(dt, U.uTime.value, player.pos); heron.update(dt); grass.userData.update(free ? camera.position : player.pos);
  const c = free ? camera.position : player.pos, s = 2 * REACH / SHADOW; near.forEach(n => n.update(c)); sun.target.position.set(Math.round(c.x / s) * s, c.y, Math.round(c.z / s) * s); sun.position.copy(sun.target.position).addScaledVector(U.sun.value, 300);
  sky.position.copy(camera.position); frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const calm = taking.calm(camera, U.sun.value, drive.on || !!player.car || !!player.wheel);      // then shadows and near lakes take turns: one in this frame, the other in the next
  const shut = unlock.inside && !(unlock.home?.way?.k > 0); if (!shut) { traffic.show(drive.on ? null : sees); traffic.way.show(drive.on ? null : sees); farwoods?.update(camera.position); }      // shut: in the locked room with its doors closed, where nothing of the campus can be seen
  if (!unlock.inside) for (const l of lakes) { l.wakes([...birds.list.filter(b => !b.song && b.state !== 'fly' && b.L.lake === l).map(b => ({ x: b.x, z: b.z, a: b.a, v: b.v, r: b.kind === 'goose' ? .5 : .34 })), ...l === duck ? turtles.list.filter(t => !t.dry && (t.deep || 0) < .15).map(t => ({ x: t.x, z: t.z, a: t.a, v: t.v, r: .22 * t.size })) : []], camera.position, U.uTime.value); l.step(renderer, dt); const far = l.sphere.distanceToPoint(camera.position), here = frustum.intersectsBox(l.sphere); l.ask?.(); if (here && !l.here) l.out = far < 150; l.here = here;      // when it comes into the picture it counts as seen until the graphics chip says that something hides it; one far off only once the chip has seen it, or a lake behind walls would be mirrored
    const size = l.span ||= l.sphere.max.distanceTo(l.sphere.min), tall = 750 * Math.abs(camera.position.y - l.level) * (1 / Math.max(1, far) - 1 / (Math.max(1, far) + size)); if (tall < 1.2) continue;      // water that is not even a line in the picture, such as the ponds seen from two kilometres away: its mirror costs as much as a picture and shows nothing
    const every = !l.out ? 36 : far > 150 ? 12 : far > 70 || touch || taking.level ? 2 : 1; const fresh = l.out && !l.was; l.was = l.out; if (here && (l.out || far < 150) && (fresh || (drawn + (every > 2 ? lakes.indexOf(l) * 5 : l === duck ? 0 : 1)) % every === 0)) { if (scene.matrixWorldAutoUpdate) { scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; } l.reflect(renderer, scene, camera, hide); } }      // far ones take turns, never two in the same frame; and where things are is worked out once for all lakes
  scene.matrixWorldAutoUpdate = true;
  const S = renderer.shadowMap, fresh = touch ? drawn % 2 === 0 : !calm || drawn % 2 === 1; S.autoUpdate = false; S.needsUpdate = fresh; drawn++; if (shut) { S.needsUpdate = shaded !== time; shaded = time; if (S.needsUpdate) S.without = [player.body, nessa.g, nessa.ball].filter(Boolean); } else if (shaded !== null) { shaded = null; S.needsUpdate = true; }   // shadows and reflections every other frame; on computers every frame while one turns or moves fast
  if (dress.shade) { dress.shade = false; S.needsUpdate = true; }
  if (!(drawn % 60)) plainPeople(scene); fit.before(dt, time); cafe.before(dt, time); rocketHall.before(dt, time); regions.step(dt); asleep.step(dt); if (drawn > 600) fsd.warm(1); /* the roads for self-driving, a millisecond a picture until they are there: see Roads */ farground.step(); mirrors.before(camera, drive, hide); if (!shut) { afar.update(camera.position); warm?.before(playing || grounds?.goal ? 3 : 14, fresh); shopSigns(dress, playing ? 5 : 2); } outlook.before(); if (!shut && warm?.wiped) S.needsUpdate = true; shadows(sun, camera, U.sun.value, mirrors.seen || fit.here(camera.position)); scene.only_ = shut ? 1 << 5 : 0;      /* in the locked room only what is in it */ hidden.before(!unlock.inside && !(unlock.home?.way?.k > 0)); unlock.render(renderer, scene, camera); hidden.after(); shadowed(); outlook.after(); fit.after(); screens.film(canvas, dt); if (playing && frame++ % 6 === 0) drawMap();
}
const taking = new Alternate(), warm = new Warm({ renderer, scene, camera, mirror: duck, hide, gate: dress, light: touch || !renderer.extensions.has('KHR_parallel_shader_compile') }), lane = new OneByOne({ renderer, scene, camera, gate: dress, warm });
// What is in memory, for the whole game (src/core/regions.js). Everything stays near the player, near whoever one is led or driven to, and where one is about to jump.
const strong = !touch && navigator.deviceMemory >= 8 && navigator.hardwareConcurrency >= 10, regions = new Regions({ kind: touch ? 1 : strong ? 2 : 0, eyes: () => grounds?.goal ? [camera.position, grounds.goal] : [camera.position], hurry: () => !!grounds?.goal && !grounds.center.preparing, keep: () => { const to = fsd.on && fsd.to; return [player.pos, guide.to, to && { x: to.x0 ?? to.x, z: to.z }].filter(p => p && Number.isFinite(p.x)); } });
const fit = new FitRoom({ inner: fitInside, shell: fitShell, scene, renderer, camera, player, people, acts, hemi, sun, sky, physics, touch, life: ufclife }), cafe = new CafeRoom({ ...around.userData.cafe, scene, renderer, camera, player, people, touch }), rocketHall = new RocketHall({ ...PANES, scene, renderer, camera, player, physics, touch, acts, guide, regions }), outlook = new Outlook({ renderer, scene, own: [cafe.inner.all, fitInside.all], camera, sun, touch, houses: [nsstcHouse(indoors), gymHouse(fitShell), ...centerHouses(rocketHall, rocketHall.rooms[1])], inside: e => inCafe(e) && back(e.x, e.z)[1] > 190 }); rocketHall.early(warm); useWarm(warm); midtown.lane = lane; grounds = guide.grounds = new Both(new Grounds({ terrain, town, physics, scene, touch, warm, afar, say: t => guide.say(t), lane }), midtown); if (store.last?.you) await grounds.open(store.last.you.x, store.last.you.z);
const visitors = new VisitorGate({ people, scene, physics, player, touch, rocketHall, grounds }); Object.assign(rocketHall, { afar, visitors, people, nessa }); grounds.regions = regions;
const areas = new Areas({ regions, physics, touch, warm, afar, woods: farwoods }); midtown.areas = areas;      // what is built after the start (src/core/areas.js)
for (const a of campusAreas({ scene, terrain, U, touch, trees: plazaTrees, solid: () => { guide.cells = null; } })) areas.add(a);      // ways looked for before their walls were there are looked for again
for (const a of [...town.userData.areas, ...around.userData.next.userData.areas, ...ramps.userData.areas, ...ballpark.userData.areas]) areas.add(Object.assign(a, { solid: () => { if (a.name === 'landing') firmPorches(physics.world, RAPIER); guide.cells = null; } }, a.name === 'landing' && { busy: () => unlock.open }));
for (const r of insides({ fit, cafe, physics, warm, guide, touch })) regions.add(r); dress.hurry = regions.hurry; const asleep = new Asleep({ scene, renderer, readback: new Readback(renderer), others: t => farground.list.has(t) || squeeze.on(t), kind: regions.kind, eyes: regions.eyes, hurry: regions.hurry }); const farground = new FarGround({ terrain, renderer, eyes: regions.eyes, hurry: regions.hurry, clock: () => asleep.clock, dots: () => camera.projectionMatrix.elements[5] * canvas.height / 2 }); const squeeze = new Squeeze({ renderer, kind: regions.kind, hurry: regions.hurry, quiet: () => regions.still > 1, ours: t => { farground.find(); return !farground.list.has(t); }, hold: t => !!asleep.things.get(t)?.busy || asleep.readback.tiny(t) }); asleep.readback.blocks = squeeze.press; regions.also = p => [asleep.ready(p), farground.ready(p)].every(Boolean);
if (store.last?.you) await regions.bring(store.last.you);
const unseen = new Unseen({ camera, lakes, sun: U.sun.value, all: () => [people.all, office.list] });
const hidden = new Hidden({ renderer, scene, camera, not: lakes.map(l => l.mesh) });
const unlock = new Unlock({ doors: LANDING_DOORS, light: { dir: U.sun.value, sun, hemi }, nessa, scene, physics, terrain, grass, player, acts, fade: f => drive.fade(f), say: (s, n = 4) => drive.say(s, n), free: freeMouse, back: relock }); { const space = aware.space.bind(aware); aware.space = P => unlock.inside && P === player.pos ? { id: 'out ', in: false, up: 0, name: 'on campus' } : space(P); }      // nobody is told about the room: not the people here, not a chat service
const workout = new Workout({ scene, player, acts, guide, life: ufclife, say: (s, n = 4) => drive.say(s, n) });
const court = new FitCourt({ scene, terrain, physics, player, acts, guide: () => guide, people, touch, coming: () => midtown.state === 1, sign: workout.sign, eye: () => free ? camera.position : player.pos, say: (s, n = 4) => drive.say(s, n) });
const golf = new Golf({ scene, player, acts, guide, people, camera, touch, busy: () => !playing || paused || typing() || mapOpen(), say: (s, n = 4) => drive.say(s, n) });
const climb = new Climbing({ renderer, scene, people, player, acts, guide, camera, touch, busy: () => !playing || paused || typing() || mapOpen(), say: (s, n = 4) => drive.say(s, n) });
{ const open = g => { if (g.userData.house) outlook.join([g.userData.house]); if (g.userData.climb) climb.place(g); }; midtown.list.forEach(open); midtown.opened = open; }
const yoga = fit.yoga = new Yoga({ scene, player, acts, physics, terrain, guide, life: ufclife, room: fit.cls, spots: [[669.4, -351.25, Math.PI / 2], [669.5, -349.95, Math.PI / 2], [669.3, -352.55, Math.PI / 2]], say: (s, n = 4) => drive.say(s, n) });
fillBed(indoors); screens.errands = errands; const floors = new FloorPanel(indoors.lifts, player), satchel = new Satchel({ errands, player, scene, indoors }); const coffee = new Coffee({ indoors, player, scene, acts, say: t => drive.say(t, 4) }), towels = new Towels({ indoors, player, acts, coffee }), brews = senses.coffee = coffee, runs = breaks.runs = new CoffeeRuns({ errands, agents, coffee, player, indoors, scene }), hub = new Hub({ indoors, player, acts, company, people }), trash = new Trash({ indoors, player, acts, coffee, terrain, scene, agents, errands, runs, tools: TOOLS }), meetLights = new RoomLights({ indoors, player, acts }), study = new SharedOffice({ indoors, player, acts, company, people, unlock: freeMouse, back: relock }); const day = new OfficeDay({ errands, agents, indoors, satchel, runs, screens }); rounds.day = day; const canteen = new Canteen({ room: cafe.inner, scene, player, acts, company, coffee, say: t => drive.say(t, 4) });
let slimmed = null; for (const o of scene.children) { let rig = false; if (!o.isMesh) o.traverse(q => { rig ||= q.isBone; }); if (rig || o.isInstancedMesh) still(o); } indoors.group.still_ = fitInside.all.still_ = cafe.inner.all.still_ = true; for (const o of indoors.group.children) o.flat = true;
{ const P = porchParts(); slimmed = slim(o => P.has(o.material), around, around.userData.next, others, hall, town, ramps, campusroads, ballpark, fitInside.all, cafe.inner.all); }
distant(o => o === nsstc || o.parent === nsstc, ...scene.children.filter(o => o !== indoors.group && o !== nsstc && o !== grass)); plainPeople(scene);
player.update(0, camera, 1); const skins = (g, l = []) => { g.traverse(o => { if (o.isSkinnedMesh) l.push(o); }); return l; }, look = firstLook(renderer, scene, camera, () => afar.update(camera.position), dress, [[hidden.mark, null], ...lakes.map(l => [l.mesh, null]), ...lakes.map(l => [new THREE.Mesh(hidden.mark.geometry, l.sim.material), l.a])], skins(player.rig.root), lane); const clock = new THREE.Timer(); let slow = 0, quick = 0, ratio = Math.min(devicePixelRatio, 1.5); const best = ratio;
// Where the programs come one after the other (src/render/onebyone.js) the start page says how far they are.
const told = () => { lane.both = !playing; dress.rest = playing ? 2 : 0; const k = playing ? null : lane.part, b = document.querySelector('#start [aria-busy]'); goesOn(k === null ? '' : grounds.goal ? `Preparing ${grounds.what}…` : 'Preparing the view…', k); if (b && waiting) { const s = (grounds.goal ? `Opening ${grounds.what} ` : 'Getting the view ready ') + ['.\u2008\u2008', '..\u2008', '...'][Math.floor(performance.now() / 400) % 3]; if (b.textContent !== s) b.textContent = s; } };
renderer.setAnimationLoop(t => {
  clock.update(t); const d = Math.max(0, clock.getDelta());   // the first frame can carry a time from before the clock was made
  if (paused) regions.step(d, true); if (lane.on) told(); if (paused || !look()) return; if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio); squeeze.step(); /* first of all: it fetches from the chip, which has nothing else to do yet */ tick(Math.min(d, .05));      // before the picture is drawn: a new size empties the canvas, and one would see a blank picture
  if (!drawnOnce && !renderer.getContext().isContextLost()) drawnOnce = true; if (waiting && !playing && until) { const s = `Opening ${grounds.what} ` + ['.\u2008\u2008', '..\u2008', '...'][Math.floor(performance.now() / 400) % 3], b = document.querySelector('#start [aria-busy]'); if (b && b.textContent !== s) b.textContent = s; } if (waiting && !playing && drawnOnce && (performance.now() > until && !(grounds?.goal && lane.busy) || !grounds?.goal && calm-- <= 0)) enter(); if (!playing || d > .25) return;
  if (d > 1 / (touch ? 27 : 48)) { slow++; quick = 0; } else { quick++; slow = Math.max(0, slow - .5); }
  const next = slow > 40 ? Math.max(touch ? .85 : .6, ratio * .85) : quick > 900 ? Math.min(best, ratio * 1.1) : ratio; if (next !== ratio) { ratio = next; slow = quick = 0; }
});
built(touch || renderer.extensions.has('KHR_parallel_shader_compile') ? null : t => { if (!playing) renderer.initTexture(t); return !playing; });
// Been here before?
const last = new LastVisit({ player, terrain, brains, chat, landing, begin, where: () => aware.space(player.pos)?.name || '', quiet: () => unlock.open, busy: () => player.car ? 'lift' : player.wheel || player.seat || drive.on || player.mode !== 'walk' ? 'riding' : '', clock: { get: () => [time, Math.round(U.uTime.value)], set: ([k, t]) => { if (TIMES[k]) setTime(k); if (Number.isFinite(t)) U.uTime.value = Math.max(0, t); } } });
if (import.meta.env.DEV) window.game = { squeeze, farground, asleep, midtown, jazz, climb, visitors, dress, rocketHall, afar, regions, grounds, get parkRides() { return grounds.parkRides; }, get courtGate() { return grounds.courtGate; }, court, golf, hidden, unseen, gone, spared, slimmed, warm, taking, squirrels, unlock, cafe, outlook, canteen, workout, yoga, fit, last, store, brains, begin, ufclife, garagecars, day, meetLights, satchel, study, board, floors, trash, coffee, towels, runs, hub, senses, idle, tickets, chatter, backlot, birds, cycles, rides, own, breaks, rounds, speech, menu, mind, keys, fsd, picnic, desk, screens, company, acts, drive, charger, phone, agents, listen, aware, ties, errands, chat, guide, touch, office, nessa, fountains, near, commuter, indoors, truck, yardGate, crosswalk, traffic, people, crowd, travel, startAt, turtles, physics, tick, ballAt, player, camera, spawn, setTime, lakes, world, terrain, renderer, scene, throwStone, look(px, py, pz, tx, ty, tz) { free = true; camera.position.set(px, py, pz); camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz); }, walk() { free = false; } };
