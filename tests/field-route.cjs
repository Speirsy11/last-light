// Simulate movement and the planet-specific conditions through the game's input state.
module.exports=async function fieldRoute(p){
 return p.evaluate(()=>{
   const result=[];
   const frames=(n)=>{for(let j=0;j<n;j++){time+=1/60;advance(1/60)}};
   const press=()=>onkeydown({code:'KeyE',repeat:false});
   while(walk.found.length<3){
     keys.add('KeyW');keys.add('ShiftLeft');let last=1e4,stuck=0;
     for(let n=0;n<2100;n++){
       const goal=nearest();
       if(goal.d<3.25)break;
       stuck=last-goal.d<.02?stuck+1:Math.max(0,stuck-1);last=goal.d;
       walk.angle+=goal.angle+(stuck>4?1.35:0);frames(1)
     }
     keys.clear();
     const b=nearest(),count=walk.found.length;
     if(b.d>3.8)throw Error('Path blocked '+JSON.stringify([walk.id,walk.x,walk.z,b]));
     if(walk.id===1){while(fieldAction(walk,b).ok)frames(1)}
     if(walk.id===2)walk.angle=-1;
     if(walk.id===5){walk.pitch=1.25;frames(2)}
     if(walk.id!==6){press();if(walk.found.length!==count)throw Error('Accepted early')}
     if(walk.id===1){while(!fieldAction(walk,b).ok)frames(1)}
     if(walk.id===2){keys.add('ArrowRight');frames(59);keys.clear()}
     if(walk.id===4){keys.add('Space');frames(40);keys.clear()}
     if(walk.id===5){
       const [x,z]=routes[5][b.i];walk.angle+=nearest().angle;
       walk.pitch=Math.atan2(stationHeight(5,x,z)+1.44-walk.y,b.d);frames(90)
     }
     press();keys.clear();result.push(b.d);
     if(b.pollen){if(walk.pollen!==b.i)throw Error('No pollen')}
     else if(walk.found.length!==count+1)throw Error('Failed '+JSON.stringify([walk.id,b,fieldAction(walk,b)]));
     frames(75)
   }
   return result
 })
}
