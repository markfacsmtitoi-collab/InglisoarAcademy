"""Original instrumental music for Inglisoar Academy, generated from synthesis."""
import numpy as np
import wave
import subprocess
from pathlib import Path
import tempfile
SR=44100
BPM=134
B=60/BPM
BARS=24
rng=np.random.default_rng(22023)
mix=np.zeros((round(SR*B*4*BARS),2),dtype=np.float64)
TAU=2*np.pi
def add(s,beat,vol=1,pan=0):
    start=round(beat*B*SR)
    n=min(len(s),len(mix)-start)
    if n<=0:return
    pl,pr=np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)
    mix[start:start+n,0]+=s[:n]*vol*pl
    mix[start:start+n,1]+=s[:n]*vol*pr
def note(m,d,kind):
    n=int(max(.06,d*B)*SR);t=np.arange(n)/SR
    f=440*2**((m-69)/12)
    if kind=='bell':
        y=np.sin(TAU*f*t)+.25*np.sin(TAU*2*f*t)*np.exp(-13*t)+.12*np.sin(TAU*3*f*t)*np.exp(-24*t)+.035*np.sin(TAU*4.12*f*t)
        env=np.minimum(1,t/.008)*np.exp(-5*t)
    elif kind=='plucked':
        y=sum(np.sin(TAU*h*f*t+0.1*h)*a*np.exp(-h*6*t) for h,a in [(1,.8),(2,.4),(3,.22),(4,.12),(5,.07)])
        env=np.minimum(1,t/.006)*np.exp(-3*t)
    elif kind=='bass':
        y=np.sin(TAU*f*t)+.25*np.sin(TAU*f*2*t)+.08*np.sin(TAU*f*3*t)
        env=np.minimum(1,t/.012)*np.exp(-2.7*t)
    elif kind=='flute':
        y=np.sin(TAU*f*t+.07*np.sin(TAU*5*t))+.16*np.sin(TAU*2*f*t)
        env=np.minimum(1,t/.045)*np.exp(-1.4*t)
    else:
        y=np.sin(TAU*f*t)+.15*np.sin(TAU*2.01*f*t)
        env=np.minimum(1,t/.008)*np.exp(-5*t)
    env*=np.minimum(1,np.arange(n)[::-1]/(SR*.045))
    return y*env
def noise(length):
    return rng.standard_normal(int(SR*length))
def kick():
    t=np.arange(int(.20*SR))/SR
    return np.sin(TAU*(48*t+11*(1-np.exp(-32*t))/32))*np.exp(-22*t)*np.minimum(1,t/.002)
def clap():
    x=noise(.13); t=np.arange(len(x))/SR
    high=x-np.r_[0,x[:-1]]
    return high*(np.exp(-35*t)+.5*np.exp(-95*np.abs(t-.012))+.35*np.exp(-80*np.abs(t-.026)))*.5
def shaker():
    x=noise(.075);t=np.arange(len(x))/SR
    return (x-np.r_[0,x[:-1]])*np.exp(-55*t)*np.minimum(1,t/.004)
# Original two distinct motifs, call and response, and a brighter final variation.
# (beat offset, MIDI pitch, duration in beats)
A=[
[(0,76,.48),(.75,79,.38),(1.5,81,.52),(2.5,79,.42),(3.25,76,.45)],
[(0,74,.48),(.5,76,.44),(1.25,77,.45),(2,74,.65),(3,72,.45)],
[(0,77,.5),(.75,81,.4),(1.5,84,.48),(2.5,81,.4),(3.25,79,.4)],
[(0,76,.5),(.75,74,.48),(1.5,71,.44),(2.5,74,.46),(3.25,79,.44)],
[(0,79,.45),(.5,81,.45),(1,84,.65),(2,79,.5),(3,76,.45)],
[(0,81,.45),(.75,79,.45),(1.5,76,.5),(2.5,74,.52),(3.5,72,.3)],
[(0,77,.5),(.75,76,.4),(1.5,74,.48),(2.25,72,.45),(3,74,.5)],
[(0,71,.45),(1,74,.45),(1.75,76,.4),(2.5,79,.45),(3.25,74,.5)]]
C=[
[(0,81,.55),(.75,84,.4),(1.5,86,.5),(2.5,84,.48),(3.25,81,.42)],
[(0,79,.55),(1,76,.5),(1.75,79,.45),(2.5,84,.45),(3.25,79,.42)],
[(0,77,.45),(.5,79,.42),(1,81,.55),(2,84,.55),(3,81,.45)],
[(0,79,.65),(1.25,76,.45),(2,74,.55),(3,76,.5)],
[(0,79,.6),(.75,81,.42),(1.5,84,.6),(2.5,86,.55),(3.25,84,.4)],
[(0,81,.5),(1,79,.45),(1.75,76,.44),(2.5,74,.55),(3.25,76,.4)],
[(0,77,.55),(.75,79,.44),(1.5,81,.5),(2.5,79,.45),(3.25,77,.42)],
[(0,74,.45),(.75,71,.42),(1.5,74,.5),(2.5,79,.45),(3.25,76,.42)]]
chords=[(48,[60,64,67]),(43,[59,62,67]),(41,[60,65,69]),(43,[59,62,67]),(48,[60,64,67]),(45,[60,64,69]),(41,[60,65,69]),(43,[59,62,67])]
for bar in range(BARS):
    off=bar*4; root,tones=chords[bar%8]; section=bar//8
    # Syncopated ukulele-style chops with alternating strum direction.
    for j,at in enumerate([.5,1.5,2.5,3.5]):
        for h,p in enumerate(tones if j%2==0 else tones[::-1]):
            add(note(p,.36,'plucked'),off+at+h*.019,.055,-.35)
    for at,p,d in [(0,root,.72),(1.5,root+7,.38),(2,root,.59),(3,root+12,.38)]:
        add(note(p,d,'bass'),off+at,.17,.03)
    for at in [0,2,2.75] if bar%2==1 else [0,2]:
        add(kick(),off+at,.17)
    for at in [1,3]:add(clap(),off+at,.075,.06)
    for j in range(8):add(shaker(),off+j*.5,.031 if j%2 else .019,.4 if j%2 else -.36)
    motif=(C if section==1 else A)[bar%8]
    for at,p,d in motif:
        add(note(p,d+.20,'bell'),off+at,.235 if section!=1 else .205,.05)
        if section==1 or (section==2 and at in [0,2.5]):
            add(note(p-12,d+.12,'flute'),off+at,.066,.29)
        if section==2 and at==0:
            add(note(p+12,.32,'bell'),off+at,.07,-.36)
    if bar%4==3:
        for at,p in [(3.25,72),(3.55,76)]:add(note(p,.30,'flute'),off+at,.072,-.3)
# Soft saturation, normalize, and a tiny anti-click fade at the loop boundary.
mix=np.tanh(mix*1.65);mix*=.89/max(np.max(np.abs(mix)),.001)
fade=int(SR*.012);mix[:fade]*=np.linspace(0,1,fade)[:,None];mix[-fade:]*=np.linspace(1,0,fade)[:,None]
out=Path('dist/audio/playground-music-v23.mp3')
with tempfile.TemporaryDirectory() as t:
    wav=Path(t)/'original.wav'
    with wave.open(str(wav),'wb') as f:
        f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((mix*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','128k',str(out)],check=True)
print(out, round(len(mix)/SR,1),'seconds')
