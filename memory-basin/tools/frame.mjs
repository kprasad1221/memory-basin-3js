// Export the live Three.js meshes, shader sources and uniform values to the
// optional offscreen reviewer. No browser or video footage is used.
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {chamber,seat} from '../dist/src/ritual/chamber.mjs';
import {WaterField,BasinVoices,STEP} from '../dist/src/field.mjs';
import {Ink} from '../dist/src/ink.mjs';
import {Threads} from '../dist/src/threads.mjs';
import {Score,QUIET} from '../dist/src/score.mjs';
import {Tide} from '../dist/src/tide.mjs';
const [dir,view='0',time='0',width='1200',height='720',mode='idle',count='1',rate='24']=process.argv.slice(2);
fs.mkdirSync(dir,{recursive:true});
const water=new WaterField(),voices=new BasinVoices(water),ink=water.ink=new Ink(),threads=water.threads=new Threads(),tide=water.tide=new Tide();
const score=fs.existsSync('dist/assets/bell-iii.bin')?new Score(new Uint8Array(fs.readFileSync('dist/assets/bell-iii.bin'))):null;
function texture(src){const t=new T.Texture();t.name=src;return t}
const env=chamber(water,voices,[texture('glass-inlay'),texture('bell-inlay')]);
env.resize(+width,+height);
let frame=0;
const target=+time;
const t0=Math.max(0,target-(mode==='hold'?6.3:2.8));
if(mode==='hold'){tide.bloom.press({x:.22,z:0});tide.call(.22,0,1,60/144)}
if(mode==='room'||(mode==='plate'&&+view===0)){env.basin.visible=false}
if(mode==='mask'){for(const c of env.world.children)c.visible=c===env.basin;}
const seen=new Map(),all=[];
let off=0,fd=fs.openSync(dir+'/data','w');
function block(buffer,constant){
  if(constant&&seen.has(buffer))return seen.get(buffer);
  const bytes=Buffer.from(buffer.buffer,buffer.byteOffset,buffer.byteLength);
  const rec=[off,bytes.length,buffer.BYTES_PER_ELEMENT];
  fs.writeSync(fd,bytes);off+=bytes.length;
  if(constant)seen.set(buffer,rec);
  return rec
}
function read(t){
  if(t===env.reflection.texture)return 'M';
  if(t.name)return t.name;
  if(!t.image?.data)return null;
  const {data,width,height}=t.image;
  return {data:block(data),width,height}
}
function collect(obj,cam){
  const mat=obj.material,geo=obj.geometry;
  const count=Math.min(geo.drawRange.count,geo.index?.count||geo.attributes.position.count);
  if(!count)return;
  const attrs={},values={},tex={};
  const serial=Object.entries(geo.attributes);
  for(const [k,v] of serial)attrs[k]=[v.itemSize,block(v.array,v.usage===T.StaticDrawUsage)];
  for(const [k,{value:x}] of Object.entries(mat.uniforms)){
    if(x?.isTexture)tex[k]=read(x);
    else if(x?.toArray)values[k]=x.toArray();
    else if(Array.isArray(x))values[k]=x.flatMap(v=>v.toArray());
    else values[k]=x;
  }
  values.modelViewMatrix=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,obj.matrixWorld).toArray();
  values.projectionMatrix=cam.projectionMatrix.toArray();
  values.cameraPosition=cam.position.toArray();
  return {name:obj.name||obj.type,attrs,values,tex,count,ix:geo.index?block(geo.index.array,geo.index.usage===T.StaticDrawUsage):null,
    vert:mat.vertexShader,frag:mat.fragmentShader,write:mat.depthWrite,blend:mat.transparent?(mat.blending===T.NormalBlending?'alpha':mat.blendSrc===T.OneMinusDstColorFactor?'screen':'add'):'',points:!!obj.isPoints};
}
let step=0;
for(;frame<+count;frame++){
  const t=target+frame/+rate;
  while(step<=Math.round((t-t0)*60)){
    const s=score&&['audio','hold','excerpt'].includes(mode)?score.at(t0+step*STEP):QUIET;
    if(mode==='hold')tide.bloom.step(STEP);
    voices.tick(STEP);
    if(s.kick)water.deposit(0,0,.5*s.kick,.102);
    ink.advance(s,water.halfLife);water.advance();threads.advance(water,ink);tide.advance(s,ink,water,threads);
    step++;
  }
  const pose=seat(+view,+width/+height);
  if(mode==='excerpt'){
    const k=frame/+rate;
    if(+view===1){pose[0]-=.48*k;pose[3]-=.079*k;pose[4]+=.032*k;}
    if(+view===4){pose[0]+=.18*k;pose[3]+=.047*k;}
    if(+view===0){pose[2]-=.126*k;pose[4]-=.023*k;}
  }
  env.prepare(pose,t,{dirty:true,plate:mode==='plate'||mode==='room',reply:true,memory:true,hover:null});
  const passes=[];
  for(const cam of [env.mirror,env.camera]){
    const arr=[];
    env.world.traverseVisible(obj=>{if(obj.geometry&&(obj!==env.pool||cam===env.camera))arr.push(obj)});
    arr.sort((a,b)=>(a.material.transparent-b.material.transparent)||a.renderOrder-b.renderOrder);
    passes.push(arr.map(obj=>collect(obj,cam)).filter(Boolean))
  }
  all.push({passes,width:+width,height:+height,ratio:env.reflection.width/width});
}
fs.closeSync(fd);fs.writeFileSync(dir+'/scene.json',JSON.stringify(all));
