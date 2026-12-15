// Art-directed display values for the observatory. Optical mixing uses
// linearized colour. The history texture stores separate phases, never a beat oscillator.
import {haze} from './haze.mjs';
import {water} from './water.mjs';
export const base=`
#define TAU 6.28318530718
uniform float uTime;
uniform vec4 uVoice,uTouch,uDrive,uFront,uRise,uCrown;
uniform sampler2D uHistory;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float strata(vec2 p){
  mat2 r=mat2(1.64,1.21,-1.21,1.64);
  float s=.5*noise2(p);p=r*p+4.1;
  s+=.25*noise2(p);p=r*p-21.6;
  s+=.14*noise2(p);p=r*p+11.8;
  return s+.08*noise2(p)+.03*noise2(r*p);
}
vec4 history(float lane,float pos){
  return texture2D(uHistory,vec2((.5+127.*sat(pos))/128.,(.5+lane)/4.));
}
const vec3 honey=vec3(1.,.64,.253),ice=vec3(.25,.92,1.),moon=vec3(.66,.85,1.);
vec3 soft(vec3 c){
  // Roll off the dominant channel, then use the same exposure for all
  // three channels. A hot blue string can still be blue at its crest.
  c=max(c,vec3(0.))*1.062;
  float peak=max(max(c.r,c.g),c.b);
  float x=max(peak-.652,0.);
  float y=min(peak,.652)+.329*x/(.329+x);
  vec3 hue=c*y/max(peak,.0001);
  vec3 single=min(c,vec3(.622))+.357*max(c-.622,0.)/(.357+max(c-.622,0.));
  return mix(hue,single,.28);
}
float starfield(vec2 uv,float n){
  vec2 p=uv*n;float h=hash(floor(p));
  float r=length(fract(p)-.5);
  return smoothstep(.959,.996,h)*(.39*bell(r*6.)+.95*bell(r*21.));
}
vec3 galaxy(vec3 ray){
  vec2 q=vec2(atan(ray.x,-ray.z),asin(clamp(ray.y,-1.,1.)));
  float sky=strata(q*vec2(2.9,6.)+1.);
  float veil=bell((ray.y-.31+.11*sin(q.x*2.)+.18*(sky-.5))*5.);
  vec3 col=mix(vec3(.009,.021,.061),vec3(.023,.117,.223),sky*sky+.15*veil);
  col+=vec3(.086,.13,.231)*veil*pow(strata(q*vec2(7.,14.)),2.);
  col+=vec3(.062,.095,.13)*exp(-11.*abs(ray.y));
  col+=moon*(starfield(q,49.)+.66*starfield(q,111.)+.33*starfield(q,174.));
  return col;
}
`;
export const lib=base+haze;
export const skyV=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const skyF=lib+`varying vec3 vP;void main(){gl_FragColor=vec4(soft(air(galaxy(normalize(vP-cameraPosition)),vP)),1.);}`;
export const cutV=`
attribute vec4 carving;
varying vec4 vCode; varying vec3 vP,vN;
void main(){vCode=carving;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const cutF=lib+`
varying vec4 vCode; varying vec3 vP,vN;
void main(){
  vec3 p=vP,V=normalize(cameraPosition-p);
  vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;
  float id=vCode.x,l=vCode.y,u=vCode.z,v=vCode.w,r=length(p.xz);
  vec4 h=history(l,u);
  vec3 L=normalize(vec3(0.,6.,0.)-p),B=normalize(vec3(-3.,4.,2.)-p);
  float key=sat(dot(N,L)),rim=pow(1.-sat(dot(N,V)),3.);
  float spec=pow(sat(dot(N,normalize(V+L))),67.);
  vec3 R=reflect(-V,N);
  float cut=bell((R.y-.44)*6.)+.6*bell((R.y+.12)*11.)+.3*bell((R.y-.8)*9.);
  float a=atan(p.x,-p.z);
  float lamp=floor(a*18./TAU);
  float oil=(cos((lamp+.5)*TAU/18.)<-.94 || mod(lamp,3.)<.5)?0.:exp(-2.4*length(vec3((fract(a*18./TAU)-.5)*3.13,p.y-.85,r-8.96)));
  float pool=exp(-abs(p.y)*.65)*(.59+.41*sin(r*4.+a*2.+uTime*.43));
  float strength=uVoice.x+.52*uTouch.x;
  float dawn=uCrown.y;
  float sunWash=uRise.y*lightTrail(uFront.x-sat((9.02-r)/4.68),.48);
  float sky=.86+.15*uVoice.z+.092*uTouch.w+.19*dawn+.128*uRise.z;
  vec2 map=p.xz+vec2(p.y*.41,p.y*.87);
  float grain=noise2(map*288.);
  vec3 col;
  if(id>10.5){
    // Deep-set cabochon. The light through the stone comes back from
    // the opposite face, set against a small, hard surface reflection.
    vec3 gl=mix(vec3(.006,.064,.091),vec3(.018,.56,.63),sq(.5+.5*R.y));
    gl+=vec3(.44,.92,1.)*(.24*rim+.42*cut+.68*spec)+vec3(.086,.182,.24)*grain;
    gl+=ice*(.145*uRise.z+.056*uRise.x)+honey*.35*sunWash;
    gl_FragColor=vec4(soft(air(gl,p)),1.);return;
  }
  if(id>9.5){
    float lag=.062*sin(v*1.61);
    float z=(uFront.w-1.25)*.817-(1.-u)-lag;
    float turn=uFront.z-u+lag;
    float asterism=uCrown.x*lightTrail(z,.43)+uRise.w*lightTrail(turn,.38);
    col=vec3(.08,.21,.31)+vec3(.72,.51,.26)*asterism+moon*.59*h.b;
    gl_FragColor=vec4(soft(air(col,p)),1.);return;
  }
  if(id<.5||id>8.5){
    float layer=strata(map*1.6+u*.39);
    float vein=bell((strata(map*4.+layer*3.22)-.56)*38.);
    vec3 rock=mix(vec3(.022,.047,.066),vec3(.176,.271,.299),layer*.98+.065*grain);
    rock+=vec3(.044,.042,.032)*vein+.038*(grain-.45)+.029*(u-.5);
    if(id>8.5)rock*=.54;
    float occl=smoothstep(.1,.61,abs(r-10.8))*.29+.71;
    col=rock*(.26+sky*(.68*key+.28*dot(N,B)))*occl;
    col+=moon*spec*(.36+.42*grain)+vec3(.12,.22,.31)*(rim*.38+cut*.14);
    col+=honey*oil*(.39+key*.23)+ice*pool*(.02+.067*strength);
    if(p.y<.172&&p.y>.028&&r<9.) {
      float w=history(sin(a)<0.?(abs(sin(a))>.65?0.:1.):(abs(sin(a))>.65?3.:2.),(9.02-r)/4.68).r;
      float along=1.-abs(sin(a*6.+1.570796));
      col+=vec3(1.,.536,.121)*(.266*w+.072*uTouch.y+.978*sunWash*(.34+.66*along)) +vec3(.04,.025,.012);
      col+=ice*.23*uRise.x*bell((r-4.2)*1.6);
    }
    if(r>9.7) {
      float local=fract(a*18./TAU)-.5;
      float glow=bell(local*6.)*bell((p.y-1.08)*.74);
      // Warm, low side-light picks out the carved shaft and upper leaves.
      col+=vec3(.27,.156,.062)*glow*(.38+.78*key+.27*cut);
      col+=vec3(.085,.169,.208)*(.24*key+.78*cut+.21)*(.49+.36*uRise.z);
      col*=mix(1.,.62,smoothstep(10.74,11.17,r));
    }
    col+=ice*(.07+.14*uRise.x+.084*uRise.z)*bell((p.y-.11)*2.8)*(.44+.3*sin(r*19.+a*2.+uTime*1.3)+.25*grain);
    if(r<2.5)col+=honey*(.22*sunWash+.076*key);
  }else if(id<2.5||id>7.5){
    float patina=strata(map*8.);
    vec3 metal=mix(vec3(.16,.068,.027),vec3(.85,.56,.26),.45*patina+.31*key+.23*grain);
    if(id>1.5&&id<2.5)metal=vec3(.12,.36,.4);
    col=metal*(.38+.63*cut+.70*spec+.23*rim+.17*strength)+moon*(.18*cut+.56*spec+.055*rim);
    col+=honey*(.67*oil+.07*key+.06*cut+.21*uRise.y*sat(1.-p.y*.32));
    col+=ice*(.127*uRise.z*cut+.11*dawn*key+.068*uRise.x);
    // A broken line of warm reflections travels along the convex edges.
    float glint=pow(sat(cos(atan(R.x,R.z)*9.-.52)),16.)*bell(R.y*4.);
    col+=vec3(1.,.745,.386)*glint*(.42+.16*uRise.y);
    if(r>8.3 && id<1.5) col+=vec3(.89,.55,.215)*(.078+.122*key+.126*cut+.11*uRise.y);
  }else if(id<3.5){
    // Carved nephrite between the brass ribs. Use fixed coordinates in
    // the panel for stone inclusions, and a separate reflected ray for
    // the light that changes as the listener's eye moves.
    float edge=1.-abs(v),side=abs(v);
    float cell=(u-.10-.205*pow(side,1.31578947))/.19;
    float flank=sin(side*3.14159);
    float flute=sin(6.283185*cell)*flank;
    float lap=fract(cell);
    float scallop=smoothstep(.03,.34,lap)*(1.-smoothstep(.65,1.,lap));
    float hue=hash(vec2(floor(cell),floor((a-.092*sin(3.14159*u))*12./TAU+.5)+sign(v)*27.));
    vec2 q=p.xz*vec2(1.35,1.52);
    vec2 fibers=vec2(1.1*v+u*3.36,6.7*u-.91*v);
    vec2 warp=vec2(strata(q*.89+3.1),noise2(q*2.14));
    float n=strata(q*1.78+warp*2.84+.26*fibers);
    float silk=strata(fibers*vec2(9.2,1.65)+warp*6.9+n*3.);
    float mineral=.65*n+.23*silk+.12*warp.x;
    float ton=smoothstep(.21,.82,mineral+.059*(hue-.5)+.056*flute);
    float vein=bell((mineral-.567)*57.)*(.46+.54*silk);
    float frost=pow(sat((silk-.35)*1.73),2.)*(.37+.63*ton);
    vec3 glass=mix(vec3(.006,.070,.143),vec3(.03,.501,.484),ton);
    glass=mix(glass,vec3(.63,.91,.728),smoothstep(.47,1.,ton)*.77);
    glass+=vec3(.095,.175,.112)*vein+vec3(.19,.31,.23)*frost;
    glass*=.87+.24*scallop+.13*edge;
    // The etched border is stationary. Tiny travelling reflections stand
    // just above it, following the edge of the bevel.
    vec2 polished=R.xz+.19*(warp-.5)+.034*flute;
    float gleam=bell((dot(polished,vec2(.8,.66))-.14)*13.);
    float thin=1.-smoothstep(.01,.044,fwidth(v));
    float border=(bell((side-.888)*191.)+.55*bell((side-.852)*218.))*thin;
    float pin=bell((side-.868)*98.)*pow(sat(cos(u*207.)),8.)*thin;
    float pearl=bell((min(lap,1.-lap)-.05)*87.)*thin;
    float tape=.5+.5*cos(6.28318*cell);
    glass+=vec3(.16,.42,.4)*gleam*(.26+.53*frost+.35*tape);
    glass*=1.-.29*pow(tape,10.);
    glass+=vec3(.93,.704,.339)*(.38*border+pin+.18*pearl);
    float w=starfield(q,1.94)+.45*starfield(q,5.1);
    // Amethyst moves from the heart outward, followed by an aquamarine
    // wave that turns inward along the veining of each sheet.
    float radial=1.-u;
    float lag=.058*sin(3.*a)+.032*sin(5.*a)+.052*(n-.5);
    float z=uFront.z-radial-.14*side-lag;
    float flood=uRise.w*smoothstep(-.18,.09,z);
    float front=uRise.w*passing(z);
    float lilac=uCrown.x*smoothstep(-.15,.22,(uFront.w-1.08)*.76-u+.09*v+lag);
    float voice=history(l,radial).b;
    float mantle=.34*uVoice.z+.39*uTouch.w+.51*voice;
    float thread=pow(.5+.5*cos(46.*v+5.*sin(4.*u)+8.*silk),6.);
    float central=bell((v-.19*sin(u*9.+l))*2.15);
    float part=(.66+.44*central)*(.45+.76*ton+.21*thread);
    col=glass*(.77+.23*edge+.29*mantle)+w*moon;
    col+=vec3(.078,.246,.263)*central*(mantle+.17);
    col=mix(col,col.bgr*vec3(.74,.49,1.)+vec3(.246,.056,.597)*part,min(.94,1.38*lilac*part));
    col*=1.-.48*pow(side,18.);
    col+=vec3(.25,.088,.528)*lilac*(thread+.39*vein)+.1*moon*bell(edge*17.);
    col+=vec3(.023,.745,.787)*(front*.68+flood*.64+dawn*.28)*part;
    col+=moon*(.21*front+.054*thread+.25*voice)*part;
    col+=honey*((pin+border*.54)*(.45+.7*front+.46*lilac)+.24*vein*(front+flood));
    col+=vec3(.177,.45,.93)*(.18+.38*dawn)*pow(1.-u,4.);
    col+=moon*(.37*starfield(q,8.6)+.24*starfield(q,14.))*(.65+.54*mantle+.69*front);
  }else if(id<4.5){
    float sun=h.r+.78*uTouch.y*bell((u-uDrive.z)*4.)
             +uRise.y*lightTrail(uFront.x-u,.71);
    col=vec3(.54,.371,.162)*(.76+.36*grain)+vec3(1.,.85,.48)*(.16*cut+.47*spec);
    col+=(vec3(2.1,1.343,.383)*sun+vec3(.23,.13,.046)*uRise.y)*v+honey*(.12+.22*uVoice.x);
  }else if(id<5.5){
    float arc=.78*h.g+.69*uTouch.z*(.085+bell((u-uDrive.w)*5.))
        +uRise.z*lightTrail(uFront.y-u+.031*cos(a*8.),.27);
    col=mix(vec3(.194,.396,.48),vec3(.78,.94,.99),.23+.43*rim+.29*cut);
    col*=v*(.93+.19*key+.19*uVoice.w);
    if(v<.65)col+=vec3(.012,.083,.113)*cut+moon*.22*rim;
    else col+=vec3(.023,.093,.151)*(.71+.26*cut);
    col+=vec3(.358,1.37,1.51)*arc*(.62+.36*v)+moon*.28*spec+ice*.075*uRise.z*smoothstep(.6,.99,u);
  }else if(id<6.5){
    col=mix(vec3(.34,.16,.055),vec3(.94,.719,.39),.65*cut+.48*key+.17*grain);
    float link=uRise.w*passing(uFront.z-u+.045*(v-.56)-.044*sin(3.*a));
    float outer=uRise.w*passing((uFront.w-1.18)*.86-(1.-u));
    float gilding=.68+.24*cut+.17*key;
    col*=gilding;
    col+=vec3(1.036,.613,.214)*(.57*h.b+.21*uTouch.w+.083+.58*link+.34*outer+.08*dawn)+vec3(.32,.26,.19)*spec;
  }else {
    // The translucent amber core keeps a warm, almost ivory centre.
    float mantle=pow(sat(dot(V,N)),1.82);
    col=mix(vec3(1.58,.84,.25),vec3(2.56,2.04,1.27),.29+.71*mantle)+moon*.13*uVoice.z;
    if(r<.87) col=mix(vec3(.77,.336,.084),vec3(2.82,2.37,1.61),1.-smoothstep(.16,.71,r));
  }
  // The light spills down the fluting, pools at the feet and refracts
  // back up the piers before the coral-coloured answer in the windows.
  if(r>8.80 && p.y<4.86){
    float local=abs(fract(a*18./TAU)-.5);
    float shaft=bell(local*7.)*bell((r-10.58)*1.17);
    float foot=length(vec2(local*3.66,r-10.68));
    float t=uFront.w,amp=uCrown.z;
    float lag=.109*cos(lamp*TAU/9.);
    float descent=(t-.46-lag)*.78-(4.08-p.y)*.285;
    float up=(t-1.37-lag)*.83-(p.y-.51)*.272;
    float low=bell((t-1.94)*1.88);
    float ring=bell((foot-.68-.91*(t-1.58))*8.);
    float capital=smoothstep(2.38,3.75,p.y)*(1.-smoothstep(4.13,4.96,p.y));
    float arch=capital*bell((r-10.69)*2.4);
    float vein=.19+.52*cut+.36*rim+.41*spec+.17*key;
    float drip=shaft*lightTrail(descent,.54)*(1.-smoothstep(1.45,2.36,t));
    float returning=shaft*lightTrail(up,.44)*(1.-smoothstep(2.44,3.52,t));
    col+=amp*honey*(1.21*drip+.47*arch*bell((t-.94)*1.81))*vein;
    col+=amp*vec3(.112,1.,.804)*(1.04*returning*vein+low*(.37*shaft+.86*ring*bell((p.y-.48)*6.1)));
    col+=vec3(.46,.167,.998)*arch*vein*(.38*uCrown.x+.12*uVoice.w);
  }
  if(r>11.12){
    float f=smoothstep(11.12,13.23,r);
    col=mix(col,vec3(.012,.034,.097),.76*f);
    col+=vec3(.128,.057,.283)*(.21+.59*uCrown.x)*f;
  }
  float dist=length(cameraPosition-p);
  col=mix(col,vec3(.052,.125,.196),.43*smoothstep(8.,27.,dist));
  col*=.81+.19*smoothstep(-7.,6.,p.x);
  float reflectance=.78+.065*uVoice.z+.083*uRise.y+.082*uRise.z+.11*uCrown.y;
  if(id<3.5||id>8.5)col*=reflectance;
  if(id<.5||id>8.5){
    col*=.69+.31*smoothstep(.22,2.38,distance(p.xz,vec2(0.)));
    col+=vec3(.017,.038,.049)*bell((p.y-1.5)*.52)*(.36+.66*grain);
  }
  // Contact under the flared rim and alternating polished edges.
  if(r<2.23 && p.y<.84){
    float shadow=mix(.49,.90,(1.-smoothstep(.19,.52,p.y)));
    col*=mix(.76,1.,smoothstep(.06,.40,r-1.36))*shadow;
    if(id>.5 && id<1.5)col+=vec3(.95,.567,.194)*(.128+.177*cut+.14*key+.26*spec+.16*uRise.y);
    col+=ice*(.034+.14*uRise.x)*bell((p.y-.082)*8.);
  }
  col+=vec3(.063,.107,.149)*bell(length(p.xz)*.41)*(.43+.37*sky);
  if(r>11.52){
    // The last step and the back of the vault dissolve into the same
    // night water visible beyond them, including at a grazing angle.
    vec3 ray=normalize(p-cameraPosition);
    vec3 horizon=air(galaxy(ray),cameraPosition+69.*ray);
    vec3 shelf=air(col,p);
    float blend=smoothstep(11.52,13.92,r);
    gl_FragColor=vec4(soft(mix(shelf,horizon,blend)),1.);
    return;
  }
  gl_FragColor=vec4(soft(air(col,p)),1.);
}
`;
export const poolV=lib+water+`
varying vec3 vP; varying vec2 slope;
void main(){
  vec2 q=position.xz;
  float amp=.62+.38*uVoice.y+.37*uTouch.x;
  vec4 waves=waterWaveD(q,uTime,vec2(.92,.39),1.52,.013,1.36,.01)
            +waterWaveD(q,uTime,vec2(-.53,.98),.78,.007,1.36,.01);
  float d=length(q);
  float h=history(0.,d/11.).a;
  float front=(d-2.11-5.17*(uFront.w-.28));
  float impact=uRise.x*bell(front*.91);
  vP=vec3(q.x,amp*waves.x+.039*h+.064*impact*cos(front*5.),q.y);
  slope=waves.yz*amp-.102*impact*sin(front*5.)*q/max(.01,d);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
}`;
export const poolF=lib+water+`
// A ray refracted to the floor crosses a moving patch of focussed
// sunlight. Blend neighbouring cells in screen space at grazing angles.
vec2 causticNet(vec2 p,float t,float footprint){
  vec2 cell=floor(p),rel=fract(p);
  float near1=4.,near2=4.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 k=vec2(float(i),float(j));
    vec2 id=cell+k;
    vec2 phases=vec2(hash(id),hash(id+127.67))*TAU;
    vec2 site=k+.5+.264*sin(phases+vec2(.47,-.39)*t)-rel;
    float ds=dot(site,site);
    near2=min(near2,max(near1,ds));
    near1=min(near1,ds);
  }
  float d=sqrt(near2)-sqrt(near1);
  float aa=.045+footprint*.87;
  float beam=bell(d/aa)*.051/aa;
  return vec2(beam,.55*beam+.45*bell(d/(aa+.13)));
}
uniform mat4 uMirror; uniform sampler2D uReflection;
varying vec3 vP; varying vec2 slope;
void main(){
  vec2 p=vP.xz;
  float t=uTime,d=length(p),a=atan(p.x,-p.y);
  float px=max(length(fwidth(p)),.001);
  vec4 ripple=waterWaveD(p,t,vec2(-.62,.31),.37,.0031,1.36,px)+waterWaveD(p,t,vec2(.21,.93),.18,.0012,1.36,px);
  ripple+=waterWaveD(p,t*.82,vec2(.97,-.64),.132,.00071,1.36,px)
        +waterWaveD(p,t*.69,vec2(-.41,-.92),.091,.00036,1.36,px);
  // Two sets of capillary ripples cross the longer crests. The shortest
  // wavelengths are filtered as soon as a pixel covers them.
  vec2 flow=p+.035*vec2(sin(4.16*p.y+t),cos(5.23*p.x-t*.82));
  ripple+=waterWaveD(flow,t*.82,vec2(.71,.43),.073,.000296,1.36,px)
         +waterWaveD(flow,t*.65,vec2(.5,-.95),.043,.00013,1.36,px);
  float swell=history(1.,sat(d/8.)).a;
  vec2 G=slope*.74+.567*ripple.yz+.039*(vec2(noise2(p*7.+t*.46),noise2(p*6.9-.43*t))-.5);
  vec2 radial=p/max(d,.01);
  float echo=history(0.,sat((d-2.1)*.177)).a;
  float restoring=.042*echo*sin(17.1*d-t*5.23)*bell((d-4.27)*1.16);
  G+=radial*((.017+.041*swell)*sin(9.*d-t*3.14)+restoring);
  vec3 N=normalize(vec3(-G.x,1.,-G.y));
  vec3 V=normalize(cameraPosition-vP);
  float F=fresnelDielectric(dot(N,V),1.,1.333);
  vec3 T=refract(-V,N,1./1.333);
  float path=1.36/max(.14,-T.y);
  vec2 bed=p+T.xz*path;
  vec3 trans=beerTransmittance(vec3(1.72,.57,.393),path);
  float vein=strata(bed*1.31+vec2(.028,-.032)*t);
  float ridge=strata(bed*2.71+vec2(-.075,.047)*t+.34*vein);
  float curv=sat(.39+.48*sin(3.45*ridge+vein*12.+G.x*.71)+.14*ripple.w);
  vec2 bend=vec2(noise2(bed*2.4+.23*t),noise2(bed*2.16-.16*t))-.5;
  vec2 floorRay=bed*.94+.16*sin(bed.yx*5.2+vec2(-.62,.52)*t)+.39*bend;
  vec2 lens=causticNet(floorRay*1.29,t,px*1.62);
  vec2 lace=causticNet((floorRay+.062*bend)*2.32+6.,t*1.13,px*3.13);
  float feed=.46+.52*curv+.61*echo+.37*swell;
  float lines=(lens.x+.41*lace.x+.34*lace.y*lens.y)*feed;
  vec3 col=mix(vec3(.008,.039,.069),vec3(.013,.231,.281),vein*vein*1.7);
  col+=vec3(.016,.26,.278)*lens.y*feed;
  col+=vec3(.17,.72,.749)*lines*(.67+.38*uVoice.x+.68*uRise.x);
  col+=vec3(.13,.106,.037)*lace.x*lens.x;
  col=sqrt(col*col*trans+vec3(.001,.008,.017)*(1.-trans));
  vec4 mp=uMirror*vec4(vP,1.);
  vec2 uv=.5+.5*mp.xy/mp.w;
  // A broad reflection with a fine bent edge. Footprint-filtered
  // short waves break bright streaks without pixel-wide flicker.
  uv+=G*vec2(.071,.108);
  vec3 refl=texture2D(uReflection,clamp(uv,.002,.998)).rgb;
  vec2 spread=.65/vec2(textureSize(uReflection,0));
  vec3 penumbra=.5*(texture2D(uReflection,uv+spread).rgb+texture2D(uReflection,uv-spread).rgb);
  refl=mix(refl,penumbra,.35);
  float hot=smoothstep(.31,.87,max(refl.r,refl.b));
  col=sqrt(mix(col*col,refl*refl,min(.94,.253+.87*F+.355*hot)));
  col+=refl*.24*hot;
  vec3 R=reflect(-V,N);
  vec3 spec=normalize(vec3(-p.x,6.12,-p.y));
  float glint=pow(sat(dot(spec,R)),82.);
  col+=moon*glint*(.58+.47*uCrown.y);
  // Reflected lanterns lengthen toward the eye. Use the real lamp slots
  // rather than a panorama so the amber glints stay put on camera moves.
  vec2 up=R.xz/max(.07,R.y);
  vec2 hit=p+up*.865;
  float lamp=atan(hit.x,-hit.y)*18./TAU;
  float sector=floor(lamp);
  float glow=0.;
  if(R.y>.05&&cos((sector+.5)*TAU/18.)>=-.94 && mod(sector,3.)>=.5){
    float rim=length(hit)-8.96;
    float place=length(hit)*(fract(lamp)-.5)*TAU/18.;
    glow=(bell(rim*1.59)+.43*bell(rim*.63))*(bell(place*5.4)+.235*bell(place*2.1));
  }
  col+=vec3(1.,.658,.282)*glow*(.66+.73*uRise.y);
  float edgeLight=bell((length(p+up*5.36)-6.29)*4.);
  float gilding=pow(sat(.5+.5*cos(12.*atan(R.x,-R.z))),3.);
  col+=mix(honey,ice,uCrown.y)*edgeLight*(.053+.22*gilding)*smoothstep(.2,.6,R.y);
  float wink=sat(dot(R,spec));
  col+=moon*pow(wink,580.)*(.94+.87*uRise.w)+vec3(.097,.25,.25)*curv*pow(sat(F),.6);
  float inlay=pow(sat(.5-.5*cos(a*12.+G.y*.91)),8.);
  float alley=pow(sat(.5+.5*cos(a*12.+G.x*.78)),7.);
  float key=uRise.y*lightTrail(uFront.x-(9.02-d)/4.68,.39);
  float returning=uRise.x*lightTrail((uFront.w-.41)/.98-(8.86-d)/5.65,.20);
  float ring=d-2.11-5.17*(uFront.w-.28)+.056*ripple.x*24.;
  float outgoing=bell(ring*4.45)+.39*bell((ring+.51)*8.);
  col+=vec3(.05,.72,.945)*uRise.x*(outgoing+.34*bell(ring*1.15))*(.84+.51*lines);
  float ribbon=pow(sat(.5+.5*cos(a*12.+G.x+G.y)),26.);
  col+=vec3(.018,.399,1.26)*returning*(.61*alley+1.44*ribbon+.46*lines+.14);
  col+=vec3(.56,1.23,1.75)*ribbon*uRise.x*bell(((uFront.w-.41)/.98-(8.86-d)/5.65)*18.);
  col+=vec3(.09,.33,.45)*lines*echo*bell((d-3.)*1.2);
  col+=vec3(.91,.48,.116)*key*(.78*inlay+.37*curv+.09)*smoothstep(2.78,4.56,d);
  col+=ice*(lines+.34)*bell((d-3.88)*1.07)*uRise.z*.34;
  float contact=distance(vec2(0.),p);
  col*=.39+.61*smoothstep(1.83,2.81,contact);
  float root=bell((d-3.64+G.x*.5)*6.9);
  float front=history(1.,d*.103).a;
  float edge=bell((d-3.72+.053*sin(a*13.+t))*19.);
  float jet=bell((d-4.96)*3.1)*pow(sat(cos(a*12.)),13.)*step(.44,abs(a))*step(abs(a),1.72);
  float gold=history(sin(a)<0.?1.:2.,sat((9.-d)/5.6)).r;
  col+=vec3(.19,.96,1.)*((root*.227+edge*.106)*(1.24*front+1.38*uTouch.x)+.44*jet*(.44+uVoice.w));
  col+=ice*.19*bell((d-4.83)*5.)*swell+honey*gold*.25*bell((d-4.3)*4.);
  col*=.835+.214*uRise.x+.073*uRise.y-.05*uRise.z-.043*uCrown.y;
  col+=vec3(.082,.142,.194)*bell(p.x*.98)*(.36+.6*vein);
  // Low contact shadows tie the gold walks and foot to the pool.
  float angle=abs(fract(a*12./TAU)-.5)*TAU/12.;
  vec2 rel=vec2(d*sin(angle),max(0.,5.02-d*cos(angle)));
  float broad=.61+.22*bell((d-5.02)*1.26);
  float margin=length(rel)-broad;
  col*=mix(.55,1.,smoothstep(-.05,.255,margin+G.y*.14));
  float lap=margin+.61*G.y+.024*sin(d*22.+a*37.-t*2.8);
  float littoral=bell((lap-.044)*21.)+.41*bell((lap-.126)*36.);
  col+=ice*(.067+.44*lines+.21*curv+.32*echo)*littoral;
  col+=honey*bell((margin-.153)*5.12)*(.053+.17*curv+.19*uRise.y);
  gl_FragColor=vec4(soft(air(col,vP)),1.);
}`;

// Signed pressure, stain, and current are separate from the thin-film bands.
// The art at the bottom is only revealed when the four medallions unfold.
export const bowlF=lib+water+`
varying vec4 vCoat;
varying vec2 vDisk;
varying float vGain;
varying vec3 vLocal;
uniform sampler2D uField,uInk,uBell;
uniform vec4 uMusic,uLand[4],uLights[4],uTide;
uniform float uMemory,uHover,uPower;
uniform vec2 uCursor;
uniform vec3 uEye;
float relief(vec2 uv){
  vec4 f=texture2D(uField,uv),i=texture2D(uInk,uv);
  return (f.r-.502)*.24+f.g*.012+i.r*.053+uMemory*(f.b*.033+.03*i.b+.009*i.a);
}
float filament(float x,float w){return 1.-smoothstep(w,w+max(.00028,fwidth(x)*.82),abs(x));}
vec3 band(float d,float w,float k){
  float u=d/w;
  float line=filament(d,.00135);
  float facing=smoothstep(-.07,.25,u);
  float fringe=bell((u-.34)*5.8);
  vec3 shell=mix(vec3(.053,.35,.327),vec3(.563,.223,.347),.337+.29*sin(k+u*4.));
  vec3 col=bell((u-.47)*1.72)*(shell*1.12+fringe*vec3(.38,.224,.158)+facing*ice*.054);
  col+=vec3(1.,.705,.299)*(.42*bell(d*104.)+.84*line);
  return col;
}
void main(){
  vec3 V=normalize(uEye-vLocal);
  float f=vCoat.a;
  vec2 disk=vDisk;
  float r=length(disk),a=atan(disk.y,disk.x);
  float lt=uTime;
  if(f<-.001){
    vec3 n=normalize(cross(dFdx(vLocal),dFdy(vLocal)));
    vec3 refl=reflect(-V,n);
    float gr=strata(vec2(a*24.,vLocal.y*12.)+sin(vLocal.y*96.+a*21.));
    float cut=bell((refl.y-.19)*8.)+.55*bell((refl.y-.7)*7.);
    float light=bell((vLocal.x+.63)*4.)+.33*bell((vLocal.x-.71)*6.);
    vec3 metal=vCoat.rgb*(.56+.59*gr)+mix(vec3(.01,.053,.075),vec3(.11,.373,.46),gr*gr);
    metal+=vec3(.51,.37,.23)*cut*(.41+.6*light)+ice*.12*pow(sat(cos(a*80.)),4.);
    metal+=ice*(.09+.17*uRise.x+.15*uRise.z)*cut+honey*.42*uRise.y*light+moon*.083*uCrown.y;
    // Engine turning on the outer bezel catches tiny warm lines at a
    // grazing angle. Derivatives soften its fine pitch at a distance.
    float bound=smoothstep(-.092,-.076,vLocal.y)*(1.-smoothstep(.008,.022,vLocal.y));
    float z=(vLocal.y+.031)*58.;
    float spiral=sin(48.*a);
    float enamel=filament(z-spiral*1.46,.081)+filament(z+spiral*1.46,.081);
    metal*=1.-.23*bound;
    metal+=vec3(.62,.347,.082)*enamel*bound*sat(.96-.41*fwidth(z))*(.44+.38*cut);
    metal+=vec3(.48,.282,.114)*bell((vLocal.y+.08)*462.);
    metal+=honey*.25*light*(.17+cut)+vec3(.46,.64,.84)*.16*sat(n.y);
    gl_FragColor=vec4(soft(metal),1.);return;
  }
  vec2 uv=.5+.5*disk,d=vec2(.0068,0.);
  vec4 stain=texture2D(uInk,uv);
  vec2 grad=vec2(relief(uv+d)-relief(uv-d),relief(uv+d.yx)-relief(uv-d.yx))*33.;
  vec4 wave=waterWaveD(vLocal.xz,lt*.47,vec2(.82,-.64),.54,.0025,.17,.003)
      +waterWaveD(vLocal.xz,lt*.51,vec2(.31,.94),.22,.00085,.17,.003);
  float lensPixel=max(.001,length(fwidth(vLocal.xz)));
  vec4 film=waterWaveD(vLocal.xz,lt*.58,vec2(-.47,-.89),.086,.00037,.17,lensPixel)
          +waterWaveD(vLocal.xz,lt*.62,vec2(.88,.24),.053,.00019,.17,lensPixel);
  vec3 N=normalize(vec3(-grad.x-wave.y,1.,-grad.y-wave.z)+vec3(-film.y,0.,-film.z)*(.39+.57*uDrive.x));
  vec3 R=reflect(-V,N);
  float F=fresnelDielectric(dot(N,V),1.,1.333);
  float path=.143/max(.1,-refract(-V,N,1./1.333).y);
  vec3 trans=beerTransmittance(vec3(1.26,.91,.48),path);
  vec2 q=disk+grad*(.103+uMusic.x*.08)+wave.yz*.29;
  float s=length(q),ang=atan(q.y,q.x);
  float flow=uDrive.y;
  float opal=sin(ang*5.+s*18.-flow*1.3)+.62*sin(ang*9.-s*11.+flow*.81);
  float ripple=history(1.,s*.39).a;
  float b=s+.009*s*opal+.013*pow(s,3.)*sin(ang*18.+s*7.)+.023*ripple*s;
  float note=(uMusic.x*.43+uMusic.y*.59+uDrive.x*.51);
  b+=s*(sin(ang*7.+uVoice.w*3.)*.011*note+.013*uVoice.y*sin(s*18.-lt*4.));
  vec3 deep=vec3(.009,.04,.078)+vec3(.014,.063,.092)*strata(q*9.);
  vec3 col=deep;
  float phase=ang*2.+opal;
  col+=band(b-.055,.014,phase)*.58;
  col+=band(b-.128,.028,phase+1.)*.75;
  col+=band(b-.243-.014*uMusic.x,.046,phase)*.91;
  col+=band(b-.409-.03*uVoice.y,.067,phase+.7);
  col+=band(b-.614-.023*note,.079,phase+2.)*.93;
  col+=band(b-.825-.022*uVoice.y,.088,phase+1.3)*.91;
  float cell=sin(ang*49.+.67*sin(ang*9.+s*8.)+s*2.3);
  float links=filament(cell-.944*sin(s*17.+.27*opal),.038);
  col+=vec3(.495,.30,.117)*links*smoothstep(.16,.67,s)*(.71+.24*sin(ang*3.+1.));
  // Fine brass partitions tuck in at the crest of each band.
  float rib=ang*37.+.46*opal+.28*sin(ang*12.+s*27.);
  float loop=cos(32.*(b-.609));
  float edge=filament(sin(rib)-.9*loop,.023);
  col+=vec3(.354,.229,.131)*edge*smoothstep(.11,.57,s)*(.64+.25*sin(rib));
  float glint=pow(sat(cos(ang+2.29+.21*sin(s*13.+flow))),49.);
  float caustic=bell((s-.864)*22.)*(.43+uTide.x+.26*uMusic.z);
  col+=vec3(.04,1.,.87)*(.047*caustic+.074*ripple*bell((s-.88)*32.))*uPower;
  col+=vec3(.72,.99,.96)*(stain.g*.149+.057*stain.a*uMemory);
  col+=vec3(1.,.81,.6)*glint*(.21+.83*col.g);
  vec3 bellmetal=texture2D(uBell,clamp(.5+q*vec2(.5,-.5),.003,.997)).rgb;
  vec3 petals=vec3(.54,.42,.25)*bell(5.*(abs(cos(ang*6.))-.53-s*.23));
  col=mix(col,bellmetal*.88+petals*.46,clamp(f,0.,1.));
  vec3 env=galaxy(R)+vec3(.13,.29,.34)*sat(R.y);
  float window=bell((R.y-.86)*6.)*bell((R.x-.19)*3.25);
  env+=vec3(.84,.9,.98)*window*(.06+1.34*smoothstep(.51,.56,strata(R.xz*11.)));
  vec2 canopy=vLocal.xz+R.xz*1.89/max(.08,R.y);
  float glazing=bell((length(canopy)-2.02)*.68)*smoothstep(.17,.53,R.y);
  float cellLight=cos(atan(canopy.x,-canopy.y)*12.+.46*sin(length(canopy)*3.));
  env+=mix(vec3(.039,.32,.31),honey,pow(sat(cellLight),32.))*glazing*(.72+.32*uRise.w);
  float flash=pow(sat(dot(R,normalize(vec3(-.31,.49,-.83)))),112.);
  col=sqrt(mix(col*col*trans,env*env,min(.67,F*.73+.045+.067*uMusic.x)));
  col+=vec3(1.,.84,.61)*flash*(.29+.6*glint)+moon*.115*window;
  float wavelet=s-.068-2.74*uFront.w;
  col+=vec3(.065,.94,1.)*uRise.x*(bell(wavelet*14.)+.46*bell((wavelet+.22)*27.));
  col+=ice*.24*uCrown.y*window+honey*.139*uRise.y*bell((s-.85)*11.);
  col+=vCoat.rgb*.73;
  for(int i=0;i<4;i++){
    vec4 land=uLand[i],spark=uLights[i];
    col+=ice*land.w*bell((length(q-land.xy)-.025-.28*land.z)/(.012+.026*land.z))*.49;
    col+=honey*spark.z*bell(length(q-spark.xy)*9.);
  }
  col+=ice*.44*uHover*filament(length(disk-uCursor)-.038,.002);
  gl_FragColor=vec4(soft(col*vGain),1.);
}`;
// A luminous mote has a small point-spread core surrounded by a wide halo.
export const dustV=`
attribute vec4 tint;
attribute vec2 shape;
uniform float uPixels;
varying vec4 c; varying float style;
void main(){
  c=tint; style=shape.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=clamp(shape.x*uPixels/max(1.,gl_Position.w),1.22,256.);
}`;
export const dustF=`
varying vec4 c; varying float style;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  if(style>1.5&&style<2.5)p.x*=.69;
  float r=dot(p,p);
  if(r>1.)discard;
  float falloff=exp(-5.2*r);
  vec3 b=c.rgb*falloff;
  if(style<.5)b=b*.51+mix(c.rgb,vec3(1.),.49)*exp(-47.*r);
  if(style>3.5){
    float shaft=exp(-abs(p.x)*21.-abs(p.y)*2.39);
    b=c.rgb*(shaft+exp(-25.*r)*.54)+vec3(.965,.841,.99)*exp(-97.*r);
  }else if(style>2.5){
    float star=exp(-abs(p.x)*56.-abs(p.y)*4.)+exp(-abs(p.y)*56.-abs(p.x)*4.);
    b=c.rgb*(exp(-27.*r)+.16*falloff)+vec3(.91,.94,1.)*(.65*star+exp(-188.*r));
  }else if(style>1.5)b*=.36;
  // Screen blend adds each point into the remaining light capacity.
  vec3 e=b*c.w*(style>.5&&style<1.5?.81:1.12);
  gl_FragColor=vec4(1.-exp(-e),1.);
}`;
