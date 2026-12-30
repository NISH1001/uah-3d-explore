# The two small maps of the Saturn V hall's floor, out of what tools/bake_hall_feet.mjs read: python3 tools/bake_hall_feet.py IN OUTDIR (numpy, pillow)
#   hall_feet.webp   10 cm a dot, grey: how much of the open space above the spot is free; the soft shadow under all that stands there
#   hall_mirror.webp 25 cm a dot: colour of what stands there, and in alpha its height in 5 m; for the reflections in the polished floor
import sys,numpy as np; from PIL import Image
inn,out=sys.argv[1:3]; T=np.fromfile(inn+'.tri','f4').reshape(-1,3,3); C=np.fromfile(inn+'.col','f4').reshape(-1,4); L,Z0,Z1=145.1,2.,29.4
rng=np.random.default_rng(4); H=5.
def spots(step):      # points strewn evenly over all triangles
    a=T[:,1]-T[:,0]; b=T[:,2]-T[:,0]; area=.5*np.linalg.norm(np.cross(a,b),axis=1); n=np.minimum(400000,np.ceil(area/step**2*3).astype(int)); i=np.repeat(np.arange(len(T)),n); u,v=rng.random((2,len(i))); f=u+v>1; u[f]=1-u[f]; v[f]=1-v[f]
    return T[i,0]+a[i]*u[:,None]+b[i]*v[:,None],i
P,i=spots(.05); k=(P[:,1]>.03)&(P[:,1]<H)&(P[:,0]>0)&(P[:,0]<L)&(P[:,2]>Z0)&(P[:,2]<Z1); P,i=P[k],i[k]; print('triangles',len(T),'points',len(P))
# 1) the space over the floor in blocks of 10 x 10 cm, 14 layers that grow with the height
R=.1; W,D=int(round(L/R)),int(round((Z1-Z0)/R)); ys=np.array([.03,.12,.25,.4,.6,.8,1.05,1.35,1.7,2.1,2.6,3.2,4,5]); full=np.zeros((len(ys)-1,D,W),bool); full[np.clip(np.searchsorted(ys,P[:,1])-1,0,len(ys)-2),np.minimum(D-1,((P[:,2]-Z0)/R).astype(int)),np.minimum(W-1,(P[:,0]/R).astype(int))]=True
# rays: 20 round, 7 up, weighted by the cosine to the floor
hid=np.zeros((D,W)); tot=0; el=np.arcsin(np.sqrt((np.arange(7)+.5)/7))      # equal weight with the cosine
for ia,a in enumerate((np.arange(72)+.5)/72*2*np.pi):
    for e in el+(rng.random()-.5)*.12:
        dead=np.zeros((D,W),bool); tan=np.tan(min(e,1.5)); d=.05+.09*rng.random()
        while d<4.5 and d*tan<H:
            y=d*tan; 
            if y>ys[0]:
                l=np.searchsorted(ys,y)-1; dx,dz=int(round(np.cos(a)*d/R)),int(round(np.sin(a)*d/R)); s=np.zeros((D,W),bool); s[max(0,-dz):D-max(0,dz),max(0,-dx):W-max(0,dx)]=full[l,max(0,dz):D-max(0,-dz),max(0,dx):W-max(0,-dx)]; dead|=s
            d+=max(.08,min(.1/max(tan,.3),.05+d*.07))
        hid+=dead; tot+=1
under=full[:3].any(0); o=1-hid/tot
# spots under a thing itself take the shade of their darkest neighbour, so that no light seam shows at its foot
from PIL import ImageFilter
m=Image.fromarray((np.clip(o,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(.9)); m.save(out+'/hall_feet.webp',quality=82,method=6)
# 2) mirror: 25 cm cells: colour of what stands on the floor there, and how high it is. What only hangs above (the rocket) is left out: the shader draws that from its form.
Q=.25; w,dd=int(np.ceil(L/Q)),int(np.ceil((Z1-Z0)/Q)); N=w*dd; g=np.minimum(dd-1,((P[:,2]-Z0)/Q).astype(int))*w+np.minimum(w-1,(P[:,0]/Q).astype(int)); low=np.full(N,9.); np.minimum.at(low,g,P[:,1]); top=np.zeros(N); np.maximum.at(top,g,P[:,1])
k=P[:,1]<3.; n=np.bincount(g[k],minlength=N); c=np.stack([np.bincount(g[k],(C[i[k],j]/255)**2.2,N) for j in range(3)],-1); wall=1200*Q*np.maximum(np.minimum(top,3.),.15); print('cells',((low<.9)&(n>5)).sum(),'solid',((low<.9)&(n>.33*wall)).sum()); 
raw=((low<.9)&(n>5)).reshape(dd,w); sh=lambda a,f:f([np.roll(a,(y,x),(0,1)) for y in(-1,0,1) for x in(-1,0,1)]); al=lambda L:np.logical_and.reduce(L); an=lambda L:np.logical_or.reduce(L); wide=sh(sh(raw,al),an)&raw; on=wide.ravel()|((low<.9)&(n>.62*wall)&(top>1.35))
# walls along the edge of the floor stay out: only the first 25 cm
c=(c/np.maximum(n,1)[:,None]).reshape(dd,w,3); on=on.reshape(dd,w); top=np.where(on,np.minimum(top.reshape(dd,w),H)/H,0)
# colour runs on into the empty cells, so that no black edge is mixed in
m=on.astype(float); cc=c*m[...,None]; fill=c.copy()
for _ in range(40):
    r=lambda a:sum(np.roll(a,(y,x),(0,1)) for y in(-1,0,1) for x in(-1,0,1)); a,b=r(m),r(cc); new=(m==0)&(a>0); cc[new]=(b/np.maximum(a,1e-6)[...,None])[new]; m=np.where(new,1.,m)
img=np.dstack([np.clip(cc,0,1)**(1/2.2),top]); im=Image.fromarray((img*255).astype('u1'),'RGBA'); im.save(out+'/hall_mirror.webp',lossless=True,exact=True,method=6)
import os; print({f:os.path.getsize(out+'/'+f) for f in('hall_feet.webp','hall_mirror.webp')},(W,D),(w,dd))
