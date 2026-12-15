const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || chromium.executablePath()});try{
const p=await b.newPage({viewport:{width:1280,height:800}});p.setDefaultTimeout(7000);
p.on('console',m=>console.log(m.text().slice(0,220)));p.on('pageerror',console.log);
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>rendererReady);
await p.click('#roam');
for(const id of [3,6,5,4,1,2]){
 const data=await p.evaluate(async id=>{
 const frame=()=>new Promise(requestAnimationFrame);
 let before=performance.now(); visit(id,false); await frame();await frame();let load=performance.now()-before;
 for(let i=0;i<10;i++)await frame();
 const start=performance.now();
 for(let i=0;i<60;i++){walk.angle+=.005;await frame()}
 return {id,load:Math.round(load),fps:Math.round(60000/(performance.now()-start)),objects:terrainBlocks.length}
 },id);console.log(data)
}
}finally{await b.close()}})()
