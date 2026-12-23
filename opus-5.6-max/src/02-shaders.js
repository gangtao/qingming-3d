/* ============================================================
 * 02-shaders  所有材质共用一套光照。画一帧分四道：
 *   先画实物；再由深度求墨线和雾，勾到画面上；
 *   然后把细枝罩上去，枝条后面的墨线才不会被抹掉；末了罩上绢底。
 * ============================================================ */
const SILK = [0.752, 0.628, 0.436];
const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(-0.46, 0.76, 0.46).normalize() },
  uTex: { value: null },
  uSign: { value: null },
  uSilk: { value: null },
  uSpray: { value: null },
  uShadow: { value: null },
  uShadowM: { value: new THREE.Matrix4() },
  uShOn: { value: 0 },
  uShPx: { value: new THREE.Vector2(1 / 4096, 1 / 1024) },
  uBones: { value: null },
  uFade: { value: null },
  uWind: { value: new THREE.Vector4(0.86, 0.35, 1, 0) },
  uPxA: { value: 0.001 },
  uGround: { value: null },
  uGRect: { value: new THREE.Vector4(-300, -64, 600, 128) },
  uFocus: { value: 50 },
  uTile: { value: new THREE.Vector3(0.7, 0.7, 0.7) }
};

const GLSL_COMMON = /* glsl */ `
precision highp float; precision highp int; precision mediump sampler2DArray; precision highp sampler2DShadow;
uniform vec3 uSun; uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform float uShOn; uniform vec2 uShPx;
uniform float uTime;
const float TILE_FAR = 1.2;
float tileRow(float mk, float q){ return 1.+mix(.09,-.27,mk)*smoothstep(1.1,2.,q); }
float sunShadow(vec3 wp, vec3 n){
  float s = 1.;
  if(uShOn>0.){ float nd=dot(n,uSun); vec4 q = uShadowM*vec4(wp+n*(.04+uShOn*2.*sqrt(max(1.-nd*nd,0.))),1.); vec3 c=q.xyz*.5+.5; if(c.x>.0&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.){ c.z-=.0006; vec2 p=uShPx;
    s = .25*(texture(uShadow,c+vec3(-p.x*.9,-p.y*.4,0.))+texture(uShadow,c+vec3(p.x*.4,-p.y*.9,0.))+texture(uShadow,c+vec3(p.x*.9,p.y*.4,0.))+texture(uShadow,c+vec3(-p.x*.4,p.y*.9,0.))); } }
  return s; }
vec3 paint(vec3 alb, vec3 n, float sh){
  float nd=dot(n,uSun), up=n.y*.5+.5; vec3 amb=mix(vec3(.62,.575,.53),vec3(.765,.755,.73),up); float w=clamp(nd*.5+.5,0.,1.);
  return alb*(amb*(.78+.22*w)+vec3(.40,.38,.345)*max(nd,0.)*sh); }
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int a=i.x^i.y; return (float(((a&1)<<3)|((i.y&1)<<2)|((a&2))|((i.y&2)>>1))+.5)/16.; }
`;
const shUni = () => ({
  uTime: U.uTime,
  uSun: U.uSun,
  uShadow: U.uShadow,
  uShadowM: U.uShadowM,
  uShOn: U.uShOn,
  uShPx: U.uShPx
});
const TEXFETCH = /* glsl */ `
uniform sampler2DArray uTex; uniform sampler2D uSign;
vec3 pick(vec3 t){ if(t.z>40.) return texture(uSign,t.xy).rgb; return texture(uTex,vec3(t.xy,floor(t.z+.5))).rgb; }`;

/* 风：旗幌、灯串按权重飘动 */
const GLSL_WIND = /* glsl */ `
uniform vec4 uWind;
vec3 flutter(vec3 p, vec3 n, float w){ float s=(n.z+.013*n.x)>=0.?1.:-1.; vec3 d=normalize(vec3(n.x,0.,n.z)*s+vec3(1e-4)); float k=dot(p.xz,vec2(1.7,1.1))+p.y*2.1;
  return (d*(sin(uTime*2.1+k)*.11+sin(uTime*3.7+k*1.9)*.045+.05)+vec3(uWind.x,0.,uWind.y)*(.05+.05*sin(uTime*1.3+k*.3)))*w*uWind.z; }`;

/* 雾：离看点越远越淡，长卷四边化入留白 */
const GLSL_MIST = /* glsl */ `
uniform float uFocus;
float mistOf(vec3 p, float d){ float m=1.-exp(-max(d-uFocus*1.15,0.)/(uFocus*1.5+62.)); return max(m*m*.96,max(max(smoothstep(35.,53.,p.z),1.-smoothstep(-66.,-40.,p.z)),smoothstep(279.,301.,abs(p.x)))); }`;

function mkMat(vs, fs, uni, o = {}) {
  const m = new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: uni, side: THREE.FrontSide }, o));
  m.toneMapped = false;
  return m;
}
/* 深度专用片元（投影） */
const FS_DEPTH = `precision highp float; void main(){ gl_FragColor=vec4(1.); }`;

/* ---------- 静态场景 ----------
 * 瓦垄远了、斜了，一垄不足三五个像素，会出摩尔纹，每垄勾一道墨线也会糊成一片。所以：
 *   筒瓦垄（层号 30；aT 指着横过瓦垄的方向，长度是这一垄的深浅）按它在屏上占几个像素，先收勾线，再把颜色、起伏并进瓦面；
 *   并掉以后每四垄留一道深的（tileRow），像画里那样用疏一些的线交代瓦垄；
 *   瓦面（层号 1；u 每四分之一是一垄）在垄看不清、或细件没画的时候，提亮到铺了瓦垄的平均深浅（TILE_FAR）。 */
const VS_STATIC =
  GLSL_COMMON +
  GLSL_WIND +
  /* glsl */ `
attribute vec4 aN, aC, aL; attribute vec2 aT; uniform sampler2D uFade; uniform float uPxA; uniform vec3 uTile;
varying vec3 vN, vT, vW; varying vec4 vC; varying vec2 vF;
void main(){ vec3 p=position; float w=1.-aL.w/255.; if(w>.001) p+=flutter(p,aN.xyz,w*4.);
  vW=p; vN=aN.xyz; vC=aC; vT=vec3(aT,aL.x);
  if(abs(aL.x-30.)<.5){ float f=length(aT), mk=step(1.6,f); vec3 c=vec3(aT.x,0.,aT.y)/f, v=cameraPosition-p; f-=mk; float d=dot(v,v), s=dot(c,v), q=.28*sqrt(max(0.,1.-s*s/d)/d)/uPxA, k=smoothstep(3.,5.4,q);
    vN=normalize(mix(vN-c*dot(vN,c),vN,k)); vC*=vec4(mix(uTile*TILE_FAR*tileRow(mk,q)/f,vec3(1.),k),mix(.5,1.,smoothstep(5.,9.,q))); vT=vec3(0.); }
  vF=texelFetch(uFade,ivec2(int(aL.y+.5),int(aL.z+.5)),0).rg; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FS_STATIC =
  GLSL_COMMON +
  TEXFETCH +
  /* glsl */ `
uniform float uRows; varying vec3 vN, vT, vW; varying vec4 vC; varying vec2 vF;
void main(){ if(vF.x<.995&&vW.y>vF.y*12.-2.7&&bayer(gl_FragCoord.xy)>=vF.x) discard; vec3 n=normalize(vN); vec4 a=vC; a.rgb*=pick(vT);
  if(abs(vT.z-1.)<.5){ float w=length(vec2(dFdx(vT.x),dFdy(vT.x)))+1e-5, q=.25/w, k=smoothstep(3.,5.4,q), d=abs(fract(vT.x-.194+.5)-.5);
    a*=vec4(vec3(mix(TILE_FAR,1.,uRows*k)*mix(tileRow(1.-smoothstep(.125-w*.5,.125+w*.5,d),q),1.,k)),mix(.5,1.,uRows*smoothstep(5.,9.,q))); }
  gl_FragColor=vec4(paint(a.rgb,n,sunShadow(vW,n)),a.a); }`;
/* rows：1 上面叠着瓦垄细件，0 细件太远没画 */
function makeStaticMat(rows = 1) {
  return mkMat(
    VS_STATIC,
    FS_STATIC,
    Object.assign(shUni(), {
      uTex: U.uTex,
      uSign: U.uSign,
      uWind: U.uWind,
      uFade: U.uFade,
      uPxA: U.uPxA,
      uTile: U.uTile,
      uRows: { value: rows }
    })
  );
}
function makeStaticDepthMat() {
  return mkMat(`attribute vec4 aL; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, FS_DEPTH, {});
}

/* ---------- 演员：人物、牲口、车轿、船（骨骼矩阵贴图） ---------- */
const VS_ACTOR_HEAD = /* glsl */ `
attribute vec4 aN, aC, aL; attribute vec2 aT; attribute vec4 iA, iC0, iC1, iC2, iC3; uniform highp sampler2D uBones;
vec4 bt(int i){ return texelFetch(uBones,ivec2(i&1023,i>>10),0); }
void skin(out vec3 wp, out vec3 wn){ int b=int(iA.x+.5), a0=b+int(aL.y+.5)*3; vec4 r0=bt(a0), r1=bt(a0+1), r2=bt(a0+2); float w=aL.w/255.;
  if(w<.998){ int a1=b+int(aL.z+.5)*3; r0=mix(bt(a1),r0,w); r1=mix(bt(a1+1),r1,w); r2=mix(bt(a1+2),r2,w); }
  vec4 p=vec4(position,1.); wp=vec3(dot(r0,p),dot(r1,p),dot(r2,p)); wn=vec3(dot(r0.xyz,aN.xyz),dot(r1.xyz,aN.xyz),dot(r2.xyz,aN.xyz)); }`;
const VS_ACTOR =
  GLSL_COMMON +
  VS_ACTOR_HEAD +
  /* glsl */ `
varying vec3 vN, vT, vW; varying vec4 vC; varying vec2 vF;
void main(){ vec3 p,n; skin(p,n); int s=int(aC.a*255.+.5); vec3 c=aC.rgb; float e=.5; if(s==1) c*=iC0.rgb; else if(s==2) c*=iC1.rgb; else if(s==3) c*=iC2.rgb; else if(s==4) c*=iC3.rgb; else if(s==5) e=.5; else e=float(s)/255.;
  vC=vec4(c,e); vN=n; vW=p; vT=vec3(aT,aL.x); vF=vec2(iA.y,-1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
function makeActorMat() {
  return mkMat(VS_ACTOR, FS_STATIC, Object.assign(shUni(), { uTex: U.uTex, uSign: U.uSign, uBones: U.uBones }));
}

/* ---------- 树：实体干 + 面向镜头的细枝：aL.w=0 是单根墨线条带，否则是贴着枝条图集的一把细枝 ----------
 * 细枝画在单采样的画面上，条带的边自己算覆盖率：rb = (离中线几个像素, 半宽几个像素)，几何两边各多放半个像素。
 * 贴着镜头的枝条会糊成几道粗影子，离镜头不到看点四成远就淡掉 */
const VS_TREE_HEAD = /* glsl */ `
attribute vec4 aN, aC; attribute vec2 aT; attribute vec4 aL; attribute vec4 iT0, iT1; uniform vec4 uWind; uniform float uPxA;
void treeV(out vec3 wp, out vec3 wn, out float cov, out vec2 rb, bool sway, vec3 eye){ float c=cos(iT1.x), s=sin(iT1.x); vec3 p=position*iT0.w; p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); vec3 n=vec3(c*aN.x+s*aN.z,aN.y,-s*aN.x+c*aN.z); cov=1.; rb=vec2(0.);
  wp=p+iT0.xyz; if(sway){ float f=aL.y/255.; f*=f; float t=uTime, h=iT1.y+dot(wp.xz,vec2(.21,.17)); float a=sin(t*.9+h)*.6+sin(t*2.3+h*2.7+position.y)*.28+sin(t*4.1+h*5.+position.x*2.)*.12; wp+=vec3(uWind.x*a,-.12*abs(a),uWind.y*a+.4*sin(t*1.7+h*3.))*f*.42*uWind.z; }
  if(aC.a<.5){ vec3 v=eye-wp; float d=length(v); vec3 sd=normalize(cross(n,v/d)+vec3(1e-5)); float w=abs(aT.x)*iT0.w, px=d*uPxA; if(aL.w<.5){ if(w<px*.62){ cov=clamp(w/px*2.,.10,1.); w=px*.62; } rb=vec2((w+px*.5)*sign(aT.x),w)/max(px,1e-6); w+=px*.5; } wp+=sd*w*sign(aT.x); wn=normalize(v/d+vec3(0.,.7,0.)); } else { wn=n; if(aL.z>.5&&aL.z<1.5){ float r=aL.w*.001*iT0.w; if(r<length(eye-wp)*uPxA*1.3) wp-=normalize(n)*r; } } }
vec3 sprayUV(){ return aL.w<.5?vec3(0.,0.,-1.):vec3((aL.z+clamp(.5+aT.x*100./aL.w,.015,.985))/8.,aT.y,-2.-step(3.5,aL.z)*step(aL.z,6.5)*(aL.z>5.5?2.:1.)*.3); }`;
const VS_TREE =
  GLSL_COMMON +
  GLSL_MIST +
  VS_TREE_HEAD +
  /* glsl */ `
varying vec3 vN, vT, vW; varying vec4 vC; varying float vF;
void main(){ vec3 p,n; float cov; vec2 rb; treeV(p,n,cov,rb,true,cameraPosition); vW=p; vN=n; vec3 c=aC.rgb*iT1.w; vT=vec3(aT,aL.x); if(aC.a<.5){ vT=sprayUV(); if(vT.z>-1.5) vT.xy=rb; else if(aL.z<3.5||aL.z>5.5) c=mix(c,vec3(.300,.292,.205)*iT1.w,0.10+.50*(1.-smoothstep(-130.,90.,iT0.x))+.2*fract(iT1.y*3.7)); } vC=vec4(c,aC.a>.5?.45:0.); vF=iT1.z; if(aC.a<.5){ float d=length(cameraPosition-p); vF*=cov*(1.-mistOf(p,d))*smoothstep(.2,.42,d/uFocus); } gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FS_TREE =
  GLSL_COMMON +
  TEXFETCH +
  /* glsl */ `
varying vec3 vN, vT, vW; varying vec4 vC; varying float vF;
void main(){ if(vF<.995&&bayer(gl_FragCoord.xy)>=vF) discard; vec3 n=normalize(vN); vec3 a=vC.rgb; if(vT.z>-.5) a*=pick(vT); gl_FragColor=vec4(paint(a,n,vT.z>-.5?sunShadow(vW,n):.75),vC.a); }`;
const FS_RIB =
  GLSL_COMMON +
  /* glsl */ `
uniform sampler2D uSpray; uniform float uPxA; varying vec3 vN, vT, vW; varying vec4 vC; varying float vF;
void main(){ float a=vF; vec3 c=vC.rgb; float px=length(vW-cameraPosition)*uPxA, far=smoothstep(.010,.040,px);
  if(vT.z<-1.5){ vec2 s=texture(uSpray,vT.xy).rg; float m=max(s.r,s.g); a*=min(1.,m*(1.05+1.1*smoothstep(.015,.11,px))*(1.3-.5*smoothstep(.0,.6,vT.y)))*mix(.86,.76,far)*(vT.z<-2.5?2.1:vT.z<-2.2?1.3:1.); a=min(a,.94); c=mix(c,vec3(.44,.45,.275),clamp(s.g/(m+.02),0.,1.)*.75)*mix(1.,1.38,far); }
  else { a*=clamp(vT.y+.5-abs(vT.x),0.,1.)*mix(1.,.86,far); c*=mix(1.,1.15,far); }
  if(a<.07) discard; c=paint(c,normalize(vN),.75); gl_FragColor=vec4(c*a*.5,1.-a+a*.5*min(1.,dot(c,vec3(.58,.83,.25)))); }`;
/* 干用不透明材质；细枝按覆盖率混合，勾完墨线才画，雾也自己算（淡出就是变透明，不会浮出纸色的影子）。
   枝条一半盖住底色、一半把底色压暗，像墨线：落在绢地上是本色，落在深色瓦面上也不会反倒成一层白纱 */
function makeTreeMat() {
  const u = () =>
    Object.assign(shUni(), { uTex: U.uTex, uSign: U.uSign, uWind: U.uWind, uPxA: U.uPxA, uSpray: U.uSpray, uFocus: U.uFocus });
  return [
    mkMat(VS_TREE, FS_TREE, u()),
    mkMat(VS_TREE, FS_RIB, u(), {
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.SrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor
    })
  ];
}
function makeTreeDepthMat(eye) {
  return mkMat(
    `precision highp float; uniform float uTime; uniform vec3 uEye; varying vec3 vT;` +
      VS_TREE_HEAD.replace('uniform float uPxA;', 'const float uPxA=0.;') +
      `void main(){ vec3 p,n; float c; vec2 rb; treeV(p,n,c,rb,false,uEye); vT=aC.a<.5?sprayUV():vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `precision highp float; precision highp int; uniform sampler2D uSpray; varying vec3 vT; void main(){ if(vT.z<-1.5){ vec2 s=texture(uSpray,vT.xy).rg; if(max(s.r,s.g)<.15) discard; } gl_FragColor=vec4(1.); }`,
    { uTime: U.uTime, uWind: U.uWind, uSpray: U.uSpray, uEye: { value: eye } },
    { side: THREE.DoubleSide }
  );
}

/* ---------- 地面：整幅底图 + 皴笔 ---------- */
const VS_GROUND =
  GLSL_COMMON +
  /* glsl */ `attribute vec3 aN; varying vec3 vN, vW; void main(){ vN=aN; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const FS_GROUND =
  GLSL_COMMON +
  /* glsl */ `
uniform sampler2D uGround, uSilk; uniform sampler2DArray uTex; uniform vec4 uGRect; varying vec3 vN, vW;
void main(){ vec3 n=normalize(vN); vec4 g=texture(uGround,(vW.xz-uGRect.xy)/uGRect.zw); vec3 e=texture(uTex,vec3(vW.x*.23+vW.z*.03,vW.z*.42-vW.y*.55,6.)).rgb; vec3 f=texture(uTex,vec3(vW.x*.071+vW.y*.05,vW.z*.13+.3-vW.y*.2,6.)).rgb;
  float k=g.a; vec3 c=g.rgb*mix(vec3(1.),e*1.06,.32+.5*k)*mix(vec3(1.),f*1.07,.38+.4*k); float s=texture(uSilk,vW.xz*.021).g; c*=.93+.14*s;
  float sl=smoothstep(.2,.55,abs(n.x)); if(sl>0.){ float d=texture(uTex,vec3(vW.y*.11+vW.x*.04,vW.z*.71+vW.y*.05,6.)).g*texture(uTex,vec3(vW.y*.05+.4,vW.z*.29,6.)).g; c*=mix(1.,d*1.16,sl*.8); }
  gl_FragColor=vec4(paint(c,n,sunShadow(vW,n)),0.); }`;
function makeGroundMat() {
  return mkMat(VS_GROUND, FS_GROUND, Object.assign(shUni(), { uGround: U.uGround, uSilk: U.uSilk, uTex: U.uTex, uGRect: U.uGRect }));
}

/* ---------- 水：以噪声等值线画“网巾水” ---------- */
const FS_WATER =
  GLSL_COMMON +
  /* glsl */ `
varying vec3 vN, vW; varying vec4 vS; uniform float uPxA;
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y*7.13); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float lineOf(float k, float w){ float a=abs(fract(k)-.5), d=max(fwidth(k),1e-4); return (1.-smoothstep(d*w*.55,d*(w+.95),a))*(1.-smoothstep(.16,.42,d)); }
void main(){ float s=vS.x, t=vS.y, sp=vS.z, bank=vS.w; float fl=uTime*sp;
  vec2 p=vec2((s-fl)*.115,t*.40); float slow=uTime*.05; vec2 w=vec2(vn(p*.6+vec2(slow,3.1)),vn(p*.7+vec2(7.7,-slow)))-.5; p+=w*vec2(1.2,.55);
  float n1=vn(p*1.25), n2=vn(p*2.9+vec2(4.,slow*2.)), n3=vn(p*vec2(.45,.7)+13.), px=length(vW-cameraPosition)*uPxA;
  // 近看细密，远看疏朗：两层等值线按屏上粗细过渡
  float nw=clamp(.0068/max(px,.002),.05,.95), k1=t*(1.9+.8*n3)+n1*2.5+n2*.85+w.x*1.3, g1=smoothstep(.36,.62,vn(vec2((s-fl)*.24,t*1.25)+w*3.));
  float k2=t*(.62+.35*n3)+n1*2.2+n2*.55+w.x*1.2, g2=smoothstep(.30,.60,vn(vec2((s-fl)*.13,t*.6)+w*2.)), far=smoothstep(.035,.11,px);
  float l=mix(lineOf(k1,nw)*g1,lineOf(k2,.10)*g2,far);
  vec2 cq=vec2((s-fl)*.075,t*.24), ci=floor(cq), cf=fract(cq)-.5; float rr=h2(ci+5.); vec2 cc=(vec2(h2(ci+1.7),h2(ci+9.2))-.5)*.5; vec2 cd=(cf-cc)*vec2(4.6,3.9)+w*.8; float cr=length(cd), on=step(.62,rr); float el=lineOf(cr*mix(6.5,3.6,far)-uTime*.10,nw)*(1.-smoothstep(.5,.95,cr))*on*smoothstep(.18,.5,vn(cd*2.+ci)); l=max(l*mix(1.,smoothstep(.45,1.0,cr),on),el);
  float f=n1*.6+n2*.4; vec3 c=vec3(.668,.560,.395); c*=.955+.09*f; c=mix(c,vec3(.50,.415,.285),(1.-smoothstep(.0,1.9,bank))*.5); float sh=sunShadow(vW,vec3(0.,1.,0.)); c*=mix(.76,1.02,sh);
  c=mix(c,vec3(.285,.215,.14),l*mix(.60,.22,smoothstep(.02,.2,px))); gl_FragColor=vec4(c,0.); }`;
const VS_WATER =
  GLSL_COMMON +
  /* glsl */ `attribute vec4 aS; varying vec3 vN, vW; varying vec4 vS; void main(){ vN=vec3(0.,1.,0.); vW=position; vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
function makeWaterMat() {
  return mkMat(VS_WATER, FS_WATER, Object.assign(shUni(), { uPxA: U.uPxA }));
}

/* ---------- 绳索：面向镜头的细带（动态缓冲） ---------- */
function makeRopeMat() {
  return mkMat(
    GLSL_COMMON +
      /* glsl */ `attribute vec3 aTan; attribute vec2 aW; uniform float uPxA; varying float vD; void main(){ vec3 v=cameraPosition-position; float d=length(v); vec3 sd=normalize(cross(aTan,v/d)+vec3(1e-5)); float w=max(aW.x,d*uPxA*.55); vD=aW.y; gl_Position=projectionMatrix*viewMatrix*vec4(position+sd*w*sign(aW.y),1.); }`,
    GLSL_COMMON + `varying float vD; void main(){ gl_FragColor=vec4(vec3(.30,.225,.145)*(1.-.25*vD),0.); }`,
    Object.assign(shUni(), { uPxA: U.uPxA }),
    { side: THREE.DoubleSide }
  );
}
const KEEP_A = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor
};
/* ---------- 脚下淡墨影 ---------- */
function makeBlobMat() {
  return mkMat(
    GLSL_COMMON +
      /* glsl */ `attribute vec4 iB0, iB1; attribute vec2 iB2; varying vec2 vP; varying float vA; void main(){ float c=cos(iB0.w), s=sin(iB0.w); vec2 q=vec2(position.x*iB1.x,position.z*iB1.y); vec2 r=vec2(c*q.x+s*q.y,-s*q.x+c*q.y); vP=position.xz; vA=iB1.z; vec3 w=iB0.xyz+vec3(r.x,.025+iB1.w-dot(r,iB2),r.y); vec4 g=projectionMatrix*viewMatrix*vec4(w,1.); g.z-=.0004*g.w; gl_Position=g; }`,
    `precision highp float; varying vec2 vP; varying float vA; void main(){ float d=dot(vP,vP); float a=(1.-smoothstep(.05,1.,d))*vA; gl_FragColor=vec4(mix(vec3(1.),vec3(.42,.35,.29),a),1.); }`,
    shUni(),
    Object.assign({}, KEEP_A, { blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor })
  );
}
/* ---------- 炊烟 ---------- */
function makeSmokeMat() {
  return mkMat(
    GLSL_COMMON +
      /* glsl */ `attribute vec4 iB0, iB1; varying vec2 vP; varying vec2 vA; void main(){ vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vP=position.xz; vA=vec2(iB1.y,iB1.z); vec3 w=iB0.xyz+(r*position.x+u*position.z)*iB0.w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    GLSL_COMMON +
      `uniform sampler2D uSilk; varying vec2 vP; varying vec2 vA; void main(){ float d=dot(vP,vP); float n=texture(uSilk,vP*.16+vec2(vA.y,vA.y*.37)).g; float a=(1.-smoothstep(.0,1.,d+(.55-n)*1.6))*vA.x; gl_FragColor=vec4(.86,.80,.67,a); }`,
    Object.assign(shUni(), { uSilk: U.uSilk }),
    Object.assign({}, KEEP_A, { blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
  );
}
/* ---------- 船边水痕 ---------- */
function makeWakeMat() {
  return mkMat(
    GLSL_COMMON +
      /* glsl */ `attribute vec4 aS; varying vec4 vS; varying vec3 vW; void main(){ vS=aS; vW=position; vec4 g=projectionMatrix*viewMatrix*vec4(position,1.); g.z-=.0002*g.w; gl_Position=g; }`,
    GLSL_COMMON +
      /* glsl */ `varying vec4 vS; varying vec3 vW; float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y*7.13); } float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    void main(){ float d=vS.y; float k=d*5.2+vn(vec2(vS.x*.8,d*1.5+uTime*.4))*1.7-uTime*.55; float a=abs(fract(k)-.5), w=max(fwidth(k),1e-4); float l=(1.-smoothstep(w*.5,w*1.6,a))*(1.-smoothstep(.2,.45,w)); l*=smoothstep(.3,.6,vn(vec2(vS.x*1.7,d*2.+3.)))*(1.-d)*vS.z; gl_FragColor=vec4(.24,.18,.115,l*.95); }`,
    shUni(),
    Object.assign({}, KEEP_A, { blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide })
  );
}

const RES = { value: new THREE.Vector2(1, 1) }; // 画布像素数，后三道共用
/* ---------- 勾线：由深度求轮廓（正负两向），连同雾的浓淡存成一张中间图 ---------- */
const VS_FULL = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const FS_EDGE =
  `precision highp float;` +
  GLSL_MIST +
  /* glsl */ `
uniform sampler2D tColor; uniform highp sampler2D tDepth; uniform vec2 uRes; uniform vec4 uCamP; uniform mat4 uInvVP; uniform vec3 uEye; uniform float uLine, uPxA, uEdge; varying vec2 vUv;
float dep(vec2 o){ return texture(tDepth,vUv+o).r; }
void main(){ float n=uCamP.x, f=uCamP.y; vec2 px=uLine/uRes; float s=texture(tColor,vUv).a, d=dep(vec2(0.));
  float z=n*f/(f-d*(f-n)); vec4 wp4=uInvVP*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 wp=wp4.xyz/wp4.w; float dist=length(wp-uEye), line=0.;
  if(s>.04&&d<.99999){ float a=dep(vec2(px.x,0.)), b=dep(vec2(-px.x,0.)), c=dep(vec2(0.,px.y)), e=dep(vec2(0.,-px.y)); float a2=dep(px*.72), b2=dep(-px*.72), c2=dep(vec2(px.x,-px.y)*.72), e2=dep(vec2(-px.x,px.y)*.72);
    float kz=z*z*(f-n)/(f*n), m=z*uPxA*uLine; float l1=(a+b-2.*d), l2=(c+e-2.*d), l3=(a2+b2-2.*d), l4=(c2+e2-2.*d); float pos=max(max(l1,l2),max(l3,l4))*kz/m, neg=max(max(-l1,-l2),max(-l3,-l4))*kz/m;
    float thr=mix(9.,1.45,smoothstep(.45,1.,s)); line=smoothstep(thr,thr*2.1,pos); line=max(line,smoothstep(1.6,3.2,neg)*(1.-smoothstep(5.,9.,neg))*.55*step(.8,s)); line*=smoothstep(.04,.40,s); }
  float mist=d>=.99999?1.:mistOf(wp,dist);
  line*=mix(1.,.30,smoothstep(.022,.17,z*uPxA))*(1.-mist)*uEdge; gl_FragColor=vec4(line,mist,0.,1.); }`;
function makeEdgeMat() {
  return mkMat(
    VS_FULL,
    FS_EDGE,
    {
      tColor: { value: null },
      tDepth: { value: null },
      uRes: RES,
      uCamP: { value: new THREE.Vector4(1, 1000, 0, 0) },
      uInvVP: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector3() },
      uLine: { value: 1 },
      uPxA: U.uPxA,
      uFocus: U.uFocus,
      uEdge: { value: 1 }
    },
    { depthTest: false, depthWrite: false }
  );
}
/* ---------- 落墨：墨线（取半格偏移的四点平均，线边不起锯齿）和留白，画完接着在同一张图上罩细枝 ---------- */
const VS_INK = `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const FS_INK = /* glsl */ `
precision highp float; uniform sampler2D tColor, tEdge, uSilk; uniform vec2 uRes; uniform vec3 uPaper; varying vec2 vUv;
void main(){ vec2 h=.5/uRes; vec3 col=texture(tColor,vUv).rgb; float mist=texture(tEdge,vUv).g, line=.25*(texture(tEdge,vUv+h).r+texture(tEdge,vUv-h).r+texture(tEdge,vUv+vec2(h.x,-h.y)).r+texture(tEdge,vUv+vec2(-h.x,h.y)).r); line=min(1.,line*1.4);
  vec3 ink=vec3(.165,.112,.068), cc=mix(col,mix(ink,col*.32,.35),line*.84); gl_FragColor=vec4(mix(cc,uPaper*(.95+.11*texture(uSilk,vUv*uRes/512.*.23+.31).g),mist),1.); }`;
function makeInkMat() {
  return mkMat(
    VS_INK,
    FS_INK,
    { tColor: { value: null }, tEdge: { value: null }, uSilk: U.uSilk, uRes: RES, uPaper: { value: new THREE.Vector3(...SILK) } },
    { depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending }
  );
}
/* ---------- 罩绢：统一色调、绢纹、四角略暗 ---------- */
const FS_COMP = /* glsl */ `
precision highp float; uniform sampler2D tColor, uSilk; uniform vec2 uRes; uniform float uWeave; varying vec2 vUv;
void main(){ vec3 cc=texture(tColor,vUv).rgb; vec2 suv=vUv*uRes/512.; vec4 sk=texture(uSilk,suv), sk2=texture(uSilk,suv*.23+.31);
  float g=dot(cc,vec3(.35,.5,.15)); cc=mix(cc,vec3(g)*vec3(1.13,.985,.755),.16);
  cc*=vec3(.985,1.,1.065); cc*=1.+(sk.r-.5)*uWeave; cc*=.965+.07*sk2.g; vec2 q=vUv-.5; cc*=1.-dot(q,q)*.34; gl_FragColor=vec4(cc,1.); }`;
function makeCompositeMat() {
  return mkMat(
    VS_FULL,
    FS_COMP,
    { tColor: { value: null }, uSilk: U.uSilk, uRes: RES, uWeave: { value: 0.13 } },
    { depthTest: false, depthWrite: false }
  );
}
