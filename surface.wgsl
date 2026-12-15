// Camera and light space. Coordinates are in metres.
fn landId()->i32{return i32(u.bodies[1].z);}
fn eyePos()->vec3f{return u.bodies[0].xyz;}
fn focal()->f32{return u.bodies[1].y;}
fn orient(v:vec3f)->vec3f{
 let yz=rot(v.yz,-u.bodies[1].x);
 let xz=rot(vec2f(v.x,yz.y),-u.bodies[0].w);
 return vec3f(xz.x,yz.x,xz.y);
}
fn direction(pixel:vec2f)->vec3f{
 let p=(pixel-.5*u.size)/u.size.y;
 return normalize(orient(vec3f(p.x,-p.y,focal())));
}
fn sunDir()->vec3f{
 return normalize(array<vec3f,7>(vec3f(0.,1.,0.),vec3f(-.55,.31,.95),vec3f(.51,.315,.87),vec3f(.19,.28,1.),vec3f(-.45,.19,.9),vec3f(-.52,.34,.94),vec3f(.39,.56,1.))[landId()]);
}
fn sunlight()->vec3f{
 return array<vec3f,7>(vec3f(0.),vec3f(2.8,.59,.18),vec3f(2.6,1.49,.71),vec3f(2.7,1.94,1.19),vec3f(3.,1.47,.38),vec3f(1.53,1.61,1.82),vec3f(.52,.37,1.03))[landId()];
}
fn mistColor()->vec3f{
 return array<vec3f,7>(vec3f(0.),vec3f(.28,.044,.021),vec3f(.49,.20,.093),vec3f(.13,.29,.405),vec3f(.56,.22,.12),vec3f(.11,.24,.45),vec3f(.074,.047,.18))[landId()];
}
fn air(c:vec3f,d:vec3f,t:f32)->vec3f{
 let id=landId();
 let k=select(.006,.011,id==6||id==1);
 let fog=1.-exp(-max(0.,t-3.)*k*exp(-d.y*1.7));
 let s=max(dot(sunDir(),d),0.);
 return mix(c,mistColor()*(.66+.35*d.y)+sunlight()*(.012+.16*pow(s,8.)+.26*pow(s,79.)),fog);
}
fn skyLand(ray:vec3f)->vec3f{
 let id=landId();let d=normalize(ray);let sun=sunDir();let mu=max(0.,dot(d,sun));
 let up=max(.0,d.y);
 let high=array<vec3f,7>(vec3f(0.),vec3f(.025,.006,.016),vec3f(.029,.07,.155),vec3f(.006,.084,.19),vec3f(.018,.018,.09),vec3f(.011,.043,.15),vec3f(.002,.003,.026))[id];
 let baseSky=sky(d);
 var c=mix(mistColor(),high,1.-exp(-up*4.))+baseSky*smoothstep(.03,.51,up)*select(.52,1.9,id==6);
 let sunColor=sunlight();
 c+=sunColor*(pow(mu,5.)*.084+pow(mu,52.)*.26+pow(mu,480.)*.43);
 let right=normalize(cross(vec3f(0.,1.,0.),sun));
 let rise=cross(sun,right);
 let disc=vec2f(dot(d,right),dot(d,rise));
 if(id==3 && mu>.63){
   let black=hole(disc,24.,.19,.21);
   c=mix(c,black*1.08+c*.087,1.-smoothstep(.18,.57,length(disc)));
 }else{
   c+=sunColor*12.*smoothstep(.99917,.99938,mu);
 }
 // A near neighbour above the ridge. The ring plane occludes the globe.
 let axis=normalize(array<vec3f,7>(sun,vec3f(.45,.47,1.),vec3f(-.42,.335,1.),vec3f(-.52,.41,1.),vec3f(.37,.44,1.),vec3f(.34,.46,1.),vec3f(-.39,.47,1.))[id]);
 let rad=array<f32,7>(1.,.18,.22,.092,.37,.224,.16)[id];
 let a=normalize(cross(vec3f(0.,1.,0.),axis));
 let q=vec2f(dot(d,a),dot(d,cross(axis,a)))/rad;
 if(dot(axis,d)>.15&&length(q)<2.2){
   let orb=world(baseSky,q,array<i32,7>(1,5,4,5,4,1,3)[id],vec3f(dot(sun,a)*1.4,.39,-.36));
   let mask=select(1.-smoothstep(1.,1.18,length(q)),1.,(id==2||id==4)&&length(rot(q,-.32)*vec2f(1.,4.35))<2.08);
   c=mix(c,orb+c*.48,mask*smoothstep(.008,.24,up)*.94);
 }
 let cp=d.xz/(.14+up)*2.1+vec2f(u.time*.009,16.);
 let f=cloud(cp*1.7);let detail=cloud(cp*5.+f*2.);
 let vapor=smoothstep(.43,.79,f+.27*(detail-.5))*smoothstep(.0,.085,up);
 let shade=mix(high*.86+mistColor()*.33,sunColor*(.25+.7*pow(mu,5.)),smoothstep(.32,.8,detail));
 c=mix(c,shade,vapor*select(.68,.24,id==6||id==3||id==4));
 if(id==6||id==5){
   let st=d.xz/(up+.13);
   var lights=vec3f(0.);
   for(var i=0;i<7;i++){
     let v=f32(i)/7.;
     let m=st*(1.+v*.44)+u.time*.024;
     let line=abs(sin(m.x*2.+m.y*1.8+3.*cloud(m*.73)+v*.55));
     lights+=mix(vec3f(.02,1.,.66),vec3f(.51,.052,1.),v)*exp(-line*9.)*(1.-v)*(.18+n(m*vec2f(99.,2.))*.34);
   }
   c+=lights*smoothstep(.03,.44,up)*(select(.42,.88,id==6)+dot(u.bodies[2].xyz,vec3f(.35)));
 }
 return mix(mistColor()*.78,c,smoothstep(-.09,.025,d.y));
}
@fragment fn atmos(@builtin(position) px:vec4f)->@location(0) vec4f{
 if(diving()){return vec4f(oceanFog(direction(px.xy),350.),1.);}
 return vec4f(skyLand(direction(px.xy)),1.);
}
struct Geo{
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) c:vec3f,
 @location(3) m:f32
}
struct Frag{
 @builtin(position) clip:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) c:vec3f,
 @location(3) @interpolate(flat) m:f32,
 @location(4) local:vec3f
}
fn lightSpace(pt:vec3f)->vec3f{
 let s=sunDir();let r=normalize(cross(s,vec3f(0.,1.,0.)));
 let t=cross(r,s);
 let v=pt-vec3f(0.,0.,31.);
 return vec3f(dot(v,r)/86.,dot(v,t)/86.,.5-dot(v,s)/380.);
}
struct Skin{p:vec3f,n:vec3f}
fn deform(v:Geo,instance:u32)->Skin{
 var p=v.p;
 var norm=v.n;
 if(v.m>=100.){
   let root=u.herd[instance*2u];
   let pose=u.herd[instance*2u+1u];
   let id=landId();
   let phase=u.time*select(4.2,2.95,id==4)+f32(instance)*2.4;
   if(id==4){
     let span=max(0.,abs(p.x)-.18);
     let bend=sign(p.x)*(.13+.46*sin(phase-span*.61+p.z*.26));
     let xy=rot(p.xy,bend);let nn=rot(norm.xy,bend);
     p=vec3f(xy,p.z);norm=vec3f(nn,norm.z);
     p.y+=.146*sin(phase+p.z*1.23);
   }else if(id==1){
     let gait=phase+sign(p.x)*1.57+floor((p.z+.91)*2.55)*3.14;
     let leg=smoothstep(.71,1.22,abs(p.x));
     p.z+=.14*leg*sin(gait);
     p.y+=.13*leg*max(0.,cos(gait))+.024*sin(phase);
   }else{
     let stride=sin(phase)*sign(p.x*p.z);
     let foot=1.-smoothstep(.025,select(.97,.53,id==5),p.y);
     p.z+=foot*stride*.14;
     p.y+=foot*max(0.,cos(phase)*sign(p.x*p.z))*.11;
     p.x+=.175*sin(phase*.52+p.z)*smoothstep(.96,1.83,-p.z);
     p.y+=.03*sin(phase*2.)+.068*sin(phase*.41)*smoothstep(.65,1.43,p.z);
   }
   let yz=rot(p.yz,-pose.y);let xz=rot(vec2f(p.x,yz.y),root.w);
   let nYZ=rot(norm.yz,-pose.y);let nXZ=rot(vec2f(norm.x,nYZ.y),root.w);
   p=root.xyz+vec3f(xz.x,yz.x,xz.y)*pose.x;
   norm=vec3f(nXZ.x,nYZ.x,nXZ.y);
 }else if(v.m>=80.){
   let i=f32(instance);let group=instance%4u;
   let h=hash(vec2f(i,3.11));let species=floor(i/32.);
   let a=u.time*(.23+.022*species)+f32(group)*2.21+1.15*species+.44*h.x;
   let phase=u.time*(6.4+2.4*h.z)+i*2.4;
   let center=vec3f(5.6*sin(a),array<f32,4>(-8.,-19.,-44.,-67.)[group]+sin(a*2.),array<f32,4>(36.,54.,76.,99.)[group]+cos(a)*3.7)+(h-.5)*vec3f(6.,3.6,4.);
   let tail=smoothstep(.02,.58,-p.z);
   let beat=sin(phase+p.z*5.4);
   p.x+=.126*tail*beat;
   p.y+=.021*tail*cos(phase+p.z*3.);
   let bend=rot(norm.xz,.48*tail*beat);
   let turn=atan2(-3.7*sin(a),5.6*cos(a))-1.5708+.057*sin(phase);
   let bank=.22*sin(a)+.047*sin(phase);
   let wing=rot(p.xy,bank);
   let body=rot(vec2f(wing.x,p.z),turn);
   let tilt=rot(vec2f(bend.x,norm.y),bank);
   let nn=rot(vec2f(tilt.x,bend.y),turn);
   norm=vec3f(nn.x,tilt.y,nn.y);
   let flee=center-eyePos();
   p=center+vec3f(body.x,wing.y,body.y)*(.89+.73*h.z)+flee/max(.01,length(flee))*max(0.,1.7-length(flee));
 }else if(v.m>=40. && v.m<70.){
   let i=floor(v.m)-40.;
   let h=hash(vec2f(i,6.21));
   let phase=u.time*(.4+h.x*.37)+i*2.4;
   let base=select(vec3f(h.x*42.-21.,4.2+h.z*2.4,6.+h.y*59.),vec3f(-4.+i*1.8,4.3,6.+h.y*4.),i<5.);
   let center=base+vec3f(2.8*cos(phase),.75*sin(phase*2.74),1.6*sin(phase));
   let beat=sign(p.x)*(.33+.81*sin(u.time*9.3+5.*i));
   let wing=rot(p.xy,beat);
   let xz=rot(vec2f(wing.x,p.z),phase);
   let n=rot(norm.xy,beat);let nxz=rot(vec2f(n.x,norm.z),phase);
   norm=vec3f(nxz.x,n.y,nxz.y);
   p=center+vec3f(xz.x,wing.y,xz.y)*(.53+h.y*.36);
 }else
 if(v.m>=30.){
   let i=floor(v.m)-30.;
   let h=hash(vec2f(i,2.51));
   let a=u.time*(.095+.025*h.x)+i*.57-.55;
   let near=i<2.;
   let height=select(13.,5.,landId()==3);
   let rx=select(29.,17.,near);
   let rz=select(16.,8.,near);
   var center=vec3f(rx*sin(a),height+h.y*4.+1.4*sin(a*2.)+5.*u.bodies[2].y,select(39.+9.*h.z,14.+i*6.,near)+rz*cos(a));
   if(i>=40.){
     let j=i-40.;
     center=vec3f(12.*sin(a),-7.-j*17.+sin(a*2.)*1.7,40.+j*22.+7.*cos(a));
     p*=select(2.5,5.8,j==3.);
   }
   let angle=atan2(-rz*sin(a),rx*cos(a))-1.570796;
   let phase=u.time*1.93-i*.89;
   let flex=phase-abs(p.x)*.79+p.z*.3;
   let tail=smoothstep(1.05,4.4,-p.z);
   p.x+=tail*.52*sin(phase*1.4+p.z*1.48);
   p.y+=.13*tail*cos(phase+p.z*2.);
   let bank=.14*sin(a)+.16;
   let flap=sin(flex)*.24;
   p.y+=flap*abs(p.x)+p.x*bank;
   let gradX=sign(p.x)*(flap-.19*abs(p.x)*cos(flex))+bank;
   let gradZ=.093*cos(flex)*abs(p.x);
   let nxz=rot(norm.xz-norm.y*vec2f(gradX,gradZ),angle);
   norm=normalize(vec3f(nxz.x,norm.y,nxz.y));
   let wing=rot(p.xz,angle);
   p=center+vec3f(wing.x,p.y,wing.y)*select(.6+.39*h.z,1.22,near);
 }
 if(v.m==18.||v.m==19.){p.y-=10.*smoothstep(0.,1.,u.pad);}
 if(v.m==8.){p.y+=.84*sin(.48*u.time+p.x*.032+p.z*.02);}
 if(v.m==7. || (v.m==6. && landId()==3 && p.y<0. && v.c.y>.9 && v.c.z>.8 && v.c.x>.1)){p.x+=.073*sin(u.time*1.76+p.z*1.7+p.x)*sin(p.y*3.);}
 let b=u.bodies[2];
 if(v.m>=10.&&v.m<13.){
   let j=i32(v.m)-10;
   let center=u.bodies[3+j].xyz;
   let age=u.time-u.bodies[3+j].w;
   let activated=b[j]>.5;
   let done=select(0.,smoothstep(0.,1.4,age),activated);
   if(landId()==3){
     if(activated){
       if(p.y>center.y+4.){p.y-=7.8;}
       let orbit=rot(p.xz-center.xz,age*.5);
       p=vec3f(center.x+orbit.x,p.y+.18*sin(u.time*1.85),center.z+orbit.y);
     }
   }else if(fract(v.m)>.4){
     p.y=mix(p.y,center.y,done);
   }else{
     let rel=p-center;
     if(landId()==4){
       p.x=center.x+rel.x*(.49+.51*done);
       p.z+=abs(rel.x)*.14*sin(u.time*3.+p.y*2.);
     }
     if(landId()==6){
       p=center+rel*vec3f(.63+.37*done,1.,.63+.37*done);
       p.y+=.043*sin(u.time*2.+rel.x*3.)+.31*done;
     }
     if(landId()==5){p.y+=.037*sin(u.time*2.)*done;}
   }
 }
 return Skin(p,norm);
}
@vertex fn shadowVertex(v:Geo,@builtin(instance_index) instance:u32)->@builtin(position) vec4f{return vec4f(lightSpace(deform(v,instance).p),1.);}
@vertex fn surface(v:Geo,@builtin(instance_index) instance:u32)->Frag{
 let skin=deform(v,instance);
 let p=skin.p;
 let rel=p-eyePos();
 let xz=rot(rel.xz,u.bodies[0].w);
 let yz=rot(vec2f(rel.y,xz.y),u.bodies[1].x);
 return Frag(vec4f(2.*xz.x*focal()*u.size.y/u.size.x,2.*yz.x*focal(),yz.y-.055,yz.y),p,skin.n,v.c,v.m,v.p);
}
@group(0) @binding(5) var shadowMap:texture_depth_2d;
@group(0) @binding(6) var shadowSampler:sampler_comparison;
fn shadeAt(p:vec3f,N:vec3f)->f32{
 let s=lightSpace(p+N*.052);
 let uv=s.xy*vec2f(.5,-.5)+.5;
 if(any(abs(s.xy)>vec2f(.995))){return 1.;}
 var a=0.;
 for(var i=0;i<4;i++){
   let d=vec2f(f32(i%2)-.5,f32(i/2)-.5)*.00072;
   a+=textureSampleCompareLevel(shadowMap,shadowSampler,uv+d,s.z-.00022);
 }
 return a*.25;
}
@fragment fn rockFace(v:Frag)->@location(0) vec4f{
 let id=landId();let p=v.p;let t=length(p-eyePos());let ray=(p-eyePos())/t;
 if(u.bodies[1].w<0. && p.y<0.){discard;}
 let sun=sunDir();
 var N=normalize(v.n);
 if(dot(N,ray)>0.){N=-N;}
 let slope=abs(N.y);
 let uv=p.xz+vec2f(.57,.86)*p.y;
 let f=cloud(uv*.88);let g=cloud(uv*5.+f*2.);let grit=n(uv*135.);
 var color=v.c;var lum=vec3f(0.);
 let rough=vec3f(n(uv*23.),n(uv*28.+3.),n(uv*17.))-.5;
 N=normalize(N+rough*select(select(.19,.052,v.m==3.),.012,v.m>=70.)*(1.-smoothstep(10.,46.,t)));
 if(v.m<1.5){
   color*=.32+f*.82+g*.52+(grit-.5)*.24;
   if(v.m==0.){
     let cliff=1.-smoothstep(.56,.9,slope);
     color=mix(color,vec3f(.095,.084,.079)*(.32+f),cliff*.82);
     if(id==2||id==4){
       let ridge=sin(uv.x*16.+uv.y*5.+5.*f+1.4*sin(uv.y*2.));
       color*=1.+.125*ridge*(1.-smoothstep(4.,27.,t));
     }
     if(id==3){color*=.43+.57*smoothstep(.05,.75,p.y);}
     if(id==5){
       let crack=abs(cloud(uv*.22+g*.27)-.48);
       color*=.38+.62*smoothstep(.0,.083,crack);
       lum+=vec3f(.03,.29,.56)*exp(-crack*170.);
     }
     if(id==1){
       let seam=abs(cloud(uv*.36+g*.46)-.51);
       let heat=1.-smoothstep(-.21,.31,p.y+f*.43-.21);
       lum+=vec3f(3.5,.34,.009)*(heat*(.24+g*1.65)+exp(-seam*154.)*(1.-smoothstep(.12,1.,p.y)))*(.83+.17*sin(u.time*1.8+f*14.));
       color+=vec3f(.49,.036,.005)*(1.-smoothstep(.03,.54,p.y));
     }
   }else if(id==2||id==1){
     color*=.77+.23*sin(p.y*9.+f*4.)+.24*sin(p.y*2.+f);
   }
 }
 if(v.m==2.){lum=color*(1.34+.35*sin(u.time+p.x));}
 if(v.m==6.){lum=color*(.64+.18*sin(u.time*1.5+p.x+2.*p.y))*(.75+g*.54);}
 if(v.m==9.){color*=.46+f*.74+g*.38;lum+=vec3f(.048,.004,.041)*smoothstep(.48,.79,g);}
 if(v.m>=30.){
   if(fract(v.m)>.1){lum=color*select(1.7,1.16,v.m>=40.);}
   else{lum=.105*color+vec3f(.012,.058,.082)*pow(1.-abs(dot(N,ray)),3.);}
 }
 else if(v.m>=20.){
   let found=(u32(u.pad2.y)&(1u<<u32(v.m-20.)))!=0u;
   lum=select(color*(1.9+sin(u.time*3.)),vec3f(.01,.26,.22),found);
 }
 else if(v.m==19.){lum=color*2.;}
 else if(v.m==18.){lum=vec3f(.025,.013,.003);}
 else if(v.m>=15.){
   let idx=i32(v.m)-15;
   let rank=i32((u32(u.pad2.x)>>u32(idx))&1u);
   lum=select(color*1.75,vec3f(.09,2.,.53),rank==1);
 }
 else if(v.m>=10.){
   let lit=u.bodies[2][i32(v.m)-10]>.5;
   if(id==3||fract(v.m)>.1){
     lum=select(color*3.4,vec3f(.09,.95,.56),lit)*(.88+.19*sin(u.time*2.+p.y));
     if(id==1&&!lit){lum*=.56+.44*sin(u.time*2.+floor(v.m)-10.);}
   }else{
     color*=.81+.36*g;
     if(id==5){lum+=color*.33;}
   }
 }
 let shade=shadeAt(p,N);
 let skyFill=select(vec3f(.16,.224,.34),vec3f(.22,.105,.35),id==6||id==1);
 var c=color*(skyFill*(.47+.53*max(0.,N.y))+sunlight()*max(0.,dot(N,sun))*shade);
 let spec=pow(max(0.,dot(reflect(ray,N),sun)),52.);
 if(v.m>=30.&&v.m<100.){c+=color*.23+sunlight()*spec*.31;}
 if(v.m==5.||v.m==3.||(id==5&&v.m<10.)){
   c+=vec3f(.27,.58,.88)*pow(1.-abs(dot(ray,N)),4.)*.47+spec*sunlight()*shade;
   if(v.m==5.){
     let edge=pow(1.-abs(dot(N,ray)),3.);
     let vein=exp(-abs(f+.29*g-.6)*95.);
     let sheen=reflect(ray,N);
     c+=vec3f(.01,.15,.26)*(.28+g)+vec3f(.045,.24,.34)*vein+.28*mistColor()*max(0.,sheen.y);
     c+=vec3f(.1,.42,.52)*edge+vec3f(.2,.51,.7)*pow(max(0.,dot(sheen,sun)),14.);
   }
 }
 if(v.m==7.&&p.y>0.){c+=color*sunlight()*.33*shade;}
 if(v.m==1.){
   let layer=p.y*5.8+f*2.35+g*.61+p.x*.34;
   let seam=exp(-abs(sin(layer))*10.);
   c*=.87+g*.43-.34*seam;
   if(id==3){
     let moss=smoothstep(.44,.71,f+.19*g)*smoothstep(.27,.79,N.y);
     c=mix(c,c*vec3f(.7,1.8,1.05),moss);
     c+=vec3f(.17,.24,.28)*spec*(1.-smoothstep(.1,1.4,p.y));
   }
 }
 if(v.m>=100.){
   let edge=pow(1.-abs(dot(N,ray)),3.);
   if(fract(v.m)<.1){
     let fleece=n(v.local.zy*vec2f(94.,31.)+v.local.x*9.);
     let pigment=color*(.65+.31*g+.19*fleece);
     let lambert=max(0.,dot(N,sun));
     c=pigment*(skyFill*(.6+.5*N.y)+.12+sunlight()*lambert*shade*.62);
     lum=edge*vec3f(.036,.051,.065)+pigment*.045;
     if(id==1){c+=sunlight()*.14*spec;}
   }
   if(id==1){lum+=color*vec3f(1.45,.36,.038)*max(0.,-N.y);}
   if(id==5||id==6||id==2){c*=.88+.19*grit+.15*g;}
 }else if(v.m>=80.){
   // Staggered rows of reflective scales in body space, with a smooth face and fins.
   let uvScale=v.local.zy*vec2f(31.,47.);
   let tile=fract(uvScale+vec2f(.5*floor(uvScale.y),0.))-.5;
   let mask=smoothstep(.03,.086,abs(v.local.x))*(1.-smoothstep(.14,.24,v.local.z));
   let scaleEdge=exp(-abs(length(tile)-.44)*23.)*mask*(1.-smoothstep(2.,6.,t));
   let rim=pow(1.-abs(dot(N,ray)),2.);
   let glint=pow(max(dot(reflect(ray,N),normalize(vec3f(.35,.8,.54))),0.),24.);
   c=color*(.48+.76*max(0.,N.y)+.38*scaleEdge);
   lum+=color*.26+vec3f(.25,.68,.74)*(.26*rim+.17*scaleEdge+glint*.68);
 }
 if(id==6&&v.m==0.){c+=vec3f(.025,.16,.25)*exp(-length(p.xz-eyePos().xz)*.65)*g;}
 if(id==1&&v.m==1.){c+=vec3f(.68,.053,.007)*exp(-abs(p.y)*1.4)*g;}
 for(var j=0;j<3;j++){
   let center=u.bodies[3+j].xyz;
   let delta=center-p;
   let dist=length(delta);
   let lit=u.bodies[2][j]>.5;
   let tint=array<vec3f,7>(vec3f(1.),vec3f(1.,.19,.018),vec3f(.98,.59,.17),vec3f(.21,.76,1.),vec3f(.99,.54,.17),vec3f(.08,.62,1.),vec3f(.95,.09,.49))[id];
   let hue=select(tint,vec3f(.06,1.,.61),lit);
   let age=u.time-u.bodies[3+j].w;
   let waveRadius=age*9.;
   if(lit){
     let effect=1.-smoothstep(4.,15.,dist);
     let ring=exp(-abs(dist-6.-.34*sin(u.time*2.))*4.);
     if(id==1){lum*=1.-effect*.96;c+=vec3f(.04,.25,.32)*ring;}
     if(id==2){c+=vec3f(.09,.87,1.)*exp(-abs(delta.x+.27*sin(p.z)) *12.)*exp(-dist*.045);}
     if(id==3){c+=vec3f(.025,.67,.55)*ring;}
     if(id==4){c+=vec3f(1.,.49,.037)*ring;}
     if(id==5){c+=vec3f(.04,.66,.98)*exp(-abs(g-.52)*85.)*effect*2.;}
     if(id==6){lum+=vec3f(.08,.86,.64)*effect*(.5+.45*sin(u.time*2.-dist));}
   }
   c+=hue*(max(dot(N,delta/max(.01,dist)),0.)+.12)*1.7/(1.+dist*dist);
   c+=hue*exp(-abs(dist-waveRadius)*2.)*2.;
 }
 if(v.m==0.&&id!=3&&id!=4&&t<28.){
   for(var i=0;i<14;i++){
     let animal=u.herd[2*i];
     let offset=rot(p.xz-animal.xz,-animal.w);
     let spread=offset/select(vec2f(.43,1.),vec2f(1.14,.89),id==1)/u.herd[2*i+1].x;
     c*=1.-.71*exp(-dot(spread,spread)*1.34);
   }
 }
 if(diving()){return vec4f(submergedColor(p,ray,t,c,lum),1.);}
 return vec4f(air(c+lum,ray,t),1.);
}
@group(0) @binding(7) var dry:texture_2d<f32>;
@group(0) @binding(8) var reflection:texture_2d<f32>;
@group(0) @binding(9) var depths:texture_depth_2d;
@group(0) @binding(10) var linearClamp:sampler;
@fragment fn lagoon(@builtin(position) px:vec4f)->@location(0) vec4f{
 let eye=eyePos();let ray=direction(px.xy);let uv=px.xy/u.size;
 let base=textureLoad(dry,vec2i(px.xy),0).rgb;
 let depth=textureLoad(depths,vec2i(px.xy),0);
 if(ray.y>=-.0002){return vec4f(base,1.);}
 let bottom=.055/(max(1.-depth,.00001)*dot(ray,orient(vec3f(0.,0.,1.))));
 var t=-eye.y/ray.y;
 let ice=landId()==5;
 let amplitude=select(.45,.0,ice);
 if(bottom<t*.64){return vec4f(base,1.);}
 for(var i=0;i<5;i++){
   t=(waves((eye+ray*t).xz*1.36,7).x*amplitude-eye.y)/ray.y;
 }
 if(t>=bottom){return vec4f(base,1.);}
 let pt=eye+ray*t;
 let wave=waves(pt.xz*1.36,12);
 var slope=wave.yz*amplitude;
 let footprint=length(pt.xz-eye.xz);
 if(!ice){
   let rings=sin(footprint*25.-u.time*6.)*exp(-abs(footprint-1.8)*1.4);
   slope+=normalize(ray.xz)*.048*rings;
   for(var i=0;i<3;i++){
     let delta=pt.xz-u.bodies[i+3].xz;
     let r=length(delta);
     slope+=normalize(delta)*.14*sin(r*12.-u.time*3.)*exp(-abs(r-3.)*.8);
   }
 }else{slope=(vec2f(n(pt.xz*3.),n(pt.zx*3.))-.5)*.027;}
 slope*=1.-.8*smoothstep(24.,120.,t);
 let norm=normalize(vec3f(-slope.x,1.,-slope.y));
 let refl=reflect(ray,norm);
 let mirrorUV=vec2f(uv.x,1.-uv.y)+slope*vec2f(.11,.24);
 let reflected=textureSampleLevel(reflection,linearClamp,mirrorUV,0.).rgb;
 let through=bottom-t;
 let fresnel=.038+.962*pow(1.-max(0.,dot(-ray,norm)),4.2);
 let roughUV=uv+slope*.043*min(1.,through);
 let groundCol=textureSampleLevel(dry,linearClamp,roughUV,0.).rgb;
 let sparkle=pow(max(0.,dot(refl,sunDir())),435.);
 let caustic=pow(1.-abs(sin(cloud(pt.xz*1.15+u.time*.16)*11.)),4.);
 let trans=exp(-through*vec3f(.86,.39,.29));
 let deep=mix(vec3f(.003,.047,.093),vec3f(.006,.33,.31),exp(-through*.24));
 let water=mix(deep,groundCol*(1.+caustic*.62),trans);
 var col=mix(water,reflected,clamp(fresnel+.13,0.,1.))+sunlight()*sparkle*1.75;
 for(var j=0;j<3;j++){
   if(u.bodies[2][j]>.5){
     let r=length(pt.xz-u.bodies[j+3].xz);
     let wavefront=sin(r*3.6-u.time*3.);
     col+=vec3f(.035,.91,.73)*pow(max(0.,wavefront),8.)*exp(-r*.14);
   }
 }
 let froth=cloud(pt.xz*vec2f(2.4,5.)+u.time*.42);
 let foam=smoothstep(.41,.71,wave.x+.64*(froth-.49))+exp(-through*3.)*smoothstep(.32,.68,froth);
 col=mix(col,vec3f(.71,.89,.92),min(foam,.9));
 if(ice){col=mix(base,reflected,.29+.46*fresnel);}
 return vec4f(mix(col,mistColor(),smoothstep(60.,240.,t)),1.);
}
struct Mote{ @builtin(position) clip:vec4f,@location(0) q:vec2f,@location(1) c:vec3f }
@vertex fn speck(@builtin(vertex_index) k:u32,@builtin(instance_index) i:u32)->Mote{
 let h=hash(vec2f(f32(i),4.));let id=landId();
 let origin=eyePos();
 let wind=vec3f(.72,select(-.65,.86,id==1||id==6),.24);
 let extent=vec3f(42.,22.,42.);
 let p=(fract(h+(wind*u.time+sin(h.zxy*17.+u.time*.74)-origin)/extent)-.5)*extent;
 let xz=rot(p.xz,u.bodies[0].w);let yz=rot(vec2f(p.y,xz.y),u.bodies[1].x);
 let q=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[k];
 let size=.014+.035*h.x;
 let pos=(vec2f(xz.x,yz.x)+q*size)*2.*focal()*vec2f(u.size.y/u.size.x,1.);
 let c=array<vec3f,7>(vec3f(0.),vec3f(3.,.38,.03),vec3f(1.,.71,.38),vec3f(.28,.72,.9),vec3f(1.,.62,.2),vec3f(.72,.89,1.),vec3f(.09,1.,.74))[id];
 return Mote(vec4f(pos,yz.y-.055,yz.y),q,c*(.6+.4*sin(u.time*2.+h.y*32.))*smoothstep(.6,2.,yz.y));
}
@fragment fn spark(v:Mote)->@location(0) vec4f{return vec4f(v.c*exp(-5.*dot(v.q,v.q)),1.);}
