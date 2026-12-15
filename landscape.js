// Blender's indexed mesh data, decoded once per unique model.
const meshCache=new Map();
function geometry(key){
 if(meshCache.has(key))return meshCache.get(key);
 const [vb,ib]=meshData[key].map(data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
 const d=new DataView(vb.buffer),n=vb.length/13,vertices=new Float32Array(n*10);
 for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){
     vertices[i*10+j]=d.getInt16(i*13+2*j,true)/4096;
     vertices[i*10+3+j]=d.getInt8(i*13+6+j)/127;
     vertices[i*10+6+j]=(vb[i*13+9+j]/255)**2
   }
   vertices[i*10+9]=vb[i*13+12]
 }
 const out={vertices,indices:new Uint16Array(ib.buffer)};
 meshCache.set(key,out);return out
}
// Procedural meshes use metres, Y up. The same height field drives the player's feet.
const TAU=2*Math.PI,{sin,cos,sqrt,hypot,abs,floor,max,min}=Math;
const clampN=(v,a,b)=>min(b,max(a,v));
const smooth=(a,b,v)=>{const t=clampN((v-a)/(b-a),0,1);return t*t*(3-2*t)};
function lattice(x,z){
 let n=Math.imul(x,1597334677)^Math.imul(z,3812015801);
 n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296
}
function field(x,z){
 let i=floor(x),j=floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
 return ((1-a)*lattice(i,j)+a*lattice(i+1,j))*(1-b)+((1-a)*lattice(i,j+1)+a*lattice(i+1,j+1))*b
}
function hills(x,z){return field(x,z)*.54+field(x*2.1+42,z*2.1)*.26+field(x*4.4,z*4.4)*.13+field(x*9.2,z*9.2)*.07}
const routes=[null,[[-8,15],[26,29],[-18,61]],[[9,19],[-26,35],[8,74]],[[-9,14],[2,43],[0,111]],[[11,13],[-15,34],[10,71]],[[-10,19],[25,32],[-16,65]],[[8,14],[-24,29],[17,62]]];
function ground(id,x,z){
 const f=hills(x*.049+id*61,z*.049+32),g=hills(x*.017+9,z*.021+id*37);
 const edge=smooth(24,85,abs(x))+smooth(70,135,z)+smooth(9,73,-z);
 const mts=edge*(2+39*g*g+15*f);
 if(id===3){
   let land=max(1.4-z*.23,-2.7+smooth(15,38,abs(x))*6);
   for(const [a,b] of routes[3])land=max(land,1.25-hypot(x-a,z-b)*.32);
   return seabed(x,z,land+(f-.5)*2.7+max(0,mts-9)*.58,f)
 }
 if(id===1)return .42+2.6*(f-.5)+.44*sin(x*.25+z*.24)+mts*1.24;
 if(id===2)return 1.6*sin(.21*x+.105*z+g*6)+.82*sin(z*.32+f*2)+f*3.1+mts*.56;
 if(id===4)return 2.6+4*(f-.5)+1.5*sin(.14*z+g*4)+mts*.46-smooth(19,33,abs(x))*12;
 if(id===5)return .14+max(0,f-.48)*4+.14*sin(x*.4+z*.23)+mts*1.18;
 return .65+f*3+1.1*cos(z*.21+g*5)+mts*.87
}
const palettes=[null,
 [[.12,.04,.035],[.049,.029,.031],[1,.135,.012]],
 [[.64,.265,.087],[.39,.137,.054],[.05,.92,1]],
 [[.69,.51,.32],[.087,.126,.135],[.02,.91,1]],
 [[.37,.164,.045],[.16,.09,.064],[1,.74,.18]],
 [[.56,.8,1],[.13,.32,.51],[.1,.65,1]],
 [[.038,.052,.103],[.085,.036,.12],[.6,.13,1]]];
const mul=(c,k)=>c.map(v=>v*k);
function buildLand(id){
 let seed=34527*id,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const H=(x,z)=>ground(id,x,z),[sand,stone,glow]=palettes[id];
 let V=new Float32Array(5300000),I=new Uint32Array(2250000),vp=0,ip=0;
 const colliders=[];
 function room(v,i){
   if(vp+v>V.length){let a=new Float32Array(max(vp+v,V.length*2));a.set(V);V=a}
   if(ip+i>I.length){let a=new Uint32Array(max(ip+i,I.length*2));a.set(I);I=a}
 }
 function vertex(x,y,z,n,c,mat){
   room(10,0);let start=vp/10;
   V[vp++]=x;V[vp++]=y;V[vp++]=z;
   V[vp++]=n[0];V[vp++]=n[1];V[vp++]=n[2];
   V[vp++]=c[0];V[vp++]=c[1];V[vp++]=c[2];V[vp++]=mat;return start
 }
 function stamp(key,x,y,z,sx,sy,sz,a=0,tint=[1,1,1],override=0){
   const {vertices:v,indices:i}=geometry(key),origin=vp/10,C=cos(a),S=sin(a);
   room(v.length,i.length);
   for(let j=0;j<v.length;j+=10){
     const dx=v[j]*sx,dz=v[j+2]*sz,nx=v[j+3]/sx,ny=v[j+4]/sy,nz=v[j+5]/sz;
     const L=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
     V[vp++]=x+C*dx-S*dz;V[vp++]=y+v[j+1]*sy;V[vp++]=z+S*dx+C*dz;
     V[vp++]=(C*nx-S*nz)*L;V[vp++]=ny*L;V[vp++]=(S*nx+C*nz)*L;
     V[vp++]=v[j+6]*tint[0];V[vp++]=v[j+7]*tint[1];V[vp++]=v[j+8]*tint[2];
     V[vp++]=override>=10&&override<=12?override+(v[j+9]===6?.25:0):override===18&&v[j+9]===6?19:override>=30?override+(v[j+9]===6?.25:0):override||v[j+9]
   }
   for(let k=0;k<i.length;k++)I[ip++]=origin+i[k]
 }
 function tri(a,b,c,col,m=0){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
   let n=[y*w-z*v,z*u-x*w,x*v-y*u],l=hypot(...n)||1;n=mul(n,1/l);
   let i=vertex(...a,n,col,m);vertex(...b,n,col,m);vertex(...c,n,col,m);room(0,3);I[ip++]=i;I[ip++]=i+1;I[ip++]=i+2
 }
 function face(a,b,c,d,col,m=0){tri(a,b,c,col,m);tri(a,c,d,col,m)}
 // Tapered polyhedra, bent trunks and the slabs of the ruins.
 function shaft(x,y,z,r,h,t,c,m=0,N=7,dx=0,dz=0,angle=0,ratio=1){
   function pt(k,top){
     let a=k*TAU/N+angle,b=top?t:r;
     return [x+b*cos(a)+(top?dx:0),y+(top?h:0),z+b*ratio*sin(a)+(top?dz:0)]
   }
   for(let i=0;i<N;i++){
     let a=pt(i,0),b=pt(i+1,0),p=pt(i,1),q=pt(i+1,1);
     face(a,p,q,b,c,m);
     if(t>0&&m!==2)tri(p,[x+dx,y+h,z+dz],q,c,m);
     if(r>0&&h>1)tri(a,b,[x,y,z],c,m)
   }
 }
 function rock(x,y,z,r,h,c,m=1){
   // Keep the original distribution of landmarks and obstacles.
   const sides=5+floor(random()*4),a=random()*TAU,variation=random();
   for(let j=0;j<3*sides;j++)random();
   const near=abs(x)<44&&z<97&&z>-28;
   let form=r<.25||!near?5:r<.69?3+floor(variation*2):floor(variation*3);
   let key=id===1&&h>3&&near?'organPipes':'stone'+form;
   stamp(key,x,y,z,r*1.12,h,r*(.85+variation*.28),a,mul(c,1.38+.38*variation),m)
 }
 function hoop(x,y,z,r,thick,c,m,angle=0,arc=TAU,N=42){
   let point=(a,b)=>[x+cos(a)*(r+thick*cos(b))*cos(angle)-thick*sin(b)*sin(angle),y+sin(a)*(r+thick*cos(b)),z+cos(a)*(r+thick*cos(b))*sin(angle)+thick*sin(b)*cos(angle)];
   for(let i=0;i<N;i++)for(let j=0;j<6;j++){
     let a=i*arc/N,b=(i+1)*arc/N,k=j*TAU/6,l=(j+1)*TAU/6;
     face(point(a,k),point(b,k),point(b,l),point(a,l),c,m)
   }
 }
 function obstacle(x,z,r){if(r>.37)colliders.push([x,z,r])}
 function clear(x,z,r){
   return hypot(x,z)>r+4&&routes[id].every(([a,b])=>hypot(x-a,z-b)>r+3)
 }
 const N=310;
 const axis=i=>{let t=i/N*2-1;return t*76+t**7*134};
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   let x=axis(i),z=axis(j)+25,y=H(x,z),a=H(x-.19,z)-H(x+.19,z),b=H(x,z-.19)-H(x,z+.19),l=hypot(a,.38,b);
   let k=vertex(x,y,z,[a/l,.38/l,b/l],sand,0);
   if(i&&j){room(0,6);I[ip++]=k-N-2;I[ip++]=k-1;I[ip++]=k;I[ip++]=k-N-2;I[ip++]=k;I[ip++]=k-N-1}
 }
 // A far rim of ridgelines and eroded spires.
 for(let i=0;i<145;i++){
   let a=random()*TAU,d=82+random()*100,x=sin(a)*d,z=cos(a)*d+24;
   if(id===3&&abs(x)<68)continue;
   let h=9+random()**2*56;
   if(id===2||id===4)rock(x,-4,z,5+random()*11,h*(id===4?.44:.84),stone);
   else {
     let width=11+random()*19;random();random();let a=random()*4;
     stamp(id===5?'prism'+i%3:'stone'+(i%3),x,-6,z,width,h+10,width,a,mul(stone,1.65))
   }
 }
 for(let i=0;i<260;i++){
   let x=(random()-.5)*140,z=random()*128-31,r=.5+random()**2*5;
   if(abs(x)<(id===3?32:18)&&z<97)continue;
   if(!clear(x,z,r))continue;
   let y=H(x,z),h=(.76+random()*2.8)*r;
   if(id===2){
     for(let j=0;j<5;j++)rock(x,y+j*h*.17,z,r*(1.2-j*.09),h*.25,mul(stone,.7+random()*.5));
   }else if(id===5)stamp('prism'+i%3,x,y-1,z,r*2.6,h+2,r*2.6,x*.43);
   else if(id===4){
     let a=y+4+random()*22;
     if(i%3===0)stamp("driftIsle",x,a,z,r,r*1.55,r,i);else rock(x,a-1,z,r,r*1.55,sand,8)
   }else rock(x,y,z,r,h,stone);
   if(id!==4)obstacle(x,z,r*.88)
 }
 // Wind-cut arches and basalt causeways.
 if(id===3||id===1){
   for(let [x,z,r,angle] of [[-23,36,9,.5],[32,61,11,-.43],[-33,84,15,.5]]){
     if(id===1)r*=.65;
     stamp('seaArch',x,0,z,r,r,r,angle,mul(stone,1.67));
     for(let k=0;k<=24;k++){
       let a=k*Math.PI/24,X=x+cos(a)*r*cos(angle),Z=z+cos(a)*r*sin(angle);
       let w=1.8+random()*1.4,h=4+random()*2;
       if(k<4||k>20||k%4===0)rock(X,sin(a)*r*1.24-.45,Z,w*.77,h*.41,stone);
       else{let count=5+floor(random()*4);for(let j=0;j<2+3*count;j++)random()}
       if(k<3||k>21)obstacle(X,Z,2)
     }
   }
 }
 if(id===2||id===4){
   for(let k=0;k<(id===2?16:0);k++){
     let x=(k%2?1:-1)*(11+random()*6),z=floor(k/2)*10+4,y=H(x,z),h=4+random()*9;
     let c=id===4?[.34,.21,.12]:[.53,.32,.15];
     shaft(x,y-1,z,1.3,h,1,c,1,4,0,0,.785);shaft(x,y+h-1,z,1.54,.58,1.5,c,1,4,0,0,.785);
     shaft(x,y+h-1.4,z,1.07,.08,1.07,glow,2,4,0,0,.785);
     for(let j=0;j<5;j++)shaft(x,y-.12+j*.24,z,2.34-j*.2,.26,2.14-j*.2,mul(c,.67+j*.07),1,4,0,0,.785);
     for(let j=0;j<11;j++)shaft(x,y+1.16+j*(h-2.7)/11,z,1.32-j*.025,.086,1.32-j*.025,mul(c,.68),1,4,0,0,.785);
     obstacle(x,z,1);
   }
   let r=id===4?18:10;
   hoop(0,r+1,80,r,1.55,stone,1);hoop(0,r+1,80,r-1.53,.085,glow,2);
 }
 for(let k=0;k<1400;k++){
   let x=random()*93-46,z=random()*105-22,y=H(x,z);
   let r=.04+random()**5*.86;
   if(!clear(x,z,r)&&r>.26)continue;
   if(id===3&&y<-.55)continue;
   if(id===5&&r>.43){
     let a=random()*6.28,sc=r*(1.65+random()*3.15);
     stamp('prism'+k%3,x,y-.1,z,r*2.24,sc,r*2.24,a);
     for(let j=0;j<10;j++)random();
   }else if(id!==6)rock(x,y-r*.22,z,r,r*(.4+random()*.85),mul(stone,.66+random()*.7));
   if(id!==6)obstacle(x,z,r*.77)
 }
 if(id===3){
   for(let [x,z] of routes[id]){
     for(let k=0;k<4;k++){
       let a=TAU*k/4+.5,X=x+4.4*cos(a),Z=z+4.4*sin(a);
       rock(X,H(X,Z)-.12,Z,.6+random()*.56,.56+random()*.62,stone)
     }
   }
 }
 if(id===6||id===3||id===4){
   for(let k=0;k<310;k++){
     let x=random()*85-42,z=random()*108-23,y=H(x,z);
     if(!clear(x,z,.5)||id===3&&y<.19)continue;
     if(id===6){
       let h=.4+random()**3*(abs(x)>11?14:4),r=h*.18,dx=h*(random()-.5)*.35;
       const tall=h>3.2&&abs(x)<29&&z<77;
       stamp(tall?'bell':'bellSmall',x,y,z,h,h,h,x*3.18+z,[.95+.24*sin(x),.91+.31*cos(z),1.08]);
       obstacle(x,z,r*.42)
     }else if(id===3&&abs(x)>5&&random()<.56){
       let h=2.8+random()*5,a=random()*TAU;
       stamp('palm',x,y,z,h,h,h,a);
       for(let j=0;j<28;j++)random()
     }
   }
 }
 if(id===3){
   for(let n=0;n<33;n++){
     let x=sin(n*2.4)*(6+n*.53),z=4+n*1.62;
     let y=H(x,z);if(y<-.95||y>.19)continue;
     let size=.6+abs(sin(x*10))*.9;
     stamp('fan',x,y-.06,z,size,size,size,x*.18)
   }
 }
 // Tufts, luminous reeds and the close-scale ground cover.
 for(let i=0;i<12000;i++){
   let x=random()*64-32,z=random()*91-16,y=H(x,z);
   if(id===3&&(y<.14||y>4)||id===5||id===1||id===2)continue;
   if(field(x*.37,z*.37)<.39)continue;
   let h=.14+random()*.48,base=id===6?[.055,.21,.22]:id===3?[.09,.24,.10]:[.55,.28,.053];
   for(let j=0;j<4;j++){
     let a=random()*6.28,s=sin(a)*.04,c=cos(a)*.04;
     tri([x+s,y-.06,z+c],[x-s,y-.06,z-c],[x+c*6,y+h*random()+.11,z-s*6],mul(base,random()+.43),7)
   }
   if(id===6&&random()<.27)shaft(x,y+h,z,.035,.1,.015,[.03,.85,.78],2,4)
 }
 // Three instruments, each with a different physical silhouette.
 for(let j=0;j<3;j++){
   let [x,z]=routes[id][j],y=stationHeight(id,x,z),m=10+j;
   if(id===3){
     const alloy=[.09,.105,.13];
     shaft(x,y-1.7,z,1.8,1.86,1.45,alloy,3,12);
     shaft(x,y+.16,z,1.45,.058,1.45,glow,m,12);
     shaft(x,y+.22,z,1.44,.18,1.22,alloy,3,12);
     for(let n=0;n<3;n++)hoop(x,y+1.69,z,.91+n*.16,.052,n===1?glow:alloy,n===1?m:3,n*.74-.74);
     shaft(x,y+.96,z,.02,.69,.39,glow,m,5);
     shaft(x,y+1.65,z,.39,.7,.02,glow,m,5);
   }else{
     const s=id===6?1.42:1;
     stamp(instruments[id],x,y,z,s,s,s,id===2?-.53:0,[1,1,1],m)
   }
   const beam=[0,2.15,2.44,2.36,4.4,2.5,1.45][id];
   shaft(x,y+beam,z,.033,8,.006,mul(glow,.51),m+(id===3?0:.5),8);
   if(id!==3||!j)obstacle(x,z,1.19)
 }
 if(id===3||id===4){
   for(let i=0;i<9;i++)stamp('veilRay',0,0,0,1,1,1,0,id===3?[1,1,1]:[2.2,.86,.57],30+i)
 }
 if(id===6)for(let i=0;i<26;i++)stamp('moonMoth',0,0,0,1,1,1,0,[1,1,1],40+i);
 if(id!==3)decorateWorld(id,{H,stamp,random,clear});
 const landCount=ip,schools=[];
 let fauna=null;
 if(id!==3){
   stamp(wildlife[id],0,0,0,1,1,1,0,[1,1,1],100);
   fauna=[ip-landCount,14,landCount]
 }
 if(id===3){
   buildReef({H,random,shaft,rock,hoop,stamp,colliders});
   // One indexed mesh per species. Instances share geometry, but have individual poses.
   for(const key of ['sunTang','emberClown','ribbonWrasse']){
     const start=ip;
     stamp(key,0,0,0,1,1,1,0,[1,1,1],80);
     schools.push([ip-start,32,start,0,schools.length*32])
   }
 }
 return {vertices:V.subarray(0,vp),indices:I.subarray(0,ip),colliders,landCount,schools,fauna}
}
