// Two gestures, each made of three distinct human contacts. Audio analysis,
// pointer motion, holding a key and the gesture looper never enter tap().
export class Arrival {
  constructor(){this.reset()}
  reset(stage=0){
    this.stage=stage;this.hits=0;this.last=-Infinity;
  }
  expire(t){
    if(!this.hits || t-this.last <= (this.stage===0 ? 2.65 : 1.18))return false;
    this.hits=0;return true;
  }
  tap(t){
    if(this.stage<0||this.stage>=2||t-this.last<.072)return 0;
    this.expire(t);this.last=t;
    if(++this.hits<3)return 0;
    this.hits=0;return ++this.stage;
  }
  get hint(){
    if(this.stage===0)return ['Tap the basin three times','Two more taps','One more tap'][this.hits];
    if(this.stage===1)return ['Three quick taps to raise the tide','Two more quick taps','One more quick tap'][this.hits];
    return '';
  }
}
// Use the measured interval between visible frames, independent of the
// audio playhead. Neither a seek nor a slow load can summon the school.
export function arrivalOf(bay,rank,seconds){
  const distance=Math.min(bay,18-bay);
  const delay=7.4+.54*Math.abs(4-distance)+rank*1.18+(bay>9?.46:0);
  const u=Math.min(1,Math.max(0,(seconds-delay)/3.15));
  return u*u*(3-2*u);
}
