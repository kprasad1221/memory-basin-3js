// The flower, split reed and cabochon repeat at three scales. Larger
// pieces are cut from stone. A metal bead covers each exposed joint.
import {tau,radial,bez,clamp,mix,V} from './masonry.mjs';
const gold=[1],jade=[2],slate=[0],shadow=[9],opal=[11],lamp=[7];
const pi=Math.PI;
const sin=Math.sin,cos=Math.cos;

// One continuous rim rounds the inner end of each walk. The straight
// approach is tangent to the half-round head, including the brass courses.
export function processionalWalk(g,a,lane){
  const width=t=>.535+.212*Math.exp(-(((t-1)*5.35)**2));
  const trace=(t,v=1,y=.148)=>radial(a,9.02-4*t,y,v*width(t));
  const rose=radial(a,5.02,.162);
  const inlay=(t,v=1)=>[4,lane,t,v];
  const sill=[
    [.078,-.24],[.078,.013],[.096,.036],[.1,.051],[.078,.072],
    [.046,.083],[.024,.101],[.074,.119],[.081,.145],[.057,.169],[.025,.18],[-.041,.18],[-.055,.157]
  ];
  const approach=(s,t,x=0,y=.162)=>radial(a,9.02-4*t,y,s*(width(t)+x));
  const nose=(t,x=0,y=.162)=>radial(a,5.02-(width(1)+x)*sin(pi*t),y,(width(1)+x)*cos(pi*t));
  g.grid(42,6,(t,v)=>trace(t,v*2-1,.155-.014*(2*v-1)**4),[0,0,.52]);
  g.grid(32,4,(t,v)=>radial(a,5.02-.747*v*sin(pi*t),.155-.014*v**4,.747*v*cos(pi*t)),[0,0,.52]);
  for(const s of [-1,1]){
    const edge=(t,x,y)=>approach(s,t,x,y);
    g.profile(edge,sill,slate,38);
    for(const [x,y,w,id] of [[.072,.081,.012,gold],[.07,.161,.01,gold],[-.057,.164,.012,jade]]){
      g.tube(t=>edge(t,x,y),w,id,36,5)
    }
    // Fine joints only in the slabs. The chased metal strips bridge them.
    for(let k=1;k<8;k++){
      const t=k/8;
      g.tube(u=>trace(t,.946*s*u,.155-.011*u**4),.005,shadow,5,4);
      g.bead(edge(t,.011,.182),.026,.014,.026,gold,6,4)
    }
    g.tube(t=>trace(t,.819*s,.157),.014,t=>inlay(t*.856,.74),48,6);
    g.tube(t=>trace(t,.766*s,.158),.005,gold,39,4);
    // Two intertwining stems. A very fine band of dark enamel is left
    // between their leaves and the bright outer rule.
    const stem=t=>trace(t*.892,s*(.361+.192*sin(5*pi*t-.31)-.073*cos(3*pi*t)),.167);
    g.tube(stem,t=>.012+.009*(1-t),t=>inlay(.76*t,.98),76,6);
    for(let j=0;j<4;j++){
      const t0=.05+.202*j;
      const co=t=>trace(.892*(t0+.168*t),s*(.361+.192*sin(5*pi*(t0+.168*t)-.31)-.073*cos(3*pi*(t0+.168*t))+
        (j%2?1:-1)*.247*sin(t*pi)),.162);
      g.tube(co,t=>.006+.005*sin(pi*t),gold,17,4);
    }
  }
  g.profile(nose,sill,slate,38);
  for(const [x,y,w,id] of [[.072,.081,.012,gold],[.07,.161,.01,gold],[-.056,.164,.012,jade]]){
    g.tube(t=>nose(t,x,y),w,id,38,5)
  }
  g.tube(t=>nose(t,-.135,.157),.014,t=>inlay(.876+.087*sin(t*pi),.74),46,6);
  for(let k=0;k<13;k++)g.bead(nose(k/12,.004,.182),.021,.016,.021,k%3===0?opal:gold,7,4);
  const flower=(t,r,y=.004)=>radial(a+t*tau,r,y).add(rose);
  g.tube(t=>flower(t,.369+.149*cos(t*tau*8)),.02,t=>inlay(.843+.093*cos(t*tau)),160,7);
  g.tube(t=>flower(t,.164),.018,inlay(.86),42,6);
  g.tube(t=>flower(t,.561),.008,gold,54,5);
  for(let k=0;k<8;k++){
    const b=(k+.5)/8;
    g.tube(t=>flower(b+.012*sin(pi*t),.263+.206*t),t=>.004+.01*sin(t*pi),gold,9,5);
    g.bead(flower(b,.497),.026,.016,.026,jade,7,4)
  }
  g.lathe([[.101,.001],[.103,.014],[.083,.033],[.003,.037]],gold,20,rose);
  g.bead(flower(0,0,.04),.066,.033,.066,opal,14,6)
}


// A turned dark-stone foot with overlapping chased leaves in the cove.
// The grooves continue under the basin so they read from water level.
export function vesselFoot(g){
  g.lathe([[.001,-.45],[1.81,-.45],[1.856,-.016],[1.891,.014],[1.91,.046],[1.91,.076],[1.887,.095],[1.802,.114],
    [1.815,.14],[1.806,.18],[1.748,.215],[1.711,.249],[1.61,.266],[1.57,.326],
    [1.507,.43],[1.512,.482],[1.544,.532],[1.59,.57],[1.681,.604],[1.857,.629],
    [1.946,.65],[2.015,.69],[2.046,.73],[2.046,.755],[2.04,.769],[1.962,.783],[.001,.783]],shadow,192);
  g.lathe([[1.903,.041],[1.933,.052],[1.934,.075],[1.917,.086],[1.869,.087]],jade,192);
  for(const [r,h,w,id=gold] of [[1.924,.038,.012],[1.92,.086,.013],[1.824,.135,.018],[1.794,.189,.021],
    [1.706,.242,.012],[1.53,.412,.012,jade],[1.529,.496,.014],[1.666,.594,.016],
    [1.906,.64,.018],[2.014,.689,.021],[2.045,.749,.015]])g.ring(r,h,w,id);
  // When the water rises, it reveals a brass compass under the bowl.
  for(const r of [.36,1.24,1.62,1.858,1.932])g.ring(r,.79,.011,gold);
  for(let k=0;k<24;k++){
    for(const s of [-1,1])g.tube(t=>radial(tau*(k+s*.475*sin(pi*t))/24,.35+1.49*t,.789),.009,k%2?gold:jade,14,5);
    g.bead(radial(tau*k/24,1.742,.791),.041,.012,.041,opal,7,4);
    const a=tau*k/24, half=tau/48;
    const form=(t,u,lift=0)=>{
      const h=.182+.439*t;
      const waist=1.526+.258*(1-t)**4+.215*t**5;
      const w=.90*sin(pi*t)**.72+.116;
      const depth=.022+.093*sin(pi*t)*(1-u*u)+.034*cos(pi*2*u)*sin(pi*t);
      return radial(a+half*u*w,waist+depth+lift,h)
    };
    g.grid(12,8,(t,u)=>form(t,u*2-1),k%2?slate:jade);
    for(const s of [-1,1])g.tube(t=>form(t,s,.018),t=>.009+.007*sin(pi*t),gold,16,6);
    g.tube(t=>form(t,0,.008),t=>.006+.016*sin(pi*t),gold,14,6);
    // Engraved, scalloped bridge between neighboring leaf tips.
    g.tube(t=>radial(a+half*(2*t-1),1.829+.014*sin(pi*t),.187-.066*sin(pi*t)),.009,gold,13,5);
    g.bead(radial(a,1.826,.176),.054,.049,.054,gold,12,6);
    g.bead(radial(a,1.867,.182),.034,.034,.034,opal);
    for(const s of [-1,1]){
      g.tube(t=>radial(a+s*t*half,1.80-.13*sin(pi*t),.61-.338*t),
        t=>.017+.031*sin(pi*t),k%2?gold:jade,15,7)
    }
  }
  return g.finish()
}


// One bay of the arcade. A fluted drum widens into the leaf capital.
// The arch stones spring from the edge of the abacus on either side.
export function arcade(g,a,da){
  const C=radial(a,10.68,0);
  const post=(section,mat=slate,flute=0,n=40)=>g.lathe(section,mat,n,C,flute);
  post([[.62,.41],[.62,.54],[.604,.58],[.557,.596],[.548,.653],[.483,.704],[.421,.788],[.409,.87]],shadow);
  post([[.411,.782],[.412,.89],[.392,1.04],[.341,1.73],[.344,1.91],[.37,2.04]],slate,.034,60);
  post([[.357,1.92],[.365,2.03],[.462,2.22],[.616,2.342],[.641,2.393],[.638,2.451],[.58,2.495],[.558,2.625],[.43,2.76],[.298,2.832],[.01,2.855]],shadow);
  for(const [y,r,d,h] of [[.557,.604,.041,.037],[.691,.502,.028,.023],[.808,.435,.037,.049],[.92,.412,.025,.018],
    [1.871,.365,.025,.024],[1.949,.376,.043,.046],[2.353,.621,.039,.035],[2.44,.628,.019,.018],[2.541,.545,.038,.027]]){
    post([[r-.012,y-h],[r+d*.72,y-h*.7],[r+d,y],[r+d*.68,y+h*.65],[r-.012,y+h]],gold,0,32)
  }
  for(let j=-3;j<=3;j++){
    const b=a+pi+j*tau/12;
    const upright=(t,h=0)=>radial(b,.448-.075*t+h,.87+t*1.035).add(C);
    g.tube(t=>upright(t),t=>.009+.009*sin(pi*t),j%2?gold:jade,8,5);
    // Each blade wraps outward from the neck. Turn its lip back into
    // the stone above so the gold appears to hold up the next course.
    const blade=(t,s,lift=0)=>radial(b+.27*s*(.23+.78*sin(t*pi)**.62),
      .401+.188*t+.104*t*t+.076*sin(pi*t)*(1-s*s)+lift,1.973+.405*t-.047*t*t*s*s).add(C);
    g.grid(8,5,(t,v)=>blade(t,v*2-1),j%2?slate:jade);
    g.tube(t=>blade(t,0,.011),t=>.012+.012*sin(t*pi),gold,10,5);
    g.bead(blade(.885,0,.011),.037,.049,.037,gold,7,4)
  }
  // Side elevation of the arch with an eased point at its apex.
  function arch(t,r=10.68,h=0){
    const v=2*t-1,u=Math.abs(v),y=2.36+1.94*Math.sqrt(Math.max(0,1-u*u))*(1-.135*u);
    return radial(a+da*t,r,y+h)
  }
  g.grid(48,3,(t,u)=>arch(t,10.706+.216*u,(4.98-arch(t).y)*u),shadow);
  g.grid(48,2,(t,u)=>arch(t,10.64+.56*u),shadow);
  for(const [r,h,w,c] of [[10.601,0,.173,slate],[10.435,-.04,.034,gold],[10.446,.049,.011,jade],
    [10.509,.329,.078,slate],[10.431,.343,.023,gold],[11.097,.009,.082,gold]]){
    g.tube(t=>arch(t,r,h),w,c,40,7)
  }
  // Individually chamfered voussoirs with recessed joints.
  const section=[[10.63,.075],[10.497,.1],[10.464,.136],[10.464,.257],[10.5,.313],[10.61,.336]];
  for(let j=0;j<13;j++){
    const t0=.057+.886*j/13;
    g.profile((t,r,h)=>arch(t0+.0015+.065*t,r+.049*Math.abs(t*2-1)**5,h),section,[0,0,.3+.28*(j%2),.68],5)
  }
  const mid=a+da*.5;
  g.tube(t=>radial(mid,10.42-.12*sin(pi*t),4.175+.595*t),t=>.036+.142*sin(pi*t)**1.6,gold,15,9);
  g.bead(radial(mid,10.19,4.46),.078,.126,.078,opal,10,7);
  // Inset lancets sit over the columns, framed by split vault ribs.
  for(const sign of [-1,1]){
    const v=bez(radial(a,10.23,2.37),radial(a,10.14,3.5),radial(a+sign*.11,10.17,4.72),radial(a,8.78,5.28));
    g.tube(v,t=>.043+.14*(1-t)**3,slate,20,7);
    g.tube(t=>v(t).add(radial(a,-.066,0,sign*.038)),.019,gold,20,5);
    const tear=t=>radial(a,10.251-.233*t,2.536+1.928*t,sign*.289*sin(pi*t)**1.55);
    g.tube(tear,t=>.014+.022*sin(pi*t),gold,18,6);
    g.grid(15,3,(t,u)=>tear(t).add(radial(a,.088*u,0,-sign*.289*sin(pi*t)**1.55*u)),jade)
  }
  g.bead(radial(a,10.006,3.53),.097,.297,.097,gold,10,8);
  g.bead(radial(a,9.947,3.52),.081,.193,.081,opal,10,7);
  const rib=(t,x=0,y=0)=>radial(a,10.63-4.31*t,4.76+.68*t+.112*sin(pi*t)+y,x);
  g.profile(rib,[[-.171,.077],[-.149,-.022],[-.056,-.058],[0,-.104],[.056,-.058],[.149,-.022],[.171,.077]],slate,24);
  for(const s of [-1,1])g.tube(t=>rib(t,s*.125,-.046),.022,gold,19,5);
  g.tube(t=>rib(t,0,-.099),.018,jade,19,5)
}

// Small pierced oil lamps. A hollow shell of bronze leaves casts a
// broken silhouette against each glass globe.
export function votive(g,a){
  const base=radial(a,8.97,0);
  const turn=(s,c=gold)=>g.lathe(s,c,26,base);
  turn([[.014,.116],[.267,.115],[.259,.178],[.211,.217],[.188,.274],[.136,.329],[.088,.413],[.08,.539],[.122,.601],[.203,.66],[.176,.702]],shadow);
  turn([[.258,.161],[.277,.19],[.259,.213],[.205,.224],[.172,.255]]);
  turn([[.151,.311],[.165,.34],[.11,.367],[.09,.43],[.124,.491],[.125,.52],[.099,.562]]);
  turn([[.067,.535],[.143,.6],[.21,.638],[.238,.67],[.231,.699],[.187,.715],[.13,.692]]);
  turn([[.086,.706],[.143,.737],[.16,.799],[.156,.883],[.114,.978],[.052,1.07],[.022,1.094]],lamp);
  for(let k=0;k<6;k++){
    const b=k*tau/6;
    const rib=(t,w=0,lift=0)=>radial(b+.52*w*sin(t*pi),.185+.055*sin(pi*t*1.58)-.116*t**3+lift,.668+.47*t).add(base);
    g.tube(t=>rib(t),t=>.009+.009*sin(pi*t),gold,14,5);
    for(const s of [-1,1])g.tube(t=>rib(.02+.64*t,s*.74*sin(pi*t),.007),.008,gold,11,4);
    g.tube(bez(radial(b,.224,.208).add(base),radial(b,.153,.29).add(base),
      radial(b,.083,.408).add(base),radial(b,.189,.642).add(base)),.012,gold,10,4);
  }
  turn([[.121,1.035],[.138,1.058],[.091,1.079],[.058,1.149],[.084,1.18],[.042,1.213],[.003,1.293]]);
  g.bead(radial(a,8.968,1.175),.058,.068,.058,opal)
}

// A slotted bridge carries the silk across the water. The narrow bed of
// jade keys is visible from the other side of the fan at water level.
export function fanFoot(g,az,width,core){
  const rail=(t,d=0,h=0)=>radial(az,5.007+d-.049*t*t,h,width*t);
  const molding=[[-.147,-.18],[-.143,.027],[-.11,.076],[-.115,.104],[-.078,.136],[.079,.136],[.111,.104],[.107,.071],[.151,.026],[.151,-.18]];
  g.profile((t,d,h)=>rail(2.09*t-1.045,d,h),molding,shadow,24);
  for(const side of [-1,1]){
    for(const [d,h,w] of [[.137,.044,.014],[.103,.093,.014],[.063,.14,.009]])
      g.tube(t=>rail(2.08*t-1.04,d*side,h),w,gold,22,6);
    const p=rail(side,0,0);
    g.lathe([[.139,-.045],[.142,.023],[.112,.06],[.092,.121],[.066,.149],[.073,.177],[.024,.206]],gold,16,p);
    g.bead(p.add(V(0,.206,0)),.049,.072,.049,opal)
  }
  for(let i=-8;i<=8;i++){
    const p=rail(i/8,-.008,.131);
    g.bead(p,.021,.048,.034,i%2?jade:gold,6,4)
  }
  g.lathe([[.018,-.218],[.079,-.131],[.054,-.036],[.091,.061],[.119,.106],[.065,.124],[.019,.114]],gold,26,core);
  g.bead(core,.071,.104,.071,opal,16,8);
  for(let k=0;k<6;k++)
    g.tube(t=>radial(k*tau/6,.076+.055*sin(t*pi),-.16+.258*t).add(core),.011,gold,10,5)
}
export function collar(g,a){
  const fringe=(r,h)=>radial(a,r,h);
  const p=fringe(6.348,5.258);
  g.lathe([[.04,-.163],[.114,-.119],[.212,-.067],[.212,-.039],[.191,-.023],[.247,.088],[.224,.126]],shadow,22,p);
  for(const [r,y,w] of [[.213,-.06,.015],[.199,-.012,.012],[.237,.071,.024]]){
    g.tube(t=>radial(t*tau,r,y).add(p),w,gold,26,5)
  }
  g.bead(fringe(6.138,5.236),.059,.078,.059,opal);
  for(const s of [-1,1]){
    g.tube(t=>radial(a,6.297-.064*sin(pi*t),5.217+.082*t,s*(.148+.294*t)),t=>.031-.022*t,gold,14,5)
  }
}

// A row of dark blue recesses sets the narrow gilded lip in relief.
export function cornice(g){
  g.lathe([[6.47,5.42],[6.408,5.282],[6.31,5.222],[6.21,5.21],[6.183,5.244],[6.183,5.36],[6.204,5.389],[6.218,5.464]],shadow,216);
  for(const [r,y,w,c] of [[6.197,5.218,.019,gold],[6.176,5.249,.01,gold],[6.169,5.369,.013,gold],[6.204,5.397,.017,jade],[6.192,5.419,.018,gold]])g.ring(r,y,w,c);
  for(let i=0;i<108;i++){
    const a=tau*i/108;
    g.tube(t=>radial(a+(t-.5)*tau/108,6.16,5.26+.093*sin(pi*t)**2),.01,gold,9,4);
    g.bead(radial(a,6.15,5.293),.028,.028,.028,i%3?jade:opal,6,4)
  }
  // The twelve sockets and bosses on the central light repeat the
  // division of the petals. Narrow, dark reveals separate the gold.
  for(const [r,h,w,c] of [[.725,6.403,.024,shadow],[.567,6.28,.039,shadow],[.541,6.266,.014,gold],[.313,6.13,.021,jade]])g.ring(r,h,w,c);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    g.tube(t=>radial(a+(t-.5)*tau/12,.677-.088*sin(pi*t),6.37-.141*sin(pi*t)),.018,gold,18,6);
    g.bead(radial(a,.659,6.304),.052,.072,.052,opal,11,7)
  }
  g.lathe([[.012,5.794],[.085,5.872],[.107,5.939],[.079,6.03],[.012,6.064]],lamp,26);
  g.ring(.084,5.892,.012,gold);
}
