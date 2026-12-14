// VisualLag from Jellyfish Palace v0.4, dist/src/response-filter.js (first class only).
// Final visual filtering: measured levels and event envelopes remain separate.
// Two-pole low-pass (critically damped) keeps both value and velocity continuous.
// Times are seconds to follow 90% of a sustained step, similar to Lag CHOP's unit.
const STEP90 = 3.889720169867429;
export class VisualLag {
  constructor(rise,fall){this.rise=rise;this.fall=fall;this.value=0;this.velocity=0;}
  reset(value=0){this.value=value;this.velocity=0;}
  step(target,dt,scale=1){
    target=Number.isFinite(target)?target:0;
    if(!(dt>0))return this.value;
    const seconds=(target>this.value?this.rise:this.fall)*Math.max(.25,scale);
    const w=STEP90/seconds,error=this.value-target,j=this.velocity+w*error,e=Math.exp(-w*dt);
    this.value=target+(error+j*dt)*e;this.velocity=(this.velocity-w*j*dt)*e;
    if(Math.abs(this.value-target)<1e-7&&Math.abs(this.velocity)<1e-6)this.reset(target);
    return this.value;
  }
}
