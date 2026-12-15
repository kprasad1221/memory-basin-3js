// A quiet stereo tide in D. All oscillations close on whole cycles.
// The resonant drops wrap in the same buffer as the swell, so a long
// pause does not reveal a splice. No audio or network request is needed.
export function tideSound(hz=16000){
  const seconds=16,n=seconds*hz,turn=2*Math.PI/n;
  const channels=[new Float32Array(n),new Float32Array(n)];
  let seed=241;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let ch=0;ch<2;ch++){
    const v=channels[ch];
    let low=0,mid=0,high=0;
    // Overlap the end of the noise with the beginning.
    const overlap=hz;
    for(let i=-overlap;i<n;i++){
      const x=rnd()-.5;
      high+=.37*(x-high);mid+=.092*(x-mid);low+=.028*(x-low);
      const f=i*turn;
      const gain=.046+.021*Math.sin(f*3+ch*.7)+.013*Math.sin(f*5-.39*ch);
      const s=gain*((mid-low)+.27*(high-mid));
      v[(i+n)%n]+=s*(i<0?1+i/overlap:Math.min(1,(n-i)/overlap));
    }
    for(const [pitch,volume,k] of [[73.416,.011,1],[146.832,.015,2],[220,.009,3],[293.665,.005,5],[440,.003,4]]){
      const cycles=Math.round(pitch*seconds)+(ch&&k>=3?1:0);
      for(let i=0;i<n;i++){
        const f=i*turn;
        const swell=.69+.31*Math.sin(k*f+ch*.4+k);
        v[i]+=volume*swell*Math.sin(cycles*f+.29*Math.sin((k+2)*f+ch)+.21*k*ch);
      }
    }
  }
  // Recede from bright distant overtones to a low, open fifth.
  for(const [at,hz0,vel,pan] of [[.31,587.33,.009,-.61],[2.44,440,.007,.65],
    [4.73,293.665,.011,.26],[8.02,698.46,.005,.72],[9.62,587.33,.006,-.53],[13.38,220,.009,-.15]]){
    for(let i=0;i<5*hz;i++){
      const t=i/hz,f=2*Math.PI*hz0*t,a=vel*(1-Math.exp(-t*6))*Math.exp(-t*1.52);
      const y=a*(Math.sin(f)+.51*Math.sin(f*1.0021)+.23*Math.sin(f*2.011)*Math.exp(-t*3));
      const j=(i+Math.round(at*hz))%n;
      channels[0][j]+=y*(1-pan);channels[1][j]+=y*(1+pan);
    }
  }
  return channels;
}

// Prepare the stereo loop in parallel with the architecture. Older
// environments can still build it locally when workers are unavailable.
export function prepareTide(){
  return new Promise(resolve=>{
    let worker;
    const finish=channels=>{worker?.terminate();resolve(channels||tideSound())};
    try{
      worker=new Worker(new URL('./tone-worker.mjs',import.meta.url),{type:'module'});
      worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();finish()};
    }catch{finish()}
  });
}
export function roomTone(ctx,master,channels){
  const hz=16000;
  const buffer=ctx.createBuffer(2,channels[0].length,hz);
  channels.forEach((ch,i)=>buffer.copyToChannel(ch,i));
  const loop=ctx.createBufferSource(),level=ctx.createGain();
  loop.buffer=buffer;loop.loop=true;level.gain.value=0;
  loop.connect(level).connect(master);
  loop.start();
  return (v,fade=.32)=>level.gain.setTargetAtTime(v,ctx.currentTime,fade);
}
