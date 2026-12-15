// The chambers are numbered from the far arch, clockwise in plan.
// Use the same positions, timing and light paths for both display modes.
import {arrivalOf} from '../arrival.mjs';
import {tau,radial,clamp,rand} from './masonry.mjs';
import {fade,gauss} from '../bloom.mjs';
import {procession} from './procession.mjs';

export const bays=18, count=3*bays+1;
const arc=tau/bays, {sin,cos,abs}=Math;
const ringDistance=(i,j)=>Math.min(abs(i-j),bays-abs(i-j));
const origin=[14,16,2,4];
const violet=[.47,.157,1],orchid=[.77,.44,1],lilac=[.87,.69,1],peach=[1,.49,.228],water=[.086,.95,.87];
const gate=(x,a,b,c,d)=>fade(a,b,x)*(1-fade(c,d,x));

// A note casts a short echo at its own arch and its opposite. The much
// slower answer starts from the first strong note and cannot be stolen
// by a succession of quick attacks. No note means no light travelling.
export function answers(r,q=procession(r)){
  const call=r.carrier;
  const beat=Math.min(.60,Math.max(.33,call?.beat||60/144));
  const source=origin[call?.lane??1];
  return Array.from({length:bays},(_,i)=>{
    const distance=ringDistance(i,source);
    const delay=distance*beat*.37;
    const age=q.t-delay;
    const glow=q.gain*gate(age,1.17,2.15,3.36,4.74);
    const reply=q.gain*gate(age,2.25,2.88,3.52,4.52);
    const lift=q.gain*gate(age,2.37,3.38,3.78,4.94);
    let flicker=0;
    for(const e of r.events){
      const home=origin[e.lane],a=r.time-e.answer.start;
      const d1=ringDistance(i,home),d2=ringDistance(i,bays-home);
      const flash=gate(a,.02,.26,.32,.92)*gauss(d1*.97);
      const back=gate(a,.59,.94,1,1.76)*gauss(d2*.94);
      flicker=Math.max(flicker,(e.hand?.62+.38*e.strength:e.strength)*(flash+.73*back));
    }
    return {i,az:i*arc,age,glow,reply,lift,flicker};
  });
}

const rnd=rand(41498);
const stock=Array.from({length:count-1},(_,i)=>{
  const age=i%3;
  return {bay:i/3|0,age,seed:tau*rnd(),drift:tau*rnd(),right:(i/3|0)%2===0?1:-1,
    width:[.705,.385,.261][age]*(.87+.25*rnd()),rate:1.66+.81*rnd()};
});
export function choirPose(tide,clock,q=procession(tide.resonance)){
  const r=tide.resonance,b=tide.bloom,windows=answers(r,q);
  const hush=Math.max(b.choir,gate(q.t,.23,1.12,4.31,5.19)*Math.min(1,q.gain*1.68));
  const swim=stock.map(({bay,age,seed,drift,right,width,rate})=>{
    const w=windows[bay],{az,glow,flicker}=w;
    const stripe=age===0?0:age===1?right:-right;
    const pulse=w.reply+.44*flicker;
    const phase=clock*rate+seed+.64*w.lift;
    const stroke=(.5+.5*sin(phase))**2.5;
    const flow=clock*.59+drift;
    const swing=.313*sin(flow)+.124*cos(.77*clock+seed)-.078*sin(phase-1.03)*right;
    const off=[0,.32,.0,-.16,-.47,-.58,-.31,-.16,-.03,0][Math.min(bay,bays-bay)]*(bay>9?-1:1);
    const x=age?stripe*(1.057+.19*cos(flow))+.52*swing+.43*off:-.163*right+swing+off;
    const entry=arrivalOf(bay,age,tide.roomAge);
    const y=-.67*(1-entry)+[2.46,1.77,2.83][age]+[.322,.39,.45][age]*sin(flow*.94+seed)+
      .152*sin(phase-.94)+(.28+.095*age)*w.lift+.064*flicker;
    const depth=[11.52,12.67,13.31][age]+.29*sin(clock*.55+seed);
    const base=radial(az,depth,y,x);
    const slope=.382*cos(flow)+.19*sin(seed)+.252*right+.094*sin(phase-.5);
    const amount=(age===0?1:age===1?.77:.61)*(bay===0?1-.91*hush:1);
    const level=entry*amount*(.506+.113*q.gain+.084*b.choir+.206*glow+.313*w.reply+.223*flicker+.17*r.pane.value);
    const side=.5+.43*sin(az)+.084*cos(seed);
    return {base,width,az,roll:slope,pitch:.365+.208*cos(flow*.59)+.085*sin(seed),
      phase,squeeze:.143*stroke+.054*pulse,level,blue:clamp(side),warm:clamp(1.37*w.reply+.31*flicker),bay};
  });
  // The first visitor can surface on a single strike. Holding the basin
  // allows it to rise past the little school that comes out of the petals.
  const t=q.t;
  const lead=gate(t,.24,1.16,4.16,5.24)*q.gain;
  const school=b.choir;
  const strength=lead+school*(1-lead);
  const lift=Math.max(fade(.29,1.96,t),fade(4.45,5.1,b.charge));
  const side=(r.carrier?.lane??2)<2?-1:1;
  const p=clock*2.45+.33;
  const stroke=(.5+.5*sin(p))**2.7;
  const breath=r.light.value*.63+r.glass.value*.36;
  const x=.48*sin(clock*.79)+.24*cos(clock*.51)+side*.32*lead*(1-school)*sin(.73*t);
  const y=1.27+(1.63*lift+.29*Math.max(fade(2.24,3.41,t),fade(4.45,5.1,b.charge)))*(1-school)+2.24*school+
    .15*sin(p-1.07)+.13*sin(clock*1.32)+.14*breath;
  swim.push({base:radial(0,-.13+.36*sin(clock*.6),y,x),width:(.28+.402*lift*(1-school)+.391*school)*(.64+.36*strength),
    az:0,roll:-.263*cos(clock*.79)+.082*sin(p),pitch:.42+.158*sin(.81*clock),phase:p,
    squeeze:.172*stroke+.089*breath,level:strength*(1.37+.18*breath),
    blue:.35+.25*cos(clock*.93),warm:clamp(q.dawn*.96+.46*school+.23*breath),bay:-1});
  return {windows,swim};
}

// Pearls sit on the underside of each arch. Interrupted strings of
// smaller beads fall at different speeds, catching light on the way down.
export function soffit(i,t,drop=0,radius=10.66){
  const u=abs(2*t-1);
  const h=2.36+1.94*Math.sqrt(Math.max(0,1-u*u))*(1-.135*u);
  return radial((i+t-.5)*arc,radius,h-.184-drop);
}
const plumes=Array.from({length:bays},()=>Array.from({length:74},()=>[rnd(),rnd(),rnd(),rnd()]));
const rain=Array.from({length:bays},(_,i)=>Array.from({length:17},(_,j)=>{
  const u=.079+.842*(j+.5)/17;
  return {u,anchor:soffit(i,u,0,10.89),seed:rnd(),k:rnd(),wave:rnd()};
}));
export function stream(choir,q,clock,power,put){
  const place=(p,...args)=>put(p.x,p.y,p.z,...args);
  for(const {i,az,glow,age,flicker,reply} of choir.windows){
    const life=glow+.55*flicker;
    place(radial(az,11.48,3.36),6.35,violet,.139+.41*life,1);
    place(radial(az,11.87,1.64),4.17,i<9?water:orchid,.048+.15*reply,1);
    if(!power)continue;
    for(let j=0;j<45;j++){
      const u=.052+.896*j/44;
      const head=gauss((abs(2*u-1)-1+(age-1.24)*1.24)*5.1);
      const l=power*(.135+1.12*life+.731*glow*head)*(.71+.28*cos(3*j+age*4));
      const p=soffit(i,u);
      place(p,j%4===2?.239:.147,j%4===2?lilac:violet,l);
      if(j%2===0)place(p,.714,violet,l*.39,1);
    }
    if(life>.006)for(const {u,anchor,seed,k,wave} of rain[i]){
      const f=(clock-1.82-.51*k)*(.64+.32*seed);
      const v=f-Math.floor(f);
      const d=(2.34-1.3*abs(2*u-1)+.57*wave)*v;
      const pulse=life*power*(.541+.79*wave)*gate(v,0,.11,.67,1);
      const x=anchor.x+.048*cos(11*seed+clock)*v;
      const z=anchor.z+.053*sin(14*wave+clock)*v;
      for(let n=0;n<=12;n++){
        const h=d-.047*n;
        if(h>=0)put(x,anchor.y-h,z,.162-.007*n,n?orchid:lilac,1.26*pulse*(1-n/13)**1.41);
      }
      put(x,anchor.y-d,z,.839,violet,.521*pulse,1);
      put(x,anchor.y-d,z,.376,lilac,.858*pulse,4);
    }
    // A loose second plane of bubbles makes the depth of the window
    // visible on either side of the taller strings of pearls.
    for(const [u,v,k,s] of plumes[i]){
      const h=1.88+1.29*sin(clock*(.158+.195*k)+v*tau);
      const p=radial(az,11.32+1.96*k,h,(u-.5)*3.42+.123*sin(1.31*clock+v*6));
      const f=(.32+.68*sin(1.33*clock+u*62)**2)*(.12+.53*life+.18*q.dawn);
      place(p,.063+.076*s,s>.69?lilac:orchid,f*power);
      if(s>.86)place(p,.69,orchid,.165*f*power,1);
    }
    // Reflected-light caustics at each column foot turn from honey to mint.
    const bottom=q.gain*gate(q.t,1.18,1.72,2.46,3.48);
    const a=az+.5*arc;
    const foot=radial(a,10.68,.551);
    const pulse=q.gain*gate(q.t,.39,.81,2.33,3.18);
    if(pulse>.006)for(let strand=-2;strand<=2;strand++){
      const lag=.076*cos(i*2.8)+.068*abs(strand);
      for(let n=0;n<=19;n++){
        const v=n/19,h=.77+1.77*v;
        const p=radial(a,10.68-(.407+.193*v**6)*cos(strand*.54),h,(.4+.13*v**6)*sin(strand*.54));
        const fall=gauss((q.t-.59-lag-.841*(1-v))*5);
        const rise=gauss((q.t-1.42-lag-.77*v)*4.3);
        place(p,.195,peach,fall*power*pulse*1.21);
        place(p,.245,water,rise*power*pulse*1.23);
        if(n%4===0)place(p,1.13,water,.212*rise*pulse);
      }
    }
    if(bottom>.009){
      place(foot,2.64,water,bottom*.44,1);
      for(let j=0;j<57;j++){
        const angle=a+tau*j/57,rad=.625+.515*fade(1.34,2.56,q.t)-.05*sin(j);
        const p=radial(angle,rad,0).add(foot);
        if(Math.hypot(p.x,p.z)>11.22)continue;
        place(p,.154,water,power*bottom*(.34+.28*sin(11*j+clock*2)));
      }
    }
  }
  for(const animal of choir.swim){
    const {base,width,level,warm,blue,bay}=animal;
    if(level<.004)continue;
    const cool=blue>.63?water:orchid;
    const c=cool.map((v,i)=>v+(peach[i]-v)*warm);
    place(base,4.88*width,c,.156*level,1);
    if(bay===-1){
      place(base,1.25*width,lilac,.30*level,1);
      if(power)for(let j=0;j<71;j++){
        const f=j/71,theta=j*2.39996+clock*.47;
        const spread=width*(.66+.63*sin(f*14+clock*.58));
        put(base.x+spread*cos(theta),base.y-2.03*width*f,base.z+spread*sin(theta),
          .041+.043*sin(theta*3)**2,lilac,.39*level*power*sin(f*3.14));
      }
    }
  }
}
