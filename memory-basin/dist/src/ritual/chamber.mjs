import * as T from '../../vendor/three.module.js';
import {cutCourt,Mason,V,clamp} from './cut-stone.mjs';
import {vesselFoot} from './joinery.mjs';
import {procession} from './procession.mjs';
import {constellation} from './constellation.mjs';
import * as light from './light.mjs';
import {choirPose} from './choir.mjs';
import {medusae} from './medusae.mjs';
import {buildVessel} from '../scene.mjs';
// The pendant, bowl, stone foot and outgoing ripples share a vertical axis.
export const landing=0, span=2.48;
const magnification=span/1.48;
export function seat(index,aspect){
  const fit=clamp((1.21-aspect)/.64);
  const portrait=Math.max(0,.49-aspect)*87;
  // x,y,z, yaw, pitch, vertical field of view
  return [
    [0,2.50,6.90+fit*1.11,0,-.002+fit*.044,76.5+fit*5+portrait],
    [0,2.04,7.93+fit*1.4,0,.067,73+fit*8+portrait],
    [-2.29,.63,5.64+fit*1.4,-.39,.218,74+fit*8],
    [.32,1.79,3.76,.085,1.023,88+fit*8],
    [0,.982+2.448*magnification,(3.36+fit*2.42)*magnification,0,-.681+fit*.247,32+fit*22+Math.max(0,1.57-aspect)*5+portrait],
    [7.26,1.91,2.24,-1.054-.22*fit,.115,65+fit*13+portrait]
  ][index];
}
export function positionCamera(cam,[x,y,z,yaw,pitch,fov],aspect){
  cam.aspect=aspect;cam.fov=fov;cam.position.set(x,y,z);
  cam.rotation.set(pitch,yaw,0,'YXZ');
  cam.updateMatrixWorld();cam.updateProjectionMatrix()
}
export function chamber(field,voices,maps,small=false){
  const tide=field.tide;
  const room=cutCourt(false,small);
  const world=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.045,98),mirror=camera.clone();
  const history=new T.DataTexture(tide.resonance.data,128,4,T.RGBAFormat);
  history.magFilter=history.minFilter=T.LinearFilter;history.needsUpdate=true;
  const reflection=new T.WebGLRenderTarget(840,510,{depthBuffer:true,minFilter:T.LinearFilter});
  const shared={uVoice:{value:new T.Vector4()},uTime:{value:0},uPixels:{value:520},
    uFront:{value:new T.Vector4()},uRise:{value:new T.Vector4()},uCrown:{value:new T.Vector4()},
    uTouch:{value:new T.Vector4()},uDrive:{value:new T.Vector4()},uHistory:{value:history}};
  const shader=(name,extra={})=>new T.ShaderMaterial({uniforms:{...shared,...extra},vertexShader:light[name+'V'],fragmentShader:light[name+'F'],side:T.DoubleSide});
  function add(name,geo,mat){const mesh=new T.Mesh(geo,mat);mesh.name=name;world.add(mesh);return mesh}
  add('Beyond the arcade',new T.SphereGeometry(69,44,31),shader('sky'));
  const hall=add('Sun vault and playable glass',room.geometry,shader('cut'));
  const pedestal=add('Receiver',vesselFoot(new Mason(small?34000:55000,small)),hall.material);
  const poolMesh=new T.PlaneGeometry(23,23,small?88:142,small?88:142);poolMesh.rotateX(-Math.PI/2);
  const proj=new T.Matrix4();
  const pool=add('Tide pool',poolMesh,shader('pool',{uMirror:{value:proj},uReflection:{value:reflection.texture}}));
  const lights=constellation(room,shared,tide);world.add(lights.sky);
  const school=medusae(small);world.add(school.veil,school.mesh);
  const rig=buildVessel(field,voices,maps,new T.Texture());
  const basin=rig.world;basin.position.set(0,.982,landing);basin.scale.setScalar(span);world.add(basin);
  const shell=basin.children[0];
  const material=shell.material;
  material.fragmentShader=light.bowlF;
  Object.assign(material.uniforms,shared,{uEye:{value:V(0,0,0)},uPower:{value:1}});
  // Keep the school and its point depths in the same space as the glass.
  basin.children[2].visible=false;
  const sprite=basin.children[3].material;
  sprite.vertexShader=sprite.vertexShader.replace('diameter*uPixels','diameter*uPixels*clamp(5.2/gl_Position.w,.38,1.38)');
  // Subtle veils over bright cores leave more headroom for later notes.
  sprite.blendSrc=T.OneMinusDstColorFactor;
  sprite.fragmentShader=sprite.fragmentShader.replace('gl_FragColor=vec4(light,',
    'gl_FragColor=vec4(1.-exp(-light*vec3(.64,.72,.81)),');
  let width=0,height=0,aspect=1;
  function resize(w,h){
    width=w;height=h;aspect=w/h;
    const ratio=Math.min(.79,(small?768:1430)/w);
    reflection.setSize(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)));
    shared.uPixels.value=h*.85;
    rig.resize(w,h,1);sprite.uniforms.uPixels.value=Math.min(2.5,h/870);
  }
  function prepare(pose,time,state){
    positionCamera(camera,pose,aspect);
    // Reflect both the eye and viewing direction, preserving handedness by
    // projecting into the reflected camera's own UVs in the pool shader.
    positionCamera(mirror,[pose[0],-pose[1],pose[2],pose[3],-pose[4],pose[5]],aspect);
    proj.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const r=tide.resonance,b=tide.bloom;
    const q=procession(r);
    shared.uFront.value.set(...q.arrival,q.t);
    shared.uRise.value.set(q.water,q.gold,q.glass,q.roof);
    shared.uCrown.value.set(q.violet,q.dawn,q.gain,b.choir);
    shared.uTime.value=time;
    shared.uVoice.value.set(r.light.value,r.swell.value,r.pane.value,r.glass.value);
    shared.uDrive.value.set(r.bright,tide.flow,b.head(0),b.head(1));
    shared.uTouch.value.set(b.water,b.gold,b.fork,b.vault);
    history.needsUpdate=true;
    material.uniforms.uEye.value.copy(camera.position).sub(basin.position).multiplyScalar(1/span);
    material.uniforms.uPower.value=state.reply?tide.power:0;
    rig.update(state);
    const choir=state.plate?null:choirPose(tide,time,q);
    school.veil.visible=school.mesh.visible=!!choir;
    if(choir)school.update(choir);
    lights.paint(time,state.reply,q,choir);
    world.updateMatrixWorld(true);
  }
  function render(renderer){
    // The mirrored pass contains no water, so it never samples itself.
    pool.visible=false;
    renderer.setRenderTarget(reflection);renderer.render(world,mirror);
    pool.visible=true;
    renderer.setRenderTarget(null);renderer.render(world,camera)
  }
  const ray=new T.Raycaster();
  shell.geometry.computeBoundingSphere();shell.geometry.boundingSphere=new T.Sphere(V(0,0,0),1.45);
  function pick(x,y){
    ray.setFromCamera({x,y},camera);
    const hit=ray.intersectObject(shell,false)[0];
    if(!hit)return null;
    const {a,b,c}=hit.face,uv=rig.body.uv;
    const bary=hit.barycoord||T.Triangle.getBarycoord(shell.worldToLocal(hit.point.clone()),
      ...[a,b,c].map(i=>new T.Vector3().fromBufferAttribute(shell.geometry.attributes.position,i)),new T.Vector3());
    const at=i=>bary.x*uv[2*a+i]+bary.y*uv[2*b+i]+bary.z*uv[2*c+i];
    const u=at(0),v=at(1),r=Math.max(1,Math.hypot(u,v)/.935);
    return {x:u/r,z:v/r}
  }
  return {world,camera,mirror,rig,shell,pool,basin,room,pedestal,reflection,prepare,render,resize,pick,
    dispose(){world.remove(basin);rig.dispose();history.dispose();reflection.dispose();
      world.traverse(o=>{o.material?.dispose();o.geometry?.dispose()})}}
}
