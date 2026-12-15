import {tau,V,radial,mix,clamp,rand,lerp,bez,Mason} from './masonry.mjs';
export {tau,V,radial,mix,clamp,rand,bez,Mason} from './masonry.mjs';
import {arcade,votive,processionalWalk,fanFoot,collar,cornice} from './joinery.mjs';
// Material identifiers: slate, brass, enamel, glass, luminous rails,
// spun quartz, canopy leaf, lantern, engraved rim, black stone.
export function cutCourt(pathsOnly=false,compact=false){
  const skip=()=>{};
  const g=pathsOnly?{tube:skip,lathe:skip,block:skip,grid:skip,ring:skip,finish:skip}:new Mason(compact?390000:640000,compact);
  const rnd=rand(),routes=[],stars=[],tracery=[];
  const brass=[1],slate=[0],dark=[9];
  const N=18,da=tau/N;
  // Continuous back vault. The holes between pillars remain open to the sky.
  g.lathe([[6.18,5.43],[6.23,5.54],[6.45,5.58],[6.55,5.66],[7.46,5.58],[9.65,5.25],[11.3,4.55],[12.4,4.22],[14,4.18]],dark);
  for(let row=0;row<4;row++){
    const num=64+row*8,q=tau/num;
    for(let i=0;i<num;i++){
      const a=(i+row*.5)*q;
      g.block(8.82+row*.65,9.46+row*.65,.11+row*.135+rnd()*.013,.37,a+.0007,a+q-.0007,[0,0,rnd(),.3],.038)
    }
    g.ring(8.851+row*.65,.117+row*.135,.019,brass);
    g.ring(8.818+row*.65,.056+row*.135,.011,brass)
  }
  g.lathe([[10.98,-.54],[11.02,.45],[15,.45],[15,-.7]],dark);
  for(let i=0;i<N;i++){
    const a=(i+.5)*da;
    if(!pathsOnly)arcade(g,a,da);
    if(Math.cos(a)<-.94 || i%3===0)continue;
    if(!pathsOnly)votive(g,a);
    stars.push(radial(a,8.96,.85));
  }
  // The paving and the silk share one division of the plan.
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12,lane=Math.sin(a)<0?(Math.abs(Math.sin(a))>.65?0:1):(Math.abs(Math.sin(a))>.65?3:2);
    if(!pathsOnly)processionalWalk(g,a,lane);
    tracery.push({kind:3,lane,f:t=>radial(a-tau/24,8.86-5.65*t,.063)});
    routes.push({lane,kind:0,f:t=>radial(a,9.02-4.68*t-1.22*clamp((t-.856)/.144),.211-.15*clamp((t-.856)/.144))})
  }
  // The central lantern and a nested rim of pierced gold.
  for(const [r,y,w,c] of [[6.17,5.45,.07,brass],[6.36,5.43,.16,slate],[6.31,5.26,.039,brass],[6.64,5.39,.057,brass],[6.75,5.46,.033,brass],[7.72,5.41,.04,brass],[8.98,5.26,.135,dark],[8.90,5.146,.024,brass],[9.14,5.17,.025,brass],[9.78,5.1,.067,brass]])g.ring(r,y,w,c);
  for(let i=0;i<168;i++){
    const a=tau*i/168;
    g.tube(t=>radial(a+t*.013,6.29+.36*t,5.25+.101*t),.019,i%7===0?[7]:brass,3,4);
  }
  if(!pathsOnly)cornice(g);
  const dome=(a,r,y=0)=>radial(a,r,5.49+1.16*(1-(r/6.24)**2)+y);
  const L=12,starsInGlass=[],asterisms=[];
  for(let i=0;i<L;i++){
    const a=i*tau/L,angle=t=>a+.092*Math.sin(Math.PI*t);
    const lane=Math.sin(a)<0?(Math.cos(a)<0?0:1):(Math.cos(a)<0?3:2);
    // Open spaces between the coloured leaves reveal stars overhead.
    const leaf=(t,w=0,lift=0)=>dome(angle(t)+w*(.024+.215*Math.sin(Math.PI*t)**.67+.047*t),.34+5.89*t,lift);
    // Each leaf is blown slightly proud of the support. Carry the bronze
    // between successive ribs around an almond of translucent green glass.
    g.grid(compact?46:72,compact?14:24,(t,u)=>{
      const w=2*u-1,c=Math.abs(w);
      const rib=(t-.10-.205*c**(1/.76))/.19;
      const relief=Math.sin(Math.PI*rib)**2*Math.sin(c*Math.PI);
      return leaf(t,w,-.026*relief*Math.sin(Math.PI*t))
    }, (t,u)=>[3,lane,t,2*u-1]);
    if(!pathsOnly){
      for(const s of [-1,1]){
        g.tube(t=>leaf(t,.931*s,-.039),t=>.008+.004*t,t=>[6,lane,1-t,.32],48,5);
        for(let j=0;j<3;j++){
          const at=.10+j*.19;
          const span=(w,edge)=>leaf(at+.205*w**(1/.76)+.095+edge,w*s,-.047);
          for(const side of [-1,1]){
            g.tube(t=>span(.085+.795*t,side*.067*Math.sin(Math.PI*t)**.86),
              t=>.0075+.004*Math.sin(Math.PI*t),t=>[6,lane,1-at-.22*t,.53],17,4);
          }
          g.bead(span(.881,0),.032,.039,.032,[11],8,4);
        }
      }
      for(const t of [.286,.479,.669,.858]){
        const b=leaf(t,0,-.071),m=.041+.059*t;
        g.bead(b,m,.039,m,[6,lane,1-t,1]);
        g.bead(leaf(t,0,-.094),m*.77,.045,m*.77,[11]);
      }
      // A small pierced aureole above the foot of each pendant.
      for(const s of [-1,1])g.tube(t=>leaf(.703+.272*t,s*.47*Math.sin(Math.PI*t),-.053),.015,
        t=>[6,lane,.297-.272*t,.81],22,5);
    }
    for(const s of [-1,1]){
      g.tube(t=>leaf(t,s,-.04),t=>.037+.065*(1-t)**2,t=>[6,lane,1-t,1],48,7);
      for(let j=0;j<4;j++){
        const a=.10+j*.19;
        g.tube(t=>leaf(a+.205*t,s*Math.pow(t,.76),-.027),t=>.009+.014*(1-t),t=>[6,lane,1-a-.205*t,.38],16,5);
      }
    }
    g.tube(t=>leaf(t,0,-.04),t=>.012+.092*(1-t)**3,t=>[6,lane,1-t,.7],44,6);
    for(const s of [-1,0,1])routes.push({lane,kind:2,f:t=>leaf(1-t,s,-.105),sector:i});
    // Thread a separate star path through each cell. Leave the edges to
    // the brass. A small offset keeps the constellation beneath the glass.
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const a=.10+j*.19;
      const f=t=>leaf(a+.205*(1-t),s*Math.pow(1-t,.76),-.061);
      tracery.push({lane,kind:2,u0:1-a-.205,u1:1-a,f,sector:i});
    }
    // From each outer junction, eight stars on a bending strand connect
    // to the lantern. The 3D threads float just below the leaded window.
    const path=[];
    for(let k=0;k<8;k++){
      const u=.078+.109*k;
      const v=.54*Math.sin(k*1.85+i*1.4)*Math.sin(Math.PI*u);
      path.push({p:leaf(1-u,v,-.157),u,sector:i,lane})
    }
    asterisms.push(path);
    for(let k=1;k<path.length;k++){
      const a=path[k-1],b=path[k];
      g.tube(t=>lerp(a.p,b.p,t),.0061,t=>[10,lane,mix(a.u,b.u,t),i],5,4)
    }
    for(let k=0;k<118;k++){
      const v=rnd()*1.88-.94,t=.044+.896*rnd();
      starsInGlass.push({p:leaf(t,v,-.058),u:1-t,lane,sector:i,size:rnd(),seed:rnd()});
    }
  }
  for(const [r,h,w] of [[.82,6.47,.045],[.68,6.39,.072],[.5,6.25,.042],[.31,6.11,.035]])g.ring(r,h,w,[6,1,.98,1]);
  g.lathe([[.005,5.97],[.14,6.12],[.4,6.29],[.58,6.46],[.7,6.59],[.02,6.66]],[7],48);
  for(let k=0;k<24;k++)g.tube(t=>radial(k*tau/24+t*.53,.04+.73*t,5.95+.54*t**.68),.018,brass,15,5);
  // Suspended branching instruments. Tapered root fans converge, then
  // split into three load paths that meet the inner and outer cornices.
  // The six silk fans grow out of the narrow channels on either side of
  // the bowl. The higher branches open toward the cornice, above eye level.
  for(const side of [-1,1])for(const slot of [1,2,3]){
    const az=side*slot*tau/12;
    const a=side*[0,27,67,106][slot]*tau/360;
    const lane=side<0?(slot===1?1:0):(slot===1?2:3);
    const core=radial(a,5.77,2.82);
    const delta=.043*Math.sin(3*a);
    const spread=slot===1?.332:.336;
    if(!pathsOnly)fanFoot(g,az,spread,core);
    const line=(f,w,u0,u1,gain=1,n=25)=>{
      g.tube(f,w,t=>[5,lane,mix(u0,u1,t),gain],n,5);
      routes.push({f,lane,kind:1,u0,u1})
    }
    for(let k=-8;k<=8;k++){
      const s=k/8,x=s*spread;
      const root=radial(az,4.997-.049*s*s+rnd()*.004,.142,x);
      line(bez(root,radial(az,5.07,1.10,x*.75+delta),radial(az*.39+a*.61,5.32,2.42,x*.46+delta),core),
        t=>.005+.010*(1-t)**8+.013*t**5,0,.55,.73+.24*rnd(),26)
    }
    for(const s of [-1,0,1]){
      const end=radial(a+s*.237,6.35,5.33);
      if(!pathsOnly)collar(g,a+s*.237);
      // A sheet of coloured glass between the outer strings makes
      // the high fork legible when the light reaches it.
      const high=(t,u)=>{
        const k=u*6-3,o=k*.052;
        const v=bez(core,radial(a,6.04,3.50,s*.23+o*.25),
          radial(a+s*.237,6.03,3.02+.17*k,o*.81),end.clone().add(radial(a,0,-.03,o)))(t);
        return v.add(radial(a,.067*Math.sin(t*Math.PI)*Math.sin(u*Math.PI),0))
      };
      g.grid(27,8,high,(t,u)=>[5,lane,.55+.45*t,.24+.38*Math.pow(Math.abs(u*2-1),3)]);
      for(let k=-3;k<=3;k++){
        const o=k*.052;
        line(bez(core,radial(a,6.04,3.50,s*.23+o*.25),radial(a+s*.237,6.03,3.02+.17*k,o*.81),end.clone().add(radial(a,0,-.03,o))),
          t=>(k===0?.016:Math.abs(k)===3?.021:.006)+.028*(t**4+(1-t)**5),.55,1,k===0?1.24:.89)
      }
      if(s){
        const second=high(.814,.5);
        line(bez(second,radial(a+s*.285,6.2,4.91),radial(a+s*.31,6.26,5.12),radial(a+s*.448,6.37,5.32)),
          t=>.018+.023*Math.sin(Math.PI*t),.78,1,.69);
      }
      if(s)line(bez(core,radial(a,6.2,3.54,s*.51),radial(a+s*.20,7.33,4.30),radial(a+s*.31,8.98,5.25)),
        t=>.013+.032*(1-t)**2,.55,1,.9)
    }
  }
  return {geometry:g.finish(),routes,stars,tracery,starsInGlass,asterisms}
}
