fn diving()->bool{return landId()==3 && eyePos().y<0. && u.bodies[1].w>0.;}
fn oceanFog(ray:vec3f,t:f32)->vec3f{
 let eye=eyePos();
 let shallow=exp(eye.y*.032);
 let light=normalize(vec3f(.32,.88,.34));
 let scatter=max(0.,dot(ray,light));
 let down=smoothstep(-.85,.93,ray.y);
 var haze=mix(vec3f(.001,.008,.028),vec3f(.006,.14,.22),down)*(.21+shallow*1.54);
 haze+=vec3f(.085,.56,.69)*pow(scatter,9.)*(.07+shallow*1.3);
 let drift=vec2f(.12,-.04)*u.time;
 var volume=0.;
 for(var i=0;i<7;i++){
   let p=eye+ray*min(t,42.)*(f32(i)+.5)/7.;
   let uv=(p.xz-p.y*light.xz/light.y)*vec2f(.22,.064);
   volume+=pow(max(0.,n(uv+drift)*.68+n(uv*2.1-drift)*.32),4.);
 }
 haze+=vec3f(.046,.34,.39)*volume*(.18+shallow)*(.28+scatter);
 if(ray.y>.01 && -eye.y/ray.y<t){
   let pt=eye-ray*eye.y/ray.y;
   let wave=waves(pt.xz*.8,7);
   let N=normalize(vec3f(wave.y*.45,1.,wave.z*.45));
   let aperture=smoothstep(.62,.71,dot(ray,N));
   haze+=shallow*(vec3f(.08,.36,.45)*aperture+vec3f(.9,1.35,1.2)*pow(max(0.,dot(reflect(-light,N),ray)),28.));
 }
 return haze;
}
fn submergedColor(p:vec3f,ray:vec3f,t:f32,c:vec3f,lum:vec3f)->vec3f{
 let uv=p.xz*.41+p.y*vec2f(.27,.24);
 let ripple=cloud(uv*.53+u.time*.11);
 let lattice=abs(sin(uv.x*2.+ripple*8.)+sin(uv.y*2.3-ripple*5.+u.time*.6));
 let caustic=exp(-lattice*7.)*exp(p.y*.045);
 let lamp=smoothstep(.79,.995,dot(ray,orient(vec3f(0.,0.,1.))))*exp(-t*.14);
 let lit=c*(vec3f(.24,.75,.83)*(.22+exp(p.y*.038)*(.7+caustic*3.))+lamp*1.8);
 let trans=exp(-t*vec3f(.09,.052,.042));
 let ring=exp(-abs(t-u.bodies[2].w*24.)*1.66);
 return mix(oceanFog(ray,t),lit+lum,trans)+vec3f(.03,.9,1.)*ring;
}
