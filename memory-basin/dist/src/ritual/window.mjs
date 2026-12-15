// On a display without WebGL2, use the same moving centres, body
// orientations and sound envelopes. An opaque-geometry stencil from
// the matching seat keeps the distant swimmers behind the carved stone.
import {choirPose,stream} from './choir.mjs';
import {V,tau,radial} from './masonry.mjs';
const {sin,cos,abs,max,min}=Math;

function animal(ctx,a,project,lens){
  if(a.level<.018)return;
  const {base,squeeze,roll,pitch,az,phase,blue,warm,level}=a;
  const center=project(base);if(!center)return;
  const radius=.5*a.width*center[2]/Math.tan(lens.fov*Math.PI/360);
  if(radius<1)return;
  const axis=V(-sin(roll)*cos(pitch),cos(roll)*cos(pitch),sin(pitch));
  axis.applyAxisAngle(V(0,1,0),-az);
  const top=project(axis.clone().multiplyScalar(a.width*.71).add(base));
  if(!top)return;
  const tilt=axis.dot(lens.position.clone().sub(base).normalize());
  const angle=Math.atan2(top[0]-center[0],center[1]-top[1]);
  const channel=(cold,ice,hot)=>Math.round((cold*(1-blue)+ice*blue)*(1-warm)+hot*warm);
  const tint=[channel(183,73,255),channel(109,174,128),channel(255,255,65)].join(',');
  const wash=(c,alpha)=>'rgba('+c+','+min(.99,alpha*level)+')';
  const alabaster='254,222,232',amber='255,172,83';
  const w=1-squeeze,eye=Math.max(.085,Math.abs(tilt));
  const h=.75*(1+squeeze)*Math.sqrt(Math.max(0,1-tilt*tilt));
  const lw=max(.008,1/radius);
  ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(angle);ctx.scale(radius,radius);
  const g=ctx.createRadialGradient(0,-.25,.12,0,-.25,1.89);
  g.addColorStop(0,wash(tint,.24));g.addColorStop(.45,wash(tint,.12));g.addColorStop(1,wash(tint,0));
  ctx.fillStyle=g;ctx.fillRect(-2,-2.16,4,4.32);
  const n=radius>15?14:8,steps=radius>25?43:22;
  for(let strand=0;strand<n;strand++){
    const arm=strand<3,theta=tau*(arm?strand/3:(strand-3)/(n-3));
    const len=arm?2.49-.37*strand:1.82+.67*cos(strand*4.46);
    const ribbon=arm?[]:null;
    ctx.beginPath();
    for(let j=0;j<=steps;j++){
      const f=j/steps,lag=phase-f*3.6,curl=lag*.84+theta-3.1*f;
      const root=(arm?.154:.809)*w*(1-(arm?-.47:.46)*f);
      const t=theta+(arm?1.52:.37)*f+.25*sin(curl)*f;
      const fold=33*f-1.44*phase+2*theta;
      const x=root*cos(t)+f*(.23*sin(curl)+.071*sin(curl*2.08))+.48*f*f*cos(.52*phase-2.6*f)+angle*len*f*f*.4;
      const y=root*sin(t)*tilt-(arm?.195:.01)+f*len*(1-.078*sin(lag))*(.99-.22*abs(tilt));
      if(arm){
        const size=(.086+.171*sin(f*Math.PI))*(1-.66*f*f)*(.63+.21*cos(fold)+.12*sin(2.4*fold));
        ctx.lineTo(x-size+.026*sin(fold),y-.031*sin(fold));
        ribbon.push([x+size+.019*sin(fold),y+.026*sin(fold)]);
      }else ctx.lineTo(x,y);
    }
    if(arm){
      for(let i=steps;i>=0;i--)ctx.lineTo(...ribbon[i]);
      ctx.closePath();ctx.fillStyle=wash(tint,.202);ctx.fill();
    }
    ctx.lineWidth=arm?lw:lw*.65;
    ctx.strokeStyle=wash(alabaster,arm?.31:.22);ctx.stroke();
  }
  // Ring of the velum and the radial canals across the curved upper bell.
  ctx.beginPath();ctx.ellipse(0,0,w,h,0,Math.PI,tau);
  ctx.ellipse(0,0,w,w*eye,0,0,Math.PI);ctx.closePath();
  const mantle=ctx.createRadialGradient(0,-.42,.01,0,-.29,1.05);
  mantle.addColorStop(0,wash(alabaster,.31));mantle.addColorStop(.56,wash(tint,.24));
  mantle.addColorStop(.91,wash(tint,.45));mantle.addColorStop(1,wash(alabaster,.58));
  ctx.fillStyle=mantle;ctx.fill();ctx.lineWidth=lw*1.2;ctx.strokeStyle=wash(alabaster,.57);ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,0,w,w*eye,0,0,tau);
  ctx.lineWidth=lw*1.02;ctx.strokeStyle=wash(alabaster,.47);ctx.stroke();
  ctx.beginPath();
  for(let j=0;j<24;j++){
    const theta=tau*j/24;
    ctx.moveTo(0,-h);
    for(let k=1;k<=12;k++){
      const b=k*Math.PI/24;
      ctx.lineTo(w*sin(b)*cos(theta),w*tilt*sin(b)*sin(theta)-h*cos(b));
    }
  }
  ctx.lineWidth=.69*lw;ctx.strokeStyle=wash(alabaster,.18);ctx.stroke();
  for(let j=0;j<4;j++){
    const theta=tau*j/4+.064*phase;
    ctx.beginPath();ctx.ellipse(.345*w*cos(theta),-.825*h+.311*tilt*sin(theta),.14*w,.043+.072*eye,0,0,tau);
    ctx.lineWidth=1.14*lw;ctx.strokeStyle=wash(amber,.75);ctx.stroke();
  }
  ctx.restore();
}

export function windows(ctx,lens,project,dot,light){
  const {iris,pearl,sun,moon,azure}=light;
  const v=V(0,0,0);
  return function draw(tide,q,clock,power,mask){
    const choir=choirPose(tide,clock,q);
    const leader=choir.swim.at(-1);
    const ready=mask.complete&&mask.naturalWidth;
    if(ready){
      for(const a of choir.swim)if(a.bay>=0)animal(ctx,a,project,lens);
      stream(choir,q,clock,power,(x,y,z,w,c,intensity,halo)=>{
        if(intensity<.046||x*x+z*z<111)return;
        const p=project(v.set(x,y,z));
        if(!p)return;
        const sprite=c[2]<.4?sun:c[1]>.85?moon:c[1]>.46?pearl:iris;
        if(halo===4){
          ctx.globalAlpha=Math.min(1,intensity*.92);
          const h=Math.max(3,w*p[2]);
          ctx.drawImage(pearl,p[0]-.074*h,p[1]-.51*h,h*.148,h);
        }else dot(p,sprite,w*(halo?.98:.79),intensity*(halo?.82:.87));
      });
      ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';
      ctx.drawImage(mask,0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.globalCompositeOperation='screen';
    }
    if(q.gain>.001)for(const {az} of choir.windows){
      const a=az+tau/36;
      const heel=project(radial(a,10.17,.645));
      if(!heel)continue;
      const foot=q.gain*Math.exp(-(((q.t-1.96)*1.88)**2));
      dot(heel,azure,2.5,.27*foot);dot(heel,moon,1.26,.44*foot);
      for(let j=0;j<13;j++){
        const f=j/12;
        const p=project(radial(a,10.3,.71+1.83*f));
        if(!p)continue;
        const down=Math.exp(-(((q.t-.59-.841*(1-f))*4.7)**2));
        const up=Math.exp(-(((q.t-1.42-.77*f)*4.17)**2));
        dot(p,sun,.94,down*q.gain*.26);dot(p,moon,.87,up*q.gain*.24);
        dot(p,pearl,.148,power*q.gain*.55*(up+down));
      }
    }
    ctx.globalAlpha=1;
    // Clip to the projected lip when looking up from the water. The
    // upper portion is free to travel on either side of the central axis.
    ctx.save();
    if(lens.position.y<1){
      const rim=project(V(0,1.15,2.37));
      if(rim){ctx.beginPath();ctx.rect(0,0,ctx.canvas.width,rim[1]);ctx.clip()}
    }
    animal(ctx,leader,project,lens);
    ctx.restore();
  };
}
