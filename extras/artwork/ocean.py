import numpy as np
from PIL import Image
rng=np.random.default_rng(202612)
n=512
A=np.fft.fft2(rng.standard_normal((n,n)))
kx,ky=np.meshgrid(np.fft.fftfreq(n,1/n),np.fft.fftfreq(n,1/n))
k=np.hypot(kx,ky)
# Channel packing: the gradient and elevation of a periodic, directional wave band.
spectrum=np.exp(-((k-10)/6)**2)*(1/(1+((k-11)/13)**2)) + .074*np.exp(-((k-22)/14)**2)
spectrum*=.08+.92*(ky/(k+.001))**4
ph=A*spectrum
def channel(v):
    c=np.fft.ifft2(v).real
    return np.uint8(np.clip(128+33*(c-c.mean())/c.std(),0,255))
C=np.dstack([channel(1j*kx*ph),channel(1j*ky*ph),channel(ph)])
Image.fromarray(C).save('ocean.png',compress_level=8)
