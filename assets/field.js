                                                                                                    
const canvas=document.querySelector('canvas') ;
const ctx=canvas.getContext('2d') ;
const detector=document.querySelector                   ('#detector') ;
const control=document.querySelector             ('.field-control') ;
const field=control.querySelector('input') ;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tau=2*Math.PI;
const palette=['rgba(255,255,255,.95)','rgba(255,255,255,.72)','rgba(255,255,255,.48)'];
                                                                                         
const orbitRadius=.787;
const approachMs=640;
const revealMs=480;
let mode                          =reduced.matches?'event':'ring';
let encounter               =null;
let tracks        =[];
let width=1,height=1,scale=1,frame=0,born=performance.now();
let fieldLevel=Number(field.value)/100;
function makeEvent(){
 const axis=Math.random()*tau;
 const jets=[axis,axis+Math.PI+(Math.random()-.5)*.55];
 tracks=Array.from({length:24+Math.floor(Math.random()*13)},()=>{
   const angle=Math.random()<.58?jets[Math.floor(Math.random()*jets.length)]+(Math.random()-.5)*.85:Math.random()*tau;
   return {angle,charge:Math.random()<.5?-1:1,momentum:.07+Math.pow(Math.random(),1.65)*2.5,length:.28+Math.random()*1.1,colour:palette[Math.floor(Math.random()*palette.length)],cluster:Math.random()<.27};
 });
 born=performance.now();
}
function circle(radius       ,colour       ,line       ,start=0,end=tau){
 ctx.beginPath();ctx.arc(0,0,radius,start,end);ctx.strokeStyle=colour;ctx.lineWidth=Math.max(.72/scale,line);ctx.stroke();
}
function point(x       ,y       ,r       ,colour       ){
 ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function clamp(value       ){return Math.min(1,Math.max(0,value))}
function smooth(value       ){const p=clamp(value);return p*p*(3-2*p)}
function positiveAngle(angle       ){return (angle%tau+tau)%tau}
function circulatingAngles(now       ){
 const angle=now*.00082;
 return [angle+.25,Math.PI-angle];
}
function planEncounter(now       )          {
 const [a,b]=circulatingAngles(now);
 // Pick a physical interaction point ahead of both beams. Never reverse a packet on tap.
 const stations=Array.from({length:4},(_,i)=>{
   const station=Math.PI/4+i*Math.PI/2;
   return {start:now,station,clockwise:positiveAngle(station-a),counterclockwise:positiveAngle(b-station)};
 });
 return stations.reduce((best,station)=>Math.max(station.clockwise,station.counterclockwise)<
   Math.max(best.clockwise,best.counterclockwise)?station:best);
}
function acceleratorBody(){
 // One beam orbit and four small interaction points are enough to describe the machine.
 circle(orbitRadius,'rgba(255,255,255,.88)',.0035);
 for(let i=0;i<4;i++){
   const angle=Math.PI/4+i*Math.PI/2;
   const x=orbitRadius*Math.cos(angle),y=orbitRadius*Math.sin(angle);
   point(x,y,.019,'rgba(255,255,255,.16)');
   point(x,y,.0065,'rgba(255,255,255,.90)');
 }
}
function packet(angle       ,direction       ,approach       ,t       ){
 // Both packets follow the white line. A short wake shows the direction of travel.
 const pulse=.5+.5*Math.sin(t*2.1);
 const tail=.13+.09*approach;
 const start=direction>0?angle-tail:angle;
 circle(orbitRadius,'rgba(255,255,255,.45)',.009,start,start+tail);
 const x=orbitRadius*Math.cos(angle),y=orbitRadius*Math.sin(angle);
 point(x,y,.028+.004*pulse,'rgba(255,255,255,.16)');
 point(x,y,.017,'rgba(255,255,255,.34)');
 point(x,y,.009,'white');
}
function drawOrbit(now       ){
 acceleratorBody();
 const [first,second]=circulatingAngles(now);
 packet(first,1,0,now/1000);packet(second,-1,0,now/1000);
}
function drawApproach(now       ,hit          ){
 const p=clamp((now-hit.start)/approachMs);
 // Progress starts gently and accelerates into the encounter.
 const travel=p*(.30+.70*p);
 acceleratorBody();
 const focus=smooth((p-.60)/.40);
 const x=orbitRadius*Math.cos(hit.station),y=orbitRadius*Math.sin(hit.station);
 if(focus>0){
   ctx.save();ctx.translate(x,y);
   circle(.065-.047*focus,'rgba(255,255,255,'+(.6*focus)+')',.0025);
   ctx.restore();
 }
 packet(hit.station-hit.clockwise*(1-travel),1,travel,now/1000);
 packet(hit.station+hit.counterclockwise*(1-travel),-1,travel,now/1000);
}
function eventDisplay(progress       ){
 // Hairline layers echo the Start tile and leave room for individual trajectories.
 circle(.38,'rgba(255,255,255,.14)',.0015);
 circle(.65,'rgba(255,255,255,.22)',.0018);
 circle(.855,'rgba(255,255,255,.66)',.0028);
 for(const tr of tracks){
   const k=fieldLevel*tr.charge/tr.momentum;
   const c=Math.cos(tr.angle),s=Math.sin(tr.angle);
   let x=0,y=0;
   ctx.beginPath();ctx.moveTo(0,0);
   const stopRadius=tr.cluster && tr.momentum<1.1 ? .65 : .855;
   const steps=130;
   for(let i=1;i<=steps;i++){
     const distance=tr.length*progress*i/steps;
     const dx=k===0?distance:Math.sin(k*distance)/k;
     const dy=k===0?0:(1-Math.cos(k*distance))/k;
     x=c*dx-s*dy;y=s*dx+c*dy;ctx.lineTo(x,y);
     const radius=Math.hypot(x,y);
     if(radius>=stopRadius)break;
   }
   ctx.lineWidth=Math.max(.78/scale,tr.momentum>1.4 ? .0036 : .0024);ctx.globalAlpha=.9;ctx.strokeStyle=tr.colour;ctx.stroke();ctx.globalAlpha=1;
   if(progress>0&&progress<1)point(x,y,.0035,tr.colour);
   if(tr.cluster && Math.hypot(x,y)>=stopRadius){
     const angle=Math.atan2(y,x);
     circle(stopRadius,'rgba(255,255,255,.92)',.014,angle-.016,angle+.016);
   }
 }
 point(0,0,.014,'white');
}
function revealEvent(now       ){
 const age=Math.max(0,now-born);
 const focus=reduced.matches?1:smooth(age/revealMs);
 const hit=encounter;
 const x=hit?orbitRadius*Math.cos(hit.station):0;
 const y=hit?orbitRadius*Math.sin(hit.station):0;
 const originX=x*(1-focus),originY=y*(1-focus);
 // The detector grows out of the precise point where the two packets met.
 if(hit && focus<1){
   ctx.save();
   const zoom=1+1.15*focus;
   ctx.translate(originX,originY);ctx.scale(zoom,zoom);ctx.translate(-x,-y);
   ctx.globalAlpha=1-focus;
   acceleratorBody();
   ctx.restore();
 }
 ctx.save();ctx.translate(originX,originY);
 const size=hit ? .14+.86*focus : 1;
 ctx.scale(size,size);
 const progress=reduced.matches?1:1-Math.pow(1-clamp(age/650),2);
 eventDisplay(progress);
 if(!reduced.matches && age<300){
   const pulse=age/300;
   circle(.025+.23*pulse,'rgba(255,255,255,'+(.7*(1-pulse))+')',.003);
   point(0,0,.023*(1-pulse),'#f2fbff');
 }
 ctx.restore();
 return progress<1;
}
function draw(now       ){
 frame=0;
 ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
 ctx.clearRect(0,0,width,height); // CSS supplies the exact accent used by the Start tile.
 ctx.translate(width/2,height/2);ctx.scale(scale,scale);
 if(mode==='approach'&&encounter&&now>=encounter.start+approachMs){
   mode='event';born=encounter.start+approachMs;control.hidden=false;
 }
 let animate=true;
 if(mode==='ring')drawOrbit(now);
 else if(mode==='approach'&&encounter)drawApproach(now,encounter);
 else animate=revealEvent(now);
 if(!document.hidden&&!reduced.matches&&animate)frame=requestAnimationFrame(draw);
}
function refresh(){cancelAnimationFrame(frame);draw(performance.now())}
function resize(){
 width=Math.max(1,detector.clientWidth);height=Math.max(1,detector.clientHeight);
 const dpr=Math.min(2,devicePixelRatio||1);
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
 scale=Math.min(width*.49,height*.43);refresh();
}
function fire(){
 if(mode==='approach'&&!reduced.matches)return;
 const approach=mode==='ring'&&!reduced.matches;
 makeEvent();
 encounter=approach?planEncounter(born):null;
 mode=approach?'approach':'event';
 control.hidden=approach;
 detector.setAttribute('aria-label','Generate a fresh particle collision');
 refresh();
}
detector.addEventListener('click',fire);
field.addEventListener('input',()=>{fieldLevel=Number(field.value)/100;refresh()});
reduced.addEventListener('change',()=>{
 if(reduced.matches){
   if(mode==='ring')makeEvent();
   mode='event';encounter=null;control.hidden=false;
   detector.setAttribute('aria-label','Generate a fresh particle collision');
 }
 refresh();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else refresh()});
window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
window.addEventListener('pageshow',refresh);
if(mode==='event'){makeEvent();control.hidden=false;detector.setAttribute('aria-label','Generate a fresh particle collision')}
new ResizeObserver(resize).observe(detector);resize();

