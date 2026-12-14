// A stroke is an automation phrase. Play back the hand against the current
// recording, so the second pass catches different notes in exactly the same way.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const BEAT=60/144;
export const periodFor=source=>source==='bell'?BEAT:source==='score'?.5:.45;
export function sweep(x,z){
  const across=clamp(.5+.56*x), depth=clamp(.5-.56*z);
  return {cutoff:Math.round(205*66**across),pan:clamp(x,-1,1)*.55,send:.26+.60*depth,
    feedback:.28+.37*depth, dry:.78+.10*across-.18*depth};
}

// Keep the analyser upstream. Only the listening bus passes through these nodes.
// The feedback loop contains a delay, two filters and a sub-unity gain.
export function buildMix(ctx,input,output,step){
  const gain=n=>{const g=ctx.createGain();g.gain.value=n;return g;};
  const filter=(type,frequency,q)=>{
    const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=q;return f;
  };
  const clean=gain(1), lifted=gain(0), send=gain(0), feedback=gain(.46);
  const low=filter('lowpass',18000,1.3), high=filter('highpass',170,-3);
  const returnFilter=filter('lowpass',4600,-3);
  const pan=ctx.createStereoPanner(),left=ctx.createStereoPanner(),right=ctx.createStereoPanner();
  left.pan.value=-.58;right.pan.value=.58;
  const delay=ctx.createDelay(2),second=ctx.createDelay(2);
  delay.delayTime.value=step*.75;second.delayTime.value=step*.75;
  const returnBus=gain(1);
  // Listen to each return independently before pan. The court can now
  // distinguish a chord carried by the delay from a gesture over a rest.
  const meters=[ctx.createAnalyser(),ctx.createAnalyser()];
  for(const meter of meters)meter.fftSize=1024;
  const block=new Float32Array(1024), reactive=[0,0];
  function readEcho(){
    for(let i=0;i<2;i++){
      meters[i].getFloatTimeDomainData(block);
      let rms=0;
      for(const v of block)rms+=v*v;
      reactive[i]=clamp((Math.sqrt(rms/block.length)-.0004)*16);
    }
    return reactive;
  }
  input.connect(clean).connect(output);
  input.connect(low).connect(pan).connect(lifted).connect(output);
  input.connect(send).connect(high).connect(delay).connect(returnFilter);
  returnFilter.connect(meters[0]).connect(left).connect(gain(.75)).connect(returnBus);
  returnFilter.connect(second).connect(meters[1]).connect(right).connect(gain(.56)).connect(returnBus);
  second.connect(feedback).connect(high);
  returnBus.connect(output);
  const set=(param,target,seconds)=>{param.setTargetAtTime(target,ctx.currentTime,seconds);};
  let down=false,opened=0,tail=.46,closed=false;
  function touch(x,z){
    const p=sweep(x,z);
    if(!down){
      opened=ctx.currentTime;down=true;
      for(const param of [clean.gain,lifted.gain,send.gain])param.cancelScheduledValues(opened);
      low.frequency.setValueAtTime(p.cutoff,opened);
      set(clean.gain,.032,.015);
    }
    set(lifted.gain,p.dry,.017);
    set(low.frequency,p.cutoff,.029);set(pan.pan,p.pan,.038);
    set(send.gain,p.send,.014);set(feedback.gain,p.feedback,.038);
    tail=p.feedback;
    return p;
  }
  function release(){
    if(!down)return;
    down=false;
    // A very short tap still captures enough of the playing chord to hear.
    const t=Math.max(ctx.currentTime,opened+.095);
    for(const [param,value,decay] of [[clean.gain,1,.115],[lifted.gain,0,.095],[send.gain,0,.036]]){
      param.setTargetAtTime(value,t,decay);
    }
    return tail;
  }
  return {touch,release,readEcho,get active(){return down;},
    dispose(){
      if(closed)return;closed=true;
      for(const n of [clean,low,send])input.disconnect(n);
      for(const n of [clean,low,send,delay,second,returnFilter,feedback,lifted,returnBus,...meters])n.disconnect();
    }};
}

export class GestureLoop {
  constructor(){this.clear();}
  clear(){
    this.drawing=null;this.saved=null;this.repeating=false;this.cycle=-1;
    this.sent=false;this.next=Infinity;
  }
  begin(t,p){
    this.clear();this.drawing={start:t,samples:[{t:0,x:p.x,z:p.z}]};
  }
  add(now,p){
    const a=this.drawing;if(!a)return;
    const t=Math.max(0,now-a.start),last=a.samples.at(-1);
    if(t-last.t<.012&&a.samples.length>1){
      last.x=p.x;last.z=p.z;return;
    }
    a.samples.push({t,x:p.x,z:p.z});
  }
  end(t,beat){
    const a=this.drawing;if(!a)return;
    a.duration=Math.max(.11,t-a.start);
    // At least two bars. Long strokes get a whole number of extra bars.
    a.period=Math.max(8,4*Math.ceil((a.duration+.18)/(4*beat)))*beat;
    this.saved=a;this.drawing=null;
  }
  toggle(now){
    const a=this.saved;if(!a)return;
    this.repeating=!this.repeating;this.cycle=-1;this.sent=false;
    this.next=a.start+Math.max(1,Math.ceil((now-a.start-1e-6)/a.period))*a.period;
  }
  at(t){
    const a=this.saved;
    if(!a||!this.repeating||t<this.next-1e-6)return null;
    const delta=Math.max(0,t-this.next),k=Math.floor((delta+1e-6)/a.period);
    const dt=Math.max(0,delta-k*a.period);
    if(dt>=a.duration){
      if(!this.sent)return null;
      this.sent=false;return {end:true};
    }
    const start=k!==this.cycle;
    this.sent=true;this.cycle=k;
    let lo=0,hi=a.samples.length-1;
    while(lo+1<hi){const m=(lo+hi)>>1;if(a.samples[m].t<=dt)lo=m;else hi=m;}
    const u=a.samples[lo],v=a.samples[hi],mix=clamp((dt-u.t)/Math.max(.001,v.t-u.t));
    return {start,x:u.x+(v.x-u.x)*mix,z:u.z+(v.z-u.z)*mix};
  }
}
