"""Original short learning feedback chimes, synthesized without samples."""
import math, wave, struct
from pathlib import Path
RATE=44100
DIR=Path(__file__).resolve().parents[1]/'dist'/'audio'
def create(name,notes,tail):
    length=max(start+duration for start,duration,freq,amp,bright in notes)+tail
    data=[0.0]*int(length*RATE)
    for start,duration,freq,amp,bright in notes:
        start_i=int(start*RATE)
        for n in range(int(duration*RATE)):
            t=n/RATE
            attack=min(1,t/.012)
            release=min(1,(duration-t)/.08)
            env=attack*release*math.exp(-2.0*t/duration)
            # Warm mallet-like tone with modest harmonics and no abrupt clicks.
            phase=2*math.pi*freq*t
            tone=math.sin(phase)+bright*.25*math.sin(phase*2)+bright*.06*math.sin(phase*3)
            data[start_i+n]+=amp*env*tone
    peak=max(abs(x) for x in data)
    gain=.72/peak if peak else 0
    with wave.open(str(DIR/name),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
        f.writeframes(struct.pack('<'+'h'*len(data),*(int(x*gain*32767) for x in data)))
# A bright, ascending three-note marimba-style reward.
create('answer-correct-v28.wav',[(0,.18,587.33,.58,1),(.105,.20,739.99,.58,1),(.22,.28,880,.67,.86)],.035)
# A gentler, low-pitched two-note cue for trying again (not an alarm).
create('answer-try-again-v28.wav',[(0,.19,440,.55,.25),(.155,.25,329.63,.65,.20)],.035)
