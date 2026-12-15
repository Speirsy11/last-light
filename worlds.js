// Wildlife travels in local circuits. Sample terrain in the CPU height field
// so animals cast shadows and follow the same slopes as the player.
const wildlife=['','slagCrab','duneIbex','','solarKite','snowFox','starStag'];
const instruments=['','heatExchanger','heliograph','','stormSail','iceLens','heartOrchid'];
const floraKeys=['','fireSucculent','duneAloe','','sunPlume','frostLily','auroraFern'];
function herdPose(id,t){
 const out=[];
 for(let i=0;i<14;i++){
   const flying=id===4;
   const a=t*(flying?.42:.22)+(i*2.399);
   const r=flying?6.5:i===0?1.7:2.25;
   const cx=i===0?0:i===1?-4:i===2?4:sin(i*71)*14;
   const cz=i===0?6:i===1?10:i===2?12:14+(i-3)*5.6;
   let x=cx+r*sin(a),z=cz+r*.72*cos(a);
   const yaw=Math.atan2(-cos(a),-.72*sin(a));
   const size=(i===0?1:.76+.24*sin(i*32))*[1,.85,.91,1,.93,.81,.82][id];
   const y=flying?7.6+1.3*sin(a*2)+1.15*cos(i*5):ground(id,x,z)-.046;
   const slope=flying?0:Math.atan2(ground(id,x-.52*sin(yaw),z+.52*cos(yaw))-ground(id,x+.52*sin(yaw),z-.52*cos(yaw)),1.04);
   out.push(x,y,z,yaw,size,slope,0,0)
 }
 return out
}
function decorateWorld(id,{H,stamp,random,clear}){
 const form=['','fumarole','windStack','','driftIsle','glacialBridge','veilWillow'][id];
 const count=[0,25,14,0,10,5,15][id];
 for(let j=0;j<count;j++){
   const z=10+j*73/count,x=(j%2?1:-1)*(id===5&&j%2===0?0:8+random()*11);
   if(!clear(x,z,2)&&id!==5)continue;
   const s=[0,1.6,3.7,0,2.2,6.7,3.9][id]*(.75+.54*random());
   const y=H(x,z)+(id===4?6+random()*9:0);
   stamp(form,x,y,z,s,s*(id===2?2.2:id===1?1.65:1),s,id===5?.12*sin(j*4):j*.72)
 }
 for(let j=0;j<63;j++){
   let z=3+random()*78,x=(j%2?1:-1)*(1.9+random()*16);
   if(j<5){x=(j%2?1:-1)*(2.6+j*.82);z=4+j*2.12}
   if(!clear(x,z,.65))continue;
   const s=.37+random()*.8;
   stamp(floraKeys[id],x,H(x,z)-.035,z,s,s*(1+random()*.45),s,random()*TAU)
 }
 if(id===6)for(const [x,z] of routes[6]){
   const X=x-Math.sign(x)*5.5,Z=z-4;
   stamp('heartOrchid',X,H(X,Z),Z,.84,1,.84,0,[.018,4.5,.51])
 }
}

const landingBrief=[
 '', 'Vent each exchanger when the heat gauge enters the amber band.',
 'Stand by each sun dial and turn toward the sun to align it.',
 '', 'Rise beside each mast with Space or Hover. Catch the wind above 3 m.',
 'Approach each lens and keep it in your sights to focus the beam.',
 'Collect pollen from a small green flower, then carry it to a pink orchid.'
];
function pollenTarget(w){
 let near;
 for(let i=0;i<3;i++){
   if(w.found.includes(i))continue;
   const [x,z]=routes[6][i],dx=x-Math.sign(x)*5.5-w.x,dz=z-4-w.z,d=hypot(dx,dz);
   if(!near||d<near.d)near={i,d,angle:Math.atan2(dx,dz)-w.angle,pollen:true}
 }
 return near
}
let focusTime=0;
function fieldAction(w,b){
 const ready=text=>({ok:true,text}),wait=text=>({ok:false,text});
 if(w.id!==4&&hover>3.5)return wait('Descend to interact');
 switch(w.id){
   case 1:{
     const heat=(1+sin(2*time+b.i))*.5;
     return {...(heat>=.66?ready('Vent now'):wait('Wait for heat')),fraction:heat}
   }
   case 2:{
     const d=Math.atan2(.51,.87)-w.angle,turn=Math.atan2(sin(d),cos(d));
     return abs(turn)<.22?ready('Lock the sun dial'):wait((turn>0?'Turn right　↻ ':'Turn left　↺ ')+Math.round(abs(turn)*180/Math.PI)+'°')
   }
   case 4:return hover>=2.8&&hover<=7?ready('Unfurl the sail'):wait(hover<2.8?'Rise to 3 m · Space / Hover':'Descend to 7 m');
   case 5:return focusTime>=1.25?ready('Refract the beam'):{...wait(focusTime?'Focusing…':'Look at the lens'),fraction:focusTime/1.25};
   case 6:return ready(b.pollen?'Gather pollen':'Pollinate the orchid')
 }
}
function fieldHud(w,b,dt){
 const ui=$('fieldGuide');
 if(!b||w.id===3||b.d>3.8){ui.hidden=true;focusTime=0;return}
 if(w.id===5){
   const [x,z]=routes[5][b.i];
   const dy=stationHeight(5,x,z)+1.44-w.y;
   const aim=Math.atan2(dy,b.d);
   const centered=cos(w.pitch)*cos(aim)*cos(b.angle)+sin(w.pitch)*sin(aim)>.946;
   focusTime=centered?min(1.25,focusTime+dt):0;
   $('sight').classList.toggle('locked',centered)
 }
 const action=fieldAction(w,b);
 ui.hidden=false;$('sight').hidden=w.id!==5;
 $('use').textContent=(action.ok?'E　':'')+action.text;
 $('use').classList.toggle('ready',action.ok);
 $('track').hidden=action.fraction===undefined;
 $('track').classList.toggle('heat',w.id===1);
 $('track').firstElementChild.style.width=100*(action.fraction||0)+'%';
}
// Filtered steam, sand, canvas, cracking ice and rustling leaves.
function fieldSound(id){
 if(!on||!audio)return;
 const [start,end,duration]=[null,[3300,123,1.65],[320,990,.76],null,[220,1660,1.54],[5100,750,.87],[680,2730,1.12]][id];
 const t=audio.currentTime,src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate);
 const samples=src.buffer.getChannelData(0);
 for(let j=0;j<samples.length;j++){
   const q=j/audio.sampleRate;
   samples[j]=(Math.random()*2-1)*(id===5||id===6?.42+.58*Math.cos(q*(id===5?47:18)):1)
 }
 filter.type='bandpass';filter.Q.value=id===5?4.2:1.09;
 filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration);
 gain.gain.setValueAtTime(.002,t);gain.gain.linearRampToValueAtTime(.57,t+.073);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
 src.connect(filter).connect(gain).connect(volume);src.start()
}
