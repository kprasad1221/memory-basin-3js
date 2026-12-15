// Bell Vault's 60 Hz stem strip is the clock. Only a measured attack or a
// gesture writes a call. Use Living Particles' envelope at each distance.
import {envelope} from './shared/gestures.mjs';
import {VisualLag} from './shared/visual-lag.mjs';
import {ramps} from './shared/take-a.mjs';
import {bakeRows,toSRGB8} from './shared/palette.mjs';
import {crossing} from './ritual/procession.mjs';
import {STEP} from './field.mjs';

const unit = x => Math.max(0,Math.min(1,x));
export const colors=toSRGB8(bakeRows(['water','inlay','filament','canopy','stone'].map(k=>ramps[k].stops)));
export const SAMPLES=128, LANES=4;
export function pigment(row,place) {
  const offset=4*(row*256+Math.round(255*unit(place)));
  return [colors[offset]/255,colors[offset+1]/255,colors[offset+2]/255];
}
// Four paths run into the water. Their answers climb the corresponding
// branch, retaining the touch's strength even if the next beat is silent.
export class Resonance {
  constructor(){
    this.light=new VisualLag(.26,.53);
    this.swell=new VisualLag(.8,1);
    this.pane=new VisualLag(.44,.92);
    this.glass=new VisualLag(.21,.49);
    this.data=new Uint8Array(SAMPLES*LANES*4);
    this.history=new Float32Array(128*4);
    this.scale=1;this.reset();
  }
  reset(){
    for(const g of [this.light,this.swell,this.pane,this.glass])g.reset();
    this.data.fill(0);this.history.fill(0);this.frame=0;
    this.carrier=null;this.events=[];this.count=0;this.next=0;this.time=0;
    this.bright=this.ripple=this.pitch=this.chime=this.reverb=0;
  }
  enter(side,strength,hand=false,beat=60/144){
    if(!hand && this.time<this.next)return;
    const n=this.count++,t=this.time;
    const lane=hand ? (side<-.32?0:side<0?1:side<.32?2:3) : [1,2,0,3][n%4];
    if(!this.carrier && (hand||strength>.42)){
      this.carrier={t,id:n,lane,beat,strength:hand?.79+.21*unit(strength):unit(strength)};
    }
    const delay=beat*1.25;
    this.events.push({id:n,lane,t,strength:unit(strength),hand,
      answer:{parent:n,start:t+delay,level:unit(strength)*(hand?1:.94)}});
    if(this.events.length>8)this.events.shift();
    this.next=t+(hand?.12:beat*1.48);
  }
  tick(tide,ink,{kick,key,hi,lead,bass,flux}){
    const time=this.time=tide.time, hand=tide.hand;
    if(this.carrier && time-this.carrier.t>=crossing)this.carrier=null;
    this.light.step(unit(.76*bass+.35*ink.kick+.65*hand),STEP);
    this.swell.step(unit(bass+.64*hand),STEP);
    this.pane.step(unit(.93*ink.pad+.44*key+.47*hand),STEP);
    this.glass.step(unit(.57*key+.83*flux+.42*ink.hats+.72*hand),STEP);
    this.pitch=ink.pitch;
    this.reverb=ink.tail;
    this.chime=Math.max(this.chime*.824,hi);
    this.bright=Math.max(this.bright*.87,lead,kick,.85*hi,hand);
    if(kick>.24 || lead>.46 || flux>.63)this.enter(0,Math.max(kick,lead,flux)*.9+key*.28,false,tide.beat);
    // RGBA history follows mass, attacks, filament and hue separately.
    const hist=this.history, head=(++this.frame%128)*4;
    hist[head]=this.swell.value;hist[head+1]=this.bright;
    hist[head+2]=this.glass.value;hist[head+3]=this.pane.value;
    this.ripple=Math.max(this.ripple*.95,kick,.85*hand);
    while(this.events.length && time-this.events[0].answer.start>1.86)this.events.shift();
    const out=this.data;out.fill(0);
    for(const e of this.events){
      const age=time-e.t, ret=time-e.answer.start;
      for(let j=0;j<SAMPLES;j++){
        const u=j/(SAMPLES-1);
        const call = e.strength*envelope(age-u*.48,.085,.06,.36);
        const reply = e.answer.level*envelope(ret-u*.84,.105,.085,.54);
        const crown = e.answer.level*envelope(ret-.78-u*.44,.108,.075,.51);
        if(call+reply+crown<.002)continue;
        const p=4*(e.lane*SAMPLES+j);
        out[p]=Math.max(out[p],255*call);
        out[p+1]=Math.max(out[p+1],255*reply);
        out[p+2]=Math.max(out[p+2],255*crown);
      }
    }
    for(let j=0;j<SAMPLES;j++){
      const p=4*((this.frame-j)&127);
      for(let a=0;a<4;a++)out[4*(a*SAMPLES+j)+3]=255*unit(hist[p+a]);
    }
  }
  value(lane,u,channel) {
    const x=unit(u)*(SAMPLES-1),i=Math.min(SAMPLES-2,x|0);
    const a=4*(lane*SAMPLES+i)+channel;
    return (this.data[a]+(this.data[a+4]-this.data[a])*(x-i))/255;
  }
  get running(){return this.events.length>0 || this.pane.value>.003 || this.glass.value>.003 || this.swell.value>.003;}
}
