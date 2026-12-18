"""星海序曲 · Celestial Atlas
A continuous 48-bar score in D minor. Quarter note = 7/8 s.
Written and mixed for the offline atlas. Instrument sources are CC0 recordings
from Versilian Studios Chamber Orchestra 2 CE.
"""
import numpy as np, math,random,sys,os,wave,subprocess as sp,functools
from pathlib import Path
from tonecheck import wave as sample,SR
S=SR;B=.875;bar=4*B;duration=48*bar;N=int(S*duration)
mix=np.zeros((N,2),dtype=np.float32)
rng=random.Random(277);noise=np.random.default_rng(186)
banks={'p':[(36,888),(43,927),(48,893),(55,932),(60,899),(67,938),(72,905),(79,944)],
       'h':[(45,1670),(48,1677),(52,1684),(55,1691),(62,1680),(69,1671),(72,1678)],
       'c':[(36,1624),(43,1641),(50,1628),(57,1618)],
       'v':[(55,2277),(62,2269),(69,2261),(72,2267),(76,2273),(79,2279)],
       'b':[(43,97),(50,88),(57,75),(60,81)]}
def freq(n):return 440*2**((n-69)/12)
def ease(x):
    x=np.clip(x,0,1);return x*x*(3-2*x)
def rms(x):return np.sqrt(np.mean(x*x))
def make_stereo(x):
    return x if x.ndim==2 else x[:,None]*np.ones((1,2),dtype='f')
def put(x,t,level,pan=0):
    i=int(t*S)%N
    a=make_stereo(x)
    pan=max(-1,min(1,pan))
    gain=np.array([math.sqrt(1-pan),math.sqrt(1+pan)],np.float32)*level
    m=min(len(a),N-i)
    mix[i:i+m]+=a[:m]*gain
    if m<len(a):mix[:len(a)-m]+=a[m:]*gain
@functools.lru_cache(maxsize=None)
def get(inst,root,clip):
    # Suppress mechanical noise below the lowest useful partial.
    a=sample(inst+str(clip)).copy()
    sustain=inst in 'cvb'
    a=a[:int(S*(7 if sustain else 5.5))]
    a[-1000:]*=np.linspace(1,0,1000)[:,None]
    n=len(a)
    fft=np.fft.rfft(a,axis=0)
    f=np.fft.rfftfreq(n,1/S)
    cutoff={'v':5300,'c':3300,'b':3150,'p':4100,'h':6900}[inst]
    att=ease((f-max(23,.44*freq(root)))/(.36*freq(root)))*1/np.sqrt(1+(f/cutoff)**4)
    att*=1-.37*np.exp(-((f-3100)/1430)**2)
    m=np.fft.irfft(fft*att[:,None],n=n,axis=0).astype('f')
    if sustain:
        m=m[int(S*.42):]
        ref=rms(m[int(.75*S):int(3.3*S)])
        m*=1/max(.00001,ref)
        m=np.tanh(m/3.5)*3.5
    else:
        start=max(0,np.argmax(np.max(abs(m),axis=1)>.093*np.max(abs(m)))-int(.012*S))
        m=m[start:]
        ref=rms(m[:int(.48*S)])
        m*=1/max(.00001,ref)
        m=np.tanh(m/6.5)*6.5
    # Tame the sharp right/left placement of individual multi-samples.
    mono=m.mean(axis=1)
    width={'p':.45,'v':.81,'c':.72,'b':.52,'h':.68}[inst]
    return width*m+(1-width)*mono[:,None]
def note(inst,pitch,t,dur,level,pan=0,fade=None,ft=None):
    if not level:return
    k,name=min(banks[inst],key=lambda a:abs(a[0]-pitch))
    a=get(inst,k,name)
    sustained=inst in 'cvb'
    shift=pitch-k+rng.uniform(-.018,.018)
    speed=2**(shift/12)
    start=rng.uniform(.05,.47)*S if sustained else 0
    L=min(int(dur*S),int((len(a)-start-2)/speed))
    ix=np.arange(L,dtype=np.float32)*speed+start
    j=ix.astype(int);y=a[j]+(a[j+1]-a[j])*(ix-j)[:,None]
    u=np.arange(L,dtype=np.float32)/S
    if sustained:
        rise=fade or min(dur*.35,.97)
        fall=ft or min(dur*.49,1.48)
        env=ease(u/rise)*ease((L/S-u)/fall)
        env*=.96+.045*np.sin(2.37*u+rng.random()*math.tau)
    else:
        env=ease(u/.005)*ease((L/S-u)/(ft or min(1.52,dur*.51)))
        if inst=='p':env*=np.exp(-.21*u)
        if inst=='h':env*=np.exp(-.25*u)
        if pitch>73:env*=.86
    put(y*env[:,None],t,level,pan)
def breath(root,t,duration,vol,p=0,high=False):
    u=np.arange(int(duration*S),dtype=np.float32)/S
    x=math.tau*freq(root)*u
    a=np.zeros((len(u),2),np.float32)
    for q,ratio in enumerate((.9988,1.0012)):
        phase=x*ratio+.2*np.sin(u*3+q)
        if high:
            z=.74*np.sin(phase)+.23*np.sin(phase*2)+.11*np.sin(phase*3)+.022*np.sin(phase*5)
        else:
            z=.9*np.sin(phase)+.39*np.sin(phase*2)+.15*np.sin(phase*3)+.075*np.sin(phase*4)
        a[:,q]=z
    a*= (ease(u/(1.86 if high else .77))*ease((duration-u)/1.56))[:,None]
    put(a,t,vol,p)
def glass(root,t,vol,p):
    u=np.arange(round(5.6*S),dtype=np.float32)/S
    phase=math.tau*freq(root)*u
    a=.75*np.sin(phase)*np.exp(-u*.82)+.25*np.sin(phase*2.002)*np.exp(-u*1.75)+.083*np.sin(phase*3.009)*np.exp(-u*2.05)+.035*np.sin(phase*5.912)*np.exp(-u*3)
    put(a*ease(u/.04)*ease((5.6-u)/.7),t,vol,p)
def tide(t,duration,vol,shade):
    u=np.arange(int(S*duration),dtype=np.float32)/S
    n=len(u)
    freq=np.fft.rfftfreq(n,1/S)
    a=noise.normal(size=(n,2))
    spec=np.fft.rfft(a,axis=0)
    mask=(np.exp(-(freq/shade)**2)+.038*np.exp(-((freq-3900)/1750)**2))*ease((freq-30)/80)
    y=np.fft.irfft(spec*mask[:,None],n=n,axis=0)
    env=ease(u/(duration*.75))*ease((duration-u)/(.35*duration))
    put(y*env[:,None]/rms(y),t,vol)
def swell(low,t,amp):
    u=np.arange(int(5*S),dtype=np.float32)/S
    x=math.tau*freq(low)*u
    a=np.sin(x+10*(1-np.exp(-17*u)))*np.exp(-u*1.55)+.32*np.sin(1.98*x+.55)*np.exp(-u*2.9)
    put(a*ease(u/.058),t,amp)
    tide(t-2.98,4.95,.032*amp,2400)
# The strings are in open voicings. Each entry is bass, cello, viola,
# first and second violins, followed by the ascending harp shape.
chords={
 'd':(38,45,53,62,64,[50,57,62,65,69,74]), # D minor add9
 'd7':(38,45,53,60,65,[50,57,60,65,69,72]),
 'bb':(34,41,53,62,69,[46,53,57,62,65,70]),
 'bb9':(34,41,53,60,62,[46,53,60,62,65,72]),
 'fa':(33,41,53,60,65,[45,53,57,60,65,69]),
 'f':(29,41,48,57,67,[41,48,53,57,60,67]),
 'f6':(29,41,50,57,65,[41,48,53,57,62,65]),
 'cg':(31,43,52,60,62,[43,48,55,60,64,67]),
 'ce':(40,48,55,60,67,[48,52,55,60,64,67]),
 'c':(36,43,52,62,67,[48,55,60,62,64,67]),
 'cs':(36,43,53,60,67,[48,55,60,65,67,72]),
 'gm':(31,43,53,58,62,[43,50,55,58,62,69]),
 'g9':(31,43,50,57,58,[43,50,53,58,62,69]),
 'da':(33,45,53,62,65,[45,50,57,62,65,69]),
 'as':(33,45,52,62,69,[45,52,57,62,64,69]),
 'a':(33,45,52,61,67,[45,52,55,61,64,69]),
 'd2':(38,45,50,62,69,[50,57,62,64,69,74])
}
harmony=('d bb fa cg d7 bb gm cs '
         'bb fa cg d bb9 f ce c '
         'gm fa bb da gm bb9 as a '
         'f ce d7 bb fa c gm cs '
         'bb fa d7 c gm bb9 d c '
         'd bb fa cg gm bb9 as d2').split()
# Each tuple is the onset in quarter notes and the note number.
# The A to D leap returns over several different bass lines.
theme=[
[(.36,69),(1.5,74),(2.72,76),(3.18,77)],
[(.17,74),(1.8,72),(2.55,69)],
[(.46,65),(1.52,69),(3.05,72)],
[(.24,67),(2.47,64),(3.06,62)],
[(.16,65),(1.56,69),(2.51,72),(3.23,74)],
[(.19,77),(2.41,74)],
[(.21,70),(1.09,69),(2.42,67),(3.18,65)],
[(.25,67),(2.48,72),(3.54,74)],
[(.26,77),(1.56,81),(3.05,77)],
[(.35,76),(1.42,72),(2.58,69)],
[(.47,67),(1.54,72),(2.47,76),(3.12,79)],
[(.38,77),(1.89,76),(2.56,74)],
[(.24,72),(1.14,74),(2.48,77),(3.52,74)],
[(.13,72),(2.43,69)],
[(.23,67),(1.46,64),(2.72,60)],
[(.53,62),(2.09,64)],
[(.18,62),(1.52,67),(2.46,69),(3.37,70)],
[(.20,69),(1.88,65),(3.03,60)],
[(.24,62),(2.44,65),(3.49,69)],
[(.21,74),(2.52,69)],
[(.32,70),(1.36,69),(2.32,67),(3.44,65)],
[(.20,62),(2.49,65)],
[(.26,64),(1.15,69),(2.63,74)],
[(.17,73),(2.48,69),(3.31,67)],
[(.27,69),(1.51,72),(2.52,77),(3.54,79)],
[(.13,76),(1.48,72),(2.82,67)],
[(.08,69),(1.03,74),(1.85,77),(2.47,81),(3.53,79)],
[(.26,77),(2.52,74),(3.27,72)],
[(.12,69),(1.52,72),(2.53,77)],
[(.11,79),(1.47,76),(2.56,74),(3.21,72)],
[(.20,70),(1.18,69),(2.68,67),(3.49,70)],
[(.16,72),(1.5,74),(2.94,79)],
[(.03,77),(1.14,81),(2.52,82),(3.08,81)],
[(.05,79),(1.56,77),(2.53,72)],
[(.13,74),(1.14,77),(2.06,81),(3.43,84)],
[(.21,79),(1.61,76),(2.95,72)],
[(.17,70),(1.50,74),(2.97,77)],
[(.42,74),(1.41,72),(2.57,69),(3.32,65)],
[(.22,64),(1.37,65),(2.49,69)],
[(.38,67),(2.38,64)],
[(.51,69),(1.68,74),(2.62,76),(3.35,77)],
[(.31,74),(1.95,72),(2.75,69)],
[(.44,65),(1.57,69),(3.06,72)],
[(.32,67),(2.51,64),(3.28,62)],
[(.45,58),(2.07,62),(2.72,65)],
[(.42,69),(2.49,65)],
[(.29,64),(1.73,62),(3.29,57)],
[(.51,62),(1.36,69)]
]
motion=[.29,.32,.33,.36,.39,.40,.42,.44,.49,.55,.58,.54,.63,.61,.59,.42,.46,.49,.51,.55,.59,.65,.74,.79,.81,.81,.86,.83,.84,.91,.90,.96,1,.94,.97,.89,.79,.75,.68,.49,.41,.36,.32,.31,.30,.29,.22,.19]
def score():
    assert len(theme)==len(motion)==len(harmony)==48
    for i,key in enumerate(harmony):
        r,l,m,v,w,A=chords[key];t=i*bar
        s=motion[i]
        vol=.39+.72*s
        # The deepest pedal stays nearly in the middle. Divisi strings take
        # different bow lengths and breath points; neither side is quantised.
        breath(r-12 if r>=36 else r,t-.4,bar+1.86,.102+.093*s,-.04)
        if r>=36:breath(r,t-.28,bar+1.83,.073+s*.069,.03)
        note('c',r,t-.4,bar+1.62,.088+s*.115,.13,.94,1.58)
        note('c',l,t-.19,bar+1.33,.061+s*.092,.37,.85,1.41)
        if i not in [0,1,2,46,47]:
            note('v',m,t-.34,bar+1.8,vol*.098,-.28,1.49,1.86)
        note('v',v,t-.27,bar+1.68,.038+s*.098,-.51,1.35,1.6)
        note('v',w,t+.01,bar+1.56,.020+s*.095,.56,1.37,1.67)
        if i in range(4,42):
            breath(m+12 if m<56 else m,t-.47,bar+2.12,.093*vol,.49,True)
        if s>.51:
            note('b',l,t-.17,bar+1.13,.125*s,-.26,1.49,1.46)
            note('b',m,t-.48,bar+1.66,.096*s,.19,1.7,1.78)
        # Soft piano and harp double the more lyrical statements of the theme.
        for j,(at,p) in enumerate(theme[i]):
            onset=t+at*B+rng.uniform(-.014,.014)
            target=(.263+.12*s)*(1 if j==0 else .84+(.12 if j==2 else 0))*rng.uniform(.92,1.05)
            if i in (15,39,46,47):target*=.68
            note('p',p,onset,3.7,target,-.08+.007*(p-69))
            note('h',p,onset+.023,3.48,target*(.49 if i<8 or i in range(39,48) else .39),.24+.012*(p-69))
            if j==0 or s>.62 and j==2:
                glass(p+12,onset+.06,.043+.052*s,.49*sinPhase(i))
                note('p',p,onset+.75*B,3.25,target*.109,-.48)
                note('h',p,onset+1.5*B,2.62,target*.063,.56)
        if i in range(24,40):
            lead=theme[i][0][1]
            note('v',lead if lead<=79 else lead-12,t-.14,bar+.91,.067*s,-.41,1.32,1.13)
            note('v',lead-12,t+.06,bar+1.09,.071*s,.48,1.15,1.4)
        # Flowing, shifting broken-chord texture.
        if i<8 or i>=40:pattern=[(0,0),(.96,1),(2.54,2)]
        elif i<16:pattern=[(0,0),(.5,1),(1.,2),(2.,3),(2.48,2),(3.49,1)]
        elif i<20:pattern=[(0,0),(1.4,1),(2.,2),(3.39,3)]
        else:pattern=list(zip(np.arange(0,4,.5),[0,1,2,3,4,3,2,1] if i%2==0 else [0,1,2,3,1,3,4,5]))
        if i in (7,15,23,31,39,47):pattern=pattern[:int(len(pattern)*.59)]
        for j,(step,index) in enumerate(pattern):
            a=t+step*B+rng.uniform(-.023,.023)
            n=A[index]
            vel=(.18 if j==0 else .087 if j%2 else .109)*vol*rng.uniform(.93,1.07)
            note('h',n,a,2.57,vel,-.37+.24*sinPhase(i*.62+j*.47))
            if j==0 or j==2 and i<8:
                note('p',n,a+.009,4.36,vel*.94,-.25)
        if i in [2,5,10,13,19,21,28,35,37,42,45]:
            glass(A[3]+24,t+2.75*B,.039,.54)
            glass(A[4]+24,t+3.25*B,.026,.16)
        if i in (0,8,16,24,28,32,36,40):
            swell(r-12 if r>=37 else r,t+.06,.31+s*.58)
        if i in [23,31]:
            # The upward harp sweep passes into the next downbeat.
            for j,n in enumerate(A[:]+[A[-3]+12,A[-2]+12,A[-1]+12]):
                note('h',n,t+bar-.77+.078*j,2.67,.116*(.68+j*.06),-.39+.093*j)
        if i%4==0:tide(t-3.8,13,.008*vol,1200)
        if i%8==0:print('section',i,flush=True)
def sinPhase(i):return math.sin(i*2.427)
def room():
    # Render a diffuse stereo hall and early side-wall reflections by partitioned convolution.
    wet=np.zeros_like(mix)
    M=int(5.7*S);K=524288;L=K-M
    for ch in [0,1]:
        u=np.arange(M)/S
        rr=noise.normal(size=M)
        rr=np.fft.irfft(np.fft.rfft(rr)/(1+(np.fft.rfftfreq(M,1/S)/3800)**1.65),n=M)
        ir=rr*ease((u-.037)/.172)*np.exp(-u*1.28)*ease((5.7-u)/.46)
        ir*=.846/math.sqrt(np.sum(ir*ir))
        for t,amp in [(.032,.132),(.050,.124),(.073,.114),(.109,.103),(.158,.085)]:
            ir[round(S*(t+.006*ch))]+=amp
        spec=np.fft.rfft(ir,K)
        f=np.fft.rfftfreq(K,1/S)
        spec*=ease((f-23)/136)*.93
        for j in range(0,N,L):
            frag=mix[j:j+L,ch]*.74+mix[j:j+L,1-ch]*.26
            y=np.fft.irfft(np.fft.rfft(frag,K)*spec,K).astype('f')[:len(frag)+M-1]
            e=min(len(y),N-j)
            wet[j:j+e,ch]+=y[:e]
            if e<len(y):wet[:len(y)-e,ch]+=y[e:]
    mix[:]+=.65*wet
    mix[:]+=.059*np.roll(mix[:,::-1],int(S*B*.75),axis=0)
def master():
    print('before dynamics',float(abs(mix).max()),rms(mix),'LR correlation',np.corrcoef(mix.T)[0,1])
    avg=rms(mix)
    mix[:]=np.tanh(mix*.168/avg)
    mix[:]*=.121/rms(mix)
    print('mastered',float(abs(mix).max()),rms(mix),'section RMS',np.round([rms(x) for x in np.split(mix,12)],3))
    with wave.open('atlas.wav','wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(S)
        f.writeframes((np.clip(mix,-1,1)*32766).astype('<i2').tobytes())
    sp.check_call(['ffmpeg','-v','error','-y','-i','atlas.wav','-af','highpass=f=27,lowpass=f=13900','-codec:a','libmp3lame','-b:a','128k','-metadata','title=星海序曲','-metadata','artist=Celestial Atlas','overture.mp3'])
if __name__=='__main__':
    score()
    print('room render',flush=True)
    room();master()
