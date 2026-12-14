import {rimLight} from './ritual/constellation.mjs';
import * as T from '../vendor/three.module.js';
import {Vessel} from './vessel.mjs';
import {School} from './school.mjs';
import { MATERIALS, visitSparks } from './materials.mjs';
import { waterVertex, waterFragment, silkVertex, silkFragment, pointVertex, pointFragment } from './shaders.mjs';

export function buildVessel(field,voices,maps,court){
  const body=new Vessel(field),school=new School();
  const world=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  camera.position.set(0,2.11,4.00); camera.lookAt(0,-.017,0);
  camera.updateMatrixWorld();
  const {ink}=field;
  // Half floats preserve faint slopes without stepping in a moving highlight.
  const relief=new T.DataTexture(new Uint16Array(ink.map.length), ink.n, ink.n, T.RGBAFormat,T.HalfFloatType);
  relief.minFilter=relief.magFilter=T.LinearFilter;
  const texture=new T.DataTexture(new Uint16Array(field.bytes.length), field.size, field.size, T.RGBAFormat,T.HalfFloatType);
  function upload(){
    const a=texture.image.data,b=relief.image.data,half=T.DataUtils.toHalfFloat;
    for(let k=0;k<a.length;k+=4){
      a[k]=half(.50196+.647*field.height[k/4]);
      a[k+1]=half(Math.min(1,field.wet[k/4]*1.216));
      a[k+2]=half(Math.min(1,field.residue[k/4]*1.118));
    }
    for(let i=0;i<b.length;i++)b[i]=half(ink.map[i]);
    texture.needsUpdate=relief.needsUpdate=true;
  }
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  const lampArray=Array.from({length:4},()=>new T.Vector4());
  const landings=Array.from({length:4},()=>new T.Vector4());
  const shared={
    uTide:{value:new T.Vector4()},uCourt:{value:court},uAccent:{value:new T.Vector3()},uGold:{value:new T.Vector3()},
    uLook:{value:0},uLights:{value:lampArray},uMemory:{value:1},uBell:{value:maps[1]}
  };
  const waterUniforms={...shared,uLand:{value:landings},uInk:{value:relief},uInkDx:{value:1/ink.n},uMusic:{value:new T.Vector4()},uField:{value:texture},uInlay:{value:maps[0]},uTexel:{value:1/field.size},uCursor:{value:new T.Vector2(9,9)},uHover:{value:0}};
  const skin=new T.BufferGeometry();
  const dynamic=(g,id,buffer,size)=>g.setAttribute(id,new T.BufferAttribute(buffer,size).setUsage(T.DynamicDrawUsage));
  dynamic(skin,'position',body.pos,3);dynamic(skin,'gain',body.gain,1);dynamic(skin,'coat',body.coat,4);
  skin.setAttribute('disk',new T.BufferAttribute(body.uv,2));
  skin.setIndex(new T.BufferAttribute(body.index,1));
  const shell=new T.Mesh(skin,new T.ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,uniforms:waterUniforms,side:T.DoubleSide}));
  shell.frustumCulled=false;world.add(shell);
  const silk=new T.BufferGeometry();
  dynamic(silk,'position',school.positions,3);dynamic(silk,'hue',school.rgba,4);
  silk.setIndex(new T.BufferAttribute(school.faces,1).setUsage(T.DynamicDrawUsage));
  const veil=new T.Mesh(silk,new T.ShaderMaterial({vertexShader:silkVertex,fragmentShader:silkFragment,uniforms:{},side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false}));
  veil.frustumCulled=false;veil.renderOrder=2;world.add(veil);
  const shadow=new T.Mesh(new T.PlaneGeometry(3.9,3.6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.;float d=length(p*vec2(1.05,1.22));float a=(1.-smoothstep(.29,.78,d))*.53;gl_FragColor=vec4(.002,.008,.012,a);}`
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.025,-.185,.01);shadow.renderOrder=-1;world.add(shadow);

  const capacity=14800, particles=new T.BufferGeometry(),pos=new Float32Array(capacity*3),color=new Float32Array(capacity*3);
  const layer=new Float32Array(capacity),strength=new Float32Array(capacity),diameter=new Float32Array(capacity);
  for (const [key,array,dim] of [['layer',layer,1],['position',pos,3],['sparkColor',color,3],['strength',strength,1],['diameter',diameter,1]]) {
    particles.setAttribute(key,new T.BufferAttribute(array,dim).setUsage(T.DynamicDrawUsage));
  }
  particles.setDrawRange(0,0);
  const pixels={value:1};
  const points=new T.Points(particles,new T.ShaderMaterial({
    vertexShader:pointVertex,fragmentShader:pointFragment,uniforms:{uPixels:pixels,uInlay:{value:maps[0]}},
    transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,depthWrite:false,depthTest:true
  }));
  points.frustumCulled=false;points.renderOrder=3;world.add(points);
  let current=0,lastCount=0;
  function setMaterial(i){
    current=i;
    points.material.uniforms.uInlay.value=maps[i];
  }
  function resize(width,height,dpr=1){
    const aspect=width/height,half=Math.max(.75,1.13/aspect);
    camera.top=half;camera.bottom=-half;camera.right=half*aspect;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    pixels.value=dpr*Math.max(.74,Math.min(1.6,width/628));
  }
  return {world,camera,body,school,resize,setMaterial,
    update({dirty,memory,reply,hover}) {
      if(dirty)upload();
      body.update(+memory,hover);
      for(const key of ['position','gain','coat'])skin.attributes[key].needsUpdate=true;
      const t=field.tide;
      const blend=t.bloom.fold;
      setMaterial(+(blend>.5));
      shared.uAccent.value.fromArray(MATERIALS[0].accent).lerp(new T.Vector3(...MATERIALS[1].accent),blend);
      shared.uGold.value.fromArray(MATERIALS[current].glint);shared.uLook.value=blend;
      shared.uTide.value.set(t.crest,t.pulse,t.flow,t.hand);
      waterUniforms.uMusic.value.set(ink.pad,ink.arp,ink.hats,ink.bass);
      shared.uMemory.value=+memory;
      waterUniforms.uHover.value=hover?1:0;
      if(hover)waterUniforms.uCursor.value.set(hover.x,hover.z);
      for (const light of lampArray)light.set(10,10,0,0);
      for(const landing of landings)landing.set(9,9,0,0);
      let num=0,lights=0;
      const emit=(x,y,z,level,size,tint,kind=0)=>{
        if(num>=capacity||level<.003)return;
        pos[num*3]=x;pos[num*3+1]=y;pos[num*3+2]=z;
        layer[num]=kind;color.set(tint,num*3);strength[num]=level;diameter[num]=size;num++;
      };
      school.update(body,reply?emit:null);
      silk.setDrawRange(0,school.count);veil.visible=school.count>0;
      if(veil.visible)for(const attr of [...Object.values(silk.attributes),silk.index]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,attr===silk.index?school.count:school.vertices*attr.itemSize);attr.needsUpdate=true;
      }
      if(reply && t.power>0) {
        t.landings((x,z,age,level,index)=>landings[index].set(x,z,age,level));
        for(let i=voices.replies.length-1;i>=0 && lights<4;i--) {
          const e=voices.replies[i],t=voices.time-e.start;
          if(t<=0||t>=.98)continue;
          const a=e.angle+(e.id%2?1:-1)*(.21+t*.74);
          lampArray[lights++].set(.90*Math.cos(a),.90*Math.sin(a),Math.sin(t/.98*Math.PI)*e.strength,0);
        }
        const onGlass=body.particles(emit);
        field.threads.visit(current,+memory,onGlass);
        rimLight(t,onGlass);
        visitSparks(voices,current,(x,y,z,v,...rest)=>onGlass(x,y,z,t.power*v,...rest));
      }
      if(num || lastCount) {
        for(const attr of Object.values(particles.attributes)){
          attr.clearUpdateRanges();attr.addUpdateRange(0,num*attr.itemSize);attr.needsUpdate=true;
        }
        particles.setDrawRange(0,num);
      }
      lastCount=num;
    },
    dispose() {world.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});[...maps,court,texture,relief].forEach(t=>t.dispose());}
  };
}
