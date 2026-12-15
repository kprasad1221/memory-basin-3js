import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Arrival,arrivalOf} from '../dist/src/arrival.mjs';
import {tideSound,roomTone} from '../dist/src/room-tone.mjs';
import {Tide} from '../dist/src/tide.mjs';
import {choirPose} from '../dist/src/ritual/choir.mjs';
import {currents,pendant} from '../dist/src/ritual/currents.mjs';
import {procession} from '../dist/src/ritual/procession.mjs';
import {createStillCourt} from '../dist/src/ritual/still-court.mjs';

test('arrival covers setup without the two old playback buttons',()=>{
  const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.ok(html.includes('id="arrival"')&&html.includes('aria-busy="true" inert'));
  assert.ok(!/class="hero-play|id="cue"|id="play"/.test(html));
  assert.ok(html.includes('id="dock-play"')&&html.includes('id="mute"'));
  assert.ok(html.includes('Tap the basin three times'));
});

test('three separate contacts, then three quick contacts, produce one cue each',()=>{
  const a=new Arrival();
  assert.deepEqual([0,.018,1.5,3.8,7,7.4,7.81,8,8.32,10].map(t=>a.tap(t)),
    [0,0,0,1,0,0,2,0,0,0]);
  assert.equal(a.hint,'');
  assert.equal(a.stage,2);
});

test('a missed interval loses only its partial group and pause disarms the cue',()=>{
  const a=new Arrival();
  a.tap(1);a.tap(2);assert.ok(a.expire(5));assert.equal(a.hits,0);
  a.tap(5.2);a.tap(5.65);assert.equal(a.tap(6.12),1);
  a.tap(7);a.tap(7.23);assert.equal(a.tap(10),0);
  assert.equal(a.stage,1);assert.equal(a.hits,1);
  a.reset(-1);
  for(let i=0;i<8;i++)assert.equal(a.tap(11+i*.25),0);
  assert.equal(a.hits,0);
  a.reset();assert.equal(a.stage,0);
});

test('the music enters at the middle bloom, the crest opens it fully, then it settles',()=>{
  const b=new Tide().bloom;
  let level=0;
  const rise=()=>{
    for(let i=0;i<84;i++){
      const old=b.charge;b.step(1/60);assert.ok(b.charge>=old&&b.charge-old<.08);
    }
    level=b.level;
  };
  b.press({x:.6,z:.22},false);
  b.awaken(1);rise();
  assert.equal(level,3);assert.ok(b.arch>.95);assert.equal(b.choir,0);
  b.awaken(2);rise();
  assert.equal(level,5);assert.equal(b.choir,1);assert.ok(b.crown>.7);
  b.step(24);assert.equal(b.level,0);
  b.press({x:0,z:0},false);b.awaken(2);b.select(0);b.step(1);
  assert.equal(b.charge,0);
});

test('one early visitor can rise while all the outside chambers remain empty',()=>{
  const t=new Tide();
  t.resonance.enter(.55,.8,true);t.resonance.time=1.52;
  t.roomAge=6.9;
  const guests=choirPose(t,781).swim;
  assert.ok(guests.at(-1).level>.8);
  assert.ok(guests.slice(0,-1).every(a=>a.level===0));
  assert.ok(arrivalOf(4,0,8.5)>0&&arrivalOf(4,0,8.5)<1);
  assert.equal(arrivalOf(4,2,8.5),0);
  t.roomAge=17;t.reset();
  assert.equal(t.roomAge,17);
  assert.ok(choirPose(t,0).swim.slice(0,-1).every(a=>a.level>.20));
});

test('stereo ambience closes without a click and shares the mute bus',()=>{
  const channels=tideSound(),events=[];
  for(const samples of channels){
    const level=Math.sqrt(samples.reduce((s,v)=>s+v*v,0)/samples.length);
    assert.ok(level>.008&&level<.021);
    assert.ok(samples.every(v=>Math.abs(v)<.07));
    assert.ok(Math.abs(samples[0]-samples.at(-1))<.007);
  }
  assert.notDeepEqual(channels[0].slice(0,24),channels[1].slice(0,24));
  const master={},loop={connect(node){return node},start(){events.push('start')}};
  const set=roomTone({
    currentTime:17,createBuffer:(n,len,hz)=>({copyToChannel(s,i){assert.equal(hz,16000);assert.equal(s,channels[i]);assert.equal(len,s.length);assert.equal(n,2)}}),
    createBufferSource:()=>loop,createGain:()=>({connect(n){assert.equal(n,master)},gain:{setTargetAtTime(v,t,f){events.push([v,t,f])}}})
  },master,channels);
  set(1);set(0,.45);
  assert.equal(loop.loop,true);assert.deepEqual(events,['start',[1,17,.32],[0,17,.45]]);
});

test('water, flower and crown ornaments have separate accents and honour the switch',()=>{
  const r=new Tide().resonance;r.enter(.2,.97,true);
  const count=(when,power,fn)=>{
    let n=0;r.time=when;
    fn(procession(r),power,(x,y,z,w,c,g)=>{
      assert.ok([x,y,z,w,...c,g].every(Number.isFinite));
      if(g>.02)n++;
    });
    return n;
  };
  assert.ok(count(.92,1,currents)>1000);
  assert.ok(count(2.04,1,currents)>1200);
  assert.equal(count(2.04,0,currents),0);
  assert.equal(count(2.16,1,pendant),0);
  assert.ok(count(4.15,1,pendant)>300);
  assert.equal(count(4.15,0,pendant),0);
  assert.equal(count(6,1,pendant),0);
});

test('the compatibility painter can traverse every camera during the same call',()=>{
  let draws=0;
  const noop=()=>{};
  const ctx=new Proxy({drawImage(){draws++},createRadialGradient:()=>({addColorStop:noop})},
    {get(target,k){return target[k]??noop}});
  const parent={style:{setProperty:noop},addEventListener:noop,removeEventListener:noop};
  const canvas={getContext:()=>ctx,dataset:{}};ctx.canvas=canvas;
  const old={};
  for(const k of ['matchMedia','Image','document'])old[k]=globalThis[k];
  try{
    globalThis.matchMedia=()=>({matches:false});
    globalThis.Image=class {complete=true;naturalWidth=2268};
    globalThis.document={body:{classList:{add:noop}},createElement:()=>canvas,querySelector:()=>parent};
    const tide=new Tide(),r=tide.resonance;
    const court=createStillCourt({parentElement:parent},canvas,tide);
    r.enter(-.59,.8,true);
    for(const i of [0,1,2,3,5]){
      court.view(i);tide.roomAge=i===0?0:18;
      const start=draws;
      for(const t of [.3,.94,2.01,3.19,4.2,5.29]){
        r.time=t;court.render(t*1000,true,true);
      }
      assert.ok(draws>start);
    }
  }finally{
    for(const [k,v] of Object.entries(old))if(v===undefined)delete globalThis[k];else globalThis[k]=v;
  }
});
