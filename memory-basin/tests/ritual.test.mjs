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
test('one eye sees both the near instrument and the far stations',()=>{
  pose(0);
  const p=V(0,.051,0).applyMatrix4(rig.basin.matrixWorld).project(rig.camera);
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
