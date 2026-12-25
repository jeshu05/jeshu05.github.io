import {initMoons} from './moon.js';
                                                                     
const defaults            ={theme:'dark',accent:'blue',live:true};
const colours=['blue','teal','plum','rust'];
const key='jeshu.ui';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pref            ={...defaults};
try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}');
 pref={theme:saved.theme==='light'?'light':'dark',accent:colours.includes(saved.accent)?saved.accent:'blue',live:saved.live!==false};
}catch{}
const liveTiles=Array.from(document.querySelectorAll             ('[data-live]:not(html)'));
const timers         =[];
function cancelFlips(){
 for (const timer of timers) clearTimeout(timer);
 timers.length=0;
}
function scheduleFlips(){
 cancelFlips();
 if(!pref.live||reduced.matches||document.hidden) return;
 liveTiles.forEach((tile,index)=>{
   function flip(){
     if(!tile.matches(':hover, :focus-within')&&tile.getBoundingClientRect().bottom>0&&tile.getBoundingClientRect().top<innerHeight)
       tile.classList.toggle('turned');
     timers[index]=window.setTimeout(flip,8500+index*700);
   }
   timers[index]=window.setTimeout(flip,10000+index*2900);
 });
}
function apply(){
 const root=document.documentElement;
 Object.assign(root.dataset,{theme:pref.theme,accent:pref.accent,live:pref.live&&!reduced.matches?'on':'off'});
 for(const [selector,value] of [['theme',pref.theme],['accent',pref.accent],['motion',pref.live?'on':'off']]){
  document.querySelectorAll                   ('[data-'+selector+'-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.getAttribute('data-'+selector+'-choice')===value)));
 }
 const toggle=document.querySelector                   ('#live-toggle');
 if(toggle){
   toggle.setAttribute('aria-pressed',String(pref.live&&!reduced.matches));
   toggle.disabled=reduced.matches;
   toggle.querySelector('span') .textContent=pref.live&&!reduced.matches?'live tiles on':'live tiles off';
   toggle.querySelector('path')?.setAttribute('d',pref.live&&!reduced.matches?'M8 4v16m8-16v16':'m7 4 12 8-12 8z');
 }
 if(!pref.live||reduced.matches) liveTiles.forEach(tile=>tile.classList.remove('turned'));
 scheduleFlips();
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(pref))}catch{}
 apply();
 const status=document.getElementById('setting-status');
 if(status)status.textContent='Preferences updated.';
}
document.addEventListener('click',event=>{
 const button=(event.target           ).closest                   ('button');
 if(!button)return;
 if(button.id==='live-toggle')pref.live=!pref.live;
 else if(button.dataset.themeChoice)pref.theme=button.dataset.themeChoice==='light'?'light':'dark';
 else if(button.dataset.accentChoice)pref.accent=button.dataset.accentChoice;
 else if(button.dataset.motionChoice)pref.live=button.dataset.motionChoice==='on';
 else if(button.hasAttribute('data-reset'))pref={...defaults};
 else return;
 save();
});
reduced.addEventListener('change',apply);
document.addEventListener('visibilitychange',scheduleFlips);
window.addEventListener('pageshow',()=>{try{const s=JSON.parse(localStorage.getItem(key)||'null');if(s)Object.assign(pref,s)}catch{}apply()});
const time=document.querySelector                 ('[data-time]');
const zone=document.querySelector             ('[data-zone]');
const hasMoon=!!document.querySelector('[data-moon]');
let lastMoonUpdate=-Infinity;
let clockTimer       ;

// Re-read the device zone each minute so a travel or settings change needs no reload.
function localClock(now     ){
 const two=(value       )=>String(value).padStart(2,'0');
 const clock=two(now.getHours())+':'+two(now.getMinutes());
 let label='local';
 try{
   const id=new Intl.DateTimeFormat().resolvedOptions().timeZone;
   // Use the zone's reference place, never infer a visitor's exact city.
   if(id==='Asia/Calcutta'||id==='Asia/Kolkata')label='india';
   else if(id==='Asia/Katmandu')label='kathmandu';
   else if(id==='UTC'||id==='Etc/UTC'||id==='Etc/GMT'||id==='GMT')label='utc';
   else if(id?.includes('/')&&!id.startsWith('Etc/')){
     label=id.split('/').at(-1) .replaceAll('_',' ').toLowerCase();
   }
 }catch{/* The device clock still works if zone names are unavailable. */}
 return {clock,label};
}
function tick(){
 clearTimeout(clockTimer);
 if(document.hidden)return;
 const now=new Date();
 if(time&&zone){
   const {clock,label}=localClock(now);
   time.textContent=clock;
   time.dateTime=now.toISOString();
   zone.textContent=label;
 }
 if(hasMoon&&Math.abs(now.getTime()-lastMoonUpdate)>=300_000){
   initMoons(now);
   lastMoonUpdate=now.getTime();
 }
 clockTimer=window.setTimeout(tick,60_000-now.getTime()%60_000);
}
document.addEventListener('visibilitychange',tick);
window.addEventListener('pageshow',tick);
tick();apply();

for(const wrap of document.querySelectorAll             ('.panorama-wrap')){
 const track=wrap.querySelector             ('.panorama') ;
 const panels=Array.from(track.children)                 ;
 const previous=wrap.querySelector                   ('[data-prev]') ;
 const next=wrap.querySelector                   ('[data-next]') ;
 const counter=wrap.querySelector             ('.pano-count') ;
 const heading=document.querySelector             ('.page-heading h1') ;
 const current=()=>Math.max(0,Math.min(panels.length-1,Math.round(track.scrollLeft/track.clientWidth)));
 let announced=-1;
 function update(){
   const i=current();
   if(i!==announced){
     counter.textContent=(i+1)+' / '+panels.length;
     previous.disabled=i===0;next.disabled=i===panels.length-1;
     announced=i;
   }
   heading.style.transform=reduced.matches?'none':'translateX('+(-track.scrollLeft*.018)+'px)';
 }
 function go(index       ){
   track.scrollTo({left:Math.min(panels.length-1,Math.max(0,index))*track.clientWidth,behavior:reduced.matches?'instant':'smooth'});
 }
 previous.onclick=()=>go(current()-1);next.onclick=()=>go(current()+1);
 track.addEventListener('keydown',e=>{if(e.target===track&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(current()+(e.key==='ArrowLeft'?-1:1))}});
 track.addEventListener('scroll',update,{passive:true});
 new ResizeObserver(update).observe(track);
 update();
}
const captions                      ={street:'Original street scene',prediction:'Predicted class for each pixel',uncertainty:'Pixel-wise uncertainty map','ground-truth':'Ground-truth class map'};
for(const comparison of document.querySelectorAll('.comparison')){
 const img=comparison.querySelector('img') ;
 comparison.querySelectorAll                   ('[data-layer]').forEach(button=>{
   button.onclick=()=>{
     const layer=button.dataset.layer ;
     img.src='/art/'+layer+'.webp';img.alt=captions[layer];
     comparison.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   };
 });
}

