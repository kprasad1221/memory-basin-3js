import {clamp,fade,gauss} from './bloom.mjs';
import {WATER_HEIGHT,WATER_RADIUS} from './materials.mjs';
const TAU=2*Math.PI;
export const sinEye=2.127/Math.hypot(2.127,4),cosEye=4/Math.hypot(2.127,4);
// Section through the foot, its doubled bevel, the fluted glass band,
// a rolled gold lip and the inward return to the water. Last column is
// the reduced section of the pendant edge when the vault is fully open.
const moulding=[
  [.78,-.122,0,.022],[.816,-.127,1,.020],[.834,-.126,2,.019],[.848,-.118,1,.018],
  [.853,-.11,0,.017],[.862,-.108,1,.019],[.879,-.104,2,.024],[.884,-.097,1,.027],
  [.887,-.084,0,.031],[.898,-.078,3,.032],[.935,-.064,3,.039],[.957,-.033,3,.049],
  [.97,-.002,3,.059],[.974,.018,3,.067],[.975,.022,0,.069],
  [.981,.029,1,.072],[.987,.032,2,.075],[.99,.037,1,.081],[.986,.044,0,.083],
  [.991,.047,1,.086],[.998,.055,2,.088],[1,.069,1,.092],[.997,.077,2,.097],
  [.991,.082,1,.098],[.979,.083,0,.097],[.975,.081,2,.096],[.971,.078,1,.093],
  [.968,.074,3,.089],[.966,.066,0,.083],[.963,.061,2,.075],[.956,.048,1,.06],
  [.945,.021,0,.043]
];
const mix=(a,b,t)=>a+t*(b-a);
const heat=(x)=>Math.max(0,x)**8;
const sector=(a,n)=>.5+.5*Math.cos(a*n);
export class Vessel {
  constructor(field,compact=false){
    this.field=field;
    this.sides=compact?192:320;this.rings=compact?57:93;
    const n=this.sides,r=this.rings;
    this.count=(r+1+moulding.length)*n;
    this.pos=new Float32Array(this.count*3);
    this.screen=new Float32Array(this.count*3);
    this.uv=new Float32Array(this.count*2);
    this.coat=new Float32Array(this.count*4);
    this.gain=new Float32Array(this.count);
    const faces=[];
    this.constants=new Float32Array(this.count*6);
    this.wave=new Float32Array((r+1)*5);
    const g=field.size,h=field.ink.n;
    this.columns=[];
    for(let j=0;j<n;j++){
      const a=j*TAU/n,x=Math.cos(a),z=Math.sin(a);
      const rib=sector(a,32),groove=sector(a,96);
      this.columns.push({a,x,z,rib,groove,facet:sector(a,16),
        natural:.005*Math.cos(7*a+.25)+.003*Math.sin(5*a-.6),
        lamp:heat(Math.cos(a+2.4))+.53*heat(Math.cos(a-.89)),
        sector:Math.round(a*4/TAU)%4,gem:Math.pow(rib,5),chisel:sector(a,64)});
    }
    for(let k=0;k<r+1+moulding.length;k++)for(let j=0;j<n;j++){
      const i=k*n+j,other=k*n+(j+1)%n;
      const {x,z}=this.columns[j];
      this.uv[i*2]=x*Math.min(1,k/r);this.uv[i*2+1]=z*Math.min(1,k/r);
      if(k<=r){
        const radius=k/r,u=x*radius,v=z*radius,offset=i*6;
        const params=this.constants;
        params[offset]=Math.round((v*.5+.5)*(g-1))*g+Math.round((u*.5+.5)*(g-1));
        params[offset+1]=(Math.round((v*.5+.5)*(h-1))*h+Math.round((u*.5+.5)*(h-1)))*4;
        params[offset+2]=clamp(1-(((Math.max(Math.abs(u),Math.abs(v))-.572)/.214)**2+Math.min(u*u,v*v)/.064));
        params[offset+3]=.005*Math.sin(radius*30+this.columns[j].rib*radius)*radius;
        params[offset+4]=fade(.36,1,radius);
        params[offset+5]=1-fade(.924,1,radius);
      }
      if(k===r||i+n>=this.count)continue;
      faces.push(i,other,i+n,other,other+n,i+n);
    }
    this.index=new Uint16Array(faces);
    this.waterCount=6*r*n;
    this.sites=Array.from({length:32},()=>({}));
    this.tilt=this.turn=0;
  }
  update(memory,hover){
    const field=this.field,tide=field.tide,b=tide.bloom,t=b.time;
    const m=b.fold,n=this.sides,rings=this.rings;
    const map=field.ink.map,params=this.constants,wave=this.wave;
    this.turn+=.145*((hover?.x||0)*.108+.021*m*Math.sin(t*.82)-this.turn);
    this.tilt+=.145*((hover?.z||0)*.069-.036*m-this.tilt);
    const ct=this.ct=Math.cos(this.turn),st=this.st=Math.sin(this.turn);
    const cy=this.cy=Math.cos(this.tilt),sy=this.sy=Math.sin(this.tilt);
    const swell=tide.low*.021+.009*Math.sin(t*2.19);
    const R=this.scale=1-m*(.029+swell*.4);
    const coat=this.coat,gain=this.gain,pos=this.pos,scr=this.screen;
    const chase=t*2.69+tide.flow*.60;
    const past=fade(.09,.25,b.charge);
    const beat=b.threads*(.52+.48*tide.pulse);
    const rose=b.rose;
    const touchRadius=Math.min(.6,-Math.log(Math.max(.01,b.kick))*.155);
    const spoke=Array.from({length:4},(_,k)=>b.choir*heat(Math.cos(t*2.18-k*Math.PI*.5))+.25*b.crown);
    const brighten=.7+.30*Math.min(1.22,tide.power);
    const clock=b.age*.57+.073*tide.flow,radial=clock-Math.floor(clock);
    for(let k=0;k<=rings;k++){
      const r=k/rings,i=5*k;
      wave[i]=fade(.267,.323,r);
      wave[i+1]=gauss((r-.326)*68);
      wave[i+2]=.034*Math.sin(Math.PI*(r-.26)/.81);
      wave[i+3]=gauss((r-radial*1.19)*19)*Math.sin(Math.PI*radial);
      wave[i+4]=fade(r-.09,r+.09,m*1.28-.112);
    }
    // Transform the actual vertices and cache exactly that projection for
    // touch intersection and for the software depth buffer.
    for(let j=0;j<n;j++){
      const c=this.columns[j],{x,z,a,rib,natural,gem,groove}=c;
      const edge=m*(.010-.033*gem+.004*Math.cos(8*a+t*.86));
      const lamp=heat(Math.cos(a*2.-chase*.75));
      const hit=beat*lamp;
      const ornaments=b.threads*(.22+.65*lamp+.18*tide.pulse)+b.crown*.3;
      const outside=1+natural*(1-m)+edge;
      const skirt=m*(.052+.009*rib-.041*gem+swell+.005*Math.sin(4*a+t*2));
      const raking=.18+.71*c.lamp+.38*groove+.08*lamp*past;
      const glint=.53+.46*Math.sin(9*a+chase*.49);
      const face=.13+.78*groove+.09*c.facet;
      const az=c.sector;
      for(let k=0;k<=rings+moulding.length;k++){
        const i=k*n+j,ci=4*i,pi=3*i;
        let dist,y;
        if(k<=rings){
          const r=k/rings,off=6*i,idx=5*k;
          const norm=params[off+4];
          dist=r*WATER_RADIUS*R*(1+(outside-1)*norm);
          const q=params[off],si=params[off+1];
          const pressure=.142*field.height[q]+.012*field.wet[q]+.027*memory*field.residue[q]+.054*map[si]+.027*memory*map[si+2];
          const well=wave[idx],rim=wave[idx+1],jewel=m*params[off+2];
          const fold=m*well*(wave[idx+2]+.006*rib+.024*rim+swell*.37);
          const ring=wave[idx+3],dye=wave[idx+4],front=4*dye*(1-dye),push=params[off+5];
          // A single, low caustic radiates from the actual press. Its
          // height and colour share the same crest on the moving surface.
          let touch=0;
          if(b.kick>.033){
            const dx=x*r-b.origin.x,dz=z*r-b.origin.z;
            touch=b.kick*gauss((Math.sqrt(dx*dx+dz*dz)-touchRadius)*34);
          }
          const flare=jewel*(.15+spoke[az]+.17*tide.pulse);
          y=WATER_HEIGHT+norm*skirt+fold-.077*m*(1-well)+.021*jewel
            +push*(pressure*(1-.76*m)+params[off+3]+.012*front+.012*ring*b.threads+.014*touch);
          const caustic=ring*beat*(.29+.56*m*gem);
          const ray=well*m*gem*beat*(.033+.22*lamp);
          const solar=brighten*(front*.46+.23*rim*ornaments+caustic+ray);
          const ice=brighten*(.18*front+.08*norm*hit+flare*.42+.48*touch);
          const abyss=(1-well)*m;
          const reflection=abyss*(.1+.06*Math.sin(r*110.-t*2)+.24*rib*r);
          coat[ci]=solar+ice*(.10+.99*rose)+reflection*.18;
          coat[ci+1]=solar*.71+ice*(.94-.48*rose)+reflection*.47;
          coat[ci+2]=solar*.34+ice+reflection*.8;
          coat[ci+3]=dye;gain[i]=1-.62*abyss-.074*m+.13*fold+.032*gem*m;
        }else{
          const l=k-rings-1,[rd,height,metal,thin]=moulding[l];
          const glass=metal===3;
          dist=(mix(rd,.968+(rd-.955)*.68,m)+(glass?.006*(groove-.5):0))*R*outside;
          y=mix(height,thin,m)+skirt;
          // Chased bronze on convex bands, a darker, cut glass waist.
          const roll=metal===2?1.15:metal===1?.58:metal===3?.17:.066;
          const bronze=roll*raking*(.55+.14*glint+.21*face+.22*m);
          const opal=(glass?.74:metal===0?.27:.065)*face*(.54+.25*c.lamp+.23*m);
          const edgeGlow=brighten*(.32*hit+.10*ornaments+.11*tide.pulse)*(glass?gem:(metal===2?1:.19));
          coat[ci]=.019+bronze*.98+opal*.05+edgeGlow;
          coat[ci+1]=.035+bronze*.76+opal*.34+edgeGlow*.7;
          coat[ci+2]=.048+bronze*.46+opal*.47+edgeGlow*.31;
          coat[ci+3]=-1;gain[i]=0;
        }
        const X=dist*(ct*x-st*z),Z=dist*(st*x+ct*z);
        pos[pi]=X;pos[pi+1]=y*cy-Z*sy;pos[pi+2]=Z*cy+y*sy;
        scr[pi]=X;scr[pi+1]=sinEye*pos[pi+2]-cosEye*(pos[pi+1]+.017);
        scr[pi+2]=cosEye*pos[pi+2]+sinEye*pos[pi+1];
        if(k===rings+23&&j%(n/32)===0){
          const s=this.sites[j/(n/32)];
          s.x=pos[pi];s.y=pos[pi+1];s.z=pos[pi+2];s.fire=ornaments;
        }
      }
    }
  }
  // Return the frontmost triangle's undeformed water coordinates. Include
  // the raised rim, clamping contact just inside the numerical wave grid.
  pick(x,y){
    const s=this.screen,ix=this.index,uv=this.uv;
    let depth=-Infinity,point=null;
    for(let j=0;j<ix.length;j+=3){
      const a=3*ix[j],b=3*ix[j+1],c=3*ix[j+2];
      if(x<Math.min(s[a],s[b],s[c])||x>Math.max(s[a],s[b],s[c])
        ||y<Math.min(s[a+1],s[b+1],s[c+1])||y>Math.max(s[a+1],s[b+1],s[c+1]))continue;
      const dx=x-s[a],dy=y-s[a+1],bx=s[b]-s[a],by=s[b+1]-s[a+1],cx=s[c]-s[a],cy=s[c+1]-s[a+1];
      const det=bx*cy-by*cx;if(Math.abs(det)<1e-12)continue;
      const u=(dx*cy-dy*cx)/det,v=(bx*dy-by*dx)/det,w=1-u-v;
      if(u<-.00001||v<-.00001||w<-.00001)continue;
      const d=w*s[a+2]+u*s[b+2]+v*s[c+2];
      if(d<=depth)continue;
      depth=d;
      const l=ix[j]*2,m=ix[j+1]*2,n=ix[j+2]*2;
      const X=w*uv[l]+u*uv[m]+v*uv[n],Z=w*uv[l+1]+u*uv[m+1]+v*uv[n+1];
      const r=Math.max(1,Math.hypot(X,Z)/.935);
      point={x:X/r,z:Z/r};
    }
    return point;
  }
  sample(r,a,result){
    const j=((Math.round(a*this.sides/TAU)%this.sides)+this.sides)%this.sides;
    const i=3*(Math.round(clamp(r)*this.rings)*this.sides+j);
    result.x=this.pos[i];result.y=this.pos[i+1];result.z=this.pos[i+2];return result;
  }
  particles(emit){
    const m=this.field.tide.bloom.fold,at={};
    return (x,y,z,e,size,tint,layer=0)=>{
      const r=Math.sqrt(x*x+z*z)/.956;
      this.sample(r,Math.atan2(z,x),at);
      const lift=y-WATER_HEIGHT,over=Math.max(1,r);
      const height=at.y+lift*(1-.42*m);
      const atten=1-.68*m-(layer===3?.12*m:0);
      emit(at.x*over,height,at.z*over,e*atten,size*(1-.24*m),tint,layer);
    };
  }
}
