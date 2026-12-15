import {Arrival} from './arrival.mjs';
import {phases} from './bloom.mjs';
import {Tide} from './tide.mjs';
import {GestureLoop,periodFor,sweep} from './tide-mix.mjs';
import {createStillCourt} from "./ritual/still-court.mjs";
import { BasinAudio } from './audio.mjs';
import { WaterField, FixedClock, BasinVoices } from './field.mjs';
import { Ink } from './ink.mjs';
import { Threads } from './threads.mjs';
import { QUIET, VOICES } from './score.mjs';
import { MATERIALS } from './materials.mjs';

const $=selector=>document.querySelector(selector);
const player=$('#player'), mount=$('#surface'), message=$('#message');
const fileInput=$('#file'), sourceSelect=$('#source'), seek=$('#seek');
const field=new WaterField(), voices=new BasinVoices(field), clock=new FixedClock();
const ink=field.ink=new Ink(), threads=field.threads=new Threads();
const audio=new BasinAudio(player);
const arrival=new Arrival(),dots=$('#beats');
const still=matchMedia('(prefers-reduced-motion:reduce)');
const ritualSource='score',crestTime=16;
const tide=field.tide=new Tide(), loop=new GestureLoop();
let court=null;
const growth=tide.bloom;
tide.resonance.scale=.57;
const repeat=$('#repeat'),guide=$('#guide span');
const isPlaying=()=>!player.paused&&!player.ended;
function say(s){if(guide.textContent!==s)guide.textContent=s;}
function promptHand(){
  repeat.hidden=!loop.saved||!isPlaying();
  repeat.setAttribute('aria-pressed',String(loop.repeating));
  repeat.querySelector('span').textContent=loop.repeating?'Stop loop':'Loop gesture';
  const hint=arrival.hint;
  dots.hidden=!hint||loop.repeating||!!loop.saved;
  dots.classList.toggle('quick',arrival.stage===1);
  for(let i=0;i<3;i++)dots.children[i].classList.toggle('lit',i<arrival.hits);
  if(!dots.hidden && !(growth.contact&&growth.level>=2))say(hint);
  else if(growth.level>0&&(!loop.repeating||!isPlaying()))say(phases[growth.level]+(growth.level<5&&!growth.contact?'  ·  Hold to deepen':''));
  else if(!isPlaying())say('Touch the glass  ·  Hold to raise the Bell Vault');
  else if(loop.repeating)say('Repeating every '+(audio.source==='bell'?Math.round(loop.saved.period/periodFor(audio.source))+' beats':loop.saved.period.toFixed(1)+' s'));
  else if(loop.saved)say('Draw again or repeat this stroke');
  else say('Hold to raise the Bell Vault  ·  Sweep to shape the music');
}
function startStroke(p,auto=false){
  if(!auto)loop.begin(player.currentTime,p);
  audio.mix?.touch(p.x,p.z);
  tide.call(p.x,p.z,1,periodFor(audio.source));
  field.deposit(p.x,p.z,.30+.51*growth.force,.087);
  state.hover=p;force=true;
  if(!auto)promptHand();
}
function moveStroke(p,auto=false){
  if(!auto)loop.add(player.currentTime,p);
  audio.mix?.touch(p.x,p.z);
  const old=tide.cursor;
  if(old)paint(old,p,.094);
  tide.move(p.x,p.z);state.hover=p;force=true;
}
function endStroke(auto=false){
  if(!auto){
    const take=loop.drawing;
    if(arrival.stage===1&&take&&(drag?.distance||0)<.047&&player.currentTime-take.start<.43)loop.clear();
    else loop.end(player.currentTime,periodFor(audio.source));
  }
  audio.mix?.release();tide.release();state.hover=null;force=true;
  promptHand();
}
function paint(from,p,strength){
  const delta=Math.hypot(from.x-p.x,from.z-p.z);
  if(delta<.006)return;
  const n=Math.min(25,Math.ceil(delta/.031));
  for(let k=1;k<=n;k++){
    field.deposit(from.x+(p.x-from.x)*k/n,from.z+(p.z-from.z)*k/n,strength,.044);
  }
}
function stopHand(){
  if(growth.contact)advanceContact();
  growth.lift();
  if(drag?.mix)endStroke();
  else if(tide.held)endStroke(true);
  drag=null;state.hover=null;force=true;promptHand();
}
repeat.addEventListener('click',()=>{
  if(tide.held)endStroke(true);
  loop.toggle(player.currentTime);promptHand();
});
player.addEventListener('pause',()=>{
  stopHand();audio.resetMix();audio.ambience?.(0);armSequence(false);
});
player.addEventListener('play',()=>{
  if(arrival.stage===0||arrival.stage===-1)armSequence();
  promptHand();
});
player.addEventListener('playing',()=>audio.ambience?.(0,.45));
window.addEventListener('blur',stopHand);
const state={look:0,memory:true,reply:true,hover:null};
let scene, force=true, drag=null, lastFrame=0, hideVesselAt=Infinity;
let noteMessageTimer, frameHandle, buildingFallback=false;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const icon=(node,name)=>node.querySelector('use').setAttribute('href','#i-'+name);
const stamp=time=>{const s=Math.max(0,Math.floor(time||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
function notify(text) { clearTimeout(noteMessageTimer);message.textContent=text;if(text)noteMessageTimer=setTimeout(()=>message.textContent='',7000); }
function updateTransport() {
  const playing=!player.paused&&!player.ended;
  const label=playing?'Pause sound':audio.source==='bell'?'Play Bell Vault':audio.usingFile?'Play recording':'Play Moon Pool';
  for(const button of document.querySelectorAll('.play-action')){
    icon(button,playing?'pause':'play');button.setAttribute('aria-label',label);
    const span=button.querySelector('span');if(span)span.textContent=label;
  }
  const duration=Number.isFinite(player.duration)?player.duration:(audio.usingFile?0:audio.source==='bell'?120:24);
  const now=player.currentTime||0;
  seek.max=duration||1;seek.value=now;seek.disabled=!duration;
  seek.style.setProperty('--fill',(duration?100*now/duration:0)+'%');
  seek.setAttribute('aria-valuetext',stamp(now)+' of '+stamp(duration));
  $('#current').textContent=stamp(now);$('#duration').textContent=stamp(duration);
}
async function playPause(){
  try {await audio.toggle();notify('');}catch(e){notify(e.message||'Playback could not start. Try another sound source.');}
  updateTransport();
}
function clearHistory(){
  drag=null;state.hover=null;loop.clear();tide.reset();audio.resetMix();promptHand();
  field.clear();voices.reset();audio.resetMeter();clock.carry=0;ink.reset();threads.reset();force=true;
}
async function manual(x,z,velocity=.82,angle=-2.33) {
  try {
    const response=velocity*(.35+.65*growth.force);
    voices.strike(x,z,response,angle,velocity>.65?.075:.045);
    tide.pulse=Math.max(tide.pulse,response);tide.route(response,true,x);
    tide.launch(Math.round(response*80),x,z,response,0,0);
    force=true;
    await audio.pluck(x,z,velocity);
  } catch(e){notify(e.message||'The audio output could not be opened.');}
}
// The media clock changes at the crest, but the water, glass and school
// should remember the six notes. A user seek still clears their history.
let crestTimer=0,jumping=false;
function cancelJump(){
  clearTimeout(crestTimer);crestTimer=0;jumping=false;
  audio.fadeSong(1,.07);
}
function armSequence(restart=false){
  cancelJump();
  const position=player.currentTime;
  const phase=audio.source!==ritualSource?-1:player.paused?
    (restart&&position<.1?0:-1):position<crestTime?1:2;
  arrival.reset(phase);promptHand();
}
function changePhrase(step){
  growth.awaken(step);force=true;
  if(!still.matches)$('#guide').animate?.([
    {color:'#fffce7',textShadow:'0 0 14px #fff0ad',transform:'scale(1.042)'},
    {color:'#e7eff0',textShadow:'0 1px 10px #02111f',transform:'scale(1)'}
  ],{duration:640,easing:'ease-out'});
  if(step===1){
    void audio.startSong().catch(error=>{
      cancelJump();arrival.reset();promptHand();
      notify(error.message||'Tap the water to try again.');
    });
  }else{
    // Let the striker speak through the cut. Only the recording is faded.
    if(player.currentTime>=crestTime||player.paused)return;
    audio.fadeSong(0,.076);
    crestTimer=setTimeout(()=>{
      crestTimer=0;
      if(player.paused||audio.source!==ritualSource||player.currentTime>=crestTime){
        cancelJump();return;
      }
      jumping=true;loop.clear();audio.resetMeter();audio.resetMix();
      try{player.currentTime=crestTime}
      catch{cancelJump();armSequence();return}
      if(!player.seeking)finishJump();
    },82);
  }
  promptHand();
}
function finishJump(){
  if(!jumping)return;
  jumping=false;audio.fadeSong(1,.19);
  updateTransport();promptHand();
}
function noteAt(p,hold){
  press(p,hold);
  const step=arrival.tap(performance.now()*.001);
  if(step)changePhrase(step);
  else promptHand();
}
function singleNote(){
  noteAt({x:-.065,z:.025},false);
  void manual(-.065,.025,.95,-2.33);
}
function beginContact(p,id){
  const mix=isPlaying();
  drag={id,point:p,lastNote:performance.now(),distance:0,mix};
  noteAt(p,true);
  if(mix){
    startStroke(p);
    void audio.pluck(p.x,p.z,.64).catch(e=>notify(e.message));
  }else{
    state.hover=p;force=true;
    void manual(p.x,p.z,.84,Math.atan2(p.z,p.x));
  }
}

// Keep the transport-driven score separate from the original, playable glass taps.
function advance(dt,input,echo) {
  voices.tick(dt);
  if(ink.enabled.kick && input?.kick>0)field.deposit(0,0,.50*input.kick,.102);
  ink.advance(input||QUIET,field.halfLife);
  field.advance();
  threads.advance(field,ink);
  tide.advance(input,ink,field,threads,echo);
}
let shown=-1,level=-1,wetAt=0,contactTime=performance.now();
function advanceContact(){
  const now=performance.now();
  const elapsed=Math.max(0,(now-contactTime)/1000);
  contactTime=now;
  contactFrame(elapsed);
}
function press(p,hold=true){
  advanceContact();growth.press(p,hold);
  wetAt=growth.time+.42;
}
function contactFrame(dt) {
  const active=growth.active;
  growth.step(dt,hideVesselAt!==Infinity);
  if(active&&!growth.active)force=true;
  if(level!==growth.level){
    level=growth.level;promptHand();force=true;
  }
  const material=+(growth.fold>=.62);
  if(shown!==material){
    shown=material;
    for(const b of document.querySelectorAll('.swatch'))b.setAttribute('aria-pressed',String(+b.dataset.look===shown));
    $('#material-name').textContent=MATERIALS[shown].name;
  }
  if(growth.contact&&growth.time>wetAt){
    wetAt=growth.time+.51;
    const {x,z}=growth.contact;
    field.deposit(x,z,.08+.16*growth.force,.062);
    if(level>=2)tide.launch(6+level*2,x,z,.15+.38*growth.force,0,0);
  }
}
function frame(now) {
  const elapsed=lastFrame?Math.max(0,(now-lastFrame)*.001):1/60;
  lastFrame=now;
  const dt=Math.min(.5,elapsed);
  if(ready){
    tide.roomAge+=dt;
    const intensity=arrival.stage===0?.57:arrival.stage===1?.81:1;
    const target=Math.max(intensity,growth.force);
    tide.resonance.scale+=(target-tide.resonance.scale)*(1-Math.exp(-dt*3.8));
    if(arrival.stage===1&&player.currentTime>=crestTime){arrival.reset(2);promptHand()}
    if(arrival.expire(now*.001))promptHand();
    if(tide.roomAge>=7.39 && tide.roomAge<16.25&&still.matches)force=true;
  }
  advanceContact();
  const wasActive=field.running||ink.running||threads.running||tide.running;
  if(isPlaying()&&!player.seeking&&!drag){
    const nowPlaying=player.currentTime;
    if(loop.repeating){
      const elapsed=Math.max(0,nowPlaying-loop.saved.start);
      repeat.style.setProperty('--phase',((elapsed%loop.saved.period)/loop.saved.period).toFixed(4));
    }
    const next=loop.at(nowPlaying);
    if(next?.end)endStroke(true);
    else if(next && (next.start||!tide.held))startStroke(next,true);
    else if(next)moveStroke(next,true);
  }
  if(tide.held && tide.cursor && (arrival.stage!==1||loop.repeating||drag?.distance>.03)){
    const {cutoff,send}=sweep(tide.cursor.x,tide.cursor.z);
    say((drag?phases[growth.level]+'  ·  ':'Loop · ')+(cutoff<1000?cutoff+' Hz':(cutoff/1000).toFixed(1)+' kHz')+'  ·  Echo '+Math.round(send*100)+'%');
  }
  let signal=null;
  const echo=isPlaying()?audio.mix?.readEcho():null;
  tide.beat=periodFor(audio.source);
  // When a frame spans several simulation steps, read each intervening
  // waveform in order. Reading the last snapshot four times smears the beat.
  const steps=clock.update(dt,seconds=>{
    signal=audio.sample(seconds,Math.max(0,clock.carry-seconds));
    advance(seconds,signal,echo);
  },skipped=>{tide.time+=skipped});
  const dirty=force||(steps>0&&(field.running||ink.running||threads.running||tide.running||wasActive));
  updateVoices(now,signal);
  // The hidden basin keeps simulating for a seamless return and audible loops.
  if(scene && (scene.unified || (now<hideVesselAt && (dirty||voices.replies.length))))scene.render({dirty,memory:state.memory,reply:state.reply,hover:state.hover});
  court?.render(now,state.reply,force);
  force=false;
  frameHandle=requestAnimationFrame(frame);
}

const curtain=$('#arrival'),instrument=$('#instrument');
let ready=false;
function dismiss(){
  if(ready||buildingFallback&&mount.dataset.renderer!=='canvas')return;
  ready=true;lastFrame=performance.now();contactTime=lastFrame;
  instrument.inert=false;instrument.setAttribute('aria-busy','false');
  curtain.classList.add('gone');
  setTimeout(()=>curtain.remove(),700);
  promptHand();
  // Autoplay is optional. If suspended, the first trusted interaction
  // opens the existing context and sounds the requested note as well.
  const activation=new AbortController();
  async function listen(gesture){
    try{if(await audio.arrive(gesture))activation.abort()}catch{/* manual playback reports missing audio */}
  }
  for(const event of ['pointerdown','keydown','pointerup','click']){
    document.addEventListener(event,()=>void listen(true),{capture:true,passive:true,signal:activation.signal});
  }
  void listen(false);
}
async function readyAfterPaint(){
  if(mount.dataset.renderer==='canvas'){
    await $('#architecture').decode().catch(()=>{});
    court?.render(performance.now(),state.reply,true);
  }
  requestAnimationFrame(()=>requestAnimationFrame(dismiss));
}
function wireSurface(){
  const canvas=scene.canvas;
  canvas.setAttribute('aria-hidden','true');
  mount.classList.add('ready');
  scene.view?.(activeView);
  canvas.addEventListener('pointerdown',e=>{
    if(drag || (e.pointerType==='mouse'&&e.button!==0))return;
    const point=scene.pick(e.clientX,e.clientY);if(!point)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    beginContact(point,e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const point=scene.pick(e.clientX,e.clientY);
    if(!drag && tide.held)return;
    const wasHovered=!!state.hover;state.hover=e.pointerType==='touch'?null:point;
    canvas.classList.toggle('on-water',!!point);if(wasHovered||point)force=true;
    if(!drag||drag.id!==e.pointerId)return;
    if(Boolean(point)!==Boolean(growth.contact))advanceContact();
    growth.move(point);
    if(!point){drag.point=null;return;}
    if(drag.mix){e.preventDefault();drag.distance+=Math.hypot(point.x-drag.point.x,point.z-drag.point.z);drag.point=point;moveStroke(point);return;}
    if(!drag.point){drag.point=point;return;}
    e.preventDefault();
    const delta=Math.hypot(drag.point.x-point.x,drag.point.z-point.z);
    if(delta<.009)return;
    paint(drag.point,point,.13);
    drag.distance+=delta;drag.point=point;
    const now=performance.now();
    if(now-drag.lastNote>145 && drag.distance>.075) {
      void manual(point.x,point.z,clamp(.20+drag.distance*.50,.24,.53),Math.atan2(point.z,point.x));
      drag.lastNote=now;drag.distance=0;
    }
    force=true;
  });
  const end=e=>{if(drag?.id===e.pointerId)stopHand();};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
  canvas.addEventListener('pointerleave',()=>{if(!drag){state.hover=null;force=true;}});
  scene.setMaterial(state.look);
  scene.render({dirty:true,memory:state.memory,reply:state.reply,hover:null});
  void readyAfterPaint();
  force=true;
}
async function useFallback(){
  if(buildingFallback)return;
  buildingFallback=true;
  try {
    scene?.dispose();scene=null;mount.classList.remove('ready');
    const {createCanvasScene}=await import('./canvas-scene.mjs');
    scene=await createCanvasScene(mount,field,voices,()=>{force=true;});
    court??=createStillCourt($('#architecture'),$('#canopy'),tide);
    court.view(activeView);
    $('.tour-hint').textContent='Drag to look around · Rendered views';
    mount.dataset.renderer='canvas';wireSurface();
  } catch(e) {
    if(ready)notify('The live basin could not open on this display. Reload to try again.');
    else{
      curtain.querySelector('div').textContent='Could not load the court';
      curtain.querySelector('a').hidden=false;
    }
  }
}
async function openScene(){
  try{
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
    if(!context){await useFallback();return;}
    const {openRitual:createScene}=await import('./ritual/perform.mjs');
    scene=await createScene(mount,field,voices,canvas,context,()=>{force=true;},()=>{void useFallback();});
    mount.dataset.renderer='webgl';wireSurface();
  } catch(error){console.warn('Opening the Canvas renderer',error);await useFallback();}
}
requestAnimationFrame(()=>requestAnimationFrame(openScene));
new ResizeObserver(()=>{force=true;}).observe(mount);
for(const button of document.querySelectorAll('.play-action'))button.addEventListener('click',playPause);
$('#strike').addEventListener('click',singleNote);$('#focus-strike').addEventListener('click',singleNote);
for(const name of ['play','pause','loadedmetadata','durationchange','timeupdate','seeked','ended'])player.addEventListener(name,updateTransport);
player.addEventListener('seeking',()=>{
  if(jumping)return;
  clearHistory();armSequence(true);
});
player.addEventListener('seeked',finishJump);
player.addEventListener('error',()=>notify('This recording could not be played. Choose another sound source.'));
seek.addEventListener('input',()=>{if(Number.isFinite(player.duration)){cancelJump();player.currentTime=Number(seek.value);clearHistory();armSequence(true);updateTransport();}});
$('#memory').addEventListener('input',e=>{
  const range=e.currentTarget;
  field.halfLife=Number(range.value);const units=field.halfLife.toFixed(1)+' s';
  $('#memory-value').textContent=units;range.setAttribute('aria-valuetext',units+' half-life');
  range.style.setProperty('--fill',(field.halfLife-Number(range.min))/(Number(range.max)-Number(range.min))*100+'%');
});
for(const [selector,key] of [['#afterimage','memory'],['#sparks','reply']]){
  $(selector).addEventListener('click',e=>{
    state[key]=!state[key];e.currentTarget.setAttribute('aria-checked',String(state[key]));force=true;
  });
}
for(const button of document.querySelectorAll('.swatch')){
  button.addEventListener('click',()=>{
    state.look=Number(button.dataset.look);
    if(drag)stopHand();
    growth.select(state.look);shown=-1;
    scene?.setMaterial(state.look);force=true;
  });
}
$('#mute').addEventListener('click',e=>{
  audio.mute(!audio.muted);
  const button=e.currentTarget,label=audio.muted?'Unmute sound':'Mute sound';
  button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(audio.muted));icon(button,audio.muted?'mute':'sound');
});
sourceSelect.addEventListener('change',async()=>{
  if(sourceSelect.value==='load'){
    sourceSelect.value=audio.source;fileInput.click();return;
  }
  const resume=!player.paused;
  audio.select(sourceSelect.value);clearHistory();armSequence(true);updateTransport();notify('');
  if(resume)await playPause();
});
fileInput.addEventListener('change',async()=>{
  const file=fileInput.files?.[0];fileInput.value='';if(!file)return;
  const resume=!player.paused;
  try {
    const uploaded=await audio.prepareFile(file);if(!uploaded)return;
    let option=sourceSelect.querySelector('option[value=file]');
    if(!option){option=new Option('','file');sourceSelect.add(option,sourceSelect.options.length-1);}
    option.textContent=uploaded.name;sourceSelect.value='file';
    clearHistory();armSequence(true);updateTransport();notify('');
    if(resume)await playPause();
  } catch(e){notify(e.message);}
});
// A/B one visual operation while the recording and stored water continue.
const panel=$('#parts'), parts=Array.from(panel.querySelectorAll('button[data-voice]'));
const openParts=$('#open-parts');
let lastUI=0;
function updateVoices(now,signal){
  if(panel.hidden || now-lastUI<50)return;
  lastUI=now;
  for(const button of parts){
    const k=button.dataset.voice;
    const value=Math.max(signal?.[k]||0,ink[k]);
    button.style.setProperty('--energy',Math.min(1,value*1.25).toFixed(2));
  }
}
openParts.addEventListener('click',()=>{
  panel.hidden=!panel.hidden;
  openParts.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden)panel.scrollIntoView({block:'nearest',behavior:'smooth'});
});
$('#close-parts').addEventListener('click',()=>{openParts.click();openParts.focus();});
const radiance=$('#radiance');
function setPower(){
  $('#radiance-value').value=radiance.value;
  radiance.style.setProperty('--fill',(+radiance.value/11*100)+'%');
  tide.power=+radiance.value/9;force=true;
}
radiance.addEventListener('input',setPower);setPower();
function syncVoices(){
  for(const button of parts)button.setAttribute('aria-pressed',String(ink.enabled[button.dataset.voice]));
  $('#all').textContent=VOICES.every(v=>ink.enabled[v])?'Clear voices':'Restore all';
}
for(const button of parts)button.addEventListener('click',()=>{
  const k=button.dataset.voice;
  ink.enabled[k]=!ink.enabled[k];syncVoices();
});
$('#all').addEventListener('click',()=>{
  const value=!VOICES.every(v=>ink.enabled[v]);
  for(const k of VOICES)ink.enabled[k]=value;
  syncVoices();
});
syncVoices();
const notes=$('#notes');
$('#show-notes').addEventListener('click',()=>notes.showModal());
$('#close-notes').addEventListener('click',()=>notes.close());
notes.addEventListener('click',e=>{if(e.target===notes){const b=notes.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)notes.close();}});
let activeView=0;
const views=$('#views'),tour=$('#tour'),back=$('#back');
const stations=[...views.querySelectorAll('[data-stop]')];
function view(index){
  const open=index!==0;
  const changed=views.hidden===open;
  if(changed){
    if(!panel.hidden)openParts.click();
    if(drag)stopHand();
    hideVesselAt=open?performance.now()+490:Infinity;
    views.hidden=!open;
    document.body.classList.toggle('exploring',open);
    for(const parent of document.querySelectorAll('header,.invitation,.vessel,.dock,.guidance'))parent.inert=open;
    if(open)window.scrollTo(0,0);
  }
  activeView=index;court?.view(index);scene?.view?.(index);
  for(const button of stations)button.setAttribute('aria-pressed',String(+button.dataset.stop===index));
  if(changed)(open?stations[0]:tour).focus({preventScroll:true});
  force=true;
}
tour.addEventListener('click',()=>view(1));
back.addEventListener('click',()=>view(0));
for(const button of stations)button.addEventListener('click',()=>view(+button.dataset.stop));
function focusMode(value){
  document.body.classList.toggle('focus-mode',value);$('.focus-toolbar').hidden=!value;
  scene?.view?.(value?4:0);
  (value?$('#exit-focus'):$('#enter-focus')).focus({preventScroll:true});window.scrollTo(0,0);force=true;
}
$('#enter-focus').addEventListener('click',()=>focusMode(true));$('#exit-focus').addEventListener('click',()=>focusMode(false));
mount.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||notes.open)return;
  if(e.code==='Space'){
    e.stopPropagation();e.preventDefault();
    if(!drag&&!e.repeat){
      beginContact({x:0,z:0},'keyboard');
    }
  }else if(drag?.id==='keyboard'&&e.key.startsWith('Arrow')){
    e.preventDefault();
    let {x,z}=drag.point;
    x+=e.key==='ArrowLeft'?-.065:e.key==='ArrowRight'?.065:0;
    z+=e.key==='ArrowUp'?-.065:e.key==='ArrowDown'?.065:0;
    const r=Math.max(1,Math.hypot(x,z)/.94);
    drag.point={x:x/r,z:z/r};growth.move(drag.point);
    if(drag.mix)moveStroke(drag.point);
    else{state.hover=drag.point;void manual(x/r,z/r,.38);}
  }
});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&drag?.id==='keyboard')stopHand();});
mount.addEventListener('blur',()=>{if(drag?.id==='keyboard')stopHand();});
document.addEventListener('keydown',e=>{
  if(!ready)return;
  if(!views.hidden && !e.altKey && !e.ctrlKey && !e.metaKey){
    if(e.key==='Escape'){view(0);return;}
    const station=stations[Number(e.key)-1];
    if(station){view(+station.dataset.stop);station.focus({preventScroll:true});return;}
  }
  if(e.key==='Escape' && !notes.open && !panel.hidden){openParts.click();return;}
  if(e.key==='Escape' && document.body.classList.contains('focus-mode')){focusMode(false);return;}
  if(notes.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(e.key.toLowerCase()==='n')singleNote();
  if(e.code==='Space' && !e.target.closest('button,a')){e.preventDefault();void playPause();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopHand();cancelAnimationFrame(frameHandle);lastFrame=0;}
  else{contactTime=performance.now();clock.carry=0;force=true;cancelAnimationFrame(frameHandle);frameHandle=requestAnimationFrame(frame);}
});
updateTransport();frameHandle=requestAnimationFrame(frame);
