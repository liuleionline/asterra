"""Construct procedural occlusion and albedo atlas in azimuth / altitude coordinates."""
import math,time,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
t0=time.time()
modes=sys.argv[1:] or ['alpine','coast','mesa']
W=7680
H=384
S=W/360
N=286
A=np.arange(W,dtype=np.float32)/S
X=A[None,:];Z=np.linspace(-.23,1,N,dtype='f')[:,None]
def ss(x):
    q=np.clip(x,0,1)
    return q*q*(3-2*q)
def bell(x):return np.exp(-x*x)
def noise(k,l):
    r=rng.standard_normal((max(2,round(k)),max(2,round(l))),dtype=np.float32)
    return np.asarray(Image.fromarray(np.pad(r,((0,0),(2,2)),mode='wrap')).resize((W,N),Image.Resampling.BICUBIC,box=(2,0,r.shape[1]+2,r.shape[0])))
def smp(ar,x,y):
    ix=np.floor(x).astype('i')
    iy=np.floor(y).astype('i')
    u=ix%W;v=(ix+1)%W
    j=iy.clip(0,N-2)
    a=x-ix.astype('f');b=y-iy.astype('f')
    return (ar[j,u]*(1-a)+ar[j,v]*a)*(1-b)+(ar[j+1,u]*(1-a)+ar[j+1,v]*a)*b
def env(x,out):
    return np.interp(x,*zip(*out),period=360).astype('f')
def rngh(xs,ys):return list(zip(xs,ys))
def hsteps(n,z,lo=0):
    return rngh(np.linspace(0,360,n,endpoint=False),rng.uniform(lo,z,n))
def ridge(points,use,sc,level,frost=24,mesa=False):
    sw=noise(5,50)
    bend=Z*(3.9*sw+2.6*np.sin(X*.267))+.42*noise(5,138)+.13*noise(22,440)
    z=Z+.083*noise(3,55)+.035*noise(6,122)+.013*noise(24,448)
    x=X+bend
    crest=env(x,points)+.24*sc*noise(3,182)
    base=crest-abs(z)*(level+crest*.13)
    if mesa:
        base=base-.7*np.tanh((base-3)*3)+.38*np.tanh((base-2.75)*4.8)
        base+=1.2*ss((base-3.1)/.28)
    qx=x*S;qz=(z+.23)*(N/1.23)
    amp=1;v=0
    for j in range(7):
        k=2**j
        n=smp(noise(k*2.4,k*99),qx,qz)
        v+=amp*(.50-abs(n)+.16*n+.18*noise(4*k,142*k))
        amp*=.55
    h=base+sc*v*(.17+.83*ss((crest-.02)/3.5))
    if mesa:
        h=h+.058*np.sin(h*9.3+.5*sw)+.21*ss((h-4.2)*7)
    dz,dx=np.gradient(h)
    dz*=N/(level+.42);dx*=S
    up=1/np.sqrt(1+dx*dx+dz*dz)
    light=ss((.54-.8*dx+.44*dz)*up)
    # Local horizon self-occlusion. The high sky to the west supplies the cold rim light.
    ssmap=h-X*.45
    occ=np.maximum.accumulate(ssmap[:,::-1],axis=1)[:,::-1]-ssmap
    light*=.17+.83*ss(1-occ/.29)
    mask=ss((h-frost+1.08*noise(9,202)+.36*noise(82,1304)+1.4*(up-.43))/2.1) * (.23+.77*ss(1.9*up))
    stone,shade,blue,fog=use
    g=ss(1-h/3.3)*(.83+.14*sw+.03*noise(7,76))
    grain=(.047*noise(8,241)+.039*noise(34,471)+.042*noise(129,1920))
    col=np.zeros((N,W,3),dtype='u1')
    for i in range(3):
        rock=stone[i]*(.62+.34*up+grain)+shade[i]*(.23+.81*up)*light
        rock+=mask*((blue[i]-rock)*.62+light*[61,80,96][i])
        if mesa:rock+=light*[9,4,1][i]*np.sin(h*12+v*.33)
        col[:,:,i]=np.uint8(np.clip(rock*(1-g*.61)+fog[i]*g*.61,0,255))
    depth=np.clip(np.rint(h*S),0,H).astype('i')
    mx=np.maximum.accumulate(depth[::-1],axis=0)[::-1]
    cnt=mx[:-1]-mx[1:];j,k=np.where(cnt>0)
    hi=mx[j,k];num=cnt[j,k]
    for i in range(num.max(initial=0)):
        if not len(j):break
        out[H-hi+i,k,:3]=col[j,k]
        out[H-hi+i,k,3]=255
        keep=num>i+1
        j,k,hi,num=j[keep],k[keep],hi[keep],num[keep]
    return mx[0]
def treeline(ground,n,bigtree=False):
    img=Image.fromarray(out);draw=ImageDraw.Draw(img)
    for j in range(n):
        x=int(rng.integers(0,W));y=H-int(ground[x])+1
        if y>=H:continue
        sz=int(rng.uniform(2,10)*(1+4.1*bigtree*rng.random()**4))
        col=tuple(np.uint8(np.array([5,13,20])*rng.uniform(.62,1.16)))+(255,)
        if bigtree:
            draw.line((x,y-sz,x,y+2),col,1)
            for k in range(2,sz):
                radius=int((.12*k+1)*rng.uniform(.4,1.1))
                draw.line((x-radius,y-sz+k,x+radius,y-sz+k),col)
        else:
            draw.polygon([(x,y-sz),(x-sz*.21,y+1),(x+sz*.2,y+1)],col)
    out[:]=np.asarray(img)
def towns(g,centers):
    for a,z,s,num in centers:
        for _ in range(num):
            cx=rng.normal(a,s*.63)
            y0=rng.uniform(.08,z)*S
            p=rng.uniform(.2,.95); size=rng.uniform(.45,1.12)
            for l in range(int(rng.integers(6,28))):
                x=int(rng.normal(cx,.53)*S)%W
                y=H-int(y0+rng.normal(0,1.1))
                if y>=H or y<=0 or y<=H-g[x]:continue
                i=max(0,y-8);j=min(H,y+9);m=max(0,x-8);n=min(W,x+9)
                yy,xx=np.ogrid[i:j,m:n]
                r2=(xx-x)**2+(yy-y)**2
                watts=(.12*bell(np.sqrt(r2)/4.1)+.24*bell(np.sqrt(r2)/1.8)+1.31*np.exp(-r2/(.94*size)))[:,:,None]
                temp=rng.uniform(.2,.92)
                if rng.random()<.12:c=np.array([135,193,255])
                else:c=np.array([255,112+84*temp,41+73*temp])
                out[i:j,m:n,:3]=np.minimum(out[i:j,m:n,:3]+watts*c*p*rng.uniform(.35,1.27),255).astype('u1')
far=([27,52,73],[25,31,42],[67,101,130],[79,118,136])
far2=([14,34,52],[19,30,41],[58,93,134],[56,86,99])
peak=([7,20,34],[13,26,43],[42,73,104],[27,53,69])
hill=([4,12,23],[9,14,23],[34,50,72],[13,31,42])
near=([3,8,15],[4,8,10],[17,34,53],[7,15,23])
for mode in modes:
    rng=np.random.default_rng({'alpine':6459,'coast':193,'mesa':821}[mode])
    out=np.zeros((H,W,4),dtype='u1')
    if mode=='alpine':
        ridge(hsteps(126,6.3,2.6),far,.66,9.5,3.4)
        ridge([(0,5.1),(12,7.2),(19,9.1),(31,2.6),(39,4.5),(52,3),(70,8.1),(83,7.9),(86,10.2),(89,7.8),(120,1),(123,4.5),(146,3),(159,10.4),(163,7.5),(169,9.7),(181,8.1),(191,5.6),(196,7),(203,4.9),(213,6.1),(223,2.8),(229,4.65),(238,3.3),(241,5.1),(249,3.1),(254,1.7),(263,4.2),(277,3.9),(285,8.6),(289,7.1),(298,7.3),(300,9.2),(309,5.2),(318,7.8),(323,3.1),(343,1.5),(347,6)],far2,.96,16,4.2)
        ridge([(0,2.6),(6,3.1),(28,-1.5),(37,4),(48,1.8),(58,7.9),(61,6),(64,6.6),(81,1.1),(101,-2),(130,6),(143,2),(161,2.8),(170,6.1),(178,9.2),(185,8.3),(189,10.4),(194,6.4),(200,7.5),(204,6),(208,8.6),(212,5.5),(216,6.8),(226,2.1),(231,2.8),(237,1.1),(242,.4),(250,-.4),(266,1.7),(269,3.2),(277,2.4),(287,5.3),(296,4.3),(303,7.1),(311,9.3),(313,7.2),(318,7.8),(333,.7),(344,2.6)],peak,.71,13,4.3)
        g=ridge([(0,2.8),(20,-.8),(63,1.6),(81,3.3),(108,-1),(133,2.4),(171,1.3),(179,4.3),(191,3.8),(197,4.1),(212,2.65),(220,2.88),(229,.86),(234,.53),(244,.06),(254,.12),(271,1.4),(275,1.94),(280,1.5),(298,4.32),(311,2.12),(324,4.2),(336,.61),(351,3.77)],hill,.33,7)
        treeline(g,4900)
        towns(g,[(6,1,2.2,10),(66,.47,4.1,18),(85,.55,1.4,5),(130,1.02,3,13),(175,.43,1.4,11),(202,.72,1.2,8),(216,.62,3.9,13),(224,.43,1.5,9),(232,.31,1.94,3),(267,.48,1.8,6),(274,.57,1.5,3),(308,.61,4.5,15),(339,.83,1.5,5)])
        fg=ridge([(0,1.9),(18,-.9),(55,.88),(74,-.4),(101,2.23),(115,1.3),(128,-1),(146,2.45),(165,1.1),(172,3.66),(188,2.86),(203,1.64),(214,-.4),(245,-.38),(276,-.07),(293,.86),(307,2.34),(316,1.24),(329,-.6)],near,.15,5)
        treeline(fg,2950,True)
    elif mode=='coast':
        ridge([(0,1.2),(14,4.1),(24,.38),(49,-1.4),(80,.65),(96,4.2),(106,4.5),(120,1.7),(162,-1),(181,3.4),(194,4.88),(215,1.81),(232,-.29),(267,-.55),(277,.28),(284,2.87),(306,4.03),(310,3.1),(318,3.51),(328,.18),(336,-1.34)],far2,.51,10)
        g=ridge([(0,.16),(12,2),(26,-.44),(75,-1.02),(89,2.71),(97,3.25),(108,.48),(132,.06),(173,-.5),(192,2.38),(198,3.13),(206,1.65),(231,-.63),(273,-.25),(290,1.74),(324,.18),(352,-.35)],hill,.22,6)
        towns(g,[(11,.66,6,28),(93,.53,5,44),(103,1.1,3,12),(194,.55,4.7,21),(203,1.15,3.2,24),(211,.46,1.5,9),(285,.76,2.9,16),(298,.45,2,19),(312,.42,4.3,15)])
        fg=ridge([(0,-.5),(26,1.76),(29,.84),(46,-.73),(84,-1),(123,2.7),(144,1.3),(161,-.1),(177,2.7),(187,2.8),(194,.53),(206,-.31),(291,-.5),(303,2.15),(322,1.38),(341,-.28)],near,.42,6.5)
    else:
        ridge(hsteps(71,4.6,1.6),far2,.31,8,24,True)
        g=ridge([(0,3.32),(21,5),(22,6),(32,1.3),(53,.55),(76,4.5),(96,.9),(119,2.4),(141,4.81),(156,1.6),(177,4.1),(191,4.65),(202,4.8),(210,3.9),(221,1.2),(245,.4),(257,.9),(281,2.2),(299,5.4),(306,3.7),(333,2.7)],peak,.28,8,24,True)
        towns(g,[(6,.28,4,5),(108,.26,2,7),(198,.92,1.5,6),(260,.31,1.05,3),(281,.37,.9,6)])
        ridge(hsteps(34,1.92,.18),near,.12,4)
    im=Image.fromarray(out)
    im.save(mode+'.webp',quality=94,method=5)
    # Keep a fast elevation lookup so selecting a star hidden behind a ridge is impossible.
    elev=np.floor((out[:,:,3]>.0).sum(axis=0)/H*255+.5).astype('u1')
    Path(mode+'.dat').write_bytes(elev.tobytes())
    print(mode,round(time.time()-t0,1),flush=True)
