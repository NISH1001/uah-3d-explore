"""How many lanes each street of the game has, and which have a middle lane for turning left: from OpenStreetMap (ODbL).
Writes src/roads/roadlanes.json, which src/roads/turnlanes.js reads. Run it again whenever the map there has been improved.

  python3 -I tools/build_lanes.py [answer.json]     # with a saved answer of the Overpass API it does not go online
"""
import json, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOX = '34.7160,-86.6500,34.7356,-86.6295'
QUERY = f'[out:json][timeout:40];way["highway"]["lanes"]({BOX});out tags;'

if len(sys.argv) > 1: data = json.loads(Path(sys.argv[1]).read_text())
else:
    q = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': QUERY}).encode(), {'User-Agent': 'map-client'})
    data = json.loads(urllib.request.urlopen(q, timeout=60).read())
ours = {r['id'] for f in (ROOT / 'public/data').glob('*.json') for r in (lambda d: d.get('roads', []) if isinstance(d, dict) else [])(json.loads(f.read_text())) if isinstance(r, dict) and 'id' in r}
num = lambda t, k: int(t[k]) if t.get(k, '').isdigit() else None
out = {}
for w in data['elements']:
    t = w.get('tags', {}); n = num(t, 'lanes')
    if w['id'] not in ours or not n: continue
    a, b, both = num(t, 'lanes:forward'), num(t, 'lanes:backward'), num(t, 'lanes:both_ways')
    if both is None and t.get('oneway') != 'yes' and a and b: both = n - a - b
    out[str(w['id'])] = {'lanes': n, **({'middle': 1} if both == 1 else {})}
if not out: sys.exit('Nothing found: the file stays as it was.')
(ROOT / 'src/roads/roadlanes.json').write_text('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in sorted(out.items(), key=lambda q: int(q[0]))) + '\n}\n')
print(len(out), 'streets, with a middle lane:', [k for k, v in out.items() if 'middle' in v])
