from pathlib import Path
def read(f):return Path(f).read_text()
s=read('last-light-classic.html')
s=s.replace('<header>',read('walk.html')+'\n<header>')
s=s.replace('<script id="shader"', '<script type="text/plain" id="surfaceShader">\n'+read('surface.wgsl')+read('ocean.wgsl')+'</script>\n<script id="shader"')
s=s.replace('const saveKey=',read('worlds.js')+read('reef.js')+read('dive.js')+read('landscape.js')+read('gpu-land.js')+read('walk.js')+'\nconst saveKey=')
s=s.replace('umbra.last-light.v1','umbra.last-light.expedition.v2')
s=s.replace('function visit(i,record=true){','function visit(i,record=true){\n leaveGround();')
s=s.replace('<div class="subtle">Real-time countdown · No pause</div>', '<button id="roam" class="minor">Explore freely　·　No timer</button>')
s=s.replace(" $('launch').onclick=()=>{",""" $('roam').onclick=()=>{
   run={end:0,minutes:0,free:true,order:[],at:3,tasks:{},status:'playing'};enter()
 };
 $('launch').onclick=()=>{""")
s=s.replace('minutes=run.minutes;','minutes=run.minutes||15;')
s=s.replace("const left=run.end-Date.now();","""$('clock').hidden=!!run.free;
 if(run.free)return true;
 const left=run.end-Date.now();""")
s=s.replace('||run.end<=Date.now()', '||(!run.free&&run.end<=Date.now())').replace("if(run.end<=Date.now())finish(false)","if(!run.free&&run.end<=Date.now())finish(false)")
s=s.replace("won?format(run.left)+' remaining'","won?run.free?'Free exploration':format(run.left)+' remaining'")
s=s.replace("live?'Recover one core per planet, then open the gate at Umbra. You can leave puzzles and come back. The timer keeps running.'","live?'Walk with WASD, hold Shift to run and drag to look around. Press E to interact, M for the map or H to hide the display. '+(walk&&walk.id!==3?landingBrief[walk.id]+' ':'')+''+(run.free?'There is no time limit.':'The timer keeps running.')")
s=s.replace('function destination(){','function destination(){\n if(screen==="playing")$("deck").hidden=false;')
s=s.replace(" if(done){\n   $('task')", """ if(!staticMode){
   $('task').hidden=true;
   landOn(id);return
 }
 if(done){
   $('task')""")
s=s.replace("boot();start().catch","walkControls();boot();start().catch")
s=s.replace("const source=group(scene,noise.createView(),sampler('repeat'));","""const source=group(scene,noise.createView(),sampler('repeat'));
 const drawLand=await landscapeRenderer(device,base,noise.createView(),sampler('repeat'),clamp);
 rendererReady=true;if(screen==='playing'&&mode>=1&&mode<=6)destination();""")
s=s.replace('Math.sqrt(1900000','Math.sqrt(1390000')
s=s.replace(" draw(views[0],scene,source);",""" if(walk){
   const wet=drawLand(views[0],wetViews[0],encoder,canvas.width,canvas.height,dt);
   const vv=wet?wetViews:views,gg=wet?wetGroups:groups;
   for(let i=1;i<7;i++)draw(vv[i],down,gg[i-1]);
   draw(ctx.getCurrentTexture().createView(),finish,wet?wetFinal:finalGroup);
   device.queue.submit([encoder.finish()]);return
 }
 draw(views[0],scene,source);""")
s=s.replace("staticMode=true;staticFrame();","staticMode=true;leaveGround();staticFrame();destination();")
s=s.replace('The black hole Umbra is about to go supernova. Recover six archive cores, then return to the black hole to get everyone out.', 'Explore six worlds on foot. Follow the signals, recover the lost archives and escape through Umbra before the supernova.')
s=s.replace('if(!walk)return original.onpointerdown(e);',"""if(!walk)return original.onpointerdown(e);
   if(e.pointerType==='touch'&&document.body.classList.contains('cinema'))document.body.classList.remove('cinema');""")
s=s.replace('<button id="roam" class="minor">Explore freely　·　No timer</button>', '<button id="roam" class="minor">Explore freely　·　No timer</button><div id="support" hidden></div>')
s=s.replace("staticMode=true;leaveGround();", """staticMode=true;if($('support')){$('support').hidden=false;$('support').textContent='Puzzle edition · Walking requires WebGPU. Enable hardware acceleration and reload to explore on foot.';$('roam').textContent='Untimed puzzles'}leaveGround();""")
s=s.replace("document.title='Last Light · UMBRA';","""document.title='Last Light · UMBRA';
 if(staticMode){$('support').hidden=false;$('support').textContent='Puzzle edition · Walking requires WebGPU.';$('roam').textContent='Untimed puzzles'}""")
s=s.replace('<div id="walkUI"', '''<style>
#support{margin-top:10px;font-size:13px;line-height:1.48;color:#ffca9e}
#roam{border:1px solid #c4f3ff87;color:#d2f6ff;font-size:15px;letter-spacing:.01em}
#roam:hover{background:#1f434fa6}
@media(max-width:760px),(pointer:coarse){
 #walkUI #use{bottom:26vh;left:60%}
 #walkUI #quiet{touch-action:manipulation}
 #walkUI #walkButtons{gap:5px}
}
</style><div id="walkUI"''')
s=s.replace("run.order.map((i,j)=>", "oceanLog()+run.order.map((i,j)=>")
s=s.replace('Abandon run','Return to title')
s=s.replace('Confirm restart','End this run')

s=s.replace('const meshCache=', 'const meshData='+read('models/meshes.json')+';\nconst meshCache=')
Path('index.html').write_text(s)
