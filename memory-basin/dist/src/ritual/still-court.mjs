// Compatibility path only. The wall and pool are four renders of the same
// Three.js geometry. Project the performance onto the matching camera, leaving
// the CPU vessel, pressure and suspended glass highlights live.
import * as T from '../../vendor/three.module.js';
import {cutCourt,radial,tau} from './cut-stone.mjs';
import {seat,positionCamera} from './chamber.mjs';
import {gaze} from './perform.mjs';

export function createStillCourt(image,canvas,tide){
  document.body.classList.add('still-court');
  const parent=image.parentElement,ctx=canvas.getContext('2d');
  const lens=new T.PerspectiveCamera(60,1.6,.045,98);
  const paths=cutCourt(true).routes;
  const cameras=[],reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let current=-1,last=-100,dx=0,dy=0;
  const H=900,W=1440;
  canvas.width=W;canvas.height=H;
  const [sun,moon,pearl]=['255,162,57','69,232,255','221,249,255'].map(c=>{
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
  function preset(i){
    positionCamera(lens,seat(i,1.6),1.6);
    const sampled=[];
    for(const [id,line] of paths.entries()){
      const {kind,lane,u0=0,u1=1}=line;
      if(kind===1 && id%3)continue;
      const n=kind===1?21:46;
      for(let j=0;j<=n;j++){
        const t=j/n,pt=project(line.f(t));
        if(pt)sampled.push({p:pt,kind,lane,u:u0+(u1-u0)*t,seed:Math.sin(id*48+j*67)});
      }
    }
    return sampled
  }
  function pan(){
    parent.style.setProperty('--panX',dx+'px');parent.style.setProperty('--panY',dy+'px');
  }
  gaze(document.querySelector('.hall'),(x,y)=>{
    const xlim=Math.max(0,(parent.clientWidth*1.16-innerWidth)*.5);
    const ylim=.08*parent.clientHeight;
    dx=Math.max(-xlim,Math.min(xlim,dx+x*innerWidth));
    dy=Math.max(-ylim,Math.min(ylim,dy+y*innerHeight));pan()
  });
  function dot([x,y,s],sprite,diameter,power){
    if(power<=.008)return;
    ctx.globalAlpha=Math.min(1,power);
    const size=Math.max(1.8,Math.min(375,s*diameter));
    ctx.drawImage(sprite,x-size*.5,y-size*.5,size,size);
  }
  function view(i){
    if(current===i)return;
    dx=dy=0;pan();current=i;
    image.src='./assets/court-'+i+'.webp';
    cameras[i]??=preset(i);positionCamera(lens,seat(i,1.6),1.6);
    last=-100;canvas.dataset.mode='rendered';
  }
  return {view,render(now,on,force){
    if(!force&&now-last<40)return;last=now;
    ctx.clearRect(0,0,W,H);
    const r=tide.resonance,b=tide.bloom;
    if(!r.running&&!b.active&&!tide.running)return;
    const power=on?tide.power:0,t=reduced.matches?0:tide.time;
    ctx.globalCompositeOperation='lighter';
    for(const {p,kind,lane,u,seed} of cameras[current]){
      const energy=r.value(lane,u,kind)+(kind===2?b.vault*.52:b.trace(kind,u));
      if(energy<.026)continue;
      const g=kind===0?sun:kind===1?moon:pearl;
      dot(p,g,kind===1?.49:1.01,energy*(kind===1?.09:.121));
      if(power){
        dot(p,g,.106,energy*.73*power);
        if(seed>.18){
          const q=[p[0]+.058*p[2]*Math.cos(4*t+seed*32),p[1]-.113*p[2]*seed,p[2]];
          dot(q,pearl,.068,energy*power*(.45+.33*seed));
        }
      }
    }
    for(const e of r.events){
      const age=r.time-e.t;if(age<.025||age>1.25)continue;
      const amp=.54*e.strength*Math.sin(age/1.25*Math.PI)*power;
      for(let k=0;k<160;k++){
        const a=tau*k/160;
        const q=project(radial(a,.095+age*3.72,.08+.03*Math.cos(k*14)));
        if(q){dot(q,moon,.33,.37*amp);dot(q,pearl,.081,amp)}
      }
    }
    const pendant=project(radial(0,0,6.02));
    if(pendant)dot(pendant,sun,5.73,.34*(r.pane.value+b.vault));
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }};
}
