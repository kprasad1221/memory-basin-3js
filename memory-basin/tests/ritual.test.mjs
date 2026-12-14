import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {chamber,seat} from '../dist/src/ritual/chamber.mjs';
import {rimLight} from '../dist/src/ritual/constellation.mjs';
import {cutCourt,V} from '../dist/src/ritual/cut-stone.mjs';
import {WaterField,BasinVoices,STEP} from '../dist/src/field.mjs';
import {Ink} from '../dist/src/ink.mjs';
import {Threads} from '../dist/src/threads.mjs';
import {Tide} from '../dist/src/tide.mjs';
import {QUIET} from '../dist/src/score.mjs';

const field=new WaterField(),voices=new BasinVoices(field);
field.ink=new Ink();field.threads=new Threads();const tide=field.tide=new Tide();
const rig=chamber(field,voices,[new T.Texture(),new T.Texture()]);
const pose=(index,w=1344,h=768)=>{
  rig.resize(w,h);rig.prepare(seat(index,w/h),0,{dirty:true,memory:true,reply:true,hover:null});
};
test('the bowl shares the lantern axis in the middle of the six harps',()=>{
  pose(0);
  const center=V(0,.051,0).applyMatrix4(rig.basin.matrixWorld);
  assert.ok(Math.hypot(center.x,center.z)<1e-6);
  assert.ok(rig.basin.scale.x>2.35);
  const p=center.project(rig.camera);
  assert.ok(p.y<-.15 && p.y>-.54);
  assert.ok(p.z>0 && p.z<1);
  const far=V(0,3,-10.67).project(rig.camera);
  assert.ok(far.z>p.z && far.y>p.y);
  assert.equal(rig.mirror.position.y,-rig.camera.position.y);
  const a=V(.2,0,1).project(rig.camera),b=V(.2,0,1).project(rig.mirror);
  assert.ok(Math.abs(a.y+b.y)<1e-5&&Math.abs(a.x-b.x)<1e-5);
});
test('a touch reads the deformed triangle at both scales and on portrait screens',()=>{
  for(const [w,h] of [[1280,720],[1024,768],[390,844],[344,882]])for(const mode of [0,4]){
    pose(mode,w,h);
    const p=V(.37,.051,-.08).applyMatrix4(rig.basin.matrixWorld).project(rig.camera);
    const hit=rig.pick(p.x,p.y);
    assert.ok(hit && Math.abs(hit.x-.37/.956)<.024 && Math.abs(hit.z+.08/.956)<.024);
    assert.equal(rig.pick(-.99,.99),null);
    const left=V(-1,.051,0).applyMatrix4(rig.basin.matrixWorld).project(rig.camera);
    assert.ok(left.x> -1 && left.x<-.20,'basin edge at '+w+' by '+h+': '+left.x);
  }
});
test('glass fans connect the pool to the cornice, and remain registered in compatibility views',()=>{
  const paths=cutCourt(true).routes;
  assert.equal(paths.length,rig.room.routes.length);
  assert.equal(paths.filter(e=>e.kind===0).length,12);
  const glass=paths.filter(e=>e.kind===1);
  assert.equal(glass.filter(e=>e.u0===0).length,6*17);
  for(let i=0;i<paths.length;i++)assert.ok(paths[i].f(.63).distanceTo(rig.room.routes[i].f(.63))<1e-8);
  for(const a of rig.room.geometry.attributes.position.array)assert.ok(Number.isFinite(a))
});
test('no trains in silence, a localized onset, a trailing arc after release, then a dark rim',()=>{
  const readings=()=>{let n=0;rimLight(tide,(x,y,z)=>{assert.ok(Math.hypot(x,z)>.71&&Math.hypot(x,z)<.96);n++});return n};
  const tick=(s=QUIET)=>{field.ink.advance(s,2.8);tide.advance(s,field.ink,field,field.threads)};
  tide.reset();assert.equal(readings(),0);
  tick({...QUIET,kick:.94});
  for(let i=0;i<34;i++)tick();
  assert.ok(readings()>20);
  tide.power=0;assert.equal(readings(),0);tide.power=1;
  for(let i=0;i<140;i++)tick();
  assert.equal(readings(),0)
});
test('the rim has two moving groups of light with dark intervals between them',()=>{
  // A single isolated event, divided into twelve sectors around the water.
  // At 0.3 s the groups are at opposite sides. Roughly a quarter turn
  // later, the same sides have gone dark and a reflected arc has moved on.
  function sectors(time){
    const readings=Array(12).fill(0);
    const source={resonance:{time,events:[{lane:0,t:0,strength:.87}]},power:1};
    rimLight(source,(x,y,z,v,size,color,kind)=>{
      if(kind===2)readings[(Math.round(Math.atan2(z,x)*6/Math.PI)+12)%12]+=v;
    });
    return readings;
  }
  const first=sectors(.3),later=sectors(1.1);
  for(const i of [1,7]){
    assert.ok(first[i]>1 && first[i+3]<first[i]*.05);
    assert.ok(later[i+3]>1 && later[i]<later[i+3]*.05);
  }
  const total=t=>sectors(t).reduce((a,b)=>a+b,0);
  assert.equal(total(.03),0);
  assert.ok(total(1.85)<total(1.1)*.4);
  assert.equal(total(2.02),0);
});

import {procession,fountain,crossing,wash} from '../dist/src/ritual/procession.mjs';
import {preparePath,follow} from '../dist/src/ritual/constellation.mjs';
import {Resonance} from '../dist/src/resonance.mjs';

test('a single real strike lights water, walks, forks and glass in order and returns to dark',()=>{
  const r=new Resonance(),ink=new Ink(32),zero={kick:0,key:0,hi:0,lead:0,bass:0,flux:0};
  const to=target=>{
    while(r.time+STEP*.5<target)r.tick({time:r.time+STEP,hand:0},ink,zero);
    return procession(r)
  };
  assert.equal(to(1).gain,0);
  r.enter(-.5,1,true);
  const wake=to(1.65);
  assert.ok(wake.water>.89&&wake.gold===0&&wake.glass===0);
  const notes=r.carrier;
  r.enter(.64,.79,true);
  const path=to(2.72);
  assert.equal(r.carrier,notes);
  assert.ok(path.gold>.91&&path.glass===0&&wash(path,0,.59)>wash(path,0,.94));
  const fork=to(3.97);
  assert.ok(fork.glass>.96&&fork.violet>.62&&fork.dawn===0);
  const crown=to(5.43);
  assert.ok(crown.dawn>.95&&crown.violet===0&&crown.gold===0);
  assert.equal(to(1+crossing+.15).gain,0);
  assert.equal(r.carrier,null);
  r.enter(0,.99);assert.ok(to(7.1).gain>.88);r.reset();assert.equal(procession(r).gain,0)
});
test('the star map contains twelve constellations and follows the real curved glass',()=>{
  assert.equal(rig.room.asterisms.length,12);
  assert.ok(rig.room.asterisms.every(g=>g.length===8));
  assert.equal(rig.room.starsInGlass.length,1416);
  const pt=V(0,0,0);
  for(const [i,line] of rig.room.routes.concat(rig.room.tracery).entries()){
    const path=preparePath(line,i);
    for(let k=0;k<=36;k++){
      const u=path.u0+(path.u1-path.u0)*k/36;
      follow(path,u,pt);
      assert.ok(pt.distanceTo(line.f(k/36))<.032,'missed path '+i+' at '+k);
    }
  }
});
test('droplets follow continuous arcs and land at the water plane',()=>{
  const seeds=[[.5,.62,.26,.8]];
  const point=t=>{
    let result=null;
    fountain(procession({time:t,carrier:{t:0,strength:1}}),seeds,(x,y,z,a)=>{assert.ok(y>=1.115&&a>=0);result=V(x,y,z)});
    return result
  };
  assert.equal(point(0),null);
  const a=point(.29),b=point(.30),c=point(.31);
  assert.ok(a&&b&&c&&a.y<b.y&&b.y<c.y);
  assert.ok(Math.abs((a.y+c.y-2*b.y)+9.81*.01*.01)<1e-7);
  assert.equal(point(1.56),null);
});
test('all tour poses clear the bowl and the central plinth',()=>{
  for(const aspect of [1.95,1.6,.46])for(let i=0;i<5;i++){
    const [x,y,z]=seat(i,aspect);
    assert.ok(Math.hypot(x,z)>2.6&&y>0)
  }
});

import {plateAspect,projectBasin} from '../dist/src/ritual/projection.mjs';
import {radial,tau} from '../dist/src/ritual/cut-stone.mjs';

test('the playing lens is nearly level, wide, and keeps the lantern and foot in frame',()=>{
  for(const w of [1024,1280,1480]){
    const h=720,cam=rig.camera;
    pose(0,w,h);
    assert.ok(Math.abs(cam.rotation.x)<.02 && cam.position.y<2.6);
    assert.ok(cam.fov>74 && cam.fov<80);
    const lantern=V(0,5.94,0).project(cam),foot=V(0,.09,1.93).project(cam);
    assert.ok(lantern.y<.93&&lantern.y>.48);
    assert.ok(foot.y>-.68&&foot.y<-.48)
  }
});

test('all six silk fans stay in their own channels clear of the gold flowers',()=>{
  const fans=rig.room.routes.filter(e=>e.kind===1&&e.u0===0);
  for(const p of fans){
    const v=p.f(0),a=Math.atan2(v.x,-v.z);
    assert.ok(Math.abs(Math.sin(6*a))<.41 && Math.abs(v.length()-5)<.09);
  }
  // Test the silhouettes in projection too. A physically separate string
  // could still cover the flower from the player’s eye.
  for(const shot of [0,1]){
    const cam=rig.camera;pose(shot,1280,720);
    const silk=fans.flatMap(p=>Array.from({length:25},(_,i)=>p.f(i/24).project(cam)));
    let gap=Infinity;
    for(let j=0;j<12;j++){
      const center=radial((j+.5)*tau/12,5.02,.165);
      for(let k=0;k<48;k++){
        const p=center.clone().add(radial(k*tau/48,.56,0)).project(cam);
        for(const q of silk)gap=Math.min(gap,Math.hypot((q.x-p.x)*640,(q.y-p.y)*360));
      }
    }
    assert.ok(gap>2.5,'projected gap '+gap)
  }
});

test('the software basin uses the same perspective as the architectural plates',()=>{
  const w=2160,h=w/plateAspect;
  pose(0,w,h);
  for(const rect of [{top:327,left:690,width:730,height:630},{top:112,left:241,width:890,height:660}]){
    const lens=projectBasin({top:0,left:0,width:w,height:h},rect,305);
    for(const site of [V(0,.051,0),V(-.83,.03,.43),V(.57,.061,-.79),V(0,.36,.46)]){
      const screen=[],p=site.clone().applyMatrix4(rig.basin.matrixWorld).project(rig.camera);
      lens(site.x,site.y,site.z,screen);
      assert.ok(Math.abs(screen[0]*305+rect.left+rect.width/2-(1+p.x)*w/2)<.01);
      assert.ok(Math.abs(screen[1]*305+rect.top+rect.height/2-(1-p.y)*h/2)<.01)
    }
  }
});

test('compact geometry keeps every musical route and trims tessellation',()=>{
  const full=rig.room,compact=cutCourt(false,true);
  assert.equal(compact.routes.length,full.routes.length);
  assert.ok(compact.geometry.index.count<.71*full.geometry.index.count);
  for(const [i,p] of compact.routes.entries())assert.ok(p.f(.44).distanceTo(full.routes[i].f(.44))<1e-7);
  for(const g of [full.geometry,compact.geometry,rig.pedestal.geometry]){
    const n=g.attributes.position.count;
    assert.ok(g.index.array.every(k=>k<n));
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
  }
  compact.geometry.dispose();
});

test('both particle layers blend into the remaining light in each colour channel',()=>{
  const lamps=rig.world.children.find(o=>o.isPoints);
  for(const layer of [lamps,rig.basin.children[3]]){
    assert.equal(layer.material.blending,T.CustomBlending);
    assert.equal(layer.material.blendSrc,T.OneMinusDstColorFactor);
    assert.equal(layer.material.blendDst,T.OneFactor);
    assert.ok(layer.material.fragmentShader.includes('1.-exp(-'))
  }
});
