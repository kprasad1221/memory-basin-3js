import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Bloom} from '../dist/src/bloom.mjs';
import {Tide} from '../dist/src/tide.mjs';
import {Vessel} from '../dist/src/vessel.mjs';
import {School} from '../dist/src/school.mjs';
import {MeshBuffer} from '../dist/src/mesh-buffer.mjs';
import {WaterField,BasinVoices} from '../dist/src/field.mjs';
import {Ink} from '../dist/src/ink.mjs';
import {Threads} from '../dist/src/threads.mjs';
import {buildVessel} from '../dist/src/scene.mjs';
import {constellation} from '../dist/src/ritual/constellation.mjs';
import {cutCourt} from '../dist/src/ritual/cut-stone.mjs';
const p={x:0,z:0};
function setup(){
  const field=new WaterField();
  field.tide=new Tide();field.ink=new Ink(48);field.threads=new Threads();
  return field;
}
test('one tap stays small, a still hand crosses all five stages in real time',()=>{
  const b=new Bloom();
  b.press(p,false);b.step(3);
  assert.equal(b.level,1);assert.equal(b.fold+b.threads+b.choir,0);
  b.step(9);assert.equal(b.level,0);
  for(const interval of [1/120,.1,.75,1]){
    b.select(0);b.press(p);
    let elapsed=0;
    for(const [at,level] of [[.3,1],[1.5,2],[3.5,3],[5.6,4],[7.8,5]]){
      while(elapsed<at){
        const tick=Math.min(interval,at-elapsed);b.step(tick);elapsed+=tick;
      }
      assert.equal(b.level,level);
    }
    assert.equal(b.fold,1);
    b.lift();const before=b.charge;
    b.step(5);b.step(80,true);assert.equal(b.charge,before);
    b.step(16);assert.equal(b.level,0);
  }
});
test('taps accumulate while hands off the glass, replay and the score cannot earn time',()=>{
  const tide=new Tide(),b=tide.bloom;
  tide.call(.33,-.08,1,.42);b.step(9);tide.release();b.step(9);
  assert.equal(b.charge,0);
  for(let i=0;i<15;i++){b.press(p,false);b.step(.27);}
  assert.equal(b.level,5);
  tide.reset();assert.equal(b.level,0);
  b.press(p);b.move(null);b.step(4);assert.equal(b.level,1);
  b.move(p);b.step(4);assert.equal(b.level,3);
  b.select(1);assert.equal(b.fold,1);assert.equal(b.level,0);
  b.press(p);b.step(8.6);assert.equal(b.level,5);
  b.select(0);assert.equal(b.fold,0);assert.equal(b.active,false);
});
test('the wave passes over water, paving, fork and canopy in order and respects the particle switch',()=>{
  const tide=new Tide(),b=tide.bloom,{sky,paint:update}=constellation(cutCourt(true),{},tide);
  const lights=sky.geometry.drawRange;
  update(0,true);const idle=lights.count;
  b.press(p);b.step(5.12+.97+.62);assert.ok(b.water>.97);
  b.step(1.02);assert.ok(b.gold>.97);
  b.step(1.49);assert.ok(b.fork>.97);assert.ok(b.trace(1,.64)>b.trace(1,.04));
  update(8,true);assert.ok(lights.count>idle+180&&lights.count<sky.geometry.attributes.position.count);
  assert.ok(sky.geometry.attributes.position.array.every(Number.isFinite)&&sky.geometry.attributes.tint.array.every(Number.isFinite));
  const lit=lights.count;update(8,false);assert.ok(lights.count<lit);
  b.step(1.19);assert.ok(b.vault>.97);
});
test('the continuous water and metal mesh has a deep well, a rolled foot and a pickable moving front',()=>{
  for(const compact of [false,true]){
    const field=setup(),body=new Vessel(field,compact),b=field.tide.bloom;
    b.press(p);body.update(1,null);
    const center=body.pos[1],lip=body.sites[8].y;
    const foot=body.pos[((body.rings+2)*body.sides)*3+1];
    assert.ok(lip-foot>.18);
    b.step(3.75);body.update(1,p);
    const changes=body.coat.filter((v,i)=>i%4===3&&v>0&&v<1);
    assert.ok(changes.length>250);
    b.step(5.25);body.update(1,{x:.6,z:-.3});
    assert.ok(body.pos[1]<center-.06);
    // The changing tilt moves opposite points of the rim in opposite
    // directions. Measure the well relative to their shared midpoint.
    const rim=(body.sites[8].y+body.sites[24].y)*.5;
    assert.ok(rim-body.pos[1]>.13&&rim-body.pos[1]<.19);
    assert.ok(body.pos.every(Number.isFinite)&&body.coat.every(Number.isFinite));
    assert.ok(body.index.every(i=>i<body.count));
    const i=3*(Math.round(body.rings*.73)*body.sides+body.sides/4);
    const hit=body.pick(body.screen[i],body.screen[i+1]);
    assert.ok(hit&&Math.abs(hit.x)<.012&&Math.abs(hit.z-.73)<.018);
    assert.equal(body.pick(1.07,0),null);
  }
});
test('the school increases with contact and stays within its mesh allocation',()=>{
  const field=setup(),b=field.tide.bloom,body=new Vessel(field),school=new School();
  b.press(p);
  let prev=0;
  for(const dt of [.4,4.97,1.05,.85,1.49]){
    b.step(dt);body.update(1,null);
    school.update(body,null);
    if(b.level===1)assert.equal(school.count,0);
    else assert.ok(school.animals>prev);
    prev=school.animals;
    assert.ok(school.vertices*3<school.positions.length&&school.count<school.faces.length);
    assert.ok(school.positions.every(Number.isFinite)&&school.rgba.every(Number.isFinite));
    assert.ok(school.faces.subarray(0,school.count).every(i=>i<school.vertices));
  }
  assert.equal(prev,15);
  b.lift();b.step(23);school.update(body,null);assert.equal(school.count,0);
});
test('the fallback projects a depth-tested mesh and neither renderer paints a front image',()=>{
  const field=setup(),body=new Vessel(field,true),school=new School(),b=field.tide.bloom;
  const buffer=new MeshBuffer(356,328),out={data:new Uint8ClampedArray(356*328*4)};
  const maps=[12,84].map(v=>({pixels:new Uint8ClampedArray(128*128*4).fill(v),size:128,padding:1.055}));
  body.update(1,p);school.update(body,null);buffer.draw(out,body,school,maps);
  const resting=out.data.slice();
  b.press(p);b.step(8.5);
  body.update(1,p);school.update(body,null);buffer.draw(out,body,school,maps);
  assert.ok(buffer.depth.some(v=>v>0)&&buffer.depth.some(v=>v<0&&v>-10));
  assert.ok(out.data.filter((v,i)=>Math.abs(v-resting[i])>32).length>30000);
  for(const file of ['scene.mjs','canvas-scene.mjs','shaders.mjs']){
    assert.doesNotMatch(readFileSync(new URL('../dist/src/'+file,import.meta.url),'utf8'),/uShell|-shell\.webp|drawImage\(shells/);
  }
});
test('the WebGL mesh grows and clears without leaving geometry behind',()=>{
  const field=setup(),b=field.tide.bloom;
  const rig=buildVessel(field,new BasinVoices(field),[{},{}],{});
  const state={memory:true,reply:true,dirty:true,hover:null};
  rig.resize(620,576,1);
  rig.update(state);const [skin,veil,,lights]=rig.world.children;
  assert.equal(veil.visible,false);
  b.press(p);b.step(8.8);rig.update(state);
  assert.ok(veil.visible&&veil.geometry.drawRange.count>40000);
  assert.ok(lights.geometry.drawRange.count>100);
  assert.equal(skin.geometry.attributes.position.array,rig.body.pos);
  rig.update({...state,reply:false});assert.equal(lights.geometry.drawRange.count,0);
  assert.equal(veil.visible,true);
  b.select(0);rig.update(state);assert.equal(veil.visible,false);
});
