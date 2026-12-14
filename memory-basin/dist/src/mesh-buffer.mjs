import {sinEye,cosEye} from './vessel.mjs';
// Software projection of the same indexed faces as in the hardware path.
// The main view shares the court lens. Focus keeps its orthographic macro view.
export class MeshBuffer {
  constructor(w,h){
    this.w=w;this.h=h;
    this.depth=new Float32Array(w*h);
    this.eye=new Float32Array(3*44500);
  }
  draw(target,body,school,optics,project=null){
    const w=this.w,h=this.h,cx=w*.5,cy=h*.5,scale=Math.min(w/2.26,h/1.5);
    const depth=this.depth,out=target.data,eye=this.eye;
    depth.fill(-100);out.fill(0);
    const uv=body.uv,gain=body.gain,m=optics[0].size,dim=m*.5/optics[0].padding;
    const glass=optics[0].pixels,bell=optics[1].pixels;
    for(let k=0;k<3*school.vertices;k+=3){
      const p=school.positions;
      if(project){project(p[k],p[k+1],p[k+2],eye,k);continue}
      eye[k]=p[k];eye[k+1]=sinEye*p[k+2]-cosEye*(p[k+1]+.017);
      eye[k+2]=sinEye*p[k+1]+cosEye*p[k+2];
    }
    for(let layer=0;layer<2;layer++){
      const s=layer?eye:body.screen,f=layer?school.faces:body.index,c=layer?school.rgba:body.coat;
      const total=layer?school.count:f.length;
      for(let j=0;j<total;j+=3){
        const i=f[j],l=f[j+1],n=f[j+2],a=i*3,b=l*3,d=n*3;
        const ax=cx+scale*s[a],ay=cy+scale*s[a+1];
        const bx=cx+scale*s[b],by=cy+scale*s[b+1];
        const dx=cx+scale*s[d],dy=cy+scale*s[d+1];
        const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)));
        const y0=Math.max(0,Math.ceil(Math.min(ay,by,dy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,dy)));
        if(x0>x1||y0>y1)continue;
        const det=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
        if(Math.abs(det)<1e-7)continue;
        const du=(dy-ay)/det,dv=(ay-by)/det,vu=(ax-dx)/det,vv=(bx-ax)/det;
        const A=4*i,B=4*l,D=4*n,water=layer===0&&j<body.waterCount;
        for(let y=y0;y<=y1;y++){
          let u=(x0-ax)*du+(y-ay)*vu,v=(x0-ax)*dv+(y-ay)*vv;
          for(let x=x0;x<=x1;x++,u+=du,v+=dv){
            const t=1-u-v;
            if(t<-.00001||v<-.00001||u<-.00001)continue;
            const k=y*w+x,z=t*s[a+2]+u*s[b+2]+v*s[d+2];
            if(depth[k]>z)continue;
            const p=k*4,blend=t*c[A+3]+u*c[B+3]+v*c[D+3];
            const red=t*c[A]+u*c[B]+v*c[D];
            const green=t*c[A+1]+u*c[B+1]+v*c[D+1];
            const blue=t*c[A+2]+u*c[B+2]+v*c[D+2];
            if(layer){
              const prev=out[p+3]*(1-blend),alpha=255*blend+prev,part=255*blend/Math.max(alpha,.0001);
              out[p]+=(red*255-out[p])*part;out[p+1]+=(green*255-out[p+1])*part;
              out[p+2]+=(blue*255-out[p+2])*part;out[p+3]=alpha;
              continue;
            }
            depth[k]=z;out[p+3]=255;
            if(!water){
              out[p]=red*255+5;out[p+1]=green*255+9;out[p+2]=blue*255+13;
              continue;
            }
            const w0=project?t*s[a+2]/z:t,w1=project?u*s[b+2]/z:u,w2=1-w0-w1;
            const px=m*.5+dim*(w0*uv[2*i]+w1*uv[2*l]+w2*uv[2*n]);
            const py=m*.5+dim*(w0*uv[2*i+1]+w1*uv[2*l+1]+w2*uv[2*n+1]);
            const q=4*((py|0)*m+(px|0)),lm=t*gain[i]+u*gain[l]+v*gain[n];
            const a0=(1-blend)*lm,a1=blend*lm;
            out[p]=glass[q]*a0+bell[q]*a1+255*red;
            out[p+1]=glass[q+1]*a0+bell[q+1]*a1+255*green;
            out[p+2]=glass[q+2]*a0+bell[q+2]*a1+255*blue;
          }
        }
      }
    }
  }
}
