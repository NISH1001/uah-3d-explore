// What somebody can sense at this very moment, read from the running game. The same facts are used twice: in words for the language model before it answers, and to check what it answered.
// A sense has up to three parts: read(W, p, f) puts facts into f, tell(f) says them, wrong(f, s, o) looks at one sentence they want to say and returns what is true instead, or nothing.
import { may } from './errand.js';
const far = (a, b) => Math.hypot((a.pos || a).x - (b.pos || b).x, (a.pos || a).z - (b.pos || b).z), KEEP = 5, LONG = 3e5, NEAR = 35;
const steps = d => d < 2.5 ? 'right beside you' : `about ${Math.round(d)} m from you`, call = q => q.name || `a ${q.talkAs?.is.toLowerCase() || 'person'}`, pick = L => L[Math.floor(Math.random() * L.length)];
const ago = t => { const s = (performance.now() - t) / 1000; return s < 20 ? 'just now' : s < 90 ? 'a minute ago' : `${Math.round(s / 60)} minutes ago`; };

// ---- their own body
const body = {
  read(W, p, f) {
    const A = p.aboard, E = p.errand; f.road = W.errands.driving(p); f.place = W.aware.space(p.pos).name; f.car = A ? A.D.car : null; f.with = !!A && A.D === W.drive && W.drive.on;
    f.seat = A ? A.own?.p === p && A.own.D === A.D || A.seat < 0 && !A.back ? 'the driver’s seat' : A.back ? 'the back seat' : 'the front passenger seat' : ''; f.moving = A ? Math.abs(A.D.u || 0) > .4 : (p.v || 0) > .25; f.entering = !!A && A.k !== undefined && A.k < 1 && A.to === 1;
    f.posture = A ? 'in a car' : p.scoot?.on ? 'on your scooter' : E?.kind === 'sit' || E?.still || E?.bench && E.s > .5 || !E && (p.seat || p.inn?.seat) ? 'sitting' : f.moving ? 'walking' : 'standing';
  },
  tell(f) { return f.road ? `Right now you are ${f.road}. You are not on foot and not in your room; if you said before that you were coming or walking somewhere, that did not happen, so say so honestly.` : f.car ? `You are inside a car, in ${f.seat}${f.entering ? ', just getting in' : ''}, and it is ${f.moving ? 'moving' : 'standing still'}.` : `You are ${f.posture}${f.posture === 'sitting' ? '' : ', on foot'}. You are NOT in a car.`.replace('on your scooter, on foot', 'on your scooter'); },
  wrong(f, s, o) {
    if (f.road) return ONFOOT.test(s) ? { line: /away from/.test(f.road) ? 'I’m at home right now. I’ll be back at work later.' : /home/.test(f.road) ? 'Sorry, I’m already in the car, on my way home. I’ll be back later.' : 'I’m still in the car, on my way to work. Give me a few minutes.' } : null;
    if (!f.car && INSIDE.test(s)) { const V = f.visitor, by = V.car && V.d < 60; if (by && o.asked && V.free > 0) return { line: pick(['Okay, getting in!', 'Coming, unlock the door.', 'Sure, one second.']), hop: true }; return { line: by ? V.d < 8 ? 'I’m standing right here, next to the car.' : 'I’m not in the car, I’m standing over here.' : `I’m not in the car. I’m ${f.place}.` }; }
    if (f.with && o.visitor && OUTSIDE.test(s)) return { line: 'I’m right here in the car with you.' };
  }
};
const ONFOOT = /\b(?:on foot|walking|almost there|not (?:driving|in (?:the|my|a) car)|heading (?:up|over|to my)|on my way (?:up|over|to (?:my|the|your) (?:desk|room|office))|(?:at|in) my (?:desk|room|office))\b|^(?:i'?m )?on my way$/i;
const INSIDE = /\b(?:i'?m|i am) (?:(?:already|now|still|right here|here|just|sitting|seated|waiting) )*(?:in|inside) (?:the|my|your|his|her|their) (?:\w+ )?(?:car|truck|tesla|passenger seat|back ?seat|front seat|driver'?s seat)\b|\b(?:i'?m|i am) (?:already |now )*(?:sitting |seated )?(?:already )?(?:inside|aboard|on board|in here)\b(?! (?:the|a|my|nsstc|cramer|jones|okt|ssb|technology)\b)|\b(?:i'?m|i am) already in\b(?= ?$|[,;])|\balready (?:in|inside) (?:the|my|your) (?:car|truck|tesla)\b/i;
const OUTSIDE = /\b(?:i'?m|i am) (?:\w+ )?(?:standing |waiting )?(?:outside|next to|beside) (?:of )?(?:the|my|your) (?:car|truck|tesla)\b|\b(?:i'?m|i am) not in (?:the|your|my) (?:car|truck|tesla)\b/i;

// ---- what is around them. Who is there comes from errand.js (knows); here are the places and the cars.
const around = {
  read(W, p, f) {
    f.see = W.errands.everyone.filter(q => q !== p && q.name && q.on && !q.car && W.aware.sees(p, q)); f.away = W.errands.everyone.filter(q => q !== p && q.name && !f.see.includes(q) && !(p.aboard && q.aboard?.D === p.aboard.D));
    f.spots = W.aware.of(p).in ? [] : W.guide.places.map(t => ({ name: t.name, d: far(t, p) })).filter(t => t.d < 70).sort((a, b) => a.d - b.d).slice(0, 3); f.cars = W.aware.of(p).in ? 0 : W.traffic.parked.filter(c => far(c, p) < 25).length;
  },
  tell(f) { return [f.spots.length ? `Close by: ${f.spots.map(t => `${t.name} (${Math.round(t.d)} m)`).join(', ')}.` : '', f.cars > 2 ? 'There are parked cars around you.' : ''].filter(Boolean).join(' '); },
  wrong(f, s) {
    const m = s.match(/\b([A-Z][a-z]+) (?:is|'s) (?:also |already |still |right |standing |sitting )*(?:here|with me|next to me|beside me)\b(?! (?:tomorrow|later|soon|often|usually|every))/), a = m && f.away.find(q => q.name === m[1]); if (a) return { line: `${a.name} isn’t here right now.` };
    const n = s.match(/\b([A-Z][a-z]+) (?:isn't|is not) (?:right )?here\b/), b = n && f.see.find(q => q.name === n[1]); if (b) return { line: `${b.name} is right over there.` };
  }
};

// ---- the visitor: where, how, and whether they can see each other
const visitor = {
  read(W, p, f) {
    const P = W.player, D = W.drive, on = D.on && !!D.car, o = on && W.rides.owners.find(o => o.c === D.car), d = far(p, on ? D : P), y = Math.abs(p.pos.y - P.pos.y) < 2.5;
    f.visitor = { d, near: y && d < 8, sees: f.with || (on ? y && d < NEAR && !W.aware.of(p).in : W.aware.sees(p, P)), car: on ? D.car : null, own: !!o && o.p === p, whose: o ? o.p.name : D.car?.owner || '', wheel: on && !D.host, driver: D.host?.p, moving: on ? Math.abs(D.u) > .4 : (P.speed || 0) > .4, free: on ? W.rides.free() : 0, how: P.mode, coffee: y && d < 14 && W.coffee?.making ? W.coffee.stage : '' };
  },
  tell(f) {
    const V = f.visitor; if (f.with) return `The visitor is in this same car with you, ${V.wheel ? 'at the wheel' : 'as a passenger'}.`; const where = V.sees ? `${steps(V.d)}, and you can see each other` : V.d < 40 ? `about ${Math.round(V.d)} m away, but out of sight` : `somewhere else, about ${Math.round(V.d / 10) * 10} m away; you cannot see them`;
    if (!V.car) return `The visitor is ${where}${V.sees ? `, ${{ walk: V.moving ? 'walking' : 'on foot', bike: 'on a bicycle', skate: 'on a skateboard', scooter: 'on an electric scooter' }[V.how] || 'on foot'}` : ''}. The visitor is not in a car.${V.coffee ? V.coffee === 'brewing' ? ' A pot of coffee that the visitor has started is brewing right now; you can take a cup of it when it is ready.' : ' The visitor is making a pot of coffee right now; there will be enough for you too.' : ''}`;
    return `The visitor sits in ${V.own ? 'your own car' : V.whose ? `${V.whose}’s car` : 'a car'}, ${V.wheel ? 'at the wheel' : 'as a passenger'}, ${where}. That car is ${V.moving ? 'moving' : 'standing still'}${V.free > 0 ? ' and has a free seat. If they ask you to get in, say yes and follow them: then you walk to the door and get in' : ' and every seat is taken'}.`;
  },
  wrong(f, s, o) {
    if (!o.visitor) return; const V = f.visitor; if (V.sees && V.d < 20 && /\bi (?:can't|cannot|can not|don't|do not) see you\b(?! (?:as|doing|being|going))/i.test(s)) return { line: 'Oh, there you are. I see you.' };
    if (!f.with && V.d > 40 && /\b(?:i'?m|i am) (?:already )?(?:right (?:behind|next to|beside)|standing (?:behind|next to|beside|in front of)|right here with) you\b/i.test(s)) return { line: `I’m not there yet. I’m ${f.place}, about ${Math.round(V.d / 10) * 10} meters from you.` };
  }
};

// ---- their own car, if they have one; how a trip stands is told by owner.js
const car = {
  read(W, p, f) { const o = W.rides.of(p); f.mine = o ? { d: far(o.c, p), home: far(o.c, o.home) < 5, taken: W.drive.on && W.drive.car === o.c && !W.drive.host, out: !!o.out_ } : null; f.trip = W.rides.fact(p).trim(); },
  tell(f) { return f.trip; },
  wrong(f, s, o) { const M = f.mine; if (M && /\bmy (?:car|tesla)(?: is|'s) (?:still |parked |right )*(?:at|by|on) (?:the|its) charger\b/i.test(s) && (M.taken || !M.home)) return { line: M.taken ? o.visitor ? 'My car? You’re the one driving it!' : 'Our friend has my car right now.' : `My car is about ${Math.round(M.d)} meters from me.` }; }
};

// ---- what they saw happen
const events = {
  read(W, p, f) { f.saw = (p.saw || []).filter(e => performance.now() - e.t < LONG); },
  tell(f) { return f.saw.length ? `What you saw happen: ${f.saw.map(e => `${ago(e.t)}, ${e.text}`).join('; ')}.` : ''; }
};

export class Senses {
  constructor(o) { Object.assign(this, o); this.list = [body, around, visitor, car, events]; this.t = 0; this.was = null; this.by = new Map(); }
  // Everything they sense now. Never kept: it is read again each time.
  feel(p) { const f = {}; for (const s of this.list) s.read(this, p, f); return f; }
  text(p) { const f = this.feel(p); return ` ${this.list.map(s => s.tell(f)).filter(Boolean).join(' ')} This is how things are at this moment. If something said earlier does not fit, it has changed since. Never say anything that contradicts it.`; }
  // One look at what they are about to say. Questions, wishes and plans are not claims. Returns null, or { line, hop }: what to say instead, and whether they get into the car now.
  check(p, line, { asked = false, visitor = true } = {}) {
    if (!line) return null; let f = null; asked &&= may(p, 'follow');
    for (const raw of line.replace(/[’‘]/g, "'").split(/(?<=[.!?…])\s+/)) { const s = raw.trim(); if (/\?$/.test(s) || /\b(?:if|when|once|until|as soon as|wish|imagine|pretend|yesterday|tomorrow|later|used to|would|could|might)\b|\b(?:i'll|will|going to|gonna)\b/i.test(s)) continue; f ||= this.feel(p); for (const k of this.list) { const w = k.wrong?.(f, s.replace(/[.!?…]+$/, ''), { asked, visitor }); if (w) return w; } }
    return null;
  }
  // The finished sentences that are true, for showing an answer while it is still coming in.
  sure(p, part, o) { const m = part.match(/^[\s\S]*[.!?…](?=\s|$)/); return m && !this.check(p, m[0], o) ? m[0] : ''; }
  saw(p, text) { const L = p.saw ||= [], l = L.at(-1); if (l?.text === text) { l.t = performance.now(); return; } L.push({ t: performance.now(), text }); if (L.length > KEEP) L.shift(); }
  // Four times a second: what has changed, and who was there to see it.
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .25; const D = this.drive, P = this.player, on = D.on && D.car, now = { car: on ? D.car : null, host: on && D.host?.p }, was = this.was, L = this.errands.everyone.filter(q => q.name && q.on && !q.car), at = on ? D : P, change = was && was.car !== now.car, c = now.car || was?.car, o = change && this.rides.owners.find(o => o.c === c);
    for (const p of L) {
      const r = this.by.get(p) || {}, d = far(p, at), with_ = p.aboard && p.aboard.D === D, sees = d < NEAR && Math.abs(p.pos.y - P.pos.y) < 2.5 && (on || with_ || this.aware.sees(p, P));
      if (change && sees && !with_) { const whose = o ? o.p === p ? 'your car' : `${o.p.name}’s car` : 'a car'; this.saw(p, now.car ? `the visitor got into ${whose}${now.host ? ' as a passenger' : ' and sat down at the wheel'}` : `the visitor got out of ${whose}`); }
      if (r.d > 14 && d <= 14 && sees && !with_) r.close = true; if (r.close && d < 9 && sees && !with_ && p.errand?.kind !== 'follow') { r.close = false; this.saw(p, on ? 'the visitor drove up to you' : 'the visitor came up to you'); r.met = true; }
      if (r.met && d > 30 && !with_) { r.met = false; this.saw(p, on ? 'the visitor drove away' : 'the visitor walked away'); }
      const D_ = p.aboard?.D || null; if (this.by.has(p) && r.D !== D_) for (const q of L) if (q !== p && far(q, p) < NEAR && (q.aboard?.D === (D_ || r.D) || this.aware.sees(q, p))) { const w = this.rides.owners.find(o => o.c === (D_ || r.D)?.car), whose = w ? w.p === q ? 'your car' : w.p === p ? 'their own car' : `${w.p.name}’s car` : 'the visitor’s car'; this.saw(q, `${call(p)} got ${D_ ? 'into' : 'out of'} ${whose}`); }
      r.d = d; r.D = D_; this.by.set(p, r);
    }
    this.was = now;
  }
}
