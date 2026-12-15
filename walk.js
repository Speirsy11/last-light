const districts=['','Cinder Basin','The Glass Road','Singing Atoll','The Hanging Vale','Prism Shelf','The Violet Wood'];
const verbs=['','Vent the furnace','Align the sun dial','Sound the conch','Unfurl the sail','Refract the light','Wake the bloom'];
const landmarks=['','furnaces','sun dials','conches','sails','lenses','orchids'];
const notes=[null,
 ['Pressure falls below the basalt. A path glows through the ash.','The vents are breathing in unison. A voice filters through the rock.'],
 ['A line of light runs up the buried highway.','The shadow of the second dial points beyond the gate.'],
 ['A low note rolls through the reef. Something answers offshore.','Two calls overlap. The water carries a third, much older voice.'],
 ['A sail catches the updraft. Its fabric bears the ferry’s crest.','The wind is playing an old departure hymn.'],
 ['Light spills into the fissures. A seed stirs beneath the ice.','The prisms illuminate rows of sleeping forests.'],
 ['The roots flicker in answer. The grove remembers footsteps.','The canopy sings back your name. Elian hears it too.']
];
let walk=null,terrainBlocks=[],litAt=[],keys=new Set(),stick=[0,0],look=null,stepPhase=0,toastUntil=0,lastSave=0,rendererReady=false,liftHeld=false,hover=0,nextStep=0;
const stationHeight=(id,x,z)=>max(ground(id,x,z),id===3&&z<20?.08:id===1?.22:-99);
function leaveGround(){
 if(!walk)return;
 keys.clear();stick=[0,0];look=null;walk=null;
 $('walkUI').hidden=true;document.body.classList.remove('walking','cinema');
 if(document.pointerLockElement===canvas)document.exitPointerLock();
 $('deck').hidden=screen!=='playing'
}
function landOn(id){
 if(!rendererReady){$('msg').textContent='Preparing landscape…';return}
 let data=run.tasks['land'+id]??={id,x:0,z:0,angle:0,pitch:-.045,fov:.78,found:[]};
 liftHeld=false;hover=0;walk=data;litAt=[-100,-100,-100];stepPhase=0;
 walk.y=max(ground(id,walk.x,walk.z),id===3?-.44:-Infinity)+1.72;
 document.body.classList.add('walking');$('deck').hidden=true;$('task').hidden=true;$('walkUI').hidden=false;
 $('place').textContent=districts[id];$('planetName').textContent=names[id]+'  /  Surface';
 $('msg').textContent='';$('transcript').hidden=true;
 if(surf)surf.gain.setTargetAtTime(id===3?.24:.035,audio.currentTime,.6);
 focusTime=0;$('fieldGuide').hidden=true;$('use').classList.remove('ready');
 if(id!==3)notifyWalk(walk.found.length===3?'Archive secured · Explore freely':landingBrief[id],7);
 diveInit(walk);
 canvas.animate([{opacity:.05,filter:'blur(16px)'},{opacity:1,filter:'blur(0)'}],{duration:920,easing:'ease-out'});
 save()
}
function notifyWalk(text,duration=4){
 $('walkNote').textContent=text;toastUntil=time+duration
}
function nearest(){
 const w=walk;if(w.id===3)return diveGoal(w);if(w.id===6&&w.pollen===undefined)return pollenTarget(w);let pick=null;
 routes[w.id].forEach(([x,z],i)=>{
   if(w.found.includes(i)||w.id===6&&w.pollen!==i)return;
   let dx=x-w.x,dz=z-w.z,d=hypot(dx,dz);
   if(!pick||d<pick.d)pick={i,d,angle:Math.atan2(dx,dz)-w.angle}
 });
 return pick
}
function useRelic(){
 if(!walk||!$('transcript').hidden||!tick()||$('book').open)return;
 const b=nearest();if(!b)return;
 if(b.d>3.8){notifyWalk('Move closer to the light. The nearest signal is '+Math.ceil(b.d)+' m away.',3);return}
 const w=walk;
 if(w.id===3&&b.i>=3)return ringBell(w,b.i-3);
 if(w.id!==3){
   const action=fieldAction(w,b);
   if(!action.ok){notifyWalk(landingBrief[w.id],3);return}
   if(b.pollen){w.pollen=b.i;fieldSound(6);notifyWalk('Pollen collected. Follow the arrow to the pink orchid.',4);save();return}
   if(w.id===6)delete w.pollen;
   focusTime=0;
 }
 w.found.push(b.i);litAt[b.i]=time;
 if(w.id===3){beep(196,1.75);setTimeout(()=>beep(294,1.3),230)}
 else fieldSound(w.id);
 if(w.found.length===3){
   if(!run.order.includes(w.id))run.order.push(w.id);
   $('counter').textContent=count()+' / 6 cores';
   $('transcript').innerHTML='<div class="eyebrow">Core recovered　/　'+names[w.id]+'</div><p>'+lore[w.id][2]+'</p><p>'+story[count()-1]+'</p><div class="row"><button class="minor" id="stay">Keep exploring</button><button class="minor" id="depart">'+(count()===6?'Go to Umbra':'System map')+'</button></div>';
   $('transcript').hidden=false;
   if(document.pointerLockElement)document.exitPointerLock();
   $('stay').onclick=()=>{$('transcript').hidden=true};
   $('depart').onclick=()=>visit(count()===6?0:7);
   document.body.classList.remove('cinema');notifyWalk('Archive secured · '+count()+' / 6',5)
 }else if(w.id===3){notifyWalk(b.i===0?"An answering call, 20 m down. Head offshore and hold Dive over deep water.":"Relay online. Follow the lights down to the city. Use Q to hear the bell sequence.",8)}else notifyWalk(notes[w.id][w.found.length-1],6);
 save()
}
function moveCamera(dx,dy){
 if(!walk)return;
 walk.angle+=dx*.0036;walk.pitch=clampN(walk.pitch-dy*.0036,-1.32,1.32)
}
function advance(dt){
 let w=walk;
 if(!w)return;
 const active=!$('book').open&&$('transcript').hidden;
 const pressed=k=>active&&keys.has(k)?1:0;
 w.angle+=(pressed('ArrowRight')-pressed('ArrowLeft'))*dt*1.55;
 w.pitch=clampN(w.pitch+(pressed('ArrowUp')-pressed('ArrowDown'))*dt*1.14,-1.32,1.32);
 let f=pressed('KeyW')-pressed('KeyS')-(active?stick[1]:0),r=pressed('KeyD')-pressed('KeyA')+(active?stick[0]:0);
 const up=pressed("Space")||(active&&liftHeld),down=pressed("KeyC")||(active&&sinking);
 hover=w.submerged?0:clampN(hover+dt*((pressed('Space')||(active&&liftHeld))?6.2:-4.2),0,17);
 const speed=(pressed('ShiftLeft')||pressed('ShiftRight')?8.9:4.65)*dt/max(1,hypot(f,r));
 let x=w.x+(f*sin(w.angle)+r*cos(w.angle))*speed,z=w.z+(f*cos(w.angle)-r*sin(w.angle))*speed;
 if(hover<2.5)for(let [a,b,radius,top] of terrainBlocks){
   if(top!==undefined?w.y>top: w.submerged)continue;
   let d=hypot(x-a,z-b),stop=radius+.25;
   if(d<stop&&d>.0001){x=a+(x-a)*stop/d;z=b+(z-b)*stop/d}
 }
 const bound=w.id===4?20:41;
 x=clampN(x,-bound,bound);z=clampN(z,-19,w.id===3?132:88);
 if(w.submerged&&w.song<3&&w.y< -72&&abs(x)<4.6&&abs(z-106)<.7)z=w.z<106?105.3:106.7;
 const dist=hypot(x-w.x,z-w.z);stepPhase+=dist*1.88;
 w.x=x;w.z=z;
 let foot=ground(w.id,x,z),swim=w.id===3&&foot<-.5;
 if(w.id===3)diveMove(w,dt,up,down,f,foot);
 if(!w.submerged&&dist>.004&&hover<.08&&time>nextStep){
   nextStep=time+(speed>dt*6?.28:.46);
   if(on&&audio){
     const g=audio.createGain(),o=audio.createOscillator(),t=audio.currentTime;
     o.type='sine';o.frequency.setValueAtTime(swim?220:86,t);o.frequency.exponentialRampToValueAtTime(swim?85:38,t+.13);
     g.gain.setValueAtTime(.085,t);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g).connect(volume);o.start();o.stop(t+.17)
   }
 }
 const height=max(foot,w.id===3?-.55:-Infinity)+1.72+hover+(swim?.097*sin(time*1.4):.038*sin(stepPhase)*min(1,dist*35));
 if(!w.submerged)w.y+=(height-w.y)*(1.-Math.exp(-dt*15));
 if(time-lastSave>1.6){save();lastSave=time}
 const b=nearest();
 $('walkNote').hidden=time>toastUntil;
 $('hover').textContent=hover>0?Math.round(hover)+' m':'Hover';
 $('objective').textContent=b?w.found.length+' / 3　'+landmarks[w.id]:'✓　Core recovered';
 $('use').hidden=!b||b.d>3.8;$('pointer').hidden=!b||b.d<=3.8;
 if(b){
   $('use').textContent='E　'+verbs[w.id];
   $('pointer').firstElementChild.style.transform='rotate('+b.angle+'rad)';
   $('distance').textContent=Math.ceil(b.d)+' m'
 }
 if(w.id===3)diveHud(w,b);
 else{
   fieldHud(w,b,dt);
   if(w.id===6&&b)$('objective').textContent=w.found.length+' / 3　'+(b.pollen?'Gather pollen':'Carry pollen')
 }
}
function walkControls(){
 const original={};for(let k of ['onpointerdown','onpointermove','onlostpointercapture','onwheel','ondblclick'])original[k]=canvas[k];
 canvas.onpointerdown=e=>{
   if(!walk)return original.onpointerdown(e);
   canvas.setPointerCapture(e.pointerId);look=[e.clientX,e.clientY,e.pointerId]
 };
 canvas.onpointermove=e=>{
   if(!walk)return original.onpointermove(e);
   if(!look||look[2]!==e.pointerId||document.pointerLockElement)return;
   moveCamera(e.clientX-look[0],e.clientY-look[1]);look=[e.clientX,e.clientY,e.pointerId]
 };
 canvas.onlostpointercapture=()=>{drag=null;look=null};
 canvas.ondblclick=e=>{if(!walk)return resetCamera();if(e.pointerType!=='touch')canvas.requestPointerLock?.()?.catch(()=>{})};
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)moveCamera(e.movementX,e.movementY)});
 canvas.onwheel=e=>{if(!walk)return original.onwheel(e);walk.fov=clampN(walk.fov*Math.exp(-e.deltaY*.001),.56,1.8)};
 let oldKey=onkeydown;
 onkeydown=e=>{
   if($('book').open)return;
   if(!walk)return oldKey(e);
   if(e.code==='Space')e.preventDefault();keys.add(e.code);
   if(e.repeat)return;
   if(e.code==='KeyC'&&walk.id===3&&ground(3,walk.x,walk.z)>=-1.65)notifyWalk('Swim offshore into deeper water to dive.',3);
   if(e.code==='KeyQ')soundDive();
   if(e.code==='KeyE')useRelic();
   if(e.code==='KeyM')visit(7);
   if(e.code==='KeyF')$('full').click();
   if(e.code==='KeyL'){if(document.pointerLockElement)document.exitPointerLock();journal()}
   if(e.code==='KeyH')document.body.classList.toggle('cinema');
   if(e.code==='Escape')document.body.classList.remove('cinema')
 };
 onkeyup=e=>keys.delete(e.code);
 addEventListener('blur',()=>{sinking=false;liftHeld=false;keys.clear();look=null;stick=[0,0]});
 $('hover').onpointerdown=e=>{e.preventDefault();$('hover').setPointerCapture(e.pointerId);liftHeld=true};
 $('hover').onlostpointercapture=()=>liftHeld=false;
 $('down').onpointerdown=e=>{e.preventDefault();$('down').setPointerCapture(e.pointerId);sinking=true;if(ground(3,walk.x,walk.z)>=-1.65)notifyWalk('Move into deeper water to dive.',3)};
 $('down').onlostpointercapture=()=>sinking=false; $('sonar').onclick=soundDive;
 $('lift').onclick=()=>visit(7);$('use').onclick=useRelic;
 $('quiet').onclick=()=>document.body.classList.toggle('cinema');
 const pad=$('stick');
 function steer(e){
   const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2,k=max(32,hypot(x,y));
   stick=[x/k,y/k];pad.firstElementChild.style.transform='translate('+stick[0]*31+'px,'+stick[1]*31+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e)};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)};
 pad.onlostpointercapture=()=>{stick=[0,0];pad.firstElementChild.style.transform=''}
}
