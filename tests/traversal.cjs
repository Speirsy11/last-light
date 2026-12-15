const {chromium}=require('playwright');
const assert=require('assert/strict');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || chromium.executablePath()});try{
const p=await b.newPage({viewport:{width:1060,height:700}});p.setDefaultTimeout(5000);
p.on('console',m=>console.log(m.text().slice(0,220)));p.on('pageerror',console.log);
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForFunction(()=>rendererReady);
await p.click('#launch');
for(let id of [3,6,1,2,4,5]){
 await p.locator('.stop').nth(id+1).click();await p.waitForTimeout(650);
 if(id===3){await require("./dive-route.cjs")(p);await p.click("#depart");continue}
 console.log(id,await require('./field-route.cjs')(p));
 await p.click('#depart');
}
await p.click('#gate');assert.equal(await p.evaluate(()=>run.status),'won');
console.log('win');await p.click('#again');await p.click('#launch');await p.locator('.stop').nth(6).click();await p.evaluate(()=>{const end=run.end;Date.now=()=>end+1});await p.waitForTimeout(600);assert.equal(await p.evaluate(()=>run.status),'lost');console.log('loss');
}finally{await b.close()}})()
