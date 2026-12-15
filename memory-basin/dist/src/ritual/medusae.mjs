// One parametric mesh for the whole shoal. Position encodes an angle,
// length down a strand and distance across its edge. Only the pose and
// lighting of each animal have to travel to the GPU each frame.
import * as T from '../../vendor/three.module.js';
import {count} from './choir.mjs';

const vert=`
#define TAU 6.28318530718
uniform vec4 uPose[${count}],uMotion[${count}],uLight[${count}];
attribute vec4 member;
varying vec4 vStyle;
varying vec3 vPos,vDye;
varying vec2 vField;
mat2 rotate2(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
void main(){
  int id=int(member.x);
  float part=member.y,n=member.z,len=member.w;
  vec4 site=uPose[id],m=uMotion[id],lamp=uLight[id];
  float a=position.x,t=position.y,e=position.z;
  float phase=m.w,stroke=lamp.x;
  float az=m.x,roll=m.y,pitch=m.z;
  float dim=lamp.y;
  if(dim<.0005){
    gl_Position=vec4(2.,2.,2.,1.);vStyle=vec4(0.);vPos=vDye=vec3(0.);vField=vec2(0.);return;
  }
  vec3 col=mix(vec3(.696,.364,1.),vec3(.191,.639,1.),lamp.z);
  vDye=mix(col,vec3(1.,.428,.178),lamp.w);
  float width=1.-stroke;
  vec3 p;
  float edge=1.,wave=0.;
  if(part<.5){
    // The outer bell curls under its rim. Twelve scallops, each split
    // by a pair of translucent canals, open as the mantle relaxes.
    float r=sin(1.867*t);
    float h=.696*cos(1.867*t);
    float relief=cos(12.*a+.44*t);
    r*=width*(1.+.014*relief*t*t);
    h=h*(1.+stroke)+.106+.022*relief*t*t+.014*sin(3.*a+phase)*t;
    p=vec3(r*cos(a),h,r*sin(a));
    vField=vec2(a,t);
  }else if(part<1.5){
    // Four amber horseshoes seen through the translucent bell.
    float phi=a+phase*.064;
    float k=t*TAU;
    float w=.038*e;
    vec2 xy=vec2(.342+(.153+w)*cos(k),(.137+w)*sin(k));
    p.xz=rotate2(phi)*xy*width;
    p.y=(.714-.36*dot(xy,xy))*(1.+stroke)-.021*e*cos(k);
    vField=vec2(e,t);
  }else{
    // The three inner arms are fluted ribbons. Motion at their tips is
    // retarded relative to the propulsion stroke and the trailing hairs
    // have a second, slower sway from the same fluid current.
    bool frill=part<2.5;
    float lag=phase-t*3.6;
    float root=frill?.16:.811;
    float curl=lag*.84+a-3.1*t;
    float u=a+(frill?1.52:.37)*t+.25*sin(curl)*t;
    float r=root*width*(1.-(frill?-.47:.46)*t);
    p=vec3(r*cos(u),frill?.21:.014,r*sin(u));
    p.y-=t*len*(1.-.078*sin(lag));
    p.x+=t*(.23*sin(curl)+.071*sin(curl*2.08))+.48*t*t*cos(.52*phase-2.6*t);
    p.z+=t*(.243*cos(curl)+.24*sin(lag*.61));
    // The tail sinks vertically after the oblique thrust.
    p.x-=roll*len*t*t*.40;
    p.z+=pitch*len*t*t*.56;
    float fold=33.*t-1.44*phase+2.*a;
    wave=cos(fold+.91*e);
    float fray=.63+.23*wave+.12*sin(fold*2.4);
    if(frill){
      float breadth=(.101+.188*sin(3.14159*t))*(1.-.66*t*t)*fray;
      float twist=1.19*sin(curl)+a+.39*wave;
      p.xz+=vec2(cos(twist),sin(twist))*breadth*e;
      p.y+=.044*e*sin(fold)*sin(t*3.14159);
      p.x+=.019*sin(fold+.47*e);
    }else{
      float w=.0101*e*(1.-.57*t);
      p.x+=w*cos(a*.73);
      p.z+=w*sin(a*.73);
    }
    edge=1.-smoothstep(.54,1.,t);
    vField=vec2(e,t);
  }
  p.yz=rotate2(pitch)*p.yz;
  p.xy=rotate2(roll)*p.xy;
  p.xz=rotate2(az)*p.xz;
  vPos=site.xyz+site.w*p;
  vStyle=vec4(part,dim,edge,wave);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
}`;
const frag=`
varying vec4 vStyle;
varying vec3 vPos,vDye;
varying vec2 vField;
float line(float x,float w){
  float d=max(.0001,fwidth(x));
  return (1.-smoothstep(w-.5*d,w+.5*d,abs(x)))*min(1.,1.85*w/d);
}
void main(){
  float part=vStyle.x,bright=vStyle.y;
  vec3 tint=vDye;
  vec3 pearl=mix(tint,vec3(1.,.846,.916),.50);
  float u=vField.x,t=vField.y;
  vec3 light;
  if(part<.5){
    vec3 normal=normalize(cross(dFdx(vPos),dFdy(vPos)));
    vec3 eye=normalize(cameraPosition-vPos);
    float facing=abs(dot(eye,normal));
    float rim=pow(max(0.,1.-facing),3.4);
    float arc=u*24.+.43*t;
    float rib=pow(.5+.5*cos(arc),14.)*max(0.,1.-fwidth(arc)*.175);
    float gill=pow(.5+.5*cos(arc*3.),3.)*max(0.,1.-fwidth(arc)*.09);
    float lip=line(t-.935,.019);
    float frieze=exp(-abs(t-.935)*19.);
    float stripe=.5+.5*cos(12.*u+.77*t);
    float body=.081+.221*exp(-t*t*6.)+.083*frieze+.025*stripe;
    light=tint*(body+.12*gill*frieze+.56*rim);
    light+=pearl*(.045+.87*rim+.21*rib+.237*frieze+.43*lip);
    light+=vec3(1.,.49,.287)*frieze*(.064+.242*stripe);
  }else if(part<1.5){
    light=vec3(1.,.562,.277)*(.12+1.82*exp(-7.*u*u));
  }else if(part<2.5){
    float lace=.26+.25*vStyle.w;
    light=(tint*(.234+.349*lace)+pearl*(.173+.67*line(abs(u)-.96,.105)))*vStyle.z;
  }else{
    light=(tint*.36+pearl*.41)*vStyle.z;
  }
  gl_FragColor=vec4(1.-exp(-light*bright),1.);
}`;

export function medusae(small=false){
  const geo=new T.BufferGeometry(),pos=[],info=[],faces=[],shells=[];
  const poses=()=>Array.from({length:count},()=>new T.Vector4());
  const uPose=poses(),uMotion=poses(),uLight=poses();
  function strip(id,part,n,len,rows,cols,angle){
    const index=part===0?shells:faces;
    const start=pos.length/3;
    for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
      const step=k/cols;
      pos.push(part?angle:step*Math.PI*2,j/rows,2*step-1);
      info.push(id,part,n,len);
      if(j&&k){
        const i=start+j*(cols+1)+k;
        index.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1);
      }
    }
  }
  for(let id=0;id<count;id++){
    const lead=id===count-1,baby=!lead&&id%3!==0;
    const rings=lead?22:baby?8:small?11:17;
    const segments=lead?88:baby?28:small?40:68;
    strip(id,0,0,1,rings,segments,0);
    if(!baby)for(let j=0;j<4;j++)strip(id,1,j,1,lead?27:21,4,j*Math.PI/2);
    for(let j=0;j<3;j++)strip(id,2,j,2.47-.35*j,baby?20:lead?92:small?39:62,baby?1:small?2:3,j*2.0944);
    const hairs=lead?23:baby?5:small?9:14;
    for(let j=0;j<hairs;j++)strip(id,3,j,1.843+.682*Math.cos(j*4.46),baby?10:lead?29:20,1,j*2*Math.PI/hairs);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('member',new T.Float32BufferAttribute(info,4));geo.setIndex(shells.concat(faces));
  const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,
    uniforms:{uPose:{value:uPose},uMotion:{value:uMotion},uLight:{value:uLight}},
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);mesh.name='Moon jellies';mesh.frustumCulled=false;mesh.renderOrder=3;
  // Tint the transmitted background before layering the luminous
  // canals. This keeps the bell legible as it passes in front of brass.
  const glass=new T.BufferGeometry();
  glass.setAttribute('position',geo.attributes.position);
  glass.setAttribute('member',geo.attributes.member);
  glass.setIndex(shells);
  const absorption=new T.ShaderMaterial({vertexShader:vert,uniforms:material.uniforms,
    fragmentShader:`varying vec4 vStyle;
    varying vec3 vDye;
    void main(){
      gl_FragColor=vec4(.178*vDye,min(.475,vStyle.y*.348));
    }`,transparent:true,depthWrite:false,side:T.DoubleSide});
  absorption.forceSinglePass=true;
  const veil=new T.Mesh(glass,absorption);veil.frustumCulled=false;
  veil.name='Translucent mantle';veil.renderOrder=1;
  return {mesh,veil,update({swim}){
    for(let j=0;j<count;j++){
      const a=swim[j];
      uPose[j].set(a.base.x,a.base.y,a.base.z,a.width);
      uMotion[j].set(a.az,a.roll,a.pitch,a.phase);
      uLight[j].set(a.squeeze,a.level,a.blue,a.warm);
    }
  }};
}
