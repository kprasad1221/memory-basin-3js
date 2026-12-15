// Contact is measured in real seconds. The score, hover and replay can light
// the existing material, but only a human can change its form.
export const clamp=x=>Math.min(1,Math.max(0,x));
export const fade=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
export const gauss=x=>Math.exp(-x*x);
export const phases=['','I · Ripple','II · Currents','III · Unfolding','IV · Bell Vault','V · Jellyfish bloom'];
export class Bloom {
  constructor(){ this.select(0); }
  select(look){
    this.look=look;this.charge=this.idle=this.time=this.age=this.kick=0;
    this.riseTo=0;this.contact=null;this.origin={x:0,z:0};this.refresh();
  }
  press(p,hold=true){
    if(!this.charge)this.age=0;
    this.origin=p;this.contact=hold?p:this.contact;
    this.charge=Math.min(9,this.charge+.54);
    this.kick=1;this.idle=0;this.refresh();
  }
  awaken(stage){
    this.riseTo=Math.max(this.riseTo,stage===2?8.55:3.83);
    this.idle=0;
  }
  move(p){
    if(p&&this.contact){
      const d=Math.min(.22,Math.hypot(p.x-this.contact.x,p.z-this.contact.z));
      this.charge=Math.min(9,this.charge+.37*d);
    }
    this.contact=p;
    if(p)this.origin=p;
  }
  lift(){this.contact=null;}
  step(dt,visiting=false){
    this.time+=dt;
    if(this.riseTo>0){
      this.charge=Math.max(this.charge,Math.min(this.riseTo,this.charge+dt*4.75));
      if(this.charge>=this.riseTo)this.riseTo=0;
    }
    this.kick*=Math.exp(-dt*3.2);
    if(this.charge)this.age+=dt;
    if(this.contact){
      this.idle=0;this.charge=Math.min(9,this.charge+dt);
    }else if(!visiting){
      this.idle+=dt;
      if(this.idle>6.5)this.charge=Math.max(0,this.charge-Math.min(dt,this.idle-6.5)*.74);
    }
    this.refresh();
  }
  refresh(){
    const q=this.charge;
    this.level=q===0?0:q<1.7?1:q<3.45?2:q<5.65?3:q<8?4:5;
    this.threads=fade(1.36,2.33,q);
    this.arch=fade(2.3,3.8,q);
    this.fold=this.look||fade(3,5.9,q);
    this.choir=fade(5.1,6.6,q);
    this.crown=fade(7.05,8.95,q);
    this.force=.16+.84*fade(.7,6.4,q);
    // First wave goes out from the hand. Further waves take five seconds
    // to cross the pool, pick out the quays and fork towards the ceiling.
    const f=this.phase=(this.age-.97)/5.12;
    this.wheel=f-Math.floor(f);
    const t=this.wheel*5.12;
    this.water=this.threads*(.17+.83*gauss((t-.62)/.57)+.47*gauss((t-4.98)/.26));
    this.gold=this.threads*(.10+.9*gauss((t-1.64)/.68));
    this.fork=this.arch*(.1+.90*gauss((t-3.13)/.99));
    this.vault=this.arch*(.12+.88*gauss((t-4.32)/.59));
    this.rose=this.choir*fade(-.35,.81,Math.sin(this.time*1.68+.8));
  }
  get active(){return !!(this.charge||this.look);}
  head(kind){return kind?(this.wheel*5.12-2.02)/1.74:(this.wheel*5.12-.87)/1.06;}
  trace(kind,u){
    const k=kind?this.fork:this.gold;
    return k*(.19+gauss((u-this.head(kind))*(kind?4.8:3.35)));
  }
}
