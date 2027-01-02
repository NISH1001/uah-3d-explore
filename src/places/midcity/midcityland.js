// The two pictures of one of MidCity's grounds: what lies where (red is black top, green is paving) and how it looks from high above. Nothing here knows the game: only numbers go in and canvases
// come out, so that it can be worked out beside the game (midcitylandwork.js) while the campus is being built. midcity.js makes the ground from them.
import { settle, tidy, sheet, drop } from '../../world/tidyland.js';
import { lots } from '../../core/lots.js';

// p: where the ground lies { x0, z0, nx, nz }. image: the picture from the scan. dots: how wide the first picture is. walks: the lines beside University Drive, only for the pieces along it.
// paint: draws streets and lots on the first picture. wood: trees [x, z, radius]. houses: their outlines. Gives { land, air, tar }: both pictures and the lines round the black top.
export function landOf(p, image, dots, walks, paint, wood, houses) {
  const W = (p.nx - 1) * 2, H = (p.nz - 1) * 2, [land, q] = sheet(dots, dots), scan = walks ? settle(image, p, walks) : image;
  // the picture from the scan has dots of 40 cm: drawn a few times a little beside itself its edges are smooth
  q.fillStyle = '#000'; q.fillRect(0, 0, dots, dots); const [few, f] = sheet(scan.width, scan.height); f.scale(few.width / W, few.height / H); let n = 0; for (const i of [-.3, 0, .3]) for (const j of [-.3, 0, .3]) { f.globalAlpha = 1 / ++n; f.drawImage(scan, i, j, W, H); } q.drawImage(few, 0, 0, dots, dots); drop(few); if (walks) drop(scan); q.scale(dots / W, dots / H); q.translate(-p.x0, -p.z0); q.save(); paint(q); q.restore(); const { tar } = tidy(land, p);
  const [air, a] = sheet(Math.round(W * 1.5), Math.round(H * 1.5)), r = lots(41); a.fillStyle = '#5d6b45'; a.fillRect(0, 0, air.width, air.height); for (let i = 0; i < W * H / 260; i++) { a.fillStyle = r() < .5 ? '#7a80551c' : '#3f55301c'; a.beginPath(); a.ellipse(r() * air.width, r() * air.height, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 6.3); a.fill(); }
  const [ink, k] = sheet(air.width, air.height); k.drawImage(land, 0, 0, air.width, air.height); const im = k.getImageData(0, 0, air.width, air.height), c = im.data; for (let i = 0; i < c.length; i += 4) { const m = Math.max(c[i], c[i + 1]), g = c[i + 1] > c[i]; c[i] = g ? 201 : 112; c[i + 1] = g ? 194 : 114; c[i + 2] = g ? 178 : 116; c[i + 3] = m; } k.putImageData(im, 0, 0); a.drawImage(ink, 0, 0); drop(ink);
  a.scale(air.width / W, air.height / H); a.translate(-p.x0, -p.z0); a.fillStyle = '#33472a'; for (const [x, z, R] of wood) if (x > p.x0 - 9 && x < p.x0 + W + 9 && z > p.z0 - 9 && z < p.z0 + H + 9) { a.beginPath(); a.arc(x, z, R, 0, 6.3); a.fill(); }
  a.fillStyle = '#b9b4a8'; for (const h of houses) { a.beginPath(); h.forEach(([x, z], i) => a[i ? 'lineTo' : 'moveTo'](x, z)); a.fill(); }
  return { land, air, tar };
}

// What a painter does to a canvas, written down so that it can be done again somewhere else. Painters of the ground only draw. Should one ever ask the canvas something (a measure, a gradient),
// this throws, and the pictures are made in the game itself as before.
const proto = typeof CanvasRenderingContext2D === 'undefined' ? OffscreenCanvasRenderingContext2D.prototype : CanvasRenderingContext2D.prototype, DRAWS = /^(save|restore|scale|rotate|translate|transform|setTransform|resetTransform|beginPath|closePath|moveTo|lineTo|bezierCurveTo|quadraticCurveTo|arc|arcTo|ellipse|rect|roundRect|fill|stroke|clip|fillRect|strokeRect|clearRect|setLineDash|fillText|strokeText)$/;
export function record(paint) {
  const L = [], q = new Proxy({}, { get(o, k) { if (DRAWS.test(k)) return (...a) => { L.push([k, a]); }; if (k in o) return o[k]; throw new Error(`a painter of the ground reads ${String(k)}`); }, set(o, k, v) { if (!(k in proto) || typeof v === 'object') throw new Error(`a painter of the ground sets ${String(k)}`); o[k] = v; L.push([k, v]); return true; } });
  paint(q); return L;
}
export const replay = (q, L) => { for (const [k, v] of L) if (Array.isArray(v)) q[k](...v); else q[k] = v; };
