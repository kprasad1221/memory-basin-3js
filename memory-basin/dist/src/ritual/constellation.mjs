import * as T from '../../vendor/three.module.js';
import {tau,rand,V,clamp} from './cut-stone.mjs';
import {dustV,dustF} from './light.mjs';
import {fountain,passing,procession} from './procession.mjs';
import {currents,pendant} from './currents.mjs';
import {stream} from './choir.mjs';
import {fade} from '../bloom.mjs';
const amber=[1,.464,.083],pearl=[1,.79,.37],opal=[.046,.77,1],blue=[.033,.387,1],aqua=[.014,1,.845];
const fleck=[.034,1,.798],seaGlass=[.024,.82,.714],violet=[.46,.29,1];
const head=(d,width)=>Math.exp(-((d/width)**2));

// Sample the same curves that carry the glass, water, and gold. The short
// transport table allows continuous motion across tube tessellation edges.
export function preparePath(line,index){
  const {kind,lane,u0=0,u1=1,sector=0}=line;
  const count=kind===1?22:kind===2?37:66;
  const sites=Array.from({length:count+1},(_,i)=>line.f(i/count));
  return {kind,lane,u0,u1,sector,sites,index,lag:kind===2?.04*Math.sin(sector*1.55):kind===1?.021*Math.sin(index*1.73):.012*Math.cos(index*1.7)};
}
const point=V(0,0,0);
export function follow(path,u,out){
  const {sites,u0,u1}=path,n=sites.length-1;
  const x=clamp((u-u0)/(u1-u0))*n,i=Math.min(n-1,Math.floor(x));
  return out.copy(sites[i]).lerp(sites[i+1],x-i);
}
export function constellation(room,shared,tide){
  const random=rand(121),capacity=38600,geometry=new T.BufferGeometry();
  const xyz=new Float32Array(capacity*3),tint=new Float32Array(capacity*4),shape=new Float32Array(capacity*2);
  for(const [k,a,d] of [['position',xyz,3],['tint',tint,4],['shape',shape,2]])
    geometry.setAttribute(k,new T.BufferAttribute(a,d).setUsage(T.DynamicDrawUsage));
  const material=new T.ShaderMaterial({uniforms:shared,vertexShader:dustV,fragmentShader:dustF,
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  const sky=new T.Points(geometry,material);sky.frustumCulled=false;sky.renderOrder=5;
  const seeds=Array.from({length:1150},()=>[random(),random(),random(),random()]);
  const tracks=room.routes.concat(room.tracery).map(preparePath);
  const waypoints=[];
  for(const {kind,lane,u0,u1,sites,index} of tracks){
    if(kind===3 || index>=room.routes.length)continue;
    const stride=kind===1?4:kind===0?2:3;
    for(let i=0;i<sites.length;i+=stride){
      const d=i/(sites.length-1);
      waypoints.push({p:sites[i],kind,lane,u:u0+(u1-u0)*d,s:random(),k:random()});
    }
  }
  let count=0;
  function put(x,y,z,w,c,g,layer=0){
    if(g<.003||count>=capacity)return;
    const i=3*count,j=4*count;
    xyz[i]=x;xyz[i+1]=y;xyz[i+2]=z;
    tint[j]=c[0];tint[j+1]=c[1];tint[j+2]=c[2];tint[j+3]=g*1.083;
    shape[count*2]=w;shape[count*2+1]=layer;count++;
  }
  const emit=(p,w,c,g,layer=0)=>put(p.x,p.y,p.z,w,c,g,layer);
  function paint(time,enabled,q=procession(tide.resonance),choir){
    count=0;
    const b=tide.bloom,r=tide.resonance,power=enabled?Math.min(2.2,tide.power):0;
    for(const p of room.stars){
      emit(p,3.54,amber,.285+.20*q.gold,1);emit(p,1.01,pearl,1.21+.17*q.gold);emit(p,.48,[1,.87,.53],1.38)
    }
    put(0,6.08,0,5.62,amber,.19+.084*r.pane.value+.11*q.dawn,1);
    put(0,5.972,0,1.89,pearl,.48+.11*b.vault+.19*q.dawn);
    put(0,5.915,0,.89,[1,.81,.5],1.87+.27*q.dawn);
    put(0,5.81,0,3.25,opal,.17*q.dawn,1);
    // Individual short notes continue to pass beneath the slower response.
    for(const {p,kind,lane,u,s,k} of waypoints){
      const sun=kind===0, tint=sun||kind===2?amber:opal;
      const pulse=r.value(lane,u,kind)+(kind===2?b.vault*.54:b.trace(kind,u));
      if(pulse<.019)continue;
      if(k>.58)emit(p,(sun?1.91:1.41)*(.58+.72*s),tint,pulse*(sun?.167:kind===1?.038:.052),1);
      if(!power)continue;
      const drift=.014+.063*s;
      put(p.x+drift*Math.cos(1.65*time+k*96),p.y+s*s*(sun?.21:.052),p.z+drift*Math.sin(1.4*time+k*96),
        .056+.157*k*k,tint,power*pulse*(.18+.71*s));
    }
    // Leading bead, broad air light, then an age-parametrized wake. Every
    // tail position is the head's actual earlier position on that branch.
    if(q.gain){
      currents(q,power,put);pendant(q,power,put);
      const energies=[q.gold,q.glass,q.roof,q.water];
      for(const path of tracks){
        const {kind,u0,u1,index,lag}=path,small=kind===2&&index>=room.routes.length;
        const front=(kind===3?(q.t-.41)/.98:q.arrival[kind])-lag;
        if(front<u0||front>u1+.52||energies[kind]<.006)continue;
        const sun=kind===0,glass=kind===1,roof=kind===2;
        const dye=sun?amber:glass?aqua:roof?(q.dawn>.11?opal:[.734,.397,1]):blue;
        // Dense luminous core through the middle of each bundle.
        const spine=glass&&(index%5===0);
        const stride=glass?(spine?26:11):small?12:26;
        for(let j=0;j<stride;j++){
          const f=j/stride,u=front-f*(small?.18:.445);
          if(u<u0||u>u1)continue;
          const gain=energies[kind]*(roof?.22+.53*(1-u):1)*fade(0,.056,Math.min(u-u0,u1-u))*(1-f)**1.8;
          if(gain<.008)continue;
          const p=follow(path,u,point);
          if(sun)p.y+=.055;
          if(roof)p.y-=.033;
          const w=glass?(spine?.235:.127):small?.171:roof?.236:.384;
          if(spine){
            const c=power*gain;
            emit(p,.72+.69*(1-f),aqua,c*.111,1);
            if(j<2)emit(p,.49,opal,c*.89,3);
            const side=.058+.141*f;
            const off=4.5*index+24.*u;
            put(p.x+side*Math.cos(off),p.y,p.z+side*Math.sin(off),.068+.076*f,opal,c*1.34);
          }
          if(j%3===0)emit(p,w*(glass?10.7:6.8),dye,gain*(glass?.058:small?.06:.149),1);
          if(j===0)emit(p,w*(glass?4.5:2.7),dye,gain*(glass?.115:small?.254:.72));
          if(!power)continue;
          emit(p,w*(1-.41*f),dye,power*gain*(glass?.79:roof?1.28:.82));
          if(small||glass&&j%2)continue;
          const [x,k,d,s]=seeds[(index*31+j)%seeds.length];
          const a=tau*k+2.25*u;
          const radius=(.022+f*.22)*(.37+d);
          put(p.x+Math.sin(a)*radius,p.y+(.42-x)*radius,p.z+Math.cos(a)*radius,
              .033+.095*s,dye,power*gain*(.34+.96*d));
        }
      }
    }
    // Star points are fixed in the glass. A slow wave uncovers them from
    // the boss out, then the arcades return the light from the outside in.
    for(const {p,u,lane,size,sector,seed} of room.starsInGlass){
      const z=q.arrival[2]-u-.044*Math.sin(1.55*sector)-seed*.056;
      const first=q.violet*passing((q.t-1.18)*.86-(1-u));
      const second=q.roof*passing(z);
      const glint=first+second+q.dawn*.45+r.value(lane,u,2)*.55;
      const ray=.64+.36*Math.sin(time*(1.31+seed)+seed*84);
      const level=(.18+.69*size*size)*(.45+1.41*power*glint*ray);
      const high=first>second+.01;
      emit(p,.031+.072*size+.059*glint,high?(seed>.58?pearl:violet):seed>.87?pearl:opal,level);
      if(power&&size>.81&&glint>.04){
        const light=power*glint*ray,age=(Math.sin(seed*321+time*1.56)*.5+.5);
        put(p.x,p.y-.038-.37*age,p.z,.21+.39*ray,high?[.91,.64,1]:opal,.83*light,3);
      }
      if(power&&size>.82)emit(p,.39+.46*seed,first>second?violet:opal,level*.11*glint,1);
    }
    for(const link of room.asterisms)for(const {p,u,sector,lane} of link){
      const lag=.062*Math.sin(sector*1.61);
      const z=(q.t-1.25)*.817-(1-u)-lag;
      const glow=q.violet*passing(z)+q.roof*passing(q.arrival[2]-u+lag);
      const energy=(glow+.54*r.value(lane,u,2))*power;
      emit(p,.113+.43*energy,u>.61?pearl:opal,.19+.86*energy,3);
      emit(p,.57+.24*energy,glow>.58?pearl:blue,energy*.23,1);
    }
    if(power){
      // Narrow chains of drops fan from the rim, then follow the same
      // ballistic paths as their heads back into the bowl.
      if(q.water>.04&&q.t<1.61)for(let trail=1;trail<=6;trail++){
        fountain({...q,t:q.t-trail*.008},seeds,(x,y,z,v,k,s,i)=>{
          if(i%8)return;
          const e=v*power*(1-trail/7);
          put(x,y,z,.036+.089*k,opal,e*.92);
          if(trail===1&&i%40===0)put(x,y,z,.49,aqua,1.87*e,3);
        });
      }
      fountain(q,seeds,(x,y,z,v,k,s,i)=>{
        put(x,y,z,.055+.127*k,opal,power*v*(.57+.39*s));
        if(!(i%7))put(x,y,z,.83+.48*s,aqua,power*v*.075,1)
      });
      put(0,1.24,0,3.32,aqua,q.water*power*.62,1);
      // Short, fine horizontal trains cross the water between the plinth
      // and root line. The second train follows each ring slightly later.
      for(const e of r.events){
        const age=r.time-e.t;
        if(age<.09||age>1.26)continue;
        const radius=2.12+(age-.09)*3.04;
        const v=e.strength*power*fade(.1,.34,age)*(1-fade(.61,1.26,age));
        for(let i=0;i<314;i++){
          const [s,k,d]=seeds[i],a=i*tau/314+e.id*.73;
          const dist=radius+.041*Math.sin(a*12+age*3.1)-s*s*.26;
          const x=Math.sin(a)*dist,z=-Math.cos(a)*dist;
          put(x,.065+k*k*.067,z,.107+.199*d,opal,v*(.19+.29*k));
          if(i%4===0)put(x,.075,z,.74+.54*s,blue,v*.126,1)
        }
      }
      // Motes crossing the lamp shaft pick up its colour, slowing as they rise.
      for(let i=0;i<763;i++){
        const [s,k,d,j]=seeds[i];
        const y=.58+d*4.94+.13*Math.sin(.64*time+i);
        const a=tau*s+time*(.016+.018*d)+.083*Math.cos(y+time*.39+i);
        const radius=.154+8.16*k+.147*Math.sin(a*5+time*.36);
        const glint=(.5+.5*Math.sin(i+time*(.87+j)))*(.21+.22*r.glass.value+.41*q.dawn);
        const k1=head(radius,1.72);
        put(Math.sin(a)*radius,y,-Math.cos(a)*radius,.031+.083*j,j>.49?pearl:opal,power*glint*(.29+.99*k1));
      }
    }
    if(choir)stream(choir,q,time,power,put);
    for(const attr of Object.values(geometry.attributes)){attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;}
    geometry.setDrawRange(0,count)
  }
  return {sky,paint}
}
// Two trains of turquoise points move around the lip after a musical event.
// The envelope ends by itself. No onsets means no new trains.
export function rimLight(tide,visit){
  if(tide.power<=0)return;
  const r=tide.resonance;
  for(const e of r.events){
    const age=r.time-e.t;
    if(age<0||age>1.97)continue;
    const level=clamp((age-.067)*4)*clamp((1.97-age)*1.59)*e.strength*tide.power;
    // Stable sites along the lip. The wave reveals little groups of
    // beads at different depths, carrying a broader reflected glow.
    for(let j=0;j<139;j++){
      const k=(j*.61803398875)%1,p=(j*.324718)%1;
      const zeta=Math.sin(342.56*j+3.31)*19.75;
      const u=zeta-Math.floor(zeta);
      const a=(j+.98*u)*tau/139;
      const phase=Math.cos(a*2.-age*3.54+e.lane*1.53);
      const peak=head(phase-1,.40);
      const v=level*(.009+peak)*(.25+.97*u*u)*(.76+.44*Math.sin(j*7.78+age*9));
      if(v<.016)continue;
      const d=.793+.09*p+.029*Math.cos(a*11+age*6);
      const x=Math.cos(a)*d,z=Math.sin(a)*d;
      visit(x,.059+.037*k*k,z,v*1.89,13+22*u,fleck,2);
      visit(x,.059,z,v*.53,42+39*p,seaGlass,1);
      if(k>.57){
        visit(x,.063+.039*k*k,z,v*.9,7+8*k,pearl,2);
        visit(x*.968,.065,z*.968,v*.46,16,fleck,2);
      }
    }
  }
}
