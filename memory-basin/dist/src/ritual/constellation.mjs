import * as T from '../../vendor/three.module.js';
import {radial,tau,rand,V,clamp} from './cut-stone.mjs';
import {dustV,dustF} from './light.mjs';
const amber=[1,.52,.125],pearl=[1,.84,.47],opal=[.052,.88,1],blue=[.16,.63,1];
const fleck=[.034,1,.798],seaGlass=[.024,.82,.714];
const head=(d,width)=>Math.exp(-((d/width)**2));
// The paths are sampled on the same curves that carry the glass and gold.
// Sampling once keeps the 3D mote positions stable through camera moves.
export function constellation(room,shared,tide){
  const random=rand(121),capacity=12600,geometry=new T.BufferGeometry();
  const xyz=new Float32Array(capacity*3),tint=new Float32Array(capacity*4),shape=new Float32Array(capacity*2);
  for(const [k,a,d] of [['position',xyz,3],['tint',tint,4],['shape',shape,2]])
    geometry.setAttribute(k,new T.BufferAttribute(a,d).setUsage(T.DynamicDrawUsage));
  const material=new T.ShaderMaterial({uniforms:shared,vertexShader:dustV,fragmentShader:dustF,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const sky=new T.Points(geometry,material);sky.frustumCulled=false;sky.renderOrder=5;
  const seeds=Array.from({length:2700},()=>[random(),random(),random(),random()]);
  const tracks=[];
  for(const line of room.routes){
    const {kind,lane,u0=0,u1=1}=line;
    const samples=kind===0?46:kind===1?7:28;
    for(let i=0;i<samples;i++){
      const d=(i+random())/samples;
      tracks.push({x:line.f(d),kind,lane,u:u0+(u1-u0)*d,s:random(),k:random()});
    }
  }
  let count=0;
  function emit(p,w,c,g,layer=0){
    if(g<.003||count>=capacity)return;
    xyz[count*3]=p.x;xyz[count*3+1]=p.y;xyz[count*3+2]=p.z;
    tint.set(c,count*4);tint[count*4+3]=g;
    shape[count*2]=w;shape[count*2+1]=layer;count++;
  }
  function paint(time,enabled){
    count=0;
    const b=tide.bloom,r=tide.resonance,power=enabled?tide.power:0;
    // Emission from the lit oil and crystal stays when the sparks are muted.
    for(const p of room.stars){
      emit(p,2.6,amber,.28,1);emit(p,.69,pearl,.76)
    }
    emit(V(0,6.08,0),5.5,amber,.19+.25*r.pane.value,1);
    emit(V(0,5.972,0),1.65,pearl,.72+.26*b.vault);
    for(let k=0;k<17;k++){
      const y=k*.35;
      emit(V(0,y,0),4.4-.34*y,[.59,.79,.83],.045+.019*r.pane.value,1)
    }
    for(const {x,kind,lane,u,s,k} of tracks){
      const sun=kind===0, tint=sun||kind===2?amber:opal;
      const pulse=r.value(lane,u,kind)+(kind===2?b.vault*.6:b.trace(kind,u));
      if(pulse<.022)continue;
      if(k>.62)emit(x,(sun?1.43:1.15)*(.63+.61*s),tint,pulse*(sun?.174:.071),1);
      if(!power)continue;
      const value=power*pulse;
      const jitter=.023+.077*s;
      const p=V(x.x+jitter*Math.cos(7*time+k*96),x.y+s*s*(sun?.21:.057),x.z+jitter*Math.sin(6*time+k*96));
      emit(p,.044+.194*k*k,tint,value*(.24+s));
    }
    if(power){
      // A comb of short highlights on an actual travelling wavefront.
      for(const e of r.events){
        const age=r.time-e.t;
        if(age<0||age>1.35)continue;
        const radius=.095+age*3.72;
        const v=e.strength*power*Math.min(1,age*3.7)*clamp((1.32-age)*3.1);
        for(let i=0;i<226;i++){
          const [s,k,d]=seeds[i],a=i*tau/226+e.id*.73;
          const p=radial(a,radius+s*.067,.049+k*k*.083);
          emit(p,.113+.17*d,opal,v*(.23+.31*k));
          if(i%5===0)emit(p,.64+.52*s,blue,v*.104,1)
        }
      }
      for(let i=0;i<625;i++){
        const [s,k,d,j]=seeds[i+432];
        const y=.4+d*4.9;
        const p=radial(s*tau+.018*time,1.58+7.38*k,y+.12*Math.sin(1.3*time+i));
        emit(p,.036+.054*j, j>.43?pearl:blue,power*(.12+.29*r.glass.value)*(.62+.38*Math.sin(i+time*1.6)));
      }
    }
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
