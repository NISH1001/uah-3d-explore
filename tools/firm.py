# Writes src/world/firm.js: solid parts for hard things that can be seen but were walked through. Reads what a run of the game found hollow (solid.json: cells of 25 cm) and the materials that are hard.
import json,sys
from collections import defaultdict
R=json.load(open(sys.argv[1])); HARD=json.load(open(sys.argv[2])); q=.25; N=R['names']; cells=defaultdict(list)
for x,z,u,i,t,rgb,y in R['out']:
    if any(N[i].startswith(h) for h in HARD): cells[(x,z)].append((y,t))
cells={k:(min(y for y,_ in v)-min(t for _,t in v)-.1 if min(t for _,t in v)<.8 else min(y for y,_ in v)-.13,max(y for y,_ in v)+.13) for k,v in cells.items()}; cells={k:v for k,v in cells.items() if v[1]-v[0]>.55}; done=set(); B=[]
near=lambda a,b:abs(a[0]-b[0])<.45 and abs(a[1]-b[1])<.45
for k in sorted(cells):
    if k in done: continue
    x,z=k; w=d=1; v=cells[k]; ok=lambda p:p in cells and p not in done and near(cells[p],v)
    while ok((x,z+d)) and d<40: d+=1
    while w<40 and all(ok((x+w,z+j)) for j in range(d)): w+=1
    S=[(x+a,z+b) for a in range(w) for b in range(d)]; done.update(S); B+=[round((x-8000)*q+w*q/2,2),round((z-8000)*q+d*q/2,2),round(w*q-(.1 if w==1 else 0),2),round(d*q-(.1 if d==1 else 0),2),round(min(cells[s][0] for s in S),1),round(max(cells[s][1] for s in S),1)]
open(sys.argv[3],'w').write('''// Hard things that can be seen have to be solid too. Made by tools/firm.py from a check of the whole map, for what its own file forgot: bleachers, signs, posts, rails, dumpsters, pumps.
// Boxes: middle x, middle z, width, depth, from this height, to that height.
const B = '''+json.dumps(B,separators=(',',':'))+''';
export function firm(world, R) { for (let i = 0; i < B.length; i += 6) { const [x, z, w, d, a, b] = B.slice(i, i + 6); world.createCollider(R.ColliderDesc.cuboid(w / 2, (b - a) / 2, d / 2).setTranslation(x, (a + b) / 2, z).setFriction(.8)); } }
'''); print(len(cells),'cells',len(B)//6,'boxes')
