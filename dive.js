const bells=[[-6,96],[0,102],[6,96]],bellColors=[[.08,1,1.6],[2,.61,.08],[1.34,.16,1.4]];
const tones=[196,294,392],bellName=['Azure','Amber','Violet'],sigils=['Ⅰ','Ⅱ','Ⅲ'];
let openedAt=-10,sinking=false,pingAt=-100,callAt=0;
function diveInit(w){
 sinking=false;pingAt=-100;callAt=time+5;
 $('down').hidden=$('sonar').hidden=$('gauge').hidden=w.id!==3;
 $('walkHint').textContent=w.id===3?'WASD swim　 C dive　 Space rise　 Q sonar　 E use':'WASD move　 Drag to look　 E interact';
 if(w.id!==3)return;
 if(!w.tune&&w.found.includes(2)&&w.found.length<3)w.found=w.found.filter(i=>i!==2);
 openedAt=-10;w.reefEchoes??=[];
 w.air??=120;w.song??=0;
 w.tune??=[[2,0,1],[1,2,0],[2,1,0],[0,2,1]][floor(Math.random()*4)];
 if(w.submerged&&surf)surf.gain.setTargetAtTime(.014,audio.currentTime,.38);
 if(w.submerged)w.y=max(ground(3,w.x,w.z)+1.35,w.depthY);
 notifyWalk(w.found.length?diveHint(w):'Follow the arrow to the shore conch. Interact to listen.',7)
}
function diveHint(w){
 if(w.found.length===3)return 'The city is awake. Swim freely or return to the system map.';
 if(!w.found.includes(0))return 'Listen to the shore conch.';
 if(!w.found.includes(1))return 'Swim out over the trench. Hold C to dive toward the relay. Space rises.';
 if(w.song<3)return 'Sound the city bells in this order　'+w.tune.map(i=>sigils[i]+' '+bellName[i]).join('  ·  ');
 return 'Follow the central avenue to the open archive.'
}
function diveGoal(w){
 function target([x,z],i,action,h=1.64){
   let dx=x-w.x,dz=z-w.z,dy=stationHeight(3,x,z)+h-w.y;
   return {i,d:hypot(dx,dy,dz),angle:Math.atan2(dx,dz)-w.angle,dy,action}
 }
 if(w.found.length===3)return null;
 if(!w.found.includes(0))return target(routes[3][0],0,'Sound the conch');
 if(!w.found.includes(1))return target(routes[3][1],1,'Tune the relay');
 if(w.song<3){
   const near=bells.map((p,i)=>target(p,i+3,'Ring '+sigils[i]+' '+bellName[i],2.2)).filter(b=>!w.tune.slice(0,w.song).includes(b.i-3)).sort((a,b)=>a.d-b.d)[0];
   if(w.z>87)return near;
   return target([0,96],-1,'Reach the bells',2.2)
 }
 return target(routes[3][2],2,'Open the archive')
}
function soundDive(){
 if(!walk||walk.id!==3||!$('transcript').hidden||$('book').open)return;
 pingAt=time;beep(740,1.6);if(scanEcho(walk))return;notifyWalk(diveHint(walk),6);
 if(walk.found.includes(1)&&walk.song<3)walk.tune.forEach((j,k)=>setTimeout(()=>{if(walk?.id===3)beep(tones[j],1.1)},450+k*530))
}
function ringBell(w,i){
 beep(tones[i],2);pingAt=time;
 if(i===w.tune[w.song]){
   w.song++;w.air=120;if(w.song===3){openedAt=time;beep(65,4)}
   notifyWalk(w.song===3?'The doors are opening. A thousand voices whisper your ferry’s name.':'Resonance '+w.song+' / 3　·　'+diveHint(w),5);
 }else{w.song=0;notifyWalk('The chord dissolved. Start again.　'+diveHint(w),6)}
 save()
}
function diveMove(w,dt,up,down,forward,foot){
 const was=w.submerged;
 if(!was&&down&&foot< -1.65){w.submerged=true;hover=0;w.y=-.32;w.pitch=min(w.pitch,-.32)}
 if(w.submerged){
   let dy=(up?6:down?-6:forward*sin(w.pitch)*4.3)*dt;
   w.y=max(foot+1.35,w.y+dy);
   if(w.y>=0){w.submerged=false;w.y=.14}
   else{
     w.depthY=w.y;
     let airPocket=[routes[3][1],...bells,routes[3][2]].some(([x,z])=>hypot(x-w.x,z-w.z,ground(3,x,z)+2-w.y)<4.5);
     let old=w.air;
     w.air=clampN(w.air+(airPocket?22:-1)*dt,0,120);
     if(old>30&&w.air<=30){beep(105,2);notifyWalk('30 seconds of air. Rise with Space or swim to a lit bell.',6)}
     if(!w.air){
       w.submerged=false;w.air=120;w.x=0;w.z=27;w.y=1.18;w.pitch=-.36;
       notifyWalk('Emergency ascent complete. Your discoveries are safe.',6);save()
     }
     if(time>callAt){
       callAt=time+9+Math.random()*8;
       if(on&&audio){
         const g=audio.createGain(),o=audio.createOscillator(),t=audio.currentTime;
         o.frequency.setValueAtTime(82,t);o.frequency.exponentialRampToValueAtTime(156,t+1.25);o.frequency.exponentialRampToValueAtTime(66,t+4);
         g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.12,t+1.5);g.gain.exponentialRampToValueAtTime(.001,t+4);
         o.connect(g).connect(volume);o.start();o.stop(t+4)
       }
     }
   }
 }else w.air=min(120,w.air+dt*20);
 if(!!was!==!!w.submerged){
   if(surf)surf.gain.setTargetAtTime(w.submerged?.014:.24,audio.currentTime,.38);
   beep(w.submerged?98:220,1.3);
   if(w.submerged&&!w.dived){w.dived=true;notifyWalk('Follow the gold lights down. Lit stations restore air. Q sends a sonar pulse.',6)}
 }
}
function diveHud(w,b){
 let deep=w.submerged;
 $('place').textContent=!deep?districts[3]:w.z<49?'Coral Steps':w.z<86?'The Descent':'City of Bells';
 $('planetName').textContent=names[3]+(deep?'  /  '+Math.round(-w.y)+' m deep':'  /  Surface');
 $('down').textContent=deep?'↓ Sink':'C　Dive';
 $('hover').textContent=deep?'↑ Rise':hover>0?Math.round(hover)+' m':'Hover';
 $('gauge').hidden=!deep;
 $('airbar').value=w.air;$('airtime').textContent='O₂　'+Math.ceil(w.air)+' s';
 $('gauge').classList.toggle('low',w.air<=30);
 $('objective').textContent=!b?'✓　Core recovered':b.i===0?'Listen to the conch':b.i===1?'Dive to the relay':b.i===2?'Enter the archive':'Bells　'+w.tune.map((i,k)=>k<w.song?'✓':sigils[i]).join('  ›  ');
 const nearEcho=deep&&reefEchoes.some(([x,z],i)=>!w.reefEchoes.includes(i)&&hypot(w.x-x,w.z-z,w.y-ground(3,x,z)-2)<=9);
 $('sonar').textContent=nearEcho?'Q　Record':'Q　Sonar';
 if(b){
   $('use').textContent='E　'+b.action;
   if(abs(b.dy)>3)$('distance').textContent+='　'+(b.dy<0?'↓':'↑')+Math.round(abs(b.dy))+' m'
 }
}

const reefEchoes=[
 [-6,34,'Nursery','“At first we taught the calves our names. Then one sang back the name of a woman who died before we landed.”'],
 [7,66,'Last watch','“Every window went dark at once. By morning the whole street was singing from the trench.”'],
 [-6,108,'Ferry manifest','“We ran out of berths. The choir offered to carry us. Pilot, if you find our city empty, listen.”']
];
function scanEcho(w){
 if(!w.submerged)return false;
 const unread=reefEchoes.map(([x,z],i)=>({i,d:hypot(w.x-x,w.z-z,w.y-ground(3,x,z)-2)})).filter(e=>!w.reefEchoes.includes(e.i)).sort((a,b)=>a.d-b.d)[0];
 if(!unread||unread.d>24)return false;
 if(unread.d>9)return false;
 const i=unread.i;
 w.reefEchoes.push(i);w.air=120;save();
 notifyWalk(reefEchoes[i][2]+'　·　'+reefEchoes[i][3]+'　('+w.reefEchoes.length+'/3 saved to log)',9);
 return true
}
function oceanLog(){
 const w=run.tasks.land3;
 if(!w?.reefEchoes)return '';
 return '<details><summary>Singing Atoll　·　'+w.reefEchoes.length+' / 3 recordings</summary><p>'+diveHint(w)+'</p><p>Ping near pink beacons with Q. Hold C to sink and Space to rise. Lit stations replenish air.</p>'+w.reefEchoes.map(i=>'<p>'+reefEchoes[i][2]+'　'+reefEchoes[i][3]+'</p>').join('')+'</details>'
}
