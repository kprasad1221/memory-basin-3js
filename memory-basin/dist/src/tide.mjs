import {Resonance, pigment} from './resonance.mjs';
import {Bloom} from './bloom.mjs';
import {STEP} from './field.mjs';
import {WATER_HEIGHT, WATER_RADIUS, MATERIALS} from './materials.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const tau=2*Math.PI;
// A family of glass beads rises towards the accent, then cools on the
// return. The ramps and launch geometry stay fixed across each lifetime.
const poolRamp=Array.from({length:81},(_,j)=>pigment(2,.41+.59*j/80));
const sunRamp=Array.from({length:81},(_,j)=>pigment(1,.44+.56*j/80));
function gleam(look,u,hot){
  const i=Math.round(80*clamp(.24+.64*Math.sin(Math.PI*u)+.22*hot));
  const cool=poolRamp[i],warm=sunRamp[i];
  const shift=clamp((look?.72:.14)+.68*Math.sin(Math.PI*(u-.12))-.59*u+.14*hot);
  return [lerp(cool[0],warm[0],shift),lerp(cool[1],warm[1],shift),lerp(cool[2],warm[2],shift)];
}
function impact(e){
  const x=e.x*.77+e.side*.88,z=e.z*.55-.018;
  const scale=Math.max(1,Math.hypot(x,z)/.89);
  return {x:x/scale,z:z/scale};
}
const fract=x=>x-Math.floor(x);
const sequence=i=>fract(i*.61803398875);
const intensity=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};

export class Tide {
  constructor(){
    this.bloom=new Bloom();this.power=1;this.resonance=new Resonance();this.beat=60/144;this.roomAge=0;
    this.reset();
  }
  reset(){
    this.resonance.reset();this.bloom.select(this.bloom.look);
    this.time=this.level=this.crest=this.gold=this.low=this.sky=this.hand=this.pulse=0;
    this.address=0;this.next=0;this.last=0;this.serial=0;this.flow=0;
    this.sprays=[];this.nextSpray=0;this.phrase=0;this.arcs=[];this.paths=[];this.answers=[];this.cursor=null;this.held=false;
    this.delay=.3125;
    this.echo=[0,0];this.hitAt=[0,0];
  }
  call(x,z,level,beat){
    this.address=Math.atan2(z,x);
    this.hand=this.bloom.force;this.cursor={x,z};this.held=true;
    this.beat=beat;this.delay=.75*beat;
    this.pulse=Math.max(this.pulse,this.hand);
    this.route(level*this.hand,true);
    this.launch(16+Math.floor(84*this.hand),x,z,.25+.51*this.hand,0,0);
    if(this.hand>.44)this.fountain(x,z,.72*this.hand,x>0?-1:1,true);
  }
  move(x,z){
    const p=this.cursor;
    const vx=p?(x-p.x):0, vz=p?(z-p.z):0;
    this.cursor={x,z};this.hand=this.bloom.force;this.address=Math.atan2(z,x);
    if(Math.abs(vx)+Math.abs(vz)>.006)this.launch(6,x,z,.63,2*vx,2*vz);
  }
  release(){
    if(!this.held)return;
    this.held=false;
    const {x,z}=this.cursor;
    const gain=this.bloom.force;
    this.launch(11+Math.floor(50*gain),x,z,.19+.55*gain,0,0);
    if(gain>.43)this.fountain(x,z,.79*gain,x>0?-1:1,true);
    this.answers.length=0;
    // The sound sends the held fragment through the two delay taps.
    // Its release recedes along alternating parts of the water.
    for(let j=1;j<=4;j++){
      this.answers.push({t:this.time+this.delay*j,x:x*(j%2?-.78:.64),z:z*(.85-.1*j),amount:.8*.71**(j-1)});
    }
  }
  route(amount,user=false,x=this.cursor?.x??0){
    if(user)this.resonance.enter(x,amount,true,this.beat);
    this.paths.push({t:this.time,amount,side:this.address,serial:this.serial++,user});
    if(this.paths.length>12)this.paths.shift();
  }
  fountain(x,z,amplitude,sign,hand=false){
    if(this.power<=0)return;
    const height=Math.min(.98+.46*z,(.32+.49*amplitude)*(hand?1.1:1));
    const side=sign*Math.min(1.07-sign*x*.85,.17+.23*amplitude);
    this.sprays.push({x:x*WATER_RADIUS,z:z*WATER_RADIUS,t:this.time,sign,height,side,
      amplitude,hand,seed:++this.serial});
    if(this.sprays.length>6)this.sprays.shift();
  }
  launch(count,x,z,energy,vx,vz){
    if(this.power<=0)return;
    const radial=Math.atan2(z,x);
    for(let j=0;j<count && this.arcs.length<1050;j++){
      const k=++this.serial;
      const a=sequence(k)*tau,w=fract(k*.414213562),v=fract(k*.324717957);
      const outward=.05+.12*v,spread=(.07+.24*w)*energy;
      const dx=Math.cos(a)*spread+.48*vx-Math.cos(radial)*outward;
      const dz=Math.sin(a)*spread+.48*vz-Math.sin(radial)*outward;
      const scale=.075+.47*energy;
      this.arcs.push({start:this.time+v*.064,x:x*.953+.022*Math.cos(a),z:z*.953+.022*Math.sin(a),
        dx,dz,life:.36+.57*w,energy,up:(.12+.88*w*w)*scale,
        weight:.35+.65*fract(k*.7320508),color:clamp((Math.hypot(vx,vz)*3+w*.82))});
    }
  }
  advance(s,ink,field,threads,returns=null){
    this.time+=STEP;
    // Pressure travels inward from the side where the music actually returns.
    // The dead time and smoothing keep sustained notes from boiling the water.
    for(let i=0;i<2;i++){
      const v=returns?.[i]||0,prev=this.echo[i],side=i?1:-1;
      this.echo[i]+=(v-prev)*(v>prev?.45:.092);
      if(v-prev>.115 && this.time>=this.hitAt[i]){
        this.hitAt[i]=this.time+.145;
        const x=side*.73,z=(this.cursor?.z||0)*.44;
        field.deposit(x,z,.23*v,.068);
        this.launch(Math.round(36*v),x,z,.48+.47*v,-side*.16,0);
      }
    }
    const key=ink.enabled.melody?(s?.melody||0):0;
    const bass=ink.enabled.bass?(s?.bass||0):0;
    const flux=ink.enabled.arp?(s?.arp||0):0;
    const hi=ink.enabled.hats?(s?.hats||0):0;
    const kick=ink.enabled.kick?(s?.kick||0):0;
    const lead=clamp(Math.max(0,key-this.last)*2.45);
    this.resonance.tick(this,ink,{kick,key,hi,lead,bass,flux});
    this.last+=.12*(key-this.last);
    this.pulse=Math.max(this.pulse*.858,kick,hi*.75,clamp(lead));
    this.hand=this.held?this.bloom.force*(.38+.36*this.bloom.fork+.21*this.pulse):this.hand*.959;
    this.low+=.068*(bass-this.low);
    this.level+=.145*(clamp(.49*bass+.54*key+.36*flux+.19*hi)-this.level);
    const bloom=clamp((.43*this.level+.325*this.pulse+.34*ink.arp+.22*key));
    const goal=clamp(.115*this.level+.90*intensity(bloom,.28,.93)+this.hand*1.05);
    this.crest+= (goal-this.crest)*(goal>this.crest?.38:.093);
    this.gold=Math.max(this.gold*.89,flux*.76,lead*.6,kick,this.hand);
    this.sky+=.043*(clamp(.19*ink.pad+.39*this.level+.50*this.crest+.24*this.hand)-this.sky);
    this.flow+=STEP*(.62*ink.arp+.31*ink.melody+.42*this.low);
    if(!this.held)this.address+=(ink.arp+.28*ink.melody)*STEP*1.1;
    if(this.time>=this.next && (kick>.24 || flux>.64 || lead>.49)){
      this.route(clamp(kick+lead*.76+flux*.62));
      this.next=this.time+.18;
    }
    while(this.paths.length&&this.time-this.paths[0].t>2.1)this.paths.shift();
    while(this.answers.length&&this.time>=this.answers[0].t){
      const e=this.answers.shift();
      field.deposit(e.x,e.z,e.amount*.47,.08);
      this.launch(Math.round(58*e.amount),e.x,e.z,e.amount,0,0);
      this.route(e.amount,true,e.x);
      this.pulse=Math.max(this.pulse,e.amount);
    }
    // Sample several sites, keep the strongest active gradient. All the
    // airborne light starts at a crest of the actual ink or pressure field.
    const pts=threads.points;
    // Pick energized crests on the far side. An accent throws a fan
    // of droplets along their tangent. Pitch bends the launch sites.
    while(this.sprays.length && this.time-this.sprays[0].t>1.35)this.sprays.shift();
    const attack=Math.max(kick,lead*.87);
    if(attack>.47 && this.time>=this.nextSpray && !this.held){
      const energy=clamp(attack*.66+this.level*.62+flux*.15);
      const center=.16+.48*ink.pitch;
      const primary=((++this.phrase%2)===0?1:-1);
      const found=[];
      for(const side of [primary,-primary]){
        let hit=null,max=.052;
        for(const p of pts){
          if(p.x*side<.10||p.y>-.09)continue;
          const weight=(.39+p.hot)*p.life/(1+7*((p.x-center*side)**2+(p.y+.39)**2));
          if(weight>max){hit=p;max=weight;}
        }
        if(hit)found.push({hit,side});
      }
      if(found.length){
        const {hit,side}=found[0];
        this.fountain(hit.x,hit.y,energy,this.phrase%3===0?side:-side);
        // Only the strongest layered accents open both sides at once.
        if(found.length===2 && energy>.87 && (flux>.53 || this.phrase%4===0)){
          const p=found[1].hit;
          this.fountain(p.x,p.y,energy*.78,side);
        }
      }
      this.nextSpray=this.time+.305;
    }
    const num=Math.min(8,Math.floor((this.crest**2*3.35+this.pulse*1.05+this.hand*.8)*this.power+.2));
    for(let k=0;k<num;k++){
      let best=0,p;
      for(let j=0;j<16;j++){
        const test=pts[(this.serial*13+Math.floor(this.time*60)*83+43*k+173*j)%pts.length];
        const measure=test.life*(.30+test.hot+.33*test.weight);
        if(measure>best){best=measure;p=test;}
      }
      if(best>.06)this.launch(2+(k%2),p.x,p.y,clamp(this.crest*.79+.31*p.hot+.18*this.pulse),p.vx,p.vy);
    }
    let n=0;
    for(const a of this.arcs)if(this.time-a.start<a.life)this.arcs[n++]=a;
    this.arcs.length=n;
  }
  get running(){return this.bloom.active||!!this.resonance.carrier||this.resonance.running||this.held||this.sprays.length>0||this.echo[0]>.003||this.echo[1]>.003||this.paths.length>0||this.arcs.length>0||this.crest>.002||this.sky>.002;}
  landings(emit){
    let n=0;
    for(let i=this.sprays.length-1;i>=0&&n<4;i--){
      const e=this.sprays[i],age=this.time-e.t-.724;
      if(age<0||age>.60)continue;
      const {x,z}=impact(e);
      emit(x,z,age,this.power*e.amplitude*Math.sin(age/.6*Math.PI)**1.12,n++);
    }
  }
  visit(look,emit){
    if(!this.power)return;
    const m=MATERIALS[look], t=this.time;
    const r=this.resonance;
    for(const p of this.arcs){
      const u=(t-p.start)/p.life;
      if(u<0 || u>=1)continue;
      const envelope=clamp(u*12)*(1-u*u);
      const x=p.x+p.dx*u,z=p.z+p.dz*u;
      const lift=4*p.up*u*(1-u);
      const temp=clamp(p.color*.72+Math.abs(1-2*u)*p.up*1.8);
      const color=gleam(look,u,temp), width=(3.3+7.8*p.weight**3)*(.88+p.energy*.43);
      const alpha=envelope*p.weight*(.65+.78*p.energy)*this.power;
      emit(x,WATER_HEIGHT+.02+lift,z,alpha,width,color,2);
      if(p.weight>.71){
        emit(x,WATER_HEIGHT+.012,z,alpha*.32,width*2.45,color,1);
        if(u>.04)emit(x-p.dx*.03,WATER_HEIGHT+.018+4*p.up*(u-.03)*(1.03-u),z-p.dz*.03,alpha*.5,width*.62,color,2);
      }
    }
    // Particles in a spray share a launch point and an envelope. Successive
    // rays peel apart under gravity, warming on the way back down.
    for(const e of this.sprays){
      const age=t-e.t;
      const count=Math.round((e.hand?134:101)*e.amplitude);
      const delay=r.value(2,.14,3), flare=r.value(1,.12,3);
      for(let k=0;k<count;k++){
        const family=k%5;
        const a=sequence(k+e.seed),b=fract(k*.413771+.117*e.seed+.062*Math.sin(173*k)),w=fract(k*.76661+.16*Math.sin(3*k));
        const life=.61+.056*family+.103*b;
        const u=(age-.21*a-.021*family)/life;
        if(u<=0||u>=1)continue;
        const plume=.68+.056*family+.115*b+.029*Math.sin(a*8);
        const amp=e.height*plume;
        const rise=4*u*(1-u),phase=family*1.2566+.22*e.seed;
        // Five fine currents rotate about the arc, yielding to gravity.
        // Longer exposure on a bright crest leaves a tapered line of pearls.
        const side=e.side*(.58+.137*family+.095*(w-.5));
        const spread=(.026+.028*w)*Math.sin(Math.PI*u);
        const angle=phase+5.7*u;
        const x=e.x*(1-.23*u)+side*u+e.side*.231*rise*b+Math.cos(angle)*spread+.013*(a-.5);
        const z=e.z*(1-u*.45)+.18*u*(w-.6)+Math.sin(angle)*spread;
        const y=WATER_HEIGHT+.01+amp*rise;
        const exposure=Math.sin(Math.PI*u)**.61*this.power*e.amplitude*(.51+.66*w);
        const width=(4.6+9*w**3)*(e.hand?1.17:1);
        const color=gleam(look,u,b);
        emit(x,y,z,exposure,width,color,2);
        if(k%4===0){
          emit(x,y,z,exposure*(.105+.115*delay),width*2.9,color,3);
          emit(x,WATER_HEIGHT+.018,z,exposure*.44,width*3.1,color,1);
        }
        if(w>.66){
          const n=w>.84?7:4;
          for(let j=1;j<=n;j++){
            const d=j*.0072,old=u-d;if(old<=0)break;
            const f=1-j/(n+1),root=4*old*(1-old);
            const px=x+d*(.23*e.x-side)+.231*e.side*(root-rise)*b;
            const py=WATER_HEIGHT+.01+amp*root;
            const pz=z+d*(e.z*.45-.18*(w-.6));
            emit(px,py,pz,exposure*f*(.42+.38*flare),width*(.18+.47*f),color,3);
          }
        }
      }
    }
    this.landings((x,z,age,level)=>{
      const c=gleam(look,.68+age*.47,.48);
      for(let i=0;i<34;i++){
        const a=i*2.399963,f=fract(i*.682);
        const d=.023+age*(.235+.13*f);
        const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;
        if(px*px+pz*pz>.89)continue;
        emit(px,WATER_HEIGHT+.019+.022*f,pz,level*(.42+.47*f),4.6+4*f,c,3);
      }
    });
    // Hard highlights hit the metal in successive families, never a solid ring.
    if(this.crest>.05)for(let j=0;j<72;j++){
      const a=tau*j/72;
      const lobes=Math.max(0,Math.cos(a*3-this.flow*6));
      const light=(.39*this.gold+.82*this.crest)*lobes**6*this.crest*this.power;
      if(light<.025)continue;
      const x=Math.cos(a)*.977,z=Math.sin(a)*.977;
      emit(x,.105,z,light,12+11*this.crest,m.glint,2);
      emit(x,.103,z,light*.53,41,m.glint,1);
    }
  }
}
