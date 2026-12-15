// Two passes for the sunlight and the painted surface. The print pass uses
// linear eye depth to keep a fine ink outline even at street level.
const isSmall=()=>innerWidth<700;
const canvas=document.querySelector('#view');
const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.autoClear=false;
renderer.setClearColor(0xe9d6b2);
const camera=new THREE.PerspectiveCamera(35,1,.17,345);
const sun=new THREE.OrthographicCamera(-56,56,56,-56,1,250);
const frustum=new THREE.Frustum(), clip=new M4(), sunClip=new M4();
function target(w,h){
  let t=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  t.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  return t;
}
const shadowSize=isSmall()?1024:2048, lightMap=target(shadowSize,shadowSize), viewMap=target(4,4);
function grain(){
  const n=256, a=new Uint8Array(n*n*4);
  for(let i=0;i<a.length;i++)a[i]=Math.floor(rand(0,256));
  const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
const uniform=value=>({value});
const uniforms={
  joints:uniform(null),paletteHeight:uniform(1),fabric:uniform(linen),earth:uniform(null),
  field:uniform(grain()),seconds:uniform(0),fromSun:uniform(sunClip),solar:uniform(lightMap.depthTexture),
  sunStep:uniform(1/shadowSize),shadowSpan:uniform(100),sunOn:uniform(1),
  fogStart:uniform(30),fogEnd:uniform(80),focus:uniform(new V3()),
  picture:uniform(viewMap.texture),depthImage:uniform(viewMap.depthTexture),
  px:uniform(new THREE.Vector2(1,1)),plane:uniform(new THREE.Vector2()),pan:uniform(0)
};
const vShader=`
  attribute vec4 tint;
  #ifdef SOLID
    attribute vec4 row0,row1,row2,tileRect;
  #else
    attribute vec3 st;
  #endif
  uniform sampler2D joints;
  uniform float paletteHeight;
  varying vec3 pos, ink, stamp;
  varying float dist;
  mat4 joint(float id){
    vec2 p=vec2((mod(id,256.)*4.+.5)/1024.,(floor(id/256.)+.5)/paletteHeight);
    vec2 h=vec2(1./1024.,0.);
    return mat4(texture2D(joints,p),texture2D(joints,p+h),texture2D(joints,p+2.*h),texture2D(joints,p+3.*h));
  }
  void main(){
    vec4 p=vec4(position,1.);
    #ifdef SOLID
      #ifdef ROUND
        p.xz*=mix(tileRect.y,tileRect.x,p.y+.5);
        stamp=vec3(0.);
      #else
        stamp=vec3(tileRect.xy+tileRect.zw*uv,step(.00001,tileRect.z));
      #endif
      p=vec4(dot(row0,p),dot(row1,p),dot(row2,p),1.);
    #else
      stamp=st;
    #endif
    if(tint.w>.5)p=joint(tint.w)*p;
    ink=tint.rgb;pos=p.xyz;
    vec4 view=viewMatrix*p;
    dist=-view.z;
    gl_Position=projectionMatrix*view;
  }
`;
const fShader=`
  uniform sampler2D fabric,field,earth,solar;
  uniform float seconds,shadowSpan,sunStep,sunOn,fogStart,fogEnd,pan;
  uniform mat4 fromSun;
  uniform vec3 focus;
  varying vec3 pos,ink,stamp;
  varying float dist;
  float value(vec2 q){return texture2D(field,q/256.).r;}
  float shadowAt(vec3 p){
    if(sunOn<=0.)return 0.;
    vec3 q=(fromSun*vec4(p,1.)).xyz*.5+.5;
    float edge=smoothstep(.41,.495,max(abs(q.x-.5),abs(q.y-.5)));
    if(edge>=1.)return 0.;
    vec2 uv=q.xy/sunStep-.5, f=fract(uv);
    vec2 aa=(floor(uv)+.5)*sunStep;
    vec4 z=vec4(texture2D(solar,aa).r,texture2D(solar,aa+vec2(sunStep,0.)).r,
               texture2D(solar,aa+vec2(0.,sunStep)).r,texture2D(solar,aa+vec2(sunStep)).r);
    z=step(z,vec4(q.z-.00014-shadowSpan*.000001));
    return sunOn*(1.-edge)*mix(mix(z.x,z.y,f.x),mix(z.z,z.w,f.x),f.y);
  }
  void main(){
    float a=1.;
    vec3 c=ink;
    #ifdef WASH
      a=stamp.z*pow(max(0.,1.-dot(stamp.xy*2.-1.,stamp.xy*2.-1.)),2.);
      if(a<.01)discard;
    #elif defined(STROKE)
      a=.76;
    #else
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      float light=max(0.,dot(N,normalize(vec3(-.53,1.,.42))));
      float occlusion=shadowAt(pos+N*.012);
      if(stamp.z>2.5){
        vec2 q=pos.xz*vec2(.57,5.);
        float t=seconds*.28;
        float eddy=value(q*.38+vec2(t*.18,0.));
        float r=value(q+vec2(eddy+t,eddy*.52+t*.18));
        float glint=smoothstep(.82,.997,r)*smoothstep(.16,.7,eddy);
        c=mix(vec3(.555,.57,.46),vec3(.806,.737,.561),.24+.33*eddy+.17*r+.16*value(pos.xz*.21));
        c+=glint*vec3(.225,.206,.166);
        c*=1.-occlusion*.23;
      }else{
        if(stamp.z>1.5){
          c=texture2D(earth,vec2(pos.x/768.+.5,.5-pos.z/160.)).rgb;
          c*=.95+.06*value(pos.xz*.41)+.032*value(pos.xz*6.);
        }else if(stamp.z>.5){
          vec4 print=texture2D(fabric,stamp.xy);
          if(print.a<.4)discard;
          c=print.rgb;
        }
        float lum=.765+.119*N.y+.209*light;
        c*=vec3(lum+.048,lum+.016,lum-.012);
        c*=1.-vec3(.208,.232,.23)*occlusion;
        c*=.971+.058*value((pos.xz+pos.y*vec2(.21,1.))*3.);
      }
    #endif
    float fog=smoothstep(fogStart,fogEnd,dist);
    float outside=max(smoothstep(312.,344.,abs(pos.x)),smoothstep(31.,60.,abs(pos.z)));
    fog=max(fog,outside);
    c=mix(c,vec3(.914,.839,.698),fog);
    gl_FragColor=vec4(c,a);
  }
`;
const mats=new Map();
function surface(type,depth=false){
  let k=type+depth;
  if(mats.has(k))return mats.get(k);
  const defs={};
  if(['box','cyl','ball'].includes(type))defs.SOLID=1;
  if(type==='cyl')defs.ROUND=1;
  if(type==='line')defs.STROKE=1;
  if(type==='shade')defs.WASH=1;
  const trans=type==='line'||type==='shade';
  const m=new THREE.ShaderMaterial({
    uniforms,defines:defs,vertexShader:vShader,fragmentShader:depth?'void main(){gl_FragColor=vec4(1.);}':fShader,
    side:THREE.DoubleSide,transparent:trans,depthWrite:!trans,colorWrite:!depth,
    extensions:{derivatives:true},polygonOffset:depth,polygonOffsetFactor:1.55,polygonOffsetUnits:2
  });
  mats.set(k,m);return m;
}
const press=new THREE.Scene(), paperCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const printMat=new THREE.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
    varying vec2 tc;
    uniform sampler2D field,picture,depthImage;
    uniform vec2 px,plane;
    uniform float fogStart,fogEnd,pan;
    float depth(vec2 uv){
      float z=texture2D(depthImage,uv).r;
      return plane.x*plane.y/(plane.y-z*(plane.y-plane.x));
    }
    void main(){
      vec2 d=px*.79;
      float z=depth(tc);
      vec4 dz=vec4(depth(tc+vec2(d.x,0.)),depth(tc-vec2(d.x,0.)),depth(tc+vec2(0.,d.y)),depth(tc-vec2(0.,d.y)));
      float w=1.-smoothstep(fogStart,fogEnd,z);

      float k=max(abs(dz.x+dz.y-2.*z),abs(dz.z+dz.w-2.*z))/max(.015,z*.0036);
      float edge=smoothstep(.45,2.45,k)*w;
      vec3 c=texture2D(picture,tc).rgb;
      edge*=smoothstep(.005,.071,length(c-vec3(.914,.839,.698)));
      vec3 f=texture2D(field,gl_FragCoord.xy/256.).rgb;
      vec3 halo=texture2D(picture,tc+d*.56).rgb+texture2D(picture,tc-d*.56).rgb;
      c=mix(c,halo*.5,.12+edge*.105);
      float l=dot(c,vec3(.31,.55,.14));
      c=mix(vec3(l*1.09,l*.975,l*.824),c,.875);
      c=mix(c,vec3(.157,.096,.054),edge*(.275+.19*f.g)*(1.-pan*.69));
      c+=vec3(.024,.014,.007);
      vec2 xy=tc*2.-1.;
      float margin=smoothstep(.48,1.65,dot(xy,xy));
      c=mix(c,vec3(.923,.841,.675),margin*.137);
      float silk=sin(gl_FragCoord.x*2.85+f.y*.22)+sin(gl_FragCoord.y*2.12+f.r*.37);
      c+=.038*(f.b-.5)+.006*silk+.014*(texture2D(field,tc*.18).r-.5);
      gl_FragColor=vec4(c,1.);
    }
  `
});
press.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),printMat));
function resizeStage(scale=1){
  const d=Math.min(devicePixelRatio*1.3,Math.sqrt(3140000/(innerWidth*innerHeight)),isSmall()?2:1.6)*scale;
  const screen=Math.min(devicePixelRatio,d);
  renderer.setSize(Math.round(innerWidth*screen),Math.round(innerHeight*screen),false);
  const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
  viewMap.setSize(w,h);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  uniforms.px.value.set(1/w,1/h);
}
let sunTime=-1;
const lastSun=new V3(Infinity,Infinity,Infinity);
function cull(cam,depth,panorama){
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const m=camera.matrixWorldInverse.elements;
  for(let b of batches){
    // Fog in the vertex shader is based on depth along the optical axis.
    // Radial distance would remove the sides of an ultra-wide view early.
    const p=b.sphere.center,depthToEye=-(m[2]*p.x+m[6]*p.y+m[10]*p.z+m[14]);
    const eyeDist=b.sphere.center.distanceTo(camera.position);
    const nearest=eyeDist-b.sphere.radius;
    b.draw.visible=b.sphere.radius>=0 && frustum.intersectsSphere(b.sphere) &&
      (panorama?b.range===Infinity:depthToEye-b.sphere.radius<uniforms.fogEnd.value && eyeDist-b.sphere.radius*.59<b.range) &&
      (!depth||!(b.type==='line'||b.type==='shade'||b.range<45));
    if(!b.draw.visible)continue;
    b.draw.geometry=(depth||nearest>21||panorama)?b.coarse:b.geo;
    b.draw.material=depth?b.depth:b.mat;
  }
}
function renderInk(time,center,dist,all=false){
  uniforms.seconds.value=time;uniforms.focus.value.copy(center);
  // Use camera-relative depths even when the eye is kilometres away
  // from the scroll on a portrait screen. Keep the painted bank fade.
  const fade=all?1:THREE.MathUtils.smoothstep(dist,105,295);
  const overview=all||dist>=175;
  uniforms.fogStart.value=mix(dist*.84+10,dist+415,fade);
  uniforms.fogEnd.value=mix(dist*1.22+57,dist+505,fade);
  uniforms.plane.value.set(camera.near,camera.far);
  uniforms.pan.value=fade;uniforms.sunOn.value=all?0:1-THREE.MathUtils.smoothstep(dist,95,175);
  const halfFov=Math.tan(camera.fov*PI/360);
  const reach=(uniforms.fogEnd.value+12)*Math.sqrt(1+halfFov*halfFov*(1+camera.aspect**2));
  motion(time,camera.position,all||sunTime<0,reach);
  if(!overview&&(time-sunTime>(dist<48?.055:.092)||lastSun.distanceTo(center)>6||Math.abs(clamp(dist*1.82,25,137)-uniforms.shadowSpan.value)>12||sunTime<0)){
    sunTime=time;lastSun.copy(center);
    const span=clamp(dist*1.82,25,137);
    uniforms.shadowSpan.value=span;
    sun.left=sun.bottom=-span/2;sun.top=sun.right=span/2;
    sun.position.set(-53,100,42).add(center);sun.lookAt(center);sun.updateProjectionMatrix();sun.updateMatrixWorld();
    sunClip.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    cull(sun,true,false);
    renderer.setRenderTarget(lightMap);renderer.clear();renderer.render(stage,sun);
  }
  camera.updateMatrixWorld();cull(camera,false,overview);
  renderer.setRenderTarget(viewMap);renderer.clear();renderer.render(stage,camera);
  stats.draws=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;
  renderer.setRenderTarget(null);renderer.render(press,paperCam);
}
