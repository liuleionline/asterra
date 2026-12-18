"""Pitch and envelope inspection of the CC0 single-note recordings."""
import subprocess as sp,numpy as np,math,json
from pathlib import Path
lists=json.loads(Path('instruments/notes.json').read_text(encoding='utf-8'))
SR=32000
def wave(name):
    src=Path('instruments',name+'.wav')
    cache=src.with_suffix('.npy')
    if cache.is_file():return np.load(cache)
    raw=sp.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(src),'-f','f32le','-ac','2','-ar',str(SR),'-'])
    au=np.frombuffer(raw,'<f4').reshape(-1,2)
    np.save(cache,au)
    return au
def pitch(s):
    a=s[:,0]+s[:,1]
    t=np.abs(np.fft.rfft(a*np.hanning(len(a)),n=SR*10))
    peaks=np.where((t[:-2]<t[1:-1])&(t[1:-1]>t[2:])&(t[1:-1]>max(t)*.05))[0]+1
    tops=sorted([v for v in peaks if v>=260],key=lambda f:-t[f])[:6]
    return ', '.join('%5.1f'%(69+12*math.log2(f/(4400))) for f in tops[:3])
if __name__=='__main__':
 for inst in lists:
    if not Path('instruments',inst+'.wav').is_file():continue
    a=wave(inst);ii=np.argmax(np.max(abs(a),axis=1)>.083*np.max(abs(a)))
    s=a[ii:ii+int(SR*2.3)]
    rms=np.sqrt((a[:len(a)//(SR//2)*(SR//2)].reshape((-1,SR))**2).mean(axis=1))
    print('%-6s len%4.1f onset%5.3f peak%.2f MIDI %-20s'%(inst,len(a)/SR,ii/SR,np.max(abs(a)),pitch(s)),''.join(str(min(9,int(v/max(rms)*9.99)))for v in rms))
