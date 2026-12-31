// Every key and every touch gesture, in one table. It feeds the line at the bottom, the panel with everything ("?") and the list on the pause screen, so they always agree.
// Situations: walk, ride, drive, fsd, sit, desk, cat, talk; near things add: nessa, shore, talks, button. A row: [key, what it does, { code: pressed when you click the row, on: situations it works in, bar: { situation: words in the line at the bottom } }].
import { touch } from './lite.js';
const FOOT = ['walk', 'ride'], CAR = ['drive', 'fsd', 'lift'], ALL = ['walk', 'ride', 'drive', 'fsd', 'lift', 'sit', 'gym'];      // lift: beside somebody who drives
const TABLE = [
  { title: 'Golf', on: ['golf'], rows: [['Space', 'hold to swing back, let go to swing down, tap when the mark passes the white line. The mouse button does the same', { bar: { golf: 'swing' } }], ['A and D', 'aim left and right, also with the mouse', { bar: { golf: 'aim' } }], ['W and S', 'the club before or after, also 1 to 7 and the wheel', { bar: { golf: 'club' } }], ['V', 'the camera flies with the ball or stays in the bay', { bar: { golf: 'camera' } }], ['O', 'leave the bay', { bar: { golf: 'leave' } }]] },
  { title: 'Climbing', on: ['climb'], rows: [['Q E A D', 'choose the left hand, right hand, left foot or right foot. It stays chosen', { bar: { climb: 'hand, foot' } }], ['Arrows', 'choose the hold, one after the other, or point at it with the mouse. Full ring: in reach. Broken ring: only with a jump. Ring with a line through it: too far', { bar: { climb: 'hold' } }], ['Enter', 'put the hand or foot on that hold, or click. For a jump hold it, and let go in the green', { bar: { climb: 'put it there' } }], ['W', 'the lower foot goes up to the best hold'], ['Space', 'hold it to shake out one arm after the other and to chalk up', { bar: { climb: 'rest' } }], ['H', 'help on or off: the game shows which hand or foot and which hold', { bar: { climb: 'help' } }], ['S', 'let go of the wall'], ['R', 'start again from the mat'], ['O', 'leave the wall', { bar: { climb: 'leave' } }]] },
  { title: 'Treadmill and bike', on: ['gym'], rows: [['W and S', 'faster and slower', { bar: { gym: 'faster, slower' } }], ['Space', 'get off', { bar: { gym: 'get off' } }]] },
  { title: 'Move', on: ['walk', 'ride', 'sit'], rows: [
    ['WASD', 'walk or ride, also the arrow keys', { bar: { walk: 'move', ride: 'ride', sit: 'stand up' } }], ['Mouse', 'look around'], ['Shift', 'run, or ride faster', { bar: { walk: 'run', ride: 'faster' } }], ['+ and −', 'walk and run faster or slower'], ['Space', 'jump', { bar: { walk: 'jump' } }],
    ['1', 'walk', { code: 'Digit1', on: FOOT, bar: { ride: 'walk' } }], ['2', 'bicycle', { code: 'Digit2', on: FOOT }], ['3', 'skateboard', { code: 'Digit3', on: FOOT }], ['E', 'walk, bicycle, skateboard in turn', { code: 'KeyE', on: FOOT }]] },
  { title: 'People and things', on: ['talk', 'desk'], rows: [
    ['1 to 4', 'choose a floor inside an elevator'], ['O', 'use or talk, a list for whatever is in front of you', { code: 'KeyO', on: [...FOOT, 'sit', 'talk', 'desk', 'gym'], bar: { gym: 'speed', walk: 'use, talk', talk: 'go on', desk: 'use the computer' } }], ['Enter', 'type to somebody you talk with', { code: 'Enter', on: ['talk'], bar: { talk: 'type to them' } }], ['L', 'listen in on people near you', { code: 'KeyL', on: [...ALL, 'talk'], bar: { talks: 'listen in' } }], ['R', 'your phone', { code: 'KeyR', on: ALL }], ['Any move key', 'get up from a desk', { bar: { desk: 'get up' } }]] },
  { title: 'Cars', on: CAR, rows: [
    ['WASD', 'drive, brake and reverse', { bar: { drive: 'drive', fsd: 'take the wheel' } }], ['Space', 'hand brake', { bar: { drive: 'brake' } }], ['F', 'Full Self-Driving', { code: 'KeyF', bar: { drive: 'self-drive', fsd: 'another place', lift: 'another place' } }], ['Enter', 'talk to your passengers, or through the window when stopped beside somebody'], ['H', 'horn', { code: 'KeyH', bar: { drive: 'horn' } }], ['O', 'get in or out', { code: 'KeyO', bar: { drive: 'get out', fsd: 'get out', lift: 'get out' } }]] },
  { title: 'Nessa', on: ['nessa', 'cat'], rows: [
    ['P', 'pet Nessa', { code: 'KeyP', on: ['nessa'], bar: { nessa: 'pet Nessa' } }], ['WASD', 'prowl', { on: ['cat'], bar: { cat: 'prowl' } }], ['Shift', 'zoomies', { on: ['cat'], bar: { cat: 'zoomies' } }], ['Space', 'hop', { on: ['cat'], bar: { cat: 'hop' } }], ['B', 'play ball', { code: 'KeyB', bar: { cat: 'ball' } }], ['C', 'be yourself again', { code: 'KeyC', on: ['cat'], bar: { cat: 'be yourself again' } }], ['O', 'meow', { code: 'KeyO', on: ['cat'], bar: { cat: 'meow' } }]] },
  { title: 'View and time', on: [], rows: [['V', 'from behind, or your own eyes', { code: 'KeyV', on: ALL, bar: { sit: 'view', gym: 'view', drive: 'view', fsd: 'view', lift: 'view' } }], ['T', 'time of day', { code: 'KeyT', on: ALL }], ['M', 'map and travel', { code: 'KeyM', on: ALL, bar: { walk: 'map', ride: 'map', sit: 'map', drive: 'map', fsd: 'map', lift: 'map' } }], ['N', 'map with your friends on it', { code: 'KeyN', on: ALL }]] },
  { title: 'Other', on: [], rows: [['C', 'self: where you are, who is near, what was said, and what you can do', { code: 'KeyC', on: [...ALL, 'talk', 'desk'], bar: { walk: 'self', ride: 'self', sit: 'self', fsd: 'self', lift: 'self', desk: 'self' } }], ['F', 'skip a stone, by the water', { code: 'KeyF', on: ['shore'], bar: { shore: 'skip a stone' } }], ['G', 'push the walk button', { code: 'KeyG', on: ['button'] }], ['K', 'agent mode and its settings', { code: 'KeyK', on: ALL }], ['Esc', 'pause', { code: 'Escape', on: [...ALL, 'cat', 'talk'] }], ['?', 'all keys', { bar: { golf: 'all keys', climb: 'all keys', walk: 'all keys', ride: 'all keys', drive: 'all keys', fsd: 'all keys', sit: 'all keys', gym: 'all keys', desk: 'all keys', cat: 'all keys', talk: 'all keys' } }]] }];
const GESTURES = [
  { title: 'Move', on: ['walk', 'ride', 'sit', 'cat'], rows: [['Left stick', 'walk; push a little to stroll. It comes to wherever you touch the left side, and the view turns with you'], ['Past the ring', 'run'], ['Far up', 'let go there and you keep running; touch again to stop'], ['Tap', 'the ground, to walk there'], ['Right stick', 'hold it to one side: look around. Pause can take it away'], ['Drag', 'anywhere else: look around too'], ['Jump', 'the small button']] },
  { title: 'People and things', on: ['talk'], rows: [['Blue button', 'does what it says: talk, sit down, a car. With nothing near it says More: your phone, bicycle, map, view and the rest'], ['Tap', 'on somebody close by: the same'], ['Type', 'say something in your own words']] },
  { title: 'Cars', on: CAR, rows: [['Left stick', 'left and right: steer'], ['Drag', 'above the pedals: look around'], ['Go, Brake', 'right thumb; brake again when you stand to go backwards'], ['Horn', 'the horn'], ['Blue button', 'get out when you stand still, or More']] },
  { title: 'Other', on: [], rows: [['Small map', 'tap it for the big map and to travel'], ['Pause', 'top left: time of day, view, agent mode']] }];
const SHED = ['Space', 'Shift', 'V', 'M', 'C'], MOST = 6;      // what goes first when the line gets long
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export class Keys {
  // o: now() gives [situation, ...things near]; able(): not typing, paused and so on; unlock, back; press(code)
  constructor(o) {
    Object.assign(this, o); this.at = -1e4; this.key = ''; this.bar = document.getElementById('keys'); this.el = document.getElementById('allkeys'); this.body = this.el.querySelector('div'); this.el.querySelector('.shut').onclick = () => this.shut(); this.el.querySelector('h2').textContent = touch ? 'What your fingers do' : 'All keys';
  }
  // Before anything else sees the key: ? for this panel, C for yourself. True when it was one of them.
  key_(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select')) return false; if (this.on && e.code === 'Escape') this.shut(); else if ((e.key === '?' || e.key === '/' || e.code === 'Slash') && (this.on || this.able())) { if (!e.repeat) this.toggle(); } else if (e.code === 'KeyC' && this.able() && this.me) { if (!e.repeat && !this.me()) return false; this.shut(); } else return false; return true;
  }
  get on() { return !this.el.hidden; }
  toggle() { if (this.on) this.shut(); else this.open(); }
  open() { this.at = performance.now(); this.el.hidden = false; this.sig = ''; this.fill(this.body, this.now()); this.body.scrollTop = 0; this.unlock(); }
  shut() { if (!this.on) return; this.at = performance.now(); this.el.hidden = true; this.back(); }
  // The groups, those for the present situation first.
  fill(box, now) {
    const L = touch ? GESTURES : TABLE, hot = g => g.on.includes(now[0]) || g.on.some(s => now.slice(1).includes(s)); box.replaceChildren(...[...L].sort((a, b) => hot(b) - hot(a)).map(g => {
      const s = el('section', hot(g) ? 'now' : ''); s.append(el('h3', '', g.title), ...g.rows.map(([k, t, o = {}]) => { const can = box === this.body && o.code && (o.on || g.on).some(q => now.includes(q)), r = el(can ? 'button' : 'p'); r.append(el('b', '', k), el('span', '', t)); if (can) { r.type = 'button'; r.onclick = () => { this.shut(); this.press(o.code); }; } return r; })); return s; }));
  }
  // The line at the bottom: only what matters right now.
  draw() {
    const now = this.now(), sig = now.join(); if (sig === this.sig) return; this.sig = sig; if (this.on) this.fill(this.body, now); if (touch) return;
    const all = TABLE.flatMap(g => g.rows), L = all.map(r => { const at = now.find(s => r[2]?.bar?.[s]); return at && { k: r[0], t: r[2].bar[at], near: at !== now[0] }; }).filter(Boolean); for (const k of SHED) if (L.length > MOST) { const i = L.findIndex(r => r.k === k && !r.near); if (i >= 0) L.splice(i, 1); }
    this.bar.replaceChildren(...L.map(r => { const last = r.k === '?', s = el(last ? 'button' : 'span'); s.append(el('b', '', r.k), ' ' + r.t); if (last) { s.type = 'button'; s.onclick = () => { this.toggle(); s.blur(); }; } return s; }));
  }
}
