"""Original synth arrangements. Run with Python + numpy to regenerate practice audio."""
import json
import wave
from pathlib import Path
import numpy as np

content = Path(__file__).resolve().parents[1] / 'content'
rate = 24000
tracks = json.loads((content/'tracks.json').read_text())
for i, track in enumerate(tracks):
    rng = np.random.default_rng(111+i)
    beat = 60 / track['bpm']
    out = np.zeros(round(128*beat*rate))
    def voice(at, duration, kind, note=0, gain=1):
        start = round(at*beat*rate)
        buf = out[start:start+round(rate*duration)]
        t = np.arange(len(buf)) / rate
        if kind == 'kick':
            y = np.sin(2*np.pi*(50*t + 2.7*(1-np.exp(-60*t))))*np.exp(-12*t)
        elif kind in ('hat','snare','crash'):
            noise = np.diff(rng.normal(size=len(t)+1))
            y = noise*np.exp(-t*(56 if kind=='hat' else 6 if kind=='crash' else 23))*.14
            if kind=='snare':
                y += .35*np.sin(2*np.pi*184*t)*np.exp(-25*t)
        else:
            phase = 2*np.pi*440*2**((note-69)/12)*t
            y = (np.sin(phase)+.24*np.sin(2*phase)+.12*np.sin(3*phase))
            y *= np.minimum(t*220,1)*np.exp(-t*(4 if kind=='bass' else 7))
        buf += y * gain * np.minimum((duration-t)*80,1)
    for bar in range(32):
        b = bar*4
        root = track['root'] + [[0,0,-5,-5],[0,0,5,7],[0,-4,-2,5],[0,0,0,-5],[0,3,5,7],[0,0,-5,7]][i][bar%4]
        if bar%8==0: voice(b, .85,'crash',gain=.6)
        kicks = [[0,1,2,3],[0,1,2,3],[0,1.5,2],[0,.75,2.5],[0,1,2,3],[0,2.5]][i]
        for k in kicks: voice(b+k,.34,'kick',gain=.79)
        for k in [1,3]: voice(b+k,.22,'snare')
        for k in range(8):
            voice(b+.5*k+(.04 if i==3 and k%2 else 0),.09,'hat',gain=.35+.46*(k%2))
        if bar%8==7:
            for k in [3.25,3.5,3.75]: voice(b+k,.12,'snare',gain=.55)
        if 4<=bar<28:
            for k in [[.5,1.5,2.5,3.5],[0,.75,1.5,2.5,3.25],[0,1.5,2.5],[0,1.75,2.5],[.5,1.5,2.5,3.5],[0,1.5,2.5,3.5]][i]:
                voice(b+k,beat*.49,'bass',root-12 if root>=47 else root,.48)
        if 8<=bar<24:
            for n in [0,3 if root==track['root'] else 4,7]:
                for k in [.5,2.5]: voice(b+k,.38,'keys',root+12+n,.113)
        if 16<=bar<24:
            for j,k in enumerate([0,.75,1.5,2.5,3]):
                voice(b+k,.24,'keys',track['root']+24+[0,3,7,10,12][(j+bar+i)%5],.18)
    out[-rate//30:] *= np.linspace(1,0,rate//30)
    with wave.open(str(content/f'{i}.wav'),'wb') as f:
        f.setparams((1,2,rate,0,'NONE',''))
        f.writeframes((out*24000/max(abs(out))).astype('<i2').tobytes())
