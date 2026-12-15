async function diveRoute(p){
 const assert=require('node:assert/strict');
 const swim=async (point)=>{
   const result=await p.evaluate(point=>{
     const [x,z]=point;
     const y=stationHeight(3,x,z)+1.84;
     walk.pitch=0;
     for(let i=0;i<2400;i++){
       const dx=x-walk.x,dz=z-walk.z,d=Math.hypot(dx,dz),dy=y-walk.y;
       keys.clear();
       if(d<1.9&&Math.abs(dy)<1.8)break;
       if(d>1.65){walk.angle=Math.atan2(dx,dz);keys.add('KeyW')}
       if(dy<-.35)keys.add('KeyC');
       if(dy>.35)keys.add('Space');
       advance(1/60);
     }
     keys.clear();return [walk.x,walk.y,walk.z,walk.air,nearest()]
   },point);
   console.log(point,result.map(n=>typeof n==='number'?n.toFixed(1):n?.action));
   assert(Math.hypot(result[0]-point[0],result[2]-point[1])<2.2)
 };
 const routes=await p.evaluate(()=>[...window.eval('routes[3]'),...bells,...reefEchoes.map(e=>e.slice(0,2))]);
 const use=async i=>{await swim(routes[i]);assert.equal(await p.evaluate(()=>nearest().i),i);await p.keyboard.press('e')};
 await use(0);
 await swim(routes[6]);await p.keyboard.press('q');
 await use(1);
 const tune=await p.evaluate(()=>walk.tune);
 await p.reload();await p.waitForFunction(()=>rendererReady&&walk?.submerged);
 assert.deepEqual(await p.evaluate(()=>[walk.tune,walk.reefEchoes]),[tune,[0]]);
 await swim(routes[7]);await p.keyboard.press('q');
 await use(3+tune[1]);assert.equal(await p.evaluate(()=>walk.song),0);
 for(const i of tune)await use(3+i);
 assert.equal(await p.evaluate(()=>walk.song),3);
 await swim(routes[8]);await p.keyboard.press('q');
 assert.equal(await p.evaluate(()=>walk.reefEchoes.length),3);
 await p.keyboard.press('l');assert.match(await p.innerText('#book'),/3 \/ 3 recordings/);await p.click('#closeBook');
 await use(2);assert.equal(await p.evaluate(()=>run.order.includes(3)),true)
}
module.exports=diveRoute;
