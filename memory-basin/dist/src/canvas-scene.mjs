import {projectBasin} from './ritual/projection.mjs';
import {fountain,procession} from './ritual/procession.mjs';
import {rand} from './ritual/cut-stone.mjs';
import {rimLight} from './ritual/constellation.mjs';
import {Vessel,sinEye,cosEye} from './vessel.mjs';
import {School} from './school.mjs';
import {MeshBuffer} from './mesh-buffer.mjs';
import {MATERIALS, visitSparks} from './materials.mjs';
import {makeOptics} from './optics.mjs';

function fetchImage(src) {
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
}
export async function createCanvasScene(mount,field,voices,invalidate) {
  const maps=await Promise.all(MATERIALS.map(m=>fetchImage('./assets/'+m.map+'.webp')));
  const body=new Vessel(field,true),school=new School();
  const random=rand(121),drops=Array.from({length:410},()=>[random(),random(),random(),random()]);
  const mist=[.058,.71,1];
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const atlas=new Map();
  function sprite(tint,reflection){
    const rgb=tint.map(v=>Math.round(v*7)*36),id=rgb.join(',')+':'+reflection;
    if(atlas.has(id))return atlas.get(id);
    const c=document.createElement('canvas');c.width=c.height=48;
    const q=c.getContext('2d'),g=q.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,reflection?'rgb('+rgb+')':'#fff9de');
    g.addColorStop(.16,'rgba('+rgb+',.84)');g.addColorStop(.45,'rgba('+rgb+',.32)');g.addColorStop(1,'rgba('+rgb+',0)');
    q.fillStyle=g;q.fillRect(0,0,48,48);atlas.set(id,c);return c;
  }
  const buffer=document.createElement('canvas'),paint=buffer.getContext('2d');
  const size=mount.clientWidth>550?592:464;
  const optics=maps.map((im,i)=>makeOptics(im,{...MATERIALS[i],scallop:0},field,size));
  const q=[],site={},loc=new Float64Array(3),plate=document.querySelector('#architecture');
  let w=1,h=1,cx=0,cy=0,rx=1,current=0,version=-1,lastMemory=null,raster,frame;
  function resize(){
    const rect=mount.getBoundingClientRect();
    const dpr=Math.min(850/rect.width,Math.max(window.devicePixelRatio||1,1.17),1.8);
    const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    // Assigning canvas.width, even to itself, erases a resting exhibit after the first paint.
    if(raster&&canvas.width===width && canvas.height===height && w===rect.width && h===rect.height)return;
    w=rect.width;h=rect.height;canvas.width=width;canvas.height=height;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    cx=w*.5;cy=h*.5;rx=Math.min(w/2.26,h/1.5);
    buffer.width=width;buffer.height=height;
    frame=paint.createImageData(width,height);raster=new MeshBuffer(width,height);
    invalidate();
  }
  function setMaterial(i) {
    current=i;
    version=-1;
  }
  setMaterial(0);mount.append(canvas);
  // A first paint or resize can change the plate without changing the
  // canvas. Re-project the water even when the music is still paused.
  const observer=new ResizeObserver(()=>{resize();invalidate()});
  observer.observe(mount);if(plate)observer.observe(plate);resize();
  return {
    canvas,setMaterial,
    pick(x,y){
      const b=canvas.getBoundingClientRect();
      return body.pick((x-b.left-cx)/rx,(y-b.top-cy)/rx);
    },
    render({memory,reply,hover}) {
      ctx.clearRect(0,0,w,h);
      const tide=field.tide,blend=tide.bloom.fold;
      current=+(blend>.5);
      const tick=Math.floor((field.steps+field.ink.revision)/2);
      if(version!==tick||lastMemory!==memory){
        if(blend<1)optics[0].update(+memory);
        if(blend>0)optics[1].update(+memory);
        version=tick;lastMemory=memory;
      }
      body.update(+memory,hover);
      q.length=0;
      school.update(body,reply&&tide.power>0?(...args)=>q.push(args):null);
      const project=plate&&!document.body.classList.contains('focus-mode')?
        projectBasin(plate.getBoundingClientRect(),canvas.getBoundingClientRect(),rx):null;
      if(project){
        const p=body.pos;
        for(let i=0;i<p.length;i+=3)project(p[i],p[i+1],p[i+2],body.screen,i);
      }
      raster.draw(frame,body,school,optics,project);
      paint.putImageData(frame,0,0);
      ctx.save();if(project)ctx.globalAlpha=.46;ctx.translate(cx,cy+rx*.21);ctx.scale(rx*1.07,rx*.35);
      const shade=ctx.createRadialGradient(0,0,.27,0,0,1);
      shade.addColorStop(0,'rgba(0,3,8,.69)');shade.addColorStop(1,'rgba(0,3,6,0)');
      ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
      ctx.drawImage(buffer,0,0,w,h);
      if(reply&&tide.power>0){
        ctx.save();ctx.globalCompositeOperation='screen';
        const emit=(x,y,z,e,size,tint,layer=0)=>{
          if(e<.016)return;
          if(project)project(x,y,z,loc);
          const px=cx+rx*(project?loc[0]:x),py=cy+rx*(project?loc[1]:sinEye*z-cosEye*(y+.017));
          const p=(Math.round(py/h*buffer.height)*buffer.width+Math.round(px/w*buffer.width));
          if(raster.depth[p]>(project?loc[2]+.004:y*sinEye+z*cosEye+.021))return;
          const rad=Math.max(1,size*rx/585),reflection=layer===1;
          if(layer)tint=optics[current].tint(x,z,tint);
          const hh=rad*(reflection?.44:1);
          ctx.globalAlpha=Math.min(1,e*(layer?.52:.81));
          ctx.drawImage(sprite(tint,reflection),px-rad,py-hh,rad*2,hh*2);
        };
        for(const args of q)emit(...args);
        const response=procession(tide.resonance);
        fountain(response,drops,(x,y,z,g,k,s,i)=>{
          emit(x/2.48,(y-.982)/2.48,z/2.48,g*tide.power,9+15*k,mist);
          if(i%4===0)emit(x/2.48,(y-.982)/2.48,z/2.48,g*.13*tide.power,85,mist)
        });
        const surface=body.particles(emit);
        field.threads.visit(current,+memory,surface);
        rimLight(tide,surface);
        visitSparks(voices,current,(x,y,z,v,...rest)=>surface(x,y,z,v*tide.power,...rest));
        tide.landings((x,z,age,level)=>{
          const r=.025+age*.28;
          for(let i=0;i<44;i++){
            const a=i*Math.PI/22;
            surface(x+Math.cos(a)*r,.066,z+Math.sin(a)*r,.41*level,7,MATERIALS[current].accent);
          }
        });
        ctx.restore();
      }
      if(hover){
        body.sample(Math.hypot(hover.x,hover.z),Math.atan2(hover.z,hover.x),site);
        if(project)project(site.x,site.y,site.z,loc);
        ctx.beginPath();ctx.ellipse(cx+rx*(project?loc[0]:site.x),cy+rx*(project?loc[1]:sinEye*site.z-cosEye*(site.y+.017)),rx*.035,rx*(project?.011:.018),0,0,Math.PI*2);
        ctx.strokeStyle='#b2e8d999';ctx.lineWidth=1;ctx.stroke();
      }
    },
    dispose(){observer.disconnect();canvas.remove();}
  };
}
