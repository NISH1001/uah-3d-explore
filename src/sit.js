// Sitting at a desk. `s` runs from 0, standing, to 1, seated.
export function sit(R, s, t, o = {}) {
  const k = R.root.scale.y; R.root.position.y = (.57 - .95 * k) * s; R.pose('hips', -.25 * s * (1 - s) * 4 * .5); R.pose('spine', .05 * s + Math.sin(t * 1.5) * .01, 0, (o.lookY || 0) * .15); R.pose('head', (o.lookX || 0) + (o.talk > 0 ? .05 * Math.sin(t * 4) : 0), 0, (o.lookY || 0) * .75);
  for (const [i, side] of ['L', 'R'].entries()) { const d = i ? 1 : -1, tap = o.typing ? Math.sin(t * 13 + i * 2) * .03 : 0, g = o.talk > 0 && i ? .35 + .15 * Math.sin(t * 2.3) : 0; R.pose('thigh' + side, 1.5 * s, d * .06); R.pose('shin' + side, (-1.45 + d * .05) * s); R.pose('arm' + side, .5 * s + g, d * .05); R.pose('fore' + side, .12 + .88 * s + tap + g * .8, -d * .22 * s); }
}
