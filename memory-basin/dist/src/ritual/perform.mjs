import * as T from '../../vendor/three.module.js';
import {chamber,seat} from './chamber.mjs';
import {clamp,mix} from './cut-stone.mjs';
import {MATERIALS} from '../materials.mjs';

export function gaze(hall,onMove){
  let drag=null;
  const down=e=>{
    if(!document.body.classList.contains('exploring')||e.target.closest('button,#views'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    hall.setPointerCapture(e.pointerId);
  };
  const move=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    onMove((e.clientX-drag.x)/hall.clientWidth,(e.clientY-drag.y)/hall.clientHeight);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  const up=()=>{drag=null};
  const list=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up]];
  for(const [type,f] of list)hall.addEventListener(type,f);
  return ()=>{for(const [type,f] of list)hall.removeEventListener(type,f)}
}
export async function openRitual(mount,field,voices,canvas,context,invalidate,onLoss){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x030b15,1);
  const loader=new T.TextureLoader();
  const maps=await Promise.all(MATERIALS.map(m=>loader.loadAsync('./assets/'+m.map+'.webp')));
  const hall=document.querySelector('.hall'),still=matchMedia('(prefers-reduced-motion: reduce)');
  const small=window.innerWidth<780;
  const env=chamber(field,voices,maps,small);
  let current=0,pose,start,at=0,until=0,aspect=1,pan=0,tilt=0,dx=0,dy=0,last=-200,disposed=false;
  const leave=gaze(hall,(x,y)=>{pan+=x*2.81;tilt=clamp((tilt+y*1.54+.54)/1.11)*1.11-.54;invalidate()});
  function resize(){
    const w=hall.clientWidth,h=hall.clientHeight;if(!w||!h)return;
    aspect=w/h;
    const dpr=Math.min(window.devicePixelRatio||1,Math.sqrt((small?1730000:3400000)/(w*h)),2);
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    env.resize(canvas.width,canvas.height);pose=seat(current,aspect);until=0;invalidate();
  }
  function view(n){
    if(n===current)return;
    current=n;start=pose.slice();at=performance.now();
    until=at+(still.matches?0:n===5||start[0]>5?1750:1120);
    dx=dy=pan=tilt=0;
    invalidate();
  }
  const observer=new ResizeObserver(resize);
  document.body.classList.add('in-room');
  mount.append(canvas);observer.observe(hall);resize();
  let compiling=false;
  renderer.debug.onShaderError=(gl,prog,vert,frag)=>{
    console.error('Court material compilation failed',gl.getProgramInfoLog(prog),gl.getShaderInfoLog(vert),gl.getShaderInfoLog(frag));
    if(!compiling){compiling=true;queueMicrotask(onLoss)}
  };
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!disposed)onLoss()},{once:true});
  return {canvas,view,unified:true,setMaterial:env.rig.setMaterial,
    pick(x,y){
      const r=canvas.getBoundingClientRect();
      return env.pick(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height)
    },
    render(state){
      if(disposed)return;
      const now=performance.now(),dt=Math.max(.001,(now-last)*.001);
      const aim=Math.abs(dx-pan)+Math.abs(dy-tilt);
      if(!state.dirty&&now>until+34&&aim<.0003&&(still.matches||dt<.064))return;
      const target=seat(current,aspect);
      if(now<until){
        const v=clamp((now-at)/(until-at)),f=v*v*(3-2*v);
        pose=target.map((p,i)=>mix(start[i],p,f));
        // Travel around the silks on the circular walk to the chambers.
        // A straight chord from the playing seat would cut through them.
        if(current===5||start[0]>5){
          const a=Math.atan2(start[0],start[2]),b=Math.atan2(target[0],target[2]);
          const d=mix(Math.hypot(start[0],start[2]),Math.hypot(target[0],target[2]),f);
          pose[0]=d*Math.sin(mix(a,b,f));pose[2]=d*Math.cos(mix(a,b,f));
        }
        // Clear the bowl and its inhabitants on the way to the inner steps.
        pose[1]+=(current===5||start[0]>5?.18:current===0||start[2]>6.7?1.11:.23)*Math.sin(v*Math.PI)
      }else{
        pose=target;
        const k=still.matches?1:1-Math.exp(-dt*12);
        dx+=k*(pan-dx);dy+=k*(tilt-dy);
        pose[3]+=dx;pose[4]=Math.max(-1.31,Math.min(1.54,pose[4]+dy));
      }
      last=now;
      env.prepare(pose,still.matches?0:now*.001,state);
      env.render(renderer)
    },
    dispose(){disposed=true;observer.disconnect();leave();env.dispose();renderer.dispose();canvas.remove();document.body.classList.remove('in-room')}
  };
}
