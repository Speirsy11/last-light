async function landscapeRenderer(device,base,noise,repeat,clamp){
 const shader=base.slice(0,base.indexOf('@fragment fn scene')).replace('bodies:array<vec4f,6>','bodies:array<vec4f,6>,herd:array<vec4f,28>')+base.slice(base.indexOf('fn waves('),base.indexOf('fn env('))+$('surfaceShader').textContent;
 const module=device.createShaderModule({code:shader});
 for(let m of (await module.getCompilationInfo()).messages)if(m.type==='error')throw Error('Landscape '+m.lineNum+' '+m.message);
 const attr=[0,12,24,36].map((offset,shaderLocation)=>({offset,shaderLocation,format:shaderLocation===3?'float32':'float32x3'}));
 const buffers=[{arrayStride:40,attributes:attr}];
 const pipe=(vertex,fragment,depth=true,geometry=false,add=false)=>device.createRenderPipelineAsync({
   layout:'auto',vertex:{module,entryPoint:vertex,buffers:geometry?buffers:[]},
   fragment:fragment?{module,entryPoint:fragment,targets:[{format:'rgba16float',blend:add?{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'zero'}}:undefined}]}:undefined,
   depthStencil:depth?{format:'depth32float',depthWriteEnabled:geometry,depthCompare:geometry||add?'less':'always',depthBias:fragment?0:2,depthBiasSlopeScale:fragment?0:1.7}:undefined
 });
 const [sky,land,cast,sea,dust]=await Promise.all([pipe('vert','atmos'),pipe('surface','rockFace',true,true),pipe('shadowVertex',null,true,true),pipe('vert','lagoon',false),pipe('speck','spark',true,false,true)]);
 const texture=(w,h,format='depth32float')=>device.createTexture({size:[w,h],format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});
 const shadow=texture(2048,2048).createView(),compare=device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'});
 const uniform=()=>device.createBuffer({size:592,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
 const normal=uniform(),inverted=uniform();
 function bind(pipeline,resources){
   return device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:Object.entries(resources).map(([i,resource])=>({binding:+i,resource}))})
 }
 const common=b=>({0:{buffer:b},1:noise,2:repeat});
 const groups=b=>[bind(sky,common(b)),bind(land,{...common(b),5:shadow,6:compare}),bind(dust,{0:{buffer:b}})];
 const direct=groups(normal),mirror=groups(inverted),sun=bind(cast,{0:{buffer:normal}});
 let depth,back,backDepth,wet,oldView,verts,indices,total,planetID,landCount,schools,fauna;
 function upload(data,usage){
   const b=device.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST});device.queue.writeBuffer(b,0,data);return b
 }
 const attachment=view=>({view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]});
 const zbuffer=view=>({view,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1});
 function draw(view,water,encoder,w,h,dt){
   const id=walk.id;
   if(oldView!==view){
     oldView=view;depth?.destroy();back?.destroy();backDepth?.destroy();
     depth=texture(w,h);back=texture(w,h,'rgba16float');backDepth=texture(w,h);
     wet=bind(sea,{...common(normal),7:view,8:back.createView(),9:depth.createView(),10:clamp})
   }
   const changed=planetID!==id;
   if(changed){
     planetID=id;let model=buildLand(id);
     verts?.destroy();indices?.destroy();verts=upload(model.vertices,GPUBufferUsage.VERTEX);
     indices=upload(model.indices,GPUBufferUsage.INDEX);fauna=model.fauna;landCount=model.landCount;schools=model.schools;total=schools[0]?.[2]??model.indices.length;terrainBlocks=model.colliders
   }
   advance(dt);
   const wetWorld=id===3&&!walk.submerged||id===5;
   const poses=fauna?herdPose(id,time):[];
   const values=(flip)=>new Float32Array([w,h,time,0,0,0,0,time%1,id,walk.song===3?min(1,(time-openedAt)/2.4):0,walk.tune?.slice(0,walk.song).reduce((a,i)=>a|(1<<i),0)||0,walk.reefEchoes?.reduce((a,i)=>a|(1<<i),0)||0,
     walk.x,walk.y*flip,walk.z,walk.angle,walk.pitch*flip,walk.fov,id,flip,
     ...[0,1,2].map(j=>+(walk.found.includes(j))),time-pingAt,
     ...routes[id].flatMap(([x,z],j)=>[x,stationHeight(id,x,z)+1.64,z,litAt[j]]),...poses]);
   device.queue.writeBuffer(normal,0,values(1));
   function mesh(pass,pipeline,bindings){
     pass.setPipeline(pipeline);pass.setBindGroup(0,bindings);pass.setVertexBuffer(0,verts);pass.setIndexBuffer(indices,'uint32');const reef=id===3&&walk.submerged&&bindings!==mirror[1];
     pass.drawIndexed(reef?total:landCount);
     if(fauna)pass.drawIndexed(...fauna);
     if(reef)for(const args of schools)pass.drawIndexed(...args)
   }
   {
     const pass=encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:zbuffer(shadow)});
     mesh(pass,cast,sun);pass.end()
   }
   function world(view,z,groups){
     const pass=encoder.beginRenderPass({colorAttachments:[attachment(view)],depthStencilAttachment:zbuffer(z)});
     pass.setPipeline(sky);pass.setBindGroup(0,groups[0]);pass.draw(3);
     mesh(pass,land,groups[1]);
     pass.setPipeline(dust);pass.setBindGroup(0,groups[2]);pass.draw(6,id===3&&!walk.submerged?100:710);pass.end()
   }
   world(view,depth.createView(),direct);
   if(wetWorld){
     device.queue.writeBuffer(inverted,0,values(-1));
     world(back.createView(),backDepth.createView(),mirror);
     let pass=encoder.beginRenderPass({colorAttachments:[attachment(water)]});
     pass.setPipeline(sea);pass.setBindGroup(0,wet);pass.draw(3);pass.end()
   }
   return wetWorld
 }
 return draw
}
