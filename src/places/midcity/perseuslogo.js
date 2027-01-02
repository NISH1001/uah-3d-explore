// The round mark of Perseus Sound Bar, drawn by hand as paths after photos of its door: the name in an arc, grooves of a record on both sides, and a bust with curls in profile that holds a record.
// ink: its colour; gap: the colour of the fine lines inside, or null to cut them out, as on glass.
export function mark(q, x, y, R, ink = '#f6f6f2', gap = null) {
  q.save(); q.translate(x, y); q.scale(R, R); q.fillStyle = q.strokeStyle = ink; q.lineCap = 'round'; q.lineJoin = 'round'; q.textAlign = 'center'; q.textBaseline = 'middle';
  const PI = Math.PI, dot = (a, b, r) => { q.beginPath(); q.arc(a, b, r, 0, 7); q.fill(); }, arc = (a, b, r, s, e, w) => { q.lineWidth = w; q.beginPath(); q.arc(a, b, r, s, e); q.stroke(); };
  const word = (t, r, size, step, up, font) => [...t].forEach((c, i) => { const a = (i - (t.length - 1) / 2) * step * up; q.save(); q.rotate(a); q.translate(0, -r * up); q.scale(size / 100, size / 100); q.font = font; q.fillText(c, 0, 0); q.restore(); });
  word('PERSEUS', .87, .3, .305, 1, '900 100px "Arial Black",Impact,Arial'); word('SOUND BAR', .95, .115, .125, -1, '800 100px Arial');
  for (const [r, a] of [[.99, .1], [.9, .06], [.81, 0]]) { arc(0, 0, r, PI * .72 - a, PI * 1.12, .034); arc(0, 0, r, -PI * .12, PI * .28 + a, .034); } arc(0, 0, .7, 0, 7, .036);
  // shoulders and neck, the face looking right, the curls
  q.save(); q.beginPath(); q.arc(0, 0, .7, 0, 7); q.clip(); q.beginPath(); q.moveTo(-.62, .55); q.bezierCurveTo(-.56, .3, -.34, .3, -.24, .14); q.lineTo(-.2, -.06); q.lineTo(.02, .0); q.bezierCurveTo(.0, .16, .06, .26, .2, .34); q.lineTo(.34, .72); q.lineTo(-.6, .72); q.fill();
  q.beginPath(); q.moveTo(-.22, -.42); q.bezierCurveTo(-.06, -.5, .06, -.42, .08, -.32); q.lineTo(.1, -.24); q.lineTo(.16, -.15); q.lineTo(.1, -.12); q.lineTo(.12, -.07); q.lineTo(.09, -.05); q.lineTo(.1, .0); q.bezierCurveTo(.06, .06, -.04, .06, -.12, .02); q.lineTo(-.26, -.1); q.fill();
  const C = [[-.02, -.46], [-.14, -.52], [-.27, -.48], [-.37, -.39], [-.42, -.27], [-.41, -.14], [-.35, -.03], [-.27, .06], [-.13, -.4], [-.26, -.34], [-.31, -.21], [-.28, -.09], [-.17, -.27]]; for (const [a, b] of C) dot(a, b, .085);
  if (gap) q.strokeStyle = q.fillStyle = gap; else q.globalCompositeOperation = 'destination-out';
  C.forEach(([a, b], i) => arc(a, b, .046, i * .9, i * .9 + 4.4, .02)); arc(.02, -.235, .03, PI * 1.1, PI * 1.95, .018); q.lineWidth = .03; q.beginPath(); q.moveTo(-.12, .06); q.bezierCurveTo(-.02, .1, -.02, .2, .02, .3); q.stroke(); for (const k of [0, 1, 2]) { q.lineWidth = .024; q.beginPath(); q.moveTo(-.44 + k * .13, .68); q.bezierCurveTo(-.36 + k * .13, .56, -.2 + k * .12, .52, -.06 + k * .12, .5 + k * .03); q.stroke(); }
  dot(.33, .08, .345); q.globalCompositeOperation = 'source-over'; q.fillStyle = q.strokeStyle = ink; dot(.33, .08, .315); if (gap) q.strokeStyle = q.fillStyle = gap; else q.globalCompositeOperation = 'destination-out'; for (const [r, s] of [[.27, -1.2], [.235, -1], [.2, -.9]]) { arc(.33, .08, r, s, s + 1.3, .013); arc(.33, .08, r, s + PI, s + PI + 1.3, .013); } dot(.33, .08, .105); q.globalCompositeOperation = 'source-over'; q.fillStyle = ink; dot(.33, .08, .03);
  // the fingers over the rim
  for (let i = 0; i < 4; i++) { q.save(); q.translate(.1 + i * .06, .38 + i * .025); q.rotate(-.5 + i * .1); q.beginPath(); q.ellipse(0, 0, .026, .085, 0, 0, 7); q.fill(); q.restore(); } q.restore(); q.restore();
}
