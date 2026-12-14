// The room's unit is a metre. Azimuth zero is the far arcade.
// Each stretch of metal and spun glass carries its distance along the score.
import * as T from '../../vendor/three.module.js';
export const tau=2*Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
export const radial=(a,r,h,s=0)=>V(r*Math.sin(a)+s*Math.cos(a),h,-r*Math.cos(a)+s*Math.sin(a));
export const mix=(x,y,t)=>x+(y-x)*t, clamp=x=>Math.min(1,Math.max(0,x));
export function rand(seed=5754){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const up=V(0,1,0);
export const lerp=(a,b,t)=>a.clone().lerp(b,t);
export const bez=(a,b,c,d)=>t=>{
  const s=1-t;
  return a.clone().multiplyScalar(s*s*s).addScaledVector(b,3*t*s*s).addScaledVector(c,3*t*t*s).addScaledVector(d,t*t*t);
};
export class Mason {
  // Write directly to the final vertex format. Growing regular arrays for
  // the whole building would otherwise briefly require several copies.
  constructor(capacity=65536,compact=false){
    this.compact=compact;
    this.p=new Float32Array(3*capacity);
    this.ornament=new Float32Array(4*capacity);
    this.ix=new Uint32Array(6*capacity);
    this.seams=[];this.vertices=0;this.elements=0;
  }
  reserve(needed){
    if(needed*3<=this.p.length)return;
    const n=Math.max(needed,Math.ceil(this.p.length*.48));
    for(const [name,size] of [['p',3],['ornament',4],['ix',6]]){
      const prev=this[name],next=new prev.constructor(n*size);
      next.set(prev);this[name]=next
    }
  }
  // First parameter moves along a carving, second around its section.
  grid(n,m,point,code,closed=false){
    const o=this.vertices;
    this.reserve(o+(n+1)*(m+1));
    const {p:xyz,ornament,ix}=this;
    if(closed)for(let i=0;i<=n;i++){
      const first=o+i*(m+1);
      this.seams.push(first,first+m)
    }
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const t=i/n,u=j/m,p=point(t,u);
      const index=this.vertices++,q=3*index,b=4*index;
      xyz[q]=p.x;xyz[q+1]=p.y;xyz[q+2]=p.z;
      const c=typeof code==='function'?code(t,u):code;
      ornament[b]=c[0];ornament[b+1]=c[1]??0;ornament[b+2]=c[2]??t;ornament[b+3]=c[3]??u;
      if(i&&j){
        const k=o+i*(m+1)+j;
        const f=this.elements;this.elements+=6;
        ix[f]=ix[f+3]=k-m-2;ix[f+1]=k-1;ix[f+2]=ix[f+4]=k;ix[f+5]=k-m-1;
      }
    }
  }
  tube(f,size,code,n=22,m=6){
    if(this.compact){n=Math.max(3,Math.round(n*.7));m=Math.max(4,m-2)}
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
    },code,true);
  }
  ring(r,y,w,code,arc=0,end=tau){this.tube(t=>radial(mix(arc,end,t),r,y),w,code,Math.max(12,Math.ceil(32*(end-arc))),7)}
  lathe(section,code,n=144,center=V(0,0,0),flute=0){
    if(this.compact)n=flute?36:Math.max(12,Math.round(n*.62));
    this.grid(section.length-1,n,(t,u)=>{
      let [r,y]=section[Math.round(t*(section.length-1))];
      return radial(u*tau,r+flute*Math.cos(12*u*tau),y).add(center)
    },code,true)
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
  // Sweep the same moulding through an ogee, a curved sill or an arch.
  profile(path,section,code,n=36){
    if(this.compact)n=Math.max(3,Math.round(n*.72));
    this.grid(n,section.length-1,(t,u)=>{
      const [x,y]=section[Math.round(u*(section.length-1))];
      return path(t,x,y)
    },code)
  }
  bead(p,x,y=x,z=x,code=[1],n=9,m=5){
    if(this.compact){n=6;m=4}
    this.grid(m,n,(t,u)=>{
      const a=t*tau/2;
      return V(Math.sin(a)*Math.cos(u*tau)*x,Math.cos(a)*y,Math.sin(a)*Math.sin(u*tau)*z).add(p)
    },code)
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(this.p.subarray(0,3*this.vertices),3));
    geo.setAttribute('carving',new T.BufferAttribute(this.ornament.subarray(0,4*this.vertices),4));
    geo.setIndex(new T.BufferAttribute(this.ix.subarray(0,this.elements),1));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const n=geo.attributes.normal,p=V(0,0,0),q=V(0,0,0);
    for(let i=0;i<this.seams.length;i+=2){
      const a=this.seams[i],b=this.seams[i+1];
      p.fromBufferAttribute(n,a).add(q.fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,p.x,p.y,p.z);n.setXYZ(b,p.x,p.y,p.z)
    }
    return geo;
  }
}
