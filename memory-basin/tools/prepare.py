"""Prepare a source checkout. Only the published fonts, inlays, and Three.js
are inputs. No recordings, API keys, reference movies or image services.
"""
import shutil
import hashlib,json,os,subprocess,sys,tempfile,urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
RELEASE='f3d38fd4d2e3da7f0ff7094824efce905ade601d'
BASE=f'https://raw.githubusercontent.com/kprasad1221/pixel-rhythms-visual-music-skills/{RELEASE}/studies/memory-basin/dist/'
def fetch(entry):
    file,digest=entry
    dest=ROOT/'dist'/file
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest()==digest:return
    if not file.endswith(('.js','.woff2','.webp')) or '..' in file:raise ValueError(file)
    local=os.environ.get('BASIN_ART')
    if local:raw=(Path(local)/file).read_bytes()
    else:
        with urllib.request.urlopen(BASE+file,timeout=35) as res:
            raw=res.read()
    if hashlib.sha256(raw).hexdigest()!=digest:raise ValueError('Unexpected digest for '+file)
    dest.write_bytes(raw)
def song(target):
    """Twelve bars in D minor. An eight-beat drum rest exposes the keys."""
    import wave
    hz=32000
    y=np.zeros(24*hz)
    rng=np.random.default_rng(128)
    def tone(at,duration,freq,gain,kind='bell'):
        length=min(int(duration*hz),len(y)-int(at*hz))
        if length<1:return
        t=np.arange(length)/hz
        phase=2*np.pi*freq*t
        if kind=='kick':
            voice=np.sin(phase+7.2*(1-np.exp(-t*63)))*np.exp(-10*t)
        elif kind=='air':
            voice=np.diff(rng.normal(size=length+1))*np.exp(-65*t)
        elif kind=='bass':
            voice=(np.sin(phase)+.16*np.sin(2*phase))*(1-np.exp(-20*t))*np.exp(-1.31*t)
        else:
            voice=(np.sin(phase)+.49*np.sin(2.003*phase)*np.exp(-3*t)+.22*np.sin(3.91*phase)*np.exp(-4*t))
            voice*=(1-np.exp(-160*t))*np.exp(-2*t)
        voice*=np.minimum(1,(length-np.arange(length))/(hz*.025))
        y[int(at*hz):int(at*hz)+length]+=voice*gain
    for j in range(48):
        at=j*.5
        root=[0,-5,-2,-7,0,3,-5,-2,0,-5,-2,-7][j//4]
        if j%4==0:tone(at,2.8,73.416*2**(root/12),.23,'bass')
        if not 24<=j<32:
            tone(at,.46,53,.44,'kick');tone(at+.25,.16,1,.041,'air')
        step=[0,7,15,14,12,7,3,10][j%8]
        f=293.665*2**((step+root)/12)
        tone(at+.125,1.94,f,.15)
        tone(at+.50,1.8,f,.046)
        if j%3==0:tone(at+.375,1.9,f*1.4983,.062)
    y*=np.clip(np.arange(len(y),0,-1)/(.45*hz),0,1)
    with wave.open(str(target),'wb') as w:
        w.setparams((1,2,hz,0,'NONE','not compressed'))
        w.writeframes((np.tanh(y)*32000).astype('<i2').tobytes())
def main():
    os.chdir(ROOT)
    with ThreadPoolExecutor(4) as pool:list(pool.map(fetch,json.loads(Path('tools/inputs.json').read_text()).items()))
    song(Path('dist/assets/moon-pool.wav'))
    # The browser renders the 3D scene directly. Generate high-resolution
    # compatibility views here for computers without WebGL2.
    for i in (0,1,2,3,5):
        dst=Path(f'dist/assets/court-{i}.webp')
        mask=Path(f'dist/assets/windows-{i}.png')
        if dst.is_file() and mask.is_file() and '--refresh' not in sys.argv:continue
        with tempfile.TemporaryDirectory() as work:
            subprocess.run(['node','tools/frame.mjs',work,str(i),'0','2268','1050','plate'],check=True)
            subprocess.run([sys.executable,'tools/render.py',work,'--windows'],check=True)
            shutil.copyfile(Path(work)/'windows.png',mask)
            Image.open(Path(work)/'0000.png').save(dst,quality=93)
            print('Prepared',dst)
if __name__=='__main__':main()
