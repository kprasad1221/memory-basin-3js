// The two sets of radial paths alternate. Water runs back between the
// stones. Amber follows the metal and curls around each eight-petal rose.
import {tau,rand} from './masonry.mjs';
import {fade,gauss} from '../bloom.mjs';

const {sin,cos,abs,pow}=Math;
const honey=[1,.408,.042],sun=[1,.77,.326],mint=[.048,1,.84],
  white=[1,.955,.79],blue=[.029,.404,1],ice=[.285,.959,1],opal=[.84,.57,1];
const sample=rand(701);
const jets=Array.from({length:74},()=>[sample(),sample(),sample(),sample()]);
const angles=Array.from({length:24},(_,i)=>[sin(i*tau/24),-cos(i*tau/24)]);
export function currents(q,power,put){
  if(!q.gain||power<=0)return;
  for(let k=0;k<24;k++){
    const gold=k%2===1;
    const amp=power*(gold?q.gold:q.water);
    if(amp<.006)continue;
    const [sx,sz]=angles[k];
    const front=(gold?q.arrival[0]:(q.t-.41)/.98)+.016*sin(7.3*k);
    const distance=gold?5.91:5.65;
    const tint=gold?honey:blue,pearl=gold?sun:ice;
    // A bright head, two corkscrewing outriders, long persistent threads.
    // Sample in the head's own time so a change in refresh rate is harmless.
    for(let j=0;j<74;j++){
      const f=j/74,u=front-f*.608;
      if(u<0||u>1)continue;
      const [seed,p,r,h]=jets[j];
      const d=(gold?9.02:8.86)-distance*u;
      const span=sin(f*3.14)*.156+.032;
      const gain=amp*fade(0,.045,u)*(1-fade(.92,1,u))*(1-f)**1.67;
      const crest=gold?.258+.075*sin(3.14*u)+.096*fade(.57,.77,u):.081+.053*sin(11.*u);
      const phase=11.7*u+.83*k;
      for(let side=-1;side<=1;side++){
        if(side&&j%2)continue;
        const x=side*span*cos(phase)+.036*sin(15*u+k);
        const y=crest+side*.67*span*sin(phase);
        const c=side?tint:pearl;
        const gx=sx*d-sz*x,gz=sz*d+sx*x;
        put(gx,y,gz,(side?.12:.309)*(1-f*.69),c,gain*(side?.66:.94));
        if(!side&&!(j%4)){
          put(gx,y,gz,1.07-f*.64,tint,.39*gain,1);
          if(!j)put(gx,y,gz,.68,pearl,gain*.94,3);
        }
      }
      const offset=(p-.5)*(.078+.8*f);
      put(sx*d-sz*offset,crest+f*r*r*.63,sz*d+sx*offset,.059+.139*seed,pearl,gain*(.47+.63*h));
    }
    if(!gold)continue;
    // Catch in the flower, trace the petals and release an arc of sparks.
    const t=q.t-1.712-.062*cos(2.4*k);
    if(t<=0||t>1.13)continue;
    const open=fade(0,.21,t)*(1-fade(.37,1.13,t));
    for(let j=0;j<74;j++){
      const [b,p,v,s]=jets[j],a=tau*j/74;
      const r=.369+.149*cos(a*8);
      const heat=.22+.93*gauss((t-.29-abs(j-37)/113)*8.4);
      const x=sx*5.02+sin(a)*r,z=sz*5.02-cos(a)*r;
      put(x,.208,z,.164,sun,amp*heat*open);
      if(!(j%3))put(x,.216,z,.587,honey,amp*heat*open*.27,1);
      const age=t-.29*b;
      const y=age*(.71+1.72*v-3.72*age);
      if(age>0&&y>0){
        const g=amp*open*fade(0,.079,y);
        const reach=age*(p+.21);
        put(x+sin(a)*reach,.21+y,z-cos(a)*reach,.045+.091*s,s>.77?white:sun,g*(.6+.44*s));
      }
    }
    put(sx*5.02,.258,sz*5.02,1.44,honey,.49*amp*open,1);
  }
}

// At the centre each filament is caught by the lantern. The final sparks
// spiral upward, slowing and thinning as their radius contracts.
export function pendant(q,power,put){
  const turn=q.t-3.44;
  if(turn<=0||!q.gain||!power)return;
  for(let j=0;j<12;j++){
    const side=j%2===0?1:-1;
    for(let i=0;i<62;i++){
      const u=turn*.86-.59*i/62-.036*sin(7*j);
      if(u<=0||u>=1)continue;
      const a=j*tau/12+side*(.43*u+1.99*u*u);
      const r=.23+1.86*(1-u)**1.49;
      const h=6.31-.39*sin(u*3.14)-.26*u;
      const g=power*q.roof*fade(0,.24,u)*(1-fade(.81,1,u))*pow(1-i/62,1.53);
      const c=j%3===1?opal:side>0?mint:sun;
      put(sin(a)*r,h,cos(a)*r,.067+.08*g,c,g*(.68+.32*cos(9*i)));
      if(!i)put(sin(a)*r,h,cos(a)*r,.41,c,g,3);
      if(i%7===0)put(sin(a)*r,h,cos(a)*r,.53,c,.145*g,1);
    }
  }
}
