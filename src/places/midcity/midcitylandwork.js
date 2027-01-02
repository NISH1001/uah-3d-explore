// Paints the grounds of MidCity beside the game (midcityland.js), so that the start does not wait for them. First comes what all grounds share, then one ground after the other.
import { landOf, replay } from './midcityland.js';
import { sheet, drop } from '../../world/tidyland.js';
let all = null;
// The first canvas of a helper waits for the game to have a moment, and later the game has none (midcity.js): so one is made at once, while the game still fetches its map.
try { const [c, q] = sheet(8, 8); q.fillRect(0, 0, 8, 8); q.getImageData(0, 0, 1, 1); drop(c); } catch { }
onmessage = ({ data }) => {
  if (data.all) { all = data.all; return; } const { id, p, scan, dots, east } = data;
  try { const [image, q] = sheet(scan.width, scan.height); q.putImageData(scan, 0, 0); const o = landOf(p, image, dots, east ? all.walks : null, q => replay(q, all.paint), all.wood, all.houses); drop(image); const land = o.land.transferToImageBitmap(), air = o.air.transferToImageBitmap(); postMessage({ id, land, air, tar: o.tar }, [land, air]); }
  catch (e) { postMessage({ id, failed: String(e) }); }
};
