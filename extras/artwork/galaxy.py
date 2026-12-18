"""An original synthetic galactic radiance texture. Coordinates span l = -180..180, b = +54..-54.
The Galactic plane is astronomical. Subpixel stellar haze and dust detail are an artistic rendering."""
import numpy as np
from PIL import Image
import sys,math,time
start=time.time()
W=int(sys.argv[1]) if len(sys.argv)>1 else 5120
H=round(W*.3)
rng=np.random.default_rng(69122)
l=np.linspace(-180,180,W,endpoint=False,dtype='f')[None,:]
b=np.linspace(54,-54,H,dtype='f')[:,None]
def G(x):return np.exp(-x*x)
def S(x):
    a=x.clip(0,1)
    return a*a*(3-2*a)
def cloud(l0,b0,r,s,phi=0,x=l,y=b):
    a=math.radians(phi)
    X=x-l0;Y=y-b0
    return G((X*math.cos(a)+Y*math.sin(a))/r)*G((-X*math.sin(a)+Y*math.cos(a))/s)
def blur(a,z):
    w=round(W/z);h=round(H/z)
    return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BILINEAR).resize((W,H),Image.Resampling.BICUBIC))
def noise(xx,yy):
    x=max(3,round(xx));y=max(2,round(yy))
    a=rng.standard_normal((y,x),dtype='f')
    return np.asarray(Image.fromarray(np.pad(a,((0,0),(2,2)),mode='wrap')).resize((W,H),Image.Resampling.BICUBIC,box=(2,0,x+2,y)))
def fields(x,y,amp=.6,layers=8,rough=False):
    v=0
    for i in range(layers):
        n=noise(x*2**i,y*2**i)
        if rough and i<4:n=abs(n)-.62
        v+=n*(amp**i)
    return v
def warp(a,x,y):
    p=((x+180)/360*W)%W;q=np.clip((54-y)*H/108,0,H-1.01)
    i=p.astype('i')%W;j=q.astype('i')
    f=p-i.astype('f');g=q-j.astype('f')
    u=(i+1)%W
    return (a[j,i]*(1-f)+a[j,u]*f)*(1-g)+(a[j+1,i]*(1-f)+a[j+1,u]*f)*g
A=fields(24,11,.61,8)
B=fields(18,8,.59,8)
F=fields(57,28,.65,7)
V=fields(98,34,.7,6)
C=warp(fields(23,10,.66,8),l+2.14*A+.34*F,b+2.87*B+.57*V)
E=warp(fields(51,19,.64,7,True),l+.83*B+.52*F,b+.52*V+.65*A)
t=warp(fields(38,35,.62,7),l+.79*C,b+.47*F+.27*B)
print('turbulence',time.time()-start,flush=True)
L=l+.58*C+.29*V
z=b+.67*A+.5*C+.34*F+.21*E
# Star clouds change temperature and density with Galactic longitude.
mix=G(l/99)*.63+.47*G((l+66)/50)+.29*G((l-81)/26)+.13*G((l-134)/34)
bulge=cloud(1,-.9,20,12.1,4,L,z)
bulge2=cloud(-.5,-2.9,13.5,8.7,8,L,z)
lane=G((z-.65*B)/6.3)
wide=G((z+.8*C)/14.4)
far=G((z+1.6*C)/23.)
density=.04+.12*S(.48+.28*B)+.22*mix
dense=(.16*far+.47*wide+lane*.74+G(z/3.2)*.43)*density
dense*=.72+.49*S(.5+.31*V+.26*A)+.37*S(.53+.36*C)
# Interrupted bright patches along the Sagittarius, Carina and Cygnus arms.
for xc,yc,rx,ry,angle,intensity in [
    (-96,-3,13,4,4,.14),(-73,-.8,12.5,4.5,-9,.42),(-61,1.7,8,3,2,.38),(-54,-2.1,5,2,11,.17),
    (-36,-2,11,3.6,17,.38),(-27,-1.7,7,2,-17,.24),(-16,-.4,8,4,3,.49),(-5,-3.7,5,2.5,-7,.52),
    (2,-4.9,5.1,2.4,-11,.53),(5,-1.5,2.5,1.1,-16,.52),(13.6,-1.1,3,1.4,13,.56),(27,-2.9,11,2.2,13,.31),
    (52,-2.8,11,3.2,-4,.14),(76,-3,14,4,7,.22),(87,4,14,4.4,2,.25),(112,-1,10,4,5,.21),
    (145,-2.7,11,5,5,.12),(-145,0,13,4.5,1,.095)]:
    dense+=intensity*cloud(xc,yc,rx,ry,angle,L,z)
dense+=.94*bulge+.78*bulge2
# Warped absorbing dust; b=0 is the physical plane rather than a screen-space streak.
v0=z-.55*np.sin(l*.11)-.36-.56*F+.83*t
rift=G((v0-.8+.79*B)/(1.28+1.1*G(l/26)))
rift2=G((v0+.55+1.17*A+.24*E)/2.2)
rift3=G((v0-.83*C-2.24+.24*t)/3.2)
patches=S(.19+.27*A+.33*C+.25*E+.18*V)
tau=(.91*rift+rift2*.56+rift3*.69+(.39*lane+.42*wide)*patches)*(.58+1.46*mix)
tau*=.36+.98*S(.68+.22*B+.24*F+.17*V+.31*t)+.22*(C+.5*E).clip(-1,2)
tau+=.48*patches*G((z-1.1)/8.)
# The Coal Sack, dust in front of the galactic centre, the Pipe and the Aquila Rift.
for xc,yc,rx,ry,angle,weight in [
    (-57,-.9,3.2,2.65,-29,3.68),(-54,-2.5,2.18,1.42,8,1.84),(-49,-3.55,4.9,1.,-18,1.19),
    (-13,3.47,5.83,1.38,38,1.05),(-7,6.8,6.7,2.42,-13,1.36),(-2,6.7,2.07,2.59,-11,1.37),
    (-.8,.77,6.1,2.1,10,.68),(23,6.,14,3.64,18,.77),(50,2.3,18.55,1.79,-14,1.4),(82,0,11,2.61,8,1.3)]:
    tau+=weight*cloud(xc,yc,rx,ry,angle,l+.19*F+.25*B,b+.34*V+.22*C)
tau*=.74+.36*S(.54+.21*A+.22*F+.24*E+.3*t)
tau+=.16*G(z/13)*np.maximum(0,t)
ember=.86*bulge+.42*G(l/49)*lane+.11*G(l/70)*wide
blue=(.21+.58*G((l+65)/33)+.26*G((l-110)/49))*(.67*wide+.43*lane)
core=np.zeros((H,W,3),dtype='f')
for c in range(3):
    trans=np.exp(-tau*[.91,1.06,1.27][c])
    cloudLight=([20,38,59][c]+ember*[45,23,6][c]+blue*[14,23,29][c])
    high=dense*cloudLight*(.55+S(.43+.13*F+.23*B+.16*V+.12*C)*.71)
    high+=bulge*[46,28,18][c]+bulge2*[19,29,29][c]
    high=high*trans
    scatter=(far*.75+wide*.49)*(.32+mix)*(.6+.4*S(.5+.34*B+.26*E+.16*V))*[7.6,14.3,22.5][c]
    core[:,:,c]=high+scatter*(.66+.34*trans)+[3.3,4.9,6.9][c]*(.14+.86*G(z/29))
del rift,rift2,rift3,lane,wide,far,blue,bulge,bulge2,patches,density,v0
# Irregular clouds in the far southern sky, plus a few emission and reflection nebulae.
def emit(l0,b0,sx,sy,a,col,intensity,distort=.2):
    shape=cloud(l0,b0,sx,sy,a,l+distort*E,b+distort*V)
    n=shape*(.36+S(.59+.27*C+.34*V+.28*F))*intensity
    for c in range(3):core[:,:,c]+=n*col[c]
emit(-79.5,-32.9,5.3,4.3,-32,(23,43,71),.74,.59)
emit(-79.35,-32.9,3.58,1.04,-53,(91,99,107),.94,.23)
emit(-81.1,-31.68,.82,.6,0,(86,36,36),.61,.17)
emit(-57.15,-44.32,2.62,1.69,40,(62,83,104),.87,.4)
emit(-56.63,-44.06,1.4,.71,34,(43,41,40),1.,.12)
emit(-6.17,15.82,1.78,1.47,0,(83,29,12),.75,.17)
emit(-6.9,16.81,1.33,2.26,20,(9,27,77),.95,.22)
emit(-72.47,-.64,1.3,1.12,3,(102,18,32),1.21)
emit(-72.23,-.78,.59,.39,5,(137,65,52),1.21,.09)
emit(6,-1.2,1.33,.8,0,(94,6,11),.84)
emit(15.1,-.66,1.06,1.89,7,(68,6,14),.66)
emit(17,.73,.81,1.07,0,(58,16,8),.76)
emit(85,1.8,5,3,-24,(43,8,11),.58)
emit(94,-1.79,3.36,1.83,-10,(40,1,9),.55)
emit(-150.97,-19.4,1.7,2.9,-56,(47,10,35),.72)
emit(-150.97,-19.4,.43,.42,15,(139,69,63),1.11,.066)
emit(-153.68,-16.63,2.6,1.13,64,(48,8,21),.45)
emit(121,-21.57,1.11,.32,29,(65,62,56),1.,.031)
emit(121,-21.57,.215,.141,35,(110,93,82),1.,.009)
# Tiny fluctuations from unresolved luminous points, statistically correlated with clear sightlines.
D=np.maximum(0,core[:,:,1]+core[:,:,2]*.56)
base=rng.standard_normal((H,W),dtype='f')*(np.sqrt(D)*.62+.55)
grains=rng.random((H,W),dtype='f')**9.4 * rng.random((H,W),dtype='f')**1.9
stars=(grains*(31+np.sqrt(D)*19.6))*(.36+.64*S(D/34))
for c in range(3):
    val=core[:,:,c]
    val+=(val-blur(val,5))*.77+(val-blur(val,16))*.27
    val+=stars*[.82,1.,1.12][c]+base
    val*=S((54.-abs(b))/4)
    val[:]=np.maximum(0,val)
    val[:]=np.minimum(val,136)+119*(1-np.exp(-np.maximum(0,val-136)/136))
im=Image.fromarray(np.uint8(core.clip(0,255)))
im.save('galaxy.webp',quality=93,method=5)
print('done',time.time()-start,flush=True)
