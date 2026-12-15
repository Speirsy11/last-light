// The bell road descends through the gap between the original islands.
function seabed(x,z,land,f){
 const channel=(1-smooth(12,24+smooth(65,95,z)*33,abs(x)))*smooth(6,43,z)*(1-smooth(132,176,z));
 const trench= -3-19*smooth(12,44,z)-58*smooth(45,96,z)+4*(f-.5)+1.3*sin(x*.37+z*.17);
 return land+(trench-land)*channel
}
function buildReef({H,random,shaft,rock,hoop,stamp,colliders}){
 const stone=[.063,.14,.17],bronze=[.36,.20,.08],gold=[1.9,.62,.15],cyan=[.015,1.14,1.42];
 for(let i=0;i<145;i++){
   let z=24+random()*102,x=(random()-.5)*(z>83?78:34),y=H(x,z);
   if(y>-3||abs(x)<3||[...bells,...reefEchoes].some(([a,b])=>hypot(a-x,b-z)<3.8)||routes[3].some(([a,b])=>hypot(a-x,b-z)<4))continue;
   let r=.44+random()*1.76;
   rock(x,y-.5,z,r,r*1.34,stone);
   const size=.68+r*.48;
   const kind=['roseCoral','cupSponge','fan','seaAnemone'][i%4];
   stamp(kind,x,y+r*.64,z,size,size*1.15,size,x,[1.43,1.14,1.23]);
   const X=x+.83*r,Z=z-.48*r;
   stamp('ribbonKelp',X,H(X,Z),Z,size,1.2+r,size,x*.73);
 }
 // Near the trail the reef grows in sheltered colonies, away from the bell sight lines.
 for(let j=0;j<25;j++){
   const x=(j%2?1:-1)*(3.7+random()*2.2),z=25+j*2.8;
   for(let k=0;k<3;k++){
     const X=x+cos(k*2.1)*.94,Z=z+sin(k*2.1)*.94,r=.68+random()*.8;
     if([...bells,...reefEchoes].some(([a,b])=>hypot(a-X,b-Z)<2.25))continue;
     stamp(['cupSponge','roseCoral',j%2?'seaAnemone':'fan'][k],X,H(X,Z)-.08,Z,r,r*1.27,r,j+k)
   }
 }
 // Pilgrim's avenue. Each lantern has its own tapered lancets and galleries.
 function tower(x,z,r,h){
   let y=H(x,z)-2;
   colliders.push([x,z,r,y+h+1]);
   stamp('belfry'+(Math.round(z+x)&1),x,y,z,r,h,r,x*.7,[1.44,1.23,1.25])
 }
 for(let s of [-1,1]){
   for(let i=0;i<6;i++)tower(s*(9+random()*4),90+i*7,1.45+random(),10+random()*14);
   for(let i=0;i<10;i++)tower(s*(18+random()*15),94+i*4,2+random()*2,15+random()*27)
 }
 tower(0,126,5,34);
 for(let [z,r] of [[46,4],[64,5],[86,7],[100,7],[116,9]]){
   let Y=H(0,z)+2;
   hoop(0,Y,z,r,.62,stone,3,0,Math.PI,46);
   hoop(0,Y,z-.48,r,.075,gold,6,0,Math.PI,46);
   for(let s of [-1,1])shaft(s*r,Y-6,z,.9,6,.65,bronze,3,8);
 }
 for(let z=25;z<115;z+=3)for(let s of [-1,1]){
   let x=s*2.6,y=H(x,z);
   stamp("lantern",x,y,z,1,1,1,z)
 }
 for(let i=0;i<3;i++){
   const [x,z]=bells[i],y=H(x,z);
   stamp('chorusBase',x,y,z,1,1,1,0,[1.4,1.1,1.2]);
   for(let k=0;k<=i;k++)hoop(x,y+2.2,z+k*.41,1.18,.098,bellColors[i],15+i);
   stamp("tideBell",x,y+1.62,z,1.19,1.37,1.19,0,[1.2,1,.85])
 }
 reefEchoes.forEach(([x,z],i)=>{
   let y=H(x,z);
   stamp('chorusBase',x,y,z,.57,1.86,.57);
   for(let j=0;j<3;j++)hoop(x,y+2,z,.61+j*.14,.04,[2.1,.07,.56],20+i,j*1.047)
 });
 stamp('vaultSeal',0,H(0,106)+2.82,105.46,3.37,3.37,2.35,0,[1.34,1.15,1.2],18);
 stamp('floodgate',0,H(0,106),106,1,1,1,0,[1.63,1.28,1.41],18);
 stamp('floodgate',0,H(0,106),106.26,1,1,1,Math.PI,[1.63,1.28,1.41],18);
 for(let i=0;i<4;i++)stamp('veilRay',0,0,0,1,1,1,0,[.64,1.55,1.9],70+i);
}
