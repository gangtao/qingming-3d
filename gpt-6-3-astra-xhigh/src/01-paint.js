const canvas=document.querySelector('#view');
function createRenderer(){
  try{return new T.WebGLRenderer({canvas,premultipliedAlpha:false,powerPreference:'high-performance'})}
  catch(err){document.querySelector('#loading').textContent='请开启浏览器硬件加速后重试';throw err}
}
const renderer=createRenderer();
const camera=new T.PerspectiveCamera(36,1,.25,260), sun=new T.OrthographicCamera(-40,40,40,-40,.1,220);
function target(w,h){
  const rt=new T.WebGLRenderTarget(w,h);
  rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);return rt;
}
const mobile=matchMedia('(max-width:700px)').matches, atlas=document.createElement('canvas');
atlas.width=atlas.height=1024;
const signs=new T.CanvasTexture(atlas), words=[];
function tablet(x,y,z,w,h,text,vertical=false,dark=false){
  const id=words.length;
  words.push({text,dark,vertical});
  box(x,y,z,w+.09,h+.09,.095,ink);
  face([x-w/2,y-h/2,z+.055],[x+w/2,y-h/2,z+.055],[x+w/2,y+h/2,z+.055],[x-w/2,y+h/2,z+.055],0xffffff,1,1,10+id);
}
function letter(){
  const ctx=atlas.getContext('2d');
  words.forEach(({text,dark,vertical},i)=>{
    ctx.save();ctx.translate(i%4*256,Math.floor(i/4)*256);ctx.fillStyle=dark?'#41291e':'#fae0a1';ctx.fillRect(0,0,256,256);
    ctx.strokeStyle=ctx.fillStyle=dark?'#ffe7ac':'#44251c';ctx.lineWidth=3;ctx.strokeRect(6,6,244,244);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='194px Kai,serif';
    ctx.scale(vertical?1:1/text.length,vertical?1/text.length:1);
    Array.from(text).forEach((l,j)=>ctx.fillText(l,128+(vertical?0:256*j),134+(vertical?256*j:0)));
    ctx.restore();
  });signs.needsUpdate=true;
}
const shadowRT=target(mobile?1024:2048,mobile?1024:2048), art=target(1,1);
const grain=new Uint8Array(256*256*4);
for(let j=0;j<grain.length;j++)grain[j]=rnd(0,256);
const noise=new T.DataTexture(grain,256,256);
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;
noise.minFilter=T.LinearMipMapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
const uniform=value=>({value}), uniforms={
  matrices:uniform(poses),matrixRows:uniform(512), clock:uniform(0), sunMap:uniform(shadowRT.depthTexture), glyph:uniform(signs),
  sunVP:uniform(new T.Matrix4()), grain:uniform(noise), span:uniform(50),
  shadowStep:uniform(1/shadowRT.width),paper:uniform(new T.Color(0xf2dfb9))
};
const vs=`
uniform sampler2D matrices;
attribute vec2 pose;
attribute vec3 pigment,pattern;
uniform float clock,matrixRows;
varying vec3 pos,col,uvt;
vec4 columnAt(float i,float n){
  return texture2D(matrices,vec2((mod(i,64.)*4.+n+.5)/256.,(floor(i/64.)+.5)/matrixRows));
}
void main(){
  pos=position;
  if(pose.x>.5){
    float id=pose.x;
    mat4 m=mat4(columnAt(id,0.),columnAt(id,1.),columnAt(id,2.),columnAt(id,3.));
    pos=(m*vec4(position,1.)).xyz;
  }
  if(pose.y>0.){
    pos.x+=pose.y*(.6*sin(clock*1.6+pos.x)+.4*sin(clock*2.7+pos.z*.9));
    pos.z+=pose.y*.48*sin(clock*2.2+pos.y*2.);
  }
  col=pigment;uvt=pattern;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const blocker=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:vs,fragmentShader:`
varying vec3 uvt;
void main(){
  if(uvt.z>5.5&&uvt.z<7.5)discard;
  gl_FragColor=vec4(1.);
}`});
const paint=new T.ShaderMaterial({uniforms,side:T.DoubleSide,extensions:{derivatives:true},vertexShader:vs,
fragmentShader:`
varying vec3 pos,col,uvt;
uniform mat4 sunVP;
uniform sampler2D sunMap,glyph,grain;
uniform vec3 paper;
uniform float span,clock,shadowStep;
float shade(vec3 N){
  vec3 p=(sunVP*vec4(pos+N*.025,1.)).xyz*.5+.5;
  float f=smoothstep(.0,.06,.5-max(abs(p.x-.5),abs(p.y-.5)));
  if(f==0.)return 0.;
  float z=p.z-.00034;
  vec2 d=vec2(.85,.34)*shadowStep;
  float a=step(texture2D(sunMap,p.xy+d).x,z)+step(texture2D(sunMap,p.xy-d).x,z);
  d=vec2(-d.y,d.x);
  return f*.25*(a+step(texture2D(sunMap,p.xy+d).x,z)+step(texture2D(sunMap,p.xy-d).x,z));
}
float seam(float x,float r){return 1.-smoothstep(r*.4,r+max(.001,fwidth(x)),abs(fract(x+.5)-.5));}
void main(){
  vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
  vec2 st=pos.xz+pos.y*vec2(.43,.9);
  vec2 uv=uvt.xy;
  float t=floor(uvt.z+.5);
  vec3 c=col;
  vec4 n=texture2D(grain,st*.026);
  float brush=texture2D(grain,st*.006).x-.5;
  float dirt=texture2D(grain,st*.0014).y-.5;
  if(t==1.){
    float u=uv.x*5.,v=uv.y*4.2;
    float a=1.-smoothstep(.22,.98,max(fwidth(u),fwidth(v)));
    c*=1.+a*(.18*cos(6.28*u)-.31*seam(v+.13*cos(u*6.28),.034)-.16*seam(u+.25,.045));
  }else if(t==2.){
    c*=.98+.48*(texture2D(grain,uv*vec2(.39,.013)).r-.5)-.13*seam(uv.y*1.8,.066);
  }else if(t==3.){
    vec2 b=vec2((pos.x+pos.z)*1.68,pos.y*4.5);
    c*=1.+.13*(texture2D(grain,(floor(b)+.5)/256.).g-.5)-.21*max(seam(b.x+.5*mod(floor(b.y),2.),.025),seam(b.y,.043))*(1.-smoothstep(.25,1.,fwidth(b.y)));
  }else if(t==4.){
    vec2 w=pos.xz*vec2(.006,.09);
    float a=texture2D(grain,w+vec2(clock*.012,brush*.014)).g;
    float b=texture2D(grain,w*.53+vec2(-clock*.008,.0)).b;
    c+=vec3(.25,.23,.16)*smoothstep(1.32,1.77,a+b)+.064*(b-.5)+.055*dirt;
  }else if(t==5.){
    c*=1.-.27*seam(uv.y*4.,.026)*(1.-smoothstep(.18,1.,fwidth(uv.y*4.)));
  }else if(t==6.){
    float r=length(uv*2.-1.);
    if(r>.86+.22*(n.b-.5))discard;
    c*=.95+.17*r;
  }else if(t==7.){
    float r=length(uv*2.-1.);
    if(r>.78+.38*(n.g-.5))discard;
  }else if(t>=10.){
    float i=t-10.;
    c=texture2D(glyph,(vec2(mod(i,4.),3.-floor(i/4.))+uv*.996+.002)*.25).rgb;
  }
  float diffuse=max(dot(N,vec3(-.48,.82,.31)),0.);
  float sh=shade(N);
  c*=.76+.12*N.y+.245*diffuse;
  c*=1.-sh*vec3(.251,.26,.213);
  c+=.048*(n.r-.5)+.048*brush+.039*dirt;
  if(t<0.)c+=.089*brush+.05*dirt;
  float d=distance(pos,cameraPosition);
  float fog=smoothstep(span*.74,span*1.83+12.,d)*.94;
  fog=max(fog,smoothstep(28.,46.,abs(pos.z))*.98);
  fog=max(fog,smoothstep(285.,298.,abs(pos.x-300.)));
  if(t==7.){
    float opacity=(1.-smoothstep(.23,1.,length(uv*2.-1.)))*.31;
    gl_FragColor=vec4(mix(c,paper,.5),opacity);
  }else gl_FragColor=vec4(mix(c,paper,fog),1.-fog);
}`});
const vapor=paint.clone();
vapor.uniforms=uniforms;vapor.transparent=true;vapor.depthWrite=false;
const sheet=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,2);
const wash=new T.ShaderMaterial({uniforms:{...uniforms, image:uniform(art.texture),depth:uniform(art.depthTexture),
  pixel:uniform(new T.Vector2()),nearFar:uniform(new T.Vector2())},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
  varying vec2 v;
  uniform vec2 pixel,nearFar;
  uniform sampler2D image,depth,grain;
  uniform vec3 paper;
  float dist(vec2 p){
    float z=texture2D(depth,p).x;
    return nearFar.x/(1.-z+z*nearFar.x/nearFar.y);
  }
  void main(){
    vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
    float d=dist(v);
    vec4 gap=vec4(dist(v+x),dist(v-x),dist(v+y),dist(v-y))-d;
    float edge=max(abs(gap.x+gap.y),abs(gap.z+gap.w))/max(.013,d*pixel.y);
    vec3 c=texture2D(image,v).rgb;
    if(d>=nearFar.y*.999)c=paper;
    float ink=smoothstep(1.25,5.,edge)*(1.-smoothstep(120.,200.,d));
    c=mix(c,vec3(.18,.115,.075),texture2D(image,v).a*ink*.44*(1.-smoothstep(.11,.37,length(c-paper))*.24));
    vec2 p=gl_FragCoord.xy;
    vec3 n=texture2D(grain,p/256.).xyz;
    float silk=.042*(n.x-.5)+.012*sin(p.x*2.5)+.009*cos(p.y*2.8)+.035*(texture2D(grain,p/3300.).b-.5);
    c+=silk;
    c=mix(c,vec3(.98,.893,.725),.055);
    gl_FragColor=vec4(c*(1.035-.145*dot(v-.5,v-.5)),1.);
  }`});
sheet.add(new T.Mesh(new T.PlaneGeometry(2,2),wash));
renderer.setClearColor(uniforms.paper.value,0);
let tick=0, lastSun=new T.Vector3(1e3,0,0);
function draw(t,focus,d,all=false){
  const dir=new T.Vector3();camera.getWorldDirection(dir);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const extent=all?320:max(22,d*.86),sphere=new T.Sphere();
  uniforms.clock.value=t;uniforms.span.value=all?1000:max(21,d);
  for(const g of groups){
    const v=sphere.center.set(g.x,3,g.z);sphere.radius=g.r;
    const dist=v.distanceTo(camera.position);
    const local=v.distanceTo(focus);
    const hidden=g.cut&&d<34&&local>3&&local<d+g.r*.45&&v.clone().sub(focus).dot(dir)<-1.5&&
      abs((g.x-focus.x)*dir.z-(g.z-focus.z)*dir.x)<g.r*.79;
    g.shown=all||(!hidden&&dist-g.r<max(36,d*1.87)&&frustum.intersectsSphere(sphere));
    g.active=g.shown||local<extent*1.32+g.r;
    g.close=!all&&dist-g.r<(mobile?23:42);
    for(const m of g.meshes)m.visible=g.active&&(!m.userData.fine||g.close);
  }
  animate(t);
  if(all||tick++%3===0||focus.distanceTo(lastSun)>1.5||abs(sun.right-extent)>1){
    sun.position.copy(focus).add(new T.Vector3(-48,82,31));sun.lookAt(focus);
    sun.left=sun.bottom=-extent;sun.top=sun.right=extent;sun.updateProjectionMatrix();sun.updateMatrixWorld();
    uniforms.sunVP.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    lastSun.copy(focus);
    scene.overrideMaterial=blocker;renderer.setRenderTarget(shadowRT);renderer.render(scene,sun);scene.overrideMaterial=null;
  }
  for(const g of groups)for(const m of g.meshes)m.visible=g.shown&&(!m.userData.fine||g.close);
  renderer.setRenderTarget(art);renderer.render(scene,camera);
  counts.draws=renderer.info.render.calls;counts.triangles=renderer.info.render.triangles;
  wash.uniforms.nearFar.value.set(camera.near,camera.far);
  renderer.setRenderTarget(null);renderer.render(sheet,orth);
}
