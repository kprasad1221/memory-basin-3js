// The five-second response is carried by one actual note. Other notes
// keep their shorter, independent per-lane replies while it is in flight.
import {fade,gauss,clamp} from '../bloom.mjs';
export const crossing=5.28;
export function procession(r){
  const e=r.carrier;
  const t=e?r.time-e.t:crossing;
  const gain=e && t>=0 && t<crossing ? (r.scale??1)*e.strength*fade(0,.16,t)*(1-fade(4.59,crossing,t)):0;
  const water=gain*gauss((t-.78)/.64);
  const gold=gain*fade(.87,1.45,t)*(1-fade(2.48,3.86,t));
  const glass=gain*fade(1.88,2.46,t)*(1-fade(3.74,4.72,t));
  const roof=gain*fade(1.04,2.31,t);
  const dawn=roof*fade(3.16,4.55,t);
  const violet=roof*(1-fade(2.41,3.88,t));
  const arrival=[(t-.93)/1.25,(t-1.97)/1.78,(t-3.27)/1.23];
  return {t,gain,water,gold,glass,roof,dawn,violet,arrival};
}
// A fine leading edge, a longer tail and the after-light left in the metal.
export function passing(z,width=.105){
  return .88*gauss(z/width)+.46*fade(-.12,0,z)*(1-fade(0,.41,z));
}
export function wash(q,kind,u){
  const d=q.arrival[kind]-u;
  return [q.gold,q.glass,q.roof][kind]*(passing(d)+[.47,.19,.23][kind]*fade(-.15,.04,d));
}
// Fixed launch angles. Drops detach successively from a corrugated crown,
// fall back to the glass, and stop there. No random draw per frame.
export function fountain(q,field,visit){
  if(!q.gain||q.t>1.61)return;
  for(let i=0;i<field.length;i++){
    const [a,k,d,j]=field[i];
    const theta=(i%19)*.33069396+.095*(a-.5)+.08*Math.sin(i%19*5);
    const age=q.t-.065-.37*d-.078*Math.sin(i%19*7);
    if(age<=0)continue;
    const lift=(2.15+2.18*(.5+.5*Math.sin((i%19)*8.1))+.64*k)*(.73+.27*q.gain);
    const h=age*(lift-4.905*age);
    if(h<=0)continue;
    const radius=.058+(1+.69*k+.3*d)*age+.21*age*age;
    const angle=theta+.17*age+.092*Math.sin(2*theta)*age;
    const glow=fade(.0,.16,h)*q.gain*(.31+.66*j*j)*clamp((1.58-q.t)*3);
    visit(Math.sin(angle)*radius,h+1.115,-Math.cos(angle)*radius,glow,k,j,i);
  }
}
