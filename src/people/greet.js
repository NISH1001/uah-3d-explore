// The first thing a friend says when you turn to them: about what is going on right now, before any of their usual lines.
import { Talk } from './talk.js';
const pick = a => a[Math.floor(Math.random() * a.length)], NEWS = 18e4;
const SAID = [
  [/ticket for leaving/, ['Can you believe it? Forty dollars, for two minutes.', 'I got a parking ticket. Don’t say anything.']],
  [/could not/, ['I couldn’t get the car into a space. I don’t like leaving it there.']],
  [/you parked your car|went back to park/, ['Okay, the car’s parked. Where to?', 'Sorry, I had to move the car. What’s next?']],
  [/you got out of/, ['So, here we are. What now?', 'Nice ride. What’s next?']]];
export function greetings(rides) {
  Talk.open = (p, lines) => {
    if (!p.name) return pick(lines); const now = performance.now(), again = p.spoke && now - p.spoke < NEWS; p.spoke = now;
    const o = rides.of(p), with_ = p.errand?.kind === 'follow', last = p.lately?.at(-1);
    if (last && last !== p.told && now - last.t < NEWS && (with_ || /ticket|park/.test(last.text))) { const hit = SAID.find(([r]) => r.test(last.text)); if (hit) { p.told = last; return pick(hit[1]); } }
    if (with_) return pick(['Right behind you. What’s up?', 'Yeah? Where are we going?', 'I’m with you. What is it?']); if (again) return pick(['Yeah?', 'What’s up?', 'Hm?', 'Yes?']);
    const away = o && Math.hypot(o.c.x - o.home.x, o.c.z - o.home.z) > 2, ok = away ? lines.filter(l => !/charg/i.test(l)) : lines; return pick(ok.length ? ok : ['Hey, what’s up?']);
  };
}
