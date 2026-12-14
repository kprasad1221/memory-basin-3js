import {fade,gauss,clamp} from './bloom.mjs';
const TAU=2*Math.PI,fract=x=>x-Math.floor(x);
const brass=[1,.67,.29],milk=[.97,1,.97],foam=[.23,.87,1],pink=[1,.46,.71];
const places=[
  // Rest positions in the pool's coordinate system, from the opening out.
  [-.055,.128,.015,.073,-.18],[.085,.205,-.016,.054,.2],
  [-.355,.785,-.148,.112,-.34],[.278,.84,-.086,.135,.24],
  [-.68,.49,-.32,.083,-.4],[.652,.46,-.39,.091,.50],
  [.004,.584,-.217,.06,.02],[-.89,.69,-.13,.112,.39],
  [.912,.68,-.11,.104,-.32],[-.51,.83,-.20,.054,.27],
  [.58,.756,-.31,.053,-.41],[-.855,.20,-.52,.053,-.35],
  [.845,.23,-.50,.06,.13],[.166,.52,-.17,.038,.39],[-.167,.425,-.11,.043,-.38]
];
const tau=TAU;
const rings=[[0,.74,.55],[.2,.727,.48],[.4,.68,.37],[.59,.597,.29],[.75,.484,.25],
  [.87,.34,.23],[.95,.2,.24],[.991,.098,.37],[1,.03,.72],[.99,0,.99],[.94,-.031,.9],
  [.884,.012,.54],[.827,.088,.31],[.71,.19,.16],[.39,.28,.14],[0,.28,.21]];
// Bells, transparent oral arms, hairline filaments and the gold fringe share
// one dynamic mesh. The shell contracts before each swimming stroke and the
// downstream ends of the streamers follow with an increasing phase lag.
export class School{
  constructor(){
    this.positions=new Float32Array(3*44500);
    this.rgba=new Float32Array(4*44500);
    this.faces=new Uint16Array(6*44500);
    this.count=this.vertices=0;this.animals=0;
  }
  put(x,y,z,r,g,b,a){
    const i=this.vertices++,p=3*i,q=4*i;
    const v=this.positions,c=this.rgba;
    v[p]=x;v[p+1]=y;v[p+2]=z;c[q]=r;c[q+1]=g;c[q+2]=b;c[q+3]=a;
  }
  quad(a,b,c,d){
    const i=this.count,s=this.faces;
    s[i]=a;s[i+1]=b;s[i+2]=c;s[i+3]=c;s[i+4]=b;s[i+5]=d;
    this.count=i+6;
  }
  ribbon(x,y,z,dx,dy,dz,r,g,b,a,step){
    this.put(x-dx,y-dy,z-dz,r,g,b,a);
    this.put(x+dx,y+dy,z+dz,r,g,b,a);
    const i=this.vertices;
    if(step)this.quad(i-4,i-3,i-2,i-1);
  }
  update(body,emit){
    const tide=body.field.tide,b=tide.bloom,t=b.time;
    this.count=this.vertices=this.animals=0;
    const pwr=emit?tide.power:0;
    const sample={};
    // Diamanté lights start at the lip, chase in pairs, then sweep radially
    // along the ribs. These remain tied to the 3D surface at every tilt.
    if(b.threads>0||b.fold){
      for(let j=0;j<32;j++){
        const a=TAU*j/32,s=body.sites[j],x=s.x,y=s.y,z=s.z;
        const u=fract(.57*b.age+.073*tide.flow);
        const edge=gauss((u-.8)*8);
        const lamp=(s.fire+edge*b.threads*.92+.15*b.fold)*(1+.35*tide.pulse);
        if(pwr){
          emit(x,y+.009,z,pwr*lamp*.99,9+lamp*10,brass);
          emit(x,y+.01,z,pwr*lamp*.24,39+lamp*18,brass);
          if(b.fold>0){
            const pulse=Math.sin(u*Math.PI);
            body.sample(.31+.675*u,a,sample);
            const strength=pwr*b.fold*pulse*(.53+.67*b.choir);
            emit(sample.x,sample.y+.014,sample.z,strength,10+pulse*7,brass);
            emit(sample.x,sample.y+.016,sample.z,strength*.22,35,brass);
          }
        }
        if(b.fold<=.001)continue;
        // Gilded spines with a finer, drifting curtain between them.
        const side=Math.cos(a);
        for(let k=-1;k<=1;k++){
          const length=b.fold*(k===0?.187+.111*(j%4===0):.084+.04*Math.sin(7*j+k));
          for(let l=0;l<=10;l++){
            const f=l/10,tip=f*f;
            const X=x+.042*k*f*Math.sin(a)+side*f*.025+.015*tip*Math.sin(j+t*2+f*3);
            const Z=z-.042*k*f*side+.033*f*Math.sin(a);
            const width=(k===0?.0036:.0017)*(1.-f*.75);
            this.ribbon(X,y-length*f,Z,width,0,0,1,.72+.21*lamp,.4+.33*lamp,
              b.fold*(k===0?.91:.6)*(1-.8*tip),l);
          }
        }
      }
      if(pwr)for(let k=0;k<4;k++){
        const a=k*TAU/4,light=(.25+.75*Math.max(0,Math.cos(2.18*t-a))**8)*b.choir;
        body.sample(.57,a,sample);
        emit(sample.x,sample.y+.018,sample.z,light*pwr*.62,68,b.rose>.45?pink:foam);
      }
    }
    if(!b.choir&&!b.look)return;
    for(let i=0;i<places.length;i++){
      const [x,y,z,size,angle]=places[i];
      const first=i<2?Math.max(b.look,fade(5.05+i*.24,5.95+i*.24,b.charge)):
        fade(5.85+.191*(i-2),6.68+.184*(i-2),b.charge);
      if(first<.001)continue;
      const phase=2.93*t+i*4.32;
      const swim=Math.sin(phase),beat=tide.resonance.value(i%4,.67,2);
      const breath=.10*swim+.089*beat;
      const spread=i<2?1:fade(.03,1,first);
      const X=spread*(x+.29*size*Math.sin(.9*t+2*i));
      const Y=.012+first*(y+.20*size*swim+.22*size*beat+.26*size*Math.sin(.86*t+i));
      const Z=z*spread-.19*size*Math.cos(t+i*1.94);
      const tilt=angle+.086*Math.sin(t*1.86+i),cs=Math.cos(tilt),sn=Math.sin(tilt);
      const s=size*(.45+.55*first);
      const voice=clamp(.11+.92*beat+.8*Math.max(0,Math.cos(2.18*t-i*TAU/4))**6+.31*b.crown);
      const rose=b.rose*(.72+.28*Math.cos(i));
      const R=.31+.53*rose+.29*voice,G=.83-.46*rose+.18*voice,B=1-.20*rose;
      const alpha=first*(.80+.17*voice);
      this.animals++;
      if(pwr){
        emit(X,Y+s*.3,Z,.14*alpha*pwr*(.67+voice),33+s*336,rose>.52?pink:foam);
        emit(X,Y+s*.29,Z,.52*alpha*pwr,10+s*74,milk);
      }
      // Trailing ribbons twist and taper in 3D, retaining their attachment
      // as the rim contracts. The three wider ones are pleated.
      for(let strand=0;strand<11;strand++){
        const a=strand*tau/11,lace=strand%4===0,k=lace?.17:.66;
        const len=lace?1.99+strand*.089:1.42+.72*Math.cos(a*4);
        for(let j=0;j<=23;j++){
          const f=j/23,lag=a-phase*.73+f*8.2;
          const w=lace?.057+.118*Math.sin(f*3.14):.023;
          const wriggle=Math.cos(4*lag);
          const dx=s*(k*Math.cos(a)*(1-f*.56)+f*(.26*Math.sin(lag)+.085*wriggle)+f*f*.43*Math.sin(phase*.44));
          const dy=s*((lace?.25:.117)-f*len*(1-.15*Math.sin(phase-f*2)));
          const dz=s*(Math.sin(a)*k+.23*f*Math.cos(lag));
          const thick=s*w*(1-.74*f*f);
          const ripple=lace?.52+.38*wriggle:.3;
          this.ribbon(X+dx*cs-dy*sn,Y+dx*sn+dy*cs,Z+dz,
            thick*(.67+.48*Math.cos(2.15*lag)),thick*.33*Math.sin(lag),thick*Math.sin(lag*2.8),
            R+ripple*.77,G+.25*ripple,B,alpha*(lace?.88:.65)*(1-.84*f*f),j);
        }
      }
      // Four interior luminous loops under each transparent cap.
      for(let n=0;n<4;n++){
        const a=n*tau/4+t*.15;
        for(let j=0;j<=18;j++){
          const l=j*tau/18;
          const dx=s*(.225*Math.cos(a)+.14*Math.cos(l)),dz=s*(.225*Math.sin(a)+.139*Math.sin(l));
          this.ribbon(X+cs*dx-sn*s*.26,Y+sn*dx+cs*s*.26,Z+dz,
            .035*s*Math.cos(l),.018*s*Math.sin(l),.035*s*Math.sin(l),1,.86,.59,alpha,j);
        }
      }
      const slices=48;
      for(let k=rings.length-1;k>=0;k--){
        const [radius,height,opacity]=rings[k];
        const base=this.vertices;
        for(let j=0;j<slices;j++){
          const a=j*tau/slices,rib=j%4===0?1:.04;
          const arc=radius*(1-breath+.021*Math.cos(12*a)*radius);
          const dx=s*arc*Math.cos(a);
          const dy=s*(height*(1+.85*breath)+.052*Math.cos(12*a)*radius**4);
          const dz=s*arc*Math.sin(a);
          const rim=gauss((k-9)/1.28),shine=gauss((k-3)/2.2)*Math.max(0,Math.cos(a+2))**4;
          const light=rim*.56+rib*.21+.63*shine;
          const value=.76+.18*voice;
          this.put(X+dx*cs-dy*sn,Y+dx*sn+dy*cs,Z+dz,R*value+light+.32*rim,
            G*value+light+.13*rim,B*value+.69*light,alpha*clamp(opacity+.33*rib+shine*.5));
          if(k<rings.length-1){
            const v=base+j,w=base+(j+1)%slices;
            this.quad(v-slices,w-slices,v,w);
          }
        }
      }
    }
  }
}
