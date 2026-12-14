// The room's unit is a metre. Azimuth zero is the far arcade.
// Each stretch of metal and spun glass carries its distance along the score.
import * as T from '../../vendor/three.module.js';
export const tau=2*Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
export const radial=(a,r,h,s=0)=>V(r*Math.sin(a)+s*Math.cos(a),h,-r*Math.cos(a)+s*Math.sin(a));
export const mix=(x,y,t)=>x+(y-x)*t, clamp=x=>Math.min(1,Math.max(0,x));
export function rand(seed=5754){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const up=V(0,1,0);
const lerp=(a,b,t)=>a.clone().lerp(b,t);
export const bez=(a,b,c,d)=>t=>{
  const s=1-t;
  return a.clone().multiplyScalar(s*s*s).addScaledVector(b,3*t*s*s).addScaledVector(c,3*t*t*s).addScaledVector(d,t*t*t);
};
export class Mason {
  constructor(){this.p=[];this.ornament=[];this.ix=[];}
  // First parameter moves along a carving, second around its section.
  grid(n,m,point,code){
    const o=this.p.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const t=i/n,u=j/m,p=point(t,u);
      this.p.push(p.x,p.y,p.z);
      const c=typeof code==='function'?code(t,u):code;
      this.ornament.push(c[0],c[1]??0,c[2]??t,c[3]??u);
      if(i&&j){
        const k=o+i*(m+1)+j;
        this.ix.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
      }
    }
  }
  tube(f,size,code,n=22,m=6){
    let side=null;const frames=[];
    for(let i=0;i<=n;i++){
      const t=i/n,p=f(t),tangent=f(clamp(t+.0002)).sub(f(clamp(t-.0002))).normalize();
      if(!side)side=Math.abs(tangent.y)>.95?V(1,0,0):up.clone();
      const b=tangent.clone().cross(side).normalize();
      side=b.clone().cross(tangent).normalize();
      const r=typeof size==='function'?size(t):size;
      frames.push([p,side.multiplyScalar(r),b.multiplyScalar(r)]);
    }
    this.grid(n,m,(t,u)=>{
      const [p,a,b]=frames[Math.round(t*n)];
      return p.clone().addScaledVector(a,Math.cos(tau*u)).addScaledVector(b,Math.sin(tau*u))
    },code);
  }
  ring(r,y,w,code,arc=0,end=tau){this.tube(t=>radial(mix(arc,end,t),r,y),w,code,Math.max(12,Math.ceil(32*(end-arc))),7)}
  lathe(section,code,n=144,center=V(0,0,0),flute=0){
    this.grid(section.length-1,n,(t,u)=>{
      let [r,y]=section[Math.round(t*(section.length-1))];
      return radial(u*tau,r+flute*Math.cos(12*u*tau),y).add(center)
    },code)
  }
  // A worn, individually bevelled voussoir or stair stone.
  block(r0,r1,y,h,a,b,code,bevel=.03){
    const q=Math.min(bevel,h*.38,(r1-r0)*.24);
    const rows=[[r0+.003,y-h,0],[r0,y-q,0],[r0+q*.33,y-q*.28,q*.36],[r0+q,y,q],
      [r1-q,y,q],[r1-q*.33,y-q*.28,q*.36],[r1,y-q,0],[r1,y-h,0]];
    const f=(i,u)=>{const [r,z,m]=rows[i];return radial(mix(a+m/r,b-m/r,u),r,z)};
    this.grid(7,Math.max(2,Math.ceil((b-a)*r1*2)),(t,u)=>f(Math.round(t*7),u),code);
    for(const u of [0,1])this.grid(3,1,(t,v)=>f(v?7-Math.round(3*t):Math.round(3*t),u),code)
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('carving',new T.Float32BufferAttribute(this.ornament,4));
    geo.setIndex(this.ix);geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
}
// Material identifiers: slate, brass, enamel, glass, luminous rails,
// spun quartz, canopy leaf, lantern, engraved rim, black stone.
export function cutCourt(pathsOnly=false){
  const skip=()=>{};
  const g=pathsOnly?{tube:skip,lathe:skip,block:skip,grid:skip,ring:skip,finish:skip}:new Mason();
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
    g.ring(8.84+row*.65,.11+row*.135,.021,brass)
  }
  g.lathe([[10.98,-.54],[11.02,.45],[15,.45],[15,-.7]],dark);
  for(let i=0;i<N;i++){
    const a=(i+.5)*da,C=radial(a,10.68,0);
    const post=(section,mat=slate,flute=0,n=36)=>g.lathe(section,mat,n,C,flute);
    post([[.56,.41],[.58,.58],[.54,.68],[.48,.73],[.44,.78],[.4,.91],[.32,1.94],[.34,2.07],[.4,2.15],[.48,2.24],[.53,2.3]],slate,.025,48);
    for(const [y,r] of [[.68,.54],[.84,.44],[1.96,.35],[2.10,.39],[2.24,.48]])post([[r,y-.04],[r+.037,y],[r,y+.039]],brass);
    for(let j=-2;j<=2;j++){
      g.tube(t=>radial(a+Math.PI+.44*j+.10*Math.sin(t*tau),.421-.082*t,.82+1.24*t).add(C),.013,[2],10,4)
    }
    // Pairs of pointed arches, spandrels, archivolts and keystones.
    const arch=(t,r=10.68,h=0)=>radial(a+da*t,r,2.21+2.06*Math.pow(Math.sin(Math.PI*t),.57)+h);
    g.grid(36,4,(t,u)=>lerp(arch(t,10.65),radial(a+da*t,10.92,5.02),u),[0,0,.4]);
    g.grid(36,2,(t,u)=>arch(t,10.66+u*.46),dark);
    for(const [r,h,w,c] of [[10.58,0,.19,slate],[10.41,.03,.026,brass],[10.5,.29,.093,slate],[10.42,.34,.015,brass],[11.10,0,.12,brass]])
      g.tube(t=>arch(t,r,h),w,c,36,7);
    for(const sign of [-1,1]){
      const v=bez(radial(a,10.33,2.13),radial(a,10.19,3.8),radial(a+sign*.083,10.18,4.73),radial(a,8.78,5.3));
      g.tube(v,t=>.028+.14*(1-t)**4,slate,18,7);
      g.tube(t=>v(t).add(radial(a,-.045,0,sign*.042)),.017,brass,18,5)
    }
    g.tube(t=>radial(a,10.63-4.31*t,4.81+.70*t+.15*Math.sin(Math.PI*t)),t=>.071+.20*(1-t)**7,brass);
    const mid=a+da*.5;
    g.tube(t=>radial(mid,10.33,4.44+.46*t),t=>.11*Math.sin(t*Math.PI)+.01,brass,12,7);
    // Oil lamps under opaque pierced cowls.
    g.lathe([[.38,1.89],[.5,2.22],[.64,2.28],[.68,2.39],[.51,2.7]],slate,18,radial(a,10.96,0));
    if(Math.cos(a)<-.94 || i%3===0)continue;
    const base=radial(a,8.97,0);
    g.lathe([[.24,.11],[.235,.2],[.15,.29],[.10,.57],[.21,.65],[.19,.70]],brass,18,base);
    g.lathe([[.09,.69],[.14,.79],[.085,1.03],[.012,1.19]],[7],12,base);
    for(let k=0;k<4;k++)g.tube(t=>radial(k*Math.PI*.5,.16-.13*t**2,.68+.51*t).add(base),.012,brass,6,4);
    stars.push(radial(a,8.96,.85));
  }
  // Gold walks have a spade-like terminal, two raised edging courses,
  // a central double curlicue and an inlaid eight-petal rosette.
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12,lane=Math.sin(a)<0?(Math.abs(Math.sin(a))>.65?0:1):(Math.abs(Math.sin(a))>.65?3:2);
    const width=t=>.56+.29*Math.exp(-(((t-.84)*10)**2))-.25*clamp((t-.92)*12);
    const way=(t,w=0,y=.17)=>radial(a,9.02-t*4.68,y,w*width(t));
    g.grid(50,6,(t,u)=>way(t,u*2-1,.157-.05*Math.abs(u*2-1)**4),[0,0,.58]);
    for(const s of [-1,1]){
      g.grid(46,1,(t,u)=>way(t,s,.12-.46*u),dark);
      for(let b=0;b<12;b++){
        const center=b/12+.041;
        const [p,q]=[b/12+.001,(b+1)/12-.001];
        g.grid(4,6,(t,u)=>{
          const r=mix(p,q,t),x=[-.035,-.02,.016,.225,.258,.26,.26][Math.round(6*u)];
          const y=[.086,.135,.15,.139,.114,.03,-.23][Math.round(6*u)]-.021*Math.abs(t*2-1)**8;
          return radial(a,9.02-r*4.68,y,s*(width(r)+x))
        },[0,0,rnd(),center]);
      }
      g.tube(t=>way(t,.92*s,.153),.018,t=>[4,lane,t,.6],56,5);
      g.tube(t=>way(t*.77,.29*s+(.29+.09*Math.cos(t*11.))*Math.sin(t*6*Math.PI)+s*.14*Math.cos(t*14*Math.PI),.162),.014,t=>[4,lane,t*.77,1],80,5);
    }
    g.grid(1,12,(t,u)=>way(1,(u*2-1)*1.21,.146-.47*t),slate);
    const tip=way(.856,0,.164);
    g.tube(t=>radial(a+t*tau,.38+.149*Math.sin(t*tau*8),.002).add(tip),.022,t=>[4,lane,.8+.19*t,1],108,5);
    g.tube(t=>radial(a+t*tau,.19,.001).add(tip),.017,[4,lane,.88,1],30,5);
    // Match the water alleys between neighbouring causeways.
    tracery.push({kind:3,lane,f:t=>radial(a-tau/24,8.86-5.65*t,.063)});
    routes.push({lane,kind:0,f:t=>t<.81?way(t,0,.20):way(t,0,.2).lerp(radial(a,3.12,.06),(t-.81)/.19)})
  }
  // The central lantern and a nested rim of pierced gold.
  for(const [r,y,w,c] of [[6.17,5.45,.07,brass],[6.36,5.43,.16,slate],[6.31,5.26,.039,brass],[6.64,5.39,.057,brass],[6.75,5.46,.033,brass],[7.72,5.46,.04,brass],[9.78,5.1,.067,brass]])g.ring(r,y,w,c);
  for(let i=0;i<168;i++){
    const a=tau*i/168;
    g.tube(t=>radial(a+t*.013,6.29+.36*t,5.25+.101*t),.019,i%7===0?[7]:brass,3,4);
  }
  const dome=(a,r,y=0)=>radial(a,r,5.49+1.16*(1-(r/6.24)**2)+y);
  const L=12,starsInGlass=[],asterisms=[];
  for(let i=0;i<L;i++){
    const a=i*tau/L,angle=t=>a+.092*Math.sin(Math.PI*t);
    const lane=Math.sin(a)<0?(Math.cos(a)<0?0:1):(Math.cos(a)<0?3:2);
    // Open spaces between the coloured leaves reveal stars overhead.
    const leaf=(t,w=0,lift=0)=>dome(angle(t)+w*(.024+.215*Math.sin(Math.PI*t)**.67+.047*t),.34+5.89*t,lift);
    g.grid(46,14,(t,u)=>leaf(t,u*2-1), (t,u)=>[3,lane,t,2*u-1]);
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
  for(let j=0;j<8;j++){
    const a=(j+.5)*tau/8,lane=Math.sin(a)<0?(Math.abs(Math.sin(a))>.65?0:1):(Math.abs(Math.sin(a))>.65?3:2);
    if(Math.cos(a)<-.9)continue; // open the player’s entrance
    const core=radial(a,5.77,2.83);

    const delta=.09*Math.sin(3*a);
    const line=(f,w,u0,u1,gain=1,n=25)=>{
      g.tube(f,w,t=>[5,lane,mix(u0,u1,t),gain],n,5);
      routes.push({f,lane,kind:1,u0,u1})
    }
    for(let k=-8;k<=8;k++){
      const s=k/8,x=s*1.34;
      const root=radial(a,3.77-.45*s*s+rnd()*.19,.006,x);
      line(bez(root,radial(a,4.25,.92,x*.55+delta),radial(a,5.04,2.45,x*.11+delta),core),
        t=>.006+.014*(1-t)**8+.024*t**5,0,.55,.73+.24*rnd(),21)
    }
    for(const s of [-1,0,1]){
      const end=radial(a+s*.237,6.35,5.33);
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
        const second=radial(a+s*.216,6.06,4.38);
        line(bez(second,radial(a+s*.285,6.2,4.91),radial(a+s*.31,6.26,5.12),radial(a+s*.448,6.37,5.32)),
          t=>.018+.023*Math.sin(Math.PI*t),.78,1,.69);
      }
      if(s)line(bez(core,radial(a,6.2,3.54,s*.51),radial(a+s*.20,7.33,4.30),radial(a+s*.31,8.98,5.17)),
        t=>.013+.032*(1-t)**2,.55,1,.9)
    }
  }
  return {geometry:g.finish(),routes,stars,tracery,starsInGlass,asterisms}
}
