import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {Tide} from '../dist/src/tide.mjs';
import {FixedClock,STEP} from '../dist/src/field.mjs';
import {answers,choirPose,soffit,stream,bays,count} from '../dist/src/ritual/choir.mjs';
import {procession,crossing} from '../dist/src/ritual/procession.mjs';
import {medusae} from '../dist/src/ritual/medusae.mjs';
import {seat,positionCamera} from '../dist/src/ritual/chamber.mjs';

test('three swimmers behind every arch and no automatic solo or reply',()=>{
  const tide=new Tide(),r=tide.resonance;
  assert.equal(bays,18);
  const a=choirPose(tide,0),b=choirPose(tide,.5);
  assert.equal(count,55);
  for(let k=0;k<bays;k++){
    assert.equal(a.swim.filter(x=>x.bay===k).length,3);
    const edge=soffit(k,.2),crown=soffit(k,.5);
    assert.ok(crown.y>edge.y&&Math.hypot(edge.x,edge.z)>10.6);
    assert.ok(!a.windows[k].glow&&!a.windows[k].reply&&!a.windows[k].flicker);
  }
  assert.ok(b.swim[2].base.distanceTo(a.swim[2].base)>.01);
  assert.equal(b.swim.at(-1).level,0);
  assert.equal(r.carrier,null);
  for(const x of a.swim.slice(0,-1))assert.ok(Math.hypot(x.base.x,x.base.z)>11.20);
});

test('a strike to the left awakens the matching window then the answering side',()=>{
  const tide=new Tide(),r=tide.resonance;
  r.enter(-.66,.76,true,.44);
  const left=14,right=4;
  const at=t=>{r.time=t;return answers(r)};
  let a=at(.44*1.25+.31);
  assert.ok(a[left].flicker>.85&&a[right].flicker<1e-9);
  a=at(.44*1.25+.96);
  assert.ok(a[right].flicker>.58&&a[left].flicker<1e-9);
  const visitor=choirPose(tide,1).swim.at(-1);
  assert.ok(visitor.level>.9&&visitor.base.y>1.75);
  const carrier=r.carrier;
  r.enter(.68,.9,true,.33);
  assert.equal(r.carrier,carrier);
  a=at(3.05);
  assert.ok(a[left].reply>.9&&a[right].reply===0);
  assert.ok(at(4.24)[right].reply>.91);
  assert.ok(at(crossing).every(q=>!q.reply&&!q.glow&&!q.flicker&&!q.lift));
  assert.equal(choirPose(tide,7).swim.at(-1).level,0);
  r.reset();
  assert.equal(choirPose(tide,11).swim.at(-1).level,0);
});

test('the chamber answer follows the lane and tempo of its own parent',()=>{
  const peak=(side,beat)=>{
    const tide=new Tide(),r=tide.resonance;
    r.enter(side,1,true,beat);
    r.time=3.90;
    return answers(r);
  };
  assert.ok(peak(.57,.35)[14].reply>peak(.57,.6)[14].reply+.39);
  assert.equal(peak(-.56,.5)[14].reply,peak(.57,.5)[4].reply);
  assert.equal(peak(-.14,.5)[4].reply,peak(.14,.5)[14].reply);
});

test('a held school keeps the large bell continuous across a new call',()=>{
  const tide=new Tide(),r=tide.resonance;
  tide.bloom.press({x:0,z:0});tide.bloom.step(8);
  const a=choirPose(tide,8).swim.at(-1);
  r.enter(0,.99,true);
  const b=choirPose(tide,8).swim.at(-1);
  assert.ok(a.level>1&&b.level>1);
  assert.equal(a.width,b.width);assert.equal(a.base.distanceTo(b.base),0);
  tide.reset();
  assert.equal(choirPose(tide,8).swim.at(-1).level,0);
});

test('pool reflections and direct views share the pose and keep finite buffers',()=>{
  const tide=new Tide(),r=tide.resonance;
  r.enter(-.7,1,true,.5);r.time=2.97;
  const choir=choirPose(tide,4);
  for(const compact of [false,true]){
    const group=medusae(compact);
    group.update(choir);
    assert.equal(group.mesh.material.uniforms,group.veil.material.uniforms);
    for(const o of [group.mesh,group.veil]){
      assert.ok(!o.material.depthWrite);
      const {index,attributes}=o.geometry;
      assert.ok(index.array.every(i=>i<attributes.position.count));
      for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite));
      assert.equal(o.material.uniforms.uPose.value.length,count);
      for(const u of Object.values(o.material.uniforms))assert.ok(u.value.every(e=>e.toArray().every(Number.isFinite)));
    }
  }
  function flecks(power){
    let n=0;
    stream(choir,procession(r),4,power,(x,y,z,w,c,energy,halo)=>{
      assert.ok([x,y,z,w,...c,energy].every(Number.isFinite));
      if(!halo&&energy>.002)n++;
    });
    return n;
  }
  assert.ok(flecks(1)>1200);
  assert.equal(flecks(0),0);
});

test('window and lead swimmers stay in frame from the two listening seats',()=>{
  const tide=new Tide();
  tide.resonance.enter(-.47,1,true);
  const camera=new T.PerspectiveCamera(60,1,.045,98);
  for(const aspect of [2.16,1.78,1.4,.46]){
    for(let t=1;t<4.9;t+=.071){
      tide.resonance.time=t;
      const choir=choirPose(tide,t);
      for(const index of [0,5]){
        positionCamera(camera,seat(index,aspect),aspect);
        const subject=index===5?choir.swim[15]:choir.swim.at(-1);
        const p=subject.base.clone().project(camera);
        assert.ok(Math.abs(p.x)<.91&&Math.abs(p.y)<.81&&p.z>0&&p.z<1);
      }
    }
  }
});

test('long frames can drop pressure steps without slowing the five-second call',()=>{
  const clock=new FixedClock();
  let time=0;
  for(let i=0;i<20;i++){
    const n=clock.update(.24,dt=>{time+=dt},skip=>{time+=skip});
    assert.equal(n,4);
  }
  assert.ok(Math.abs(time-4.8)<1e-6);
  assert.ok(time>80*STEP);
});
