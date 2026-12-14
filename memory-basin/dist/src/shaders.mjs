export const waterVertex=`
attribute vec2 disk;
attribute vec4 coat;
attribute float gain;
varying vec2 vDisk;
varying vec4 vCoat;
varying float vGain;
varying vec3 vLocal;
void main(){
  vDisk=disk;vLocal=position;vCoat=coat;vGain=gain;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
export const waterFragment = `
uniform sampler2D uField, uInlay, uBell, uInk, uCourt;
varying vec4 vCoat;
varying float vGain;
uniform vec4 uLand[4];
uniform vec4 uTide;
uniform vec3 uAccent, uGold;
uniform vec2 uCursor;
uniform vec4 uLights[4];
uniform vec4 uMusic; // pad, arpeggio, bright percussion, low swell
uniform float uMemory, uTexel, uInkDx, uLook, uHover;
varying vec2 vDisk;
varying vec3 vLocal;
float water(vec3 f){return (f.r-.50196)*1.45+f.g*.16+f.b*.72*uMemory;}
float relief(vec4 p){return p.r+.64*p.b*uMemory+.24*p.a*uMemory;}
vec3 paint(vec2 p){
  vec2 q=clamp(vec2(p.x,1.-p.y),.001,.999);
  return mix(texture2D(uInlay,q).rgb,texture2D(uBell,q).rgb,max(0.,vCoat.a));
}
float luma(vec3 p){return dot(p,vec3(.2126,.7152,.0722));}
void main(){
  vec3 N=normalize(cross(dFdx(vLocal),dFdy(vLocal))+vec3(0.,.000000001,0.));
  vec3 eye=vec3(0.,.469,.883);
  vec3 R=reflect(-eye,N);
  float grazing=pow(1.-clamp(abs(dot(N,eye)),0.,1.),3.);
  if(vCoat.a<0.){
    float a=atan(vLocal.z,vLocal.x+.000001);
    vec3 sky=texture2D(uCourt,vec2(.5+.44*R.x,.74+.215*R.y)).rgb;
    float edge=pow(max(0.,dot(R,normalize(vec3(-.52,.72,.26)))),29.);
    float source=exp(-pow(abs(R.y-.23)*9.,2.))+.53*exp(-pow(abs(R.y+.18)*13.,2.));
    float grain=sin(321.*a+vLocal.y*114.)*sin(121.*a-vLocal.y*164.);
    float spec=(.045+.56*edge+.21*source+.22*grazing);
    vec3 metal=vCoat.rgb*(.89+.15*abs(N.y)+.063*grain);
    metal+=sky*(.13+.24*grazing+.1*uTide.x)+vec3(1.,.84,.6)*spec*(.19+.6*metal.r);
    for(int j=0;j<4;j++){vec2 d=vLocal.xz-uLights[j].xy;metal+=uAccent*uLights[j].z*exp(-dot(d,d)*94.)*.47;}
    gl_FragColor=vec4(metal,1.);
    return;
  }
  vec2 uv=vDisk*.5+.5;
  vec3 f=texture2D(uField,uv).rgb;
  vec4 ink=texture2D(uInk,uv);
  vec2 d=vec2(uTexel,0.);
  vec2 slope=vec2(
    water(texture2D(uField,uv+d).rgb)-water(texture2D(uField,uv-d).rgb),
    water(texture2D(uField,uv+d.yx).rgb)-water(texture2D(uField,uv-d.yx).rgb));
  d.x=uInkDx;
  vec2 g=vec2(
    relief(texture2D(uInk,uv+d))-relief(texture2D(uInk,uv-d)),
    relief(texture2D(uInk,uv+d.yx))-relief(texture2D(uInk,uv-d.yx)));
  float r=length(vDisk);
  vec2 dir=vDisk/max(.005,r);
  // Bend across the front and carry veins along the tangent. A soft limit
  // protects the fine engraving when two fronts meet near the middle.
  vec2 bend=slope*.23 + g*.114 + vec2(-g.y,g.x)*(.145*uMusic.y);
  bend*=inversesqrt(1.+dot(bend,bend)*705.);
  float dilation=(f.r-.50196)*.067+.020*f.b*uMemory+.030*ink.r+.017*ink.b*uMemory;
  vec2 refracted=uv+(bend+dir*dilation*smoothstep(.02,.17,r))*(1.-smoothstep(.89,1.,r))*(1.-.71*vCoat.a);
  vec3 inlay=paint(refracted);
  float lum=luma(inlay);
  vec3 base=mix(vec3(lum),inlay,1.08)*.94;
  float old=ink.a*uMemory;
  float film=(1.-1./(1.+f.b*2.8))*uMemory;
  float glaze=smoothstep(.17,.88,old*.85+film*.47+uMusic.x*.62);
  float roughness=mix(.56,.105,glaze);
  // Lighting follows both large folds and fine detail already in the inlay.
  vec2 pixel=vec2(.00165,0.);
  vec2 detail=vec2(luma(paint(refracted+pixel))-lum,luma(paint(refracted+pixel.yx))-lum);
  vec2 grad=slope*1.34+g*.77;
  vec3 normal=normalize(vec3(-3.2*grad-detail*(uMusic.z*.86+glaze*.17),1.));
  vec3 halfLight=normalize(vec3(.42,.34,1.));
  float reflection=pow(max(0.,dot(normal,halfLight)),mix(79.,10.,roughness));
  float sheen=reflection*(.10+glaze*.27)*smoothstep(.005,.24,glaze+ink.g+f.g);
  float flash=clamp(dot(grad,vec2(-.83,-.56))*2.8,0.,1.);
  float shadow=clamp(dot(grad,vec2(.68,.74))*1.9,0.,.46);
  float facet=clamp(length(detail)*2.4,0.,1.);
  float thread=smoothstep(.15,.88,ink.g);
  float lace=smoothstep(.24,.82,lum+.34*facet);
  float memoryEdge=smoothstep(.33,.72,old)*(1.-smoothstep(.72,.98,old));
  vec3 metal=mix(uGold,uAccent,.13+.48*lum);
  vec3 result=base*(1.-shadow);
  result=mix(result,uAccent*(.42+.46*lum),clamp(.12*f.g+.45*film,0.,.76));
  result+=uAccent*(f.g*.24+film*.16)+mix(uAccent,uGold,.62)*pow(flash,.87)*.69;
  result+=uGold*min(.42,length(slope)*smoothstep(.025,.19,film+f.g*.5));
  vec3 dye=uLook>.5 ? mix(uAccent,vec3(.78,.48,1.),old*.76) : uAccent;
  result+=dye*(.086*memoryEdge+.06*old+.29*thread)*(1.18-.71*lum);
  result+=metal*(sheen+lace*thread*.36);
  result+=mix(uGold,vec3(1.),.45)*pow(facet,3.)*uMusic.z*(.13+.49*glaze+.46*thread);
  for(int i=0;i<4;i++){
    vec2 off=vLocal.xz-uLights[i].xy;
    result+=mix(uAccent,uGold,.35)*exp(-dot(off,off)*112.)*uLights[i].z*(.16+.55*lum);
  }
  // Returning plumes kiss the material in a widening, interrupted caustic.
  for(int j=0;j<4;j++){
    vec4 mark=uLand[j];
    vec2 v=vLocal.xz-mark.xy;
    float dist=length(v+grad*.022);
    float b=(dist-.025-.28*mark.z)/(.011+.026*mark.z);
    float ring=exp(-b*b);
    vec3 castLight=mix(uAccent,uGold,smoothstep(.07,.5,mark.z));
    result+=castLight*mark.w*(.36*exp(-92.*dist*dist)+ring*(.24+.28*facet));
  }
  // The reflected canopy is sampled in the opposite vertical direction.
  vec2 sky=clamp(vec2(.50,.774)+vDisk*vec2(.31,.20)+normal.xy*.11,.002,.998);
  vec3 vault=texture2D(uCourt,sky).rgb;
  result=mix(result,vault,(.06+.13*glaze+.13*uTide.x)*(.38+.48*r*r));
  float catchLight=pow(max(dot(normal,normalize(vec3(-.18,.36,1.))),0.),36.);
  result+=mix(uAccent,uGold,.61)*catchLight*(.11*uTide.x+.26*uTide.w)*lace;
  float brush=abs(length(vDisk-uCursor)-.037);
  result+=uAccent*.34*uHover*(1.-smoothstep(.0008,.0048,brush));
  // A closed petal transmits the stars. Preserve the four tiny loops
  // inside the medallions even on the loudest drum hits.
  result=mix(result,inlay*.96+metal*.12*sheen,.66*vCoat.a);
  result=result*vGain+vCoat.rgb;
  float lobe=pow(max(0.,dot(R,normalize(vec3(-.48,.78,-.27)))),32.);
  result+=vec3(.76,.95,1.)*(.105*grazing+.34*lobe)*(.35+.65*vCoat.a);
  vec3 excess=max(result-.84,vec3(0.));
  result=min(result,vec3(.84))+excess/(1.+4.6*excess);
  gl_FragColor=vec4(result,1.);
}
`;
export const silkVertex=`
attribute vec4 hue;
varying vec4 colorSilk;
void main(){
  colorSilk=hue;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
export const silkFragment=`
varying vec4 colorSilk;
void main(){gl_FragColor=colorSilk;}
`;
export const pointVertex = `
attribute vec3 sparkColor;
attribute float strength, diameter, layer;
uniform float uPixels;
uniform sampler2D uInlay;
varying vec3 tint;
varying float energy, reflectLight;
void main(){
  vec3 local=texture2D(uInlay,.5+position.xz*vec2(.522,-.522)).rgb;
  tint=layer>0.?mix(sparkColor,local,layer>2.5?.08:.23):sparkColor;
  energy=strength;
  reflectLight=layer==1.?1.:0.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=clamp(diameter*uPixels,1.2,62.);
}
`;
export const pointFragment = `
varying vec3 tint;
varying float energy, reflectLight;
void main(){
  vec2 p=(gl_PointCoord-.5)*2.;
  p.y*=1.+.92*reflectLight;
  float rr=dot(p,p);
  if(rr>1.)discard;
  float glow=exp(-rr*6.),core=exp(-rr*49.);
  float crosslight=exp(-abs(p.x)*33.-abs(p.y)*4.)+exp(-abs(p.y)*33.-abs(p.x)*4.);
  vec3 color=tint*(glow*.66+crosslight*.125)+mix(tint,vec3(1.),.8)*core*.95;
  vec3 light=mix(color,tint*glow,reflectLight)*energy;
  gl_FragColor=vec4(light,clamp(max(max(light.r,light.g),light.b)*.36,0.,1.));
}
`;
