const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{let browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || chromium.executablePath()});try{
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});p.setDefaultTimeout(7000);
p.on('pageerror',e=>{throw e});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>rendererReady);
await p.tap('#roam');await p.tap('#sound');
for(const id of [1,2,4,5,6]){
 await p.evaluate(id=>{
 visit(id,false);const [x,z]=routes[id][0];
 Object.assign(walk,{x:id===6?x-5.5:x,z:id===6?z-6.7:z-2.8,angle:id===2?Math.atan2(.51,.87):0,pitch:0});
 if(id===5)walk.pitch=Math.atan2(stationHeight(5,x,z)-ground(5,x,z-2.8)-.28,2.8)
 },id);
 await p.waitForTimeout(1100);
 await p.tap('#log');await p.tap('#closeBook');
 if(id===4){
 const b=await p.locator('#hover').boundingBox();
 const session=await p.context().newCDPSession(p);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+16,y:b.y+12}]});
 await p.waitForTimeout(820);
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 await p.waitForSelector('#use.ready');
 await p.tap('#use');
 await p.waitForFunction(()=>walk.found.length===1||walk.pollen!==undefined);
 console.log('touch',id,'passed')
}
await p.reload();await p.waitForFunction(()=>rendererReady&&walk?.id===6);
assert.equal(await p.evaluate(()=>walk.pollen),0);console.log('saved pollen OK')
}finally{await browser.close()}})()
