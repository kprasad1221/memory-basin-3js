// Compatibility path only. The wall and pool are five renders of the same
// Three.js geometry. Project the performance onto the matching camera, leaving
// the CPU vessel, pressure and suspended glass highlights live.
import * as T from '../../vendor/three.module.js';
import {cutCourt,radial,tau} from './cut-stone.mjs';
import {seat,positionCamera} from './chamber.mjs';
import {procession,wash,passing} from './procession.mjs';
import {plateAspect} from './projection.mjs';
import {currents,pendant as spiral} from './currents.mjs';
import {windows} from './window.mjs';
import {gaze} from './perform.mjs';

export function createStillCourt(image,canvas,tide){
  document.body.classList.add('still-court');
  const parent=image.parentElement,ctx=canvas.getContext('2d');
  const lens=new T.PerspectiveCamera(60,1.6,.045,98);
  const room=cutCourt(true),paths=room.routes.concat(room.tracery);
  const cameras=[],reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=-1,last=-100,dx=0,dy=0;
  const H=900,W=Math.round(plateAspect*H);
  canvas.width=W;canvas.height=H;
  const [sun,moon,pearl,iris,azure]=['255,162,57','69,232,255','221,249,255','132,64,255','29,149,255'].map(c=>{
    const im=document.createElement('canvas');im.width=im.height=96;
    const ct=im.getContext('2d'),g=ct.createRadialGradient(48,48,0,48,48,48);
    for(const [x,alpha] of [[0,1],[.12,.77],[.32,.49],[.67,.108],[1,0]])g.addColorStop(x,'rgba('+c+','+alpha+')');
    ct.fillStyle=g;ct.fillRect(0,0,96,96);return im;
  });
  function project(p){
    const v=p.clone().applyMatrix4(lens.matrixWorldInverse),r=H/-v.z;
    v.applyMatrix4(lens.projectionMatrix);
    if(v.z<0||v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return null;
    return [(v.x+1)*W/2,(1-v.y)*H/2,r]
  }
  // A projected reflection or distant spark must disappear behind the
  // bowl in the two touring views where the bowl is in the background.
  function occluded(p){
    if(current===3)return false;
    const a=lens.position;
    const x=p.x-a.x,z=p.z-a.z;
    const nearest=Math.min(1,Math.max(0,-(x*a.x+z*a.z)/(x*x+z*z+.0001)));
    const h=a.y+(p.y-a.y)*nearest;
    return h<1.12 && Math.hypot(a.x+x*nearest,a.z+z*nearest)<(h>.75?2.48:2.02);
  }
  function preset(i){
    positionCamera(lens,seat(i,plateAspect),plateAspect);
    const sampled=[];
    for(const [id,line] of paths.entries()){
      const {kind,lane,u0=0,u1=1}=line;
      if(kind===1 && id%5)continue;
      // At the apex 96 filigree paths converge. Their warm fine lines are
      // already in the WebP. Project only the central veins and their stars.
      if(kind===2 && (id>=room.routes.length||id%3!==1))continue;
      const n=kind===1?16:kind===2?17:kind===3?26:32;
      for(let j=0;j<=n;j++){
        const t=j/n,v=line.f(t),pt=occluded(v)?null:project(v);
        if(pt)sampled.push({p:pt,kind,lane,u:u0+(u1-u0)*t,seed:Math.sin(id*48+j*67)});
      }
    }
    const stars=[];
    for(const line of room.asterisms)for(const {p,u,sector,lane} of line){
      const pt=project(p);
      if(pt)stars.push({pt,u,lane,lag:.062*Math.sin(sector*1.61)});
    }
    const mask=new Image();
    mask.onload=()=>{last=-Infinity};
    mask.src='./assets/windows-'+i+'.png';
    return {sampled,stars,mask}
  }
  function pan(){
    parent.style.setProperty('--panX',dx+'px');parent.style.setProperty('--panY',dy+'px');
  }
  gaze(document.querySelector('.hall'),(x,y)=>{
    const xlim=Math.max(0,(parent.clientWidth*1.08-innerWidth)*.5);
    const ylim=.04*parent.clientHeight;
    dx=Math.max(-xlim,Math.min(xlim,dx+x*innerWidth));
    dy=Math.max(-ylim,Math.min(ylim,dy+y*innerHeight));pan()
  });
  function dot([x,y,s],sprite,diameter,power){
    if(power<=.008)return;
    ctx.globalAlpha=Math.min(1,power);
    const size=Math.max(1.8,Math.min(265,s*diameter));
    ctx.drawImage(sprite,x-size*.5,y-size*.5,size,size);
  }
  function view(i){
    if(current===i)return;
    dx=dy=0;pan();current=i;
    image.src='./assets/court-'+i+'.webp';
    cameras[i]??=preset(i);positionCamera(lens,seat(i,plateAspect),plateAspect);
    last=-100;canvas.dataset.mode='rendered';
  }
  const drawWindows=windows(ctx,lens,project,dot,{iris,pearl,sun,moon,azure});
  return {view,render(now,on,force){
    const quiet=!tide.running;
    if(!force&&now-last<(quiet?reduced.matches?Infinity:62:27))return;
    last=now;
    ctx.clearRect(0,0,W,H);
    const r=tide.resonance,b=tide.bloom,q=procession(r);
    const power=on?tide.power:0,t=reduced.matches?0:tide.time;
    ctx.globalCompositeOperation='screen';
    if(current!==3)drawWindows(tide,q,reduced.matches?0:now*.001,power,cameras[current].mask);
    if(quiet){ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';return}
    if(power&&q.gain){
      const p=new T.Vector3();
      const catchLight=(x,y,z,width,tint,strength,layer)=>{
        if(strength<.118)return;
        p.set(x,y,z);
        if(occluded(p))return;
        const pt=project(p);if(!pt)return;
        const sprite=tint[2]<.4?sun:tint[0]>.7?iris:tint[1]>.7?moon:azure;
        dot(pt,sprite,width*.78,strength*(layer===1?.51:.79));
        if(layer===3)dot(pt,pearl,width*.207,strength*.83);
      };
      if(current!==3)currents(q,power,catchLight);
      spiral(q,power,catchLight);
    }
    for(const {pt,u,lane,lag} of cameras[current].stars){
      const light=q.violet*passing((q.t-1.25)*.817-1+u-lag)+q.roof*passing(q.arrival[2]-u+lag);
      dot(pt,q.violet>q.dawn?iris:moon,.86,.24*light);
      dot(pt,pearl,.139,power*(.81*light+.43*r.value(lane,u,2)));
    }
    for(const {p,kind,lane,u,seed} of cameras[current].sampled){
      if(kind===3){
        const e=q.water*passing((q.t-.41)/.98-u);
        dot(p,azure,1.08,e*.36);dot(p,moon,.33,e*.33);continue;
      }
      const energy=r.value(lane,u,kind)+(kind===2?b.vault*.52:b.trace(kind,u))+wash(q,kind,u);
      if(kind===2){
        // Fade the halo where the angular spacing becomes sub-pixel.
        const density=1-u*.91;
        dot(p,iris,1.36,q.violet*.173*density);
        dot(p,moon,1.42,q.dawn*.162*density);
        dot(p,sun,.49,.114*energy*density);
        dot(p,pearl,.049,.47*power*energy*density);
        continue;
      }
      if(energy<.026)continue;
      const g=kind===0?sun:moon;
      dot(p,g,kind===1?.63:1.06,energy*(kind===1?.137:.178));
      if(power){
        dot(p,g,.124,energy*.47*power);
        if(seed>.18){
          const q=[p[0]+.058*p[2]*Math.cos(1.67*t+seed*32),p[1]-.113*p[2]*seed,p[2]];
          dot(q,pearl,.068,energy*power*(.38+.23*seed));
        }
      }
    }
    function ring(radius,amp){
      if(current===3||amp<.01||radius<2.16||radius>7.4)return;
      for(let k=0;k<153;k++){
        const a=tau*k/153;
        const v=radial(a,radius+.051*Math.sin(12*a+t),.079+.022*Math.cos(k*14));
        if(occluded(v))continue;
        const p=project(v);
        if(p){dot(p,azure,.66,.23*amp);dot(p,moon,.246,.67*amp);dot(p,pearl,.081,.73*amp)}
      }
    }
    ring(2.11+5.17*(q.t-.28),q.water);
    for(const e of r.events){
      const age=r.time-e.t;if(age<.1||age>1.25)continue;
      ring(1.84+age*3.04,.5*e.strength*Math.sin(age/1.25*Math.PI)*power);
    }
    const pendant=project(radial(0,0,6.02));
    if(pendant){
      dot(pendant,sun,3.58,.21*(r.pane.value+b.vault)+.105*q.dawn);
      dot(pendant,moon,2.01,.13*q.dawn);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }};
}
