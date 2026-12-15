// Only the visitor moves the camera. The time loop advances the scene alone.
const byId=id=>document.getElementById(id);
const zoomInput=byId('zoom'),yawInput=byId('turn'),pitchInput=byId('pitch');
const strip=byId('strip'), handle=byId('range'), panel=byId('panel'), fold=byId('fold');
const chapterLinks=[...document.querySelectorAll('nav button')];
const focus=new V3(), aim=new V3(), deg=PI/180;
const nearZoom=4.1,streetLimit=145,widePitch=54;
const panoramaButton=byId('panorama'),footer=document.querySelector('footer');
let farZoom,wide=0,viewSpin=0,viewPitch=32,viewDistance=54;
let wideSpin=0,wideTilt=widePitch,returnDistance=54,savedView=null;
let needsFrame=true;
let distance=54, pitch=32, spin=11, activeText='', showNames=false;

// Fit the eight corners of the painted scroll, including the near bank
// and the top of the gatehouse. Perspective makes the near edge wider.
function fitScroll(yaw=0,tilt=widePitch){
  const a=yaw*deg,p=tilt*deg,tan=Math.tan(camera.fov*deg/2);
  let d=streetLimit+1;
  for(let x of [-344,344])for(let y of [-6,22])for(let z of [-60,60]){
    const lateral=x*cos(a)-z*sin(a),longitudinal=x*sin(a)+z*cos(a);
    const up=y*cos(p)-longitudinal*sin(p);
    const depth=y*sin(p)+longitudinal*cos(p);
    d=Math.max(d,depth+Math.max(Math.abs(lateral)/(.968*camera.aspect),Math.abs(up)/.59)/tan);
  }
  return d;
}
function setZoomRange(){
  const old=farZoom;
  farZoom=fitScroll();
  if(old&&distance>streetLimit){
    const resized=d=>streetLimit+(d-streetLimit)*(farZoom-streetLimit)/(old-streetLimit);
    distance=resized(distance);
    if(savedView&&savedView.distance>streetLimit)savedView.distance=resized(savedView.distance);
  }
}
function zoomPercent(){
  return 100*Math.log(farZoom/distance)/Math.log(farZoom/nearZoom);
}
function isPanorama(){return distance>=farZoom-.001}
function overview(){
  if(isPanorama()){
    if(savedView){
      ({pitch,spin,wideSpin,wideTilt}=savedView);
      distance=savedView.distance;
      savedView=null;
    }else changeZoom(returnDistance/distance);
  }else{
    savedView={distance,pitch,spin,wideSpin,wideTilt};
    wideSpin=0;wideTilt=widePitch;changeZoom(farZoom/distance);
  }
  view();
}
const places=[
 [-320, '城门街市','长街尽头，行脚人挑担穿过树下，铺户的门面隐入巷中。'],
 [-293, '城门街市','十字街头，人群围在伞下。赵太丞家与久住王员外家隔街相望。'],
 [-266, '城门街市','孙羊正店门前高搭彩楼。帘下酒客对坐，双轿从街中经过。'],
 [-225, '城门街市','骆驼队穿过城门。城楼下，挑担的行人与驮队相让而行。'],
 [-188, '城门街市','城濠上架着木桥，几只小猪夹在过桥的车马之间。'],
 [-161, '城门街市','大路在店前分岔。两辆席篷牛车在树下交会。'],
 [-81, '汴河虹桥','汴河在这里转了个弯。船只沿岸系泊，十千脚店的欢门高过街檐。'],
 [-24, '汴河虹桥','船工放低桅杆，撑篙引船过桥。桥上行人纷纷倚栏探看。'],
 [32, '汴河虹桥','纤夫在岸上躬身拽索。长绳从肩头一直绷到船上桅顶。'],
 [104, '汴河虹桥','临水的茶肆架在木桩上。码头旁，席篷船一字排开。'],
 [155, '郊野春色','轿夫抬轿走过村外，赶驴的人从另一条小路上迎面而来。'],
 [220, '郊野春色','溪畔的老柳刚刚抽芽。透过初生的嫩叶，可以望见茅屋和炊烟。'],
 [277, '郊野春色','水边疏林掩着一座小桥。驴背驮着货包，赶路人沿田埂走来。']
];
function setClosed(v){
  panel.classList.toggle('closed',v);fold.setAttribute('aria-expanded',String(!v));placeLabels();
}
function present(){
  const full=isPanorama();
  const i=full?-1:places.reduce((n,p,k)=>aim.x>=p[0]?k:n,0);
  const ch=full?-1:aim.x< -81?0:aim.x<155?1:2;
  if(i!==activeText){
    activeText=i;
    document.body.classList.toggle('overview',full);
    panoramaButton.setAttribute('aria-pressed',String(full));
    byId('section').textContent=full?'长卷全景':places[i][1];
    const story=full?'由右向左，郊野、汴河与城门街市相连。点选下方原画，走近细看。':places[i][2];
    byId('story').textContent=story.replace(/。(?=.)/,'。\n');
    byId('num').textContent=full?'全':['三','二','一'][ch];
    chapterLinks.forEach((b,j)=>b.setAttribute('aria-current',String(ch===j)));
  }
  // Project the screen width through the target plane. At a quarter turn
  // the vertical field contributes the visible extent along the scroll.
  const span=2*viewDistance*Math.tan(camera.fov*deg/2)*
     (camera.aspect*Math.abs(cos(viewSpin*deg))+Math.abs(sin(viewSpin*deg))/Math.max(.47,sin(viewPitch*deg)));
  const w=full?1:clamp(span/672,Math.max(.019,18/strip.clientWidth),1), p=aim.x/672+.5;
  handle.style.width=(w*100)+'%';handle.style.left=100*clamp(p-w/2,0,1-w)+'%';
  strip.setAttribute('aria-valuenow',Math.round(p*100));strip.setAttribute('aria-valuetext',byId('section').textContent);
  for(let [control,value] of [[zoomInput,zoomPercent()],[yawInput,viewSpin],[pitchInput,viewPitch]]){
    control.value=value;control.style.setProperty('--fill',100*(value-control.min)/(control.max-control.min)+'%');
  }
}
function placeLabels(){
  if(!showNames)return;
  const placed=[],box=panel.getBoundingClientRect(),limit=strip.getBoundingClientRect().top-46;
  const liesUnderPanel=(x,y,w)=>x+w>box.left&&x-w<box.right&&y>=box.top-6;
  for(let e of labels){
    const p=e.pt.clone().project(camera), x=(p.x+1)*innerWidth*.5, y=(1-p.y)*innerHeight*.5-13;
    const w=e.name.length*8.25+11;
    let ok=!e.body?.cut&&p.z>0&&p.z<1&&x>w+5&&x<innerWidth-w-5&&y>43&&y<limit;
    if(x<innerWidth*.41&&y<142||x>innerWidth-94&&y<innerHeight*.39)ok=false;
    if(liesUnderPanel(x,y,w))ok=false;
    if(placed.some(q=>Math.abs(q.x-x)<q.w+w+3&&Math.abs(y-q.y)<45))ok=false;
    e.el.hidden=!ok;
    if(ok){e.el.style.left=x+'px';e.el.style.top=y+'px';placed.push({x,y,w})}
  }
}
function deckHeight(x,z){
  const dx=x-bridgeX,dz=z-bridgeZ,u=dx*cos(-.5)-dz*sin(-.5),v=dz*cos(-.5)+dx*sin(-.5);
  return 5.35*clamp(1-v*v/(16.5*16.5),0,1)*clamp((6.1-Math.abs(u))/2.15,0,1);
}
function view(){
  needsFrame=true;
  focus.x=clamp(focus.x,-320,320);focus.z=clamp(focus.z,-40,39);
  distance=clamp(distance,nearZoom,farZoom);pitch=clamp(pitch,7,80);while(spin>180)spin-=360;while(spin< -180)spin+=360;
  const close=clamp((37-distance)/27,0,1);
  const atop=deckHeight(focus.x,focus.z);
  focus.y=mix(1.18,1.02+atop,close);
  if(focus.x< -191&&focus.x> -220)focus.y+=3*clamp((distance-14)/33,0,1);
  // Keep the street focus separate. Pulling back from either end
  // reveals the whole scroll, and zooming in returns to the same spot.
  const k=clamp((distance-streetLimit)/(farZoom-streetLimit),0,1);
  wide=k*k*(3-2*k);
  aim.copy(focus).multiplyScalar(1-wide);aim.y+=wide*3;
  viewPitch=mix(pitch,wideTilt,wide);
  const turn=THREE.MathUtils.euclideanModulo(wideSpin-spin+180,360)-180;
  viewSpin=spin+wide*turn;
  if(viewSpin>180)viewSpin-=360;else if(viewSpin< -180)viewSpin+=360;
  viewDistance=distance*mix(1,fitScroll(wideSpin,wideTilt)/farZoom,wide);
  const a=viewSpin*deg,p=viewPitch*deg;
  camera.position.set(sin(a)*cos(p),sin(p),cos(a)*cos(p)).multiplyScalar(viewDistance).add(aim);
  camera.lookAt(aim);
  const depthRange=790;
  camera.near=Math.max(.17,viewDistance*.002,viewDistance-depthRange);
  camera.far=viewDistance+depthRange;
  if(wide>0){
    const lift=Math.min(.15*innerHeight,footer.offsetHeight*.62+Math.max(0,770-innerHeight)*.17);
    camera.setViewOffset(innerWidth,innerHeight,0,lift*wide,innerWidth,innerHeight);
  }else camera.clearViewOffset();
  camera.updateMatrixWorld();
  present();placeLabels();
}
function changeZoom(ratio){
  const old=distance;
  distance=clamp(old*ratio,nearZoom,farZoom);
  if(distance<farZoom-.001)savedView=null;
  if(old<=streetLimit&&distance>streetLimit)returnDistance=old;
  if(distance<=streetLimit){wideSpin=0;wideTilt=widePitch}
  pitch+=23*(Math.atan(distance/30)-Math.atan(old/30));
}
function orientView(yaw,tilt){
  const a=yaw-viewSpin,p=tilt-viewPitch;
  if(wide<1){spin+=a;pitch+=p}
  if(wide>0){
    wideSpin=THREE.MathUtils.euclideanModulo(wideSpin+a+180,360)-180;
    wideTilt=clamp(wideTilt+p,7,80);
  }
}
function travel(dx,dy){
  if(isPanorama())return;
  const s=2*viewDistance*Math.tan(camera.fov*deg*.5)/innerHeight;
  const a=viewSpin*deg,move=s*dy/Math.max(.30,sin(viewPitch*deg));
  focus.x+=dx*s*cos(a)-move*sin(a);
  focus.z-=dx*s*sin(a)+move*cos(a);
}
function visitChapter(ch){
  const narrow=camera.aspect<.94;
  const stops=[[-205,8,narrow?74:56,31,30],[8,-1.6,narrow?78:54,32,11],[241,10,narrow?81:58,27,9]];
  let [x,z,r,p,a]=stops[ch];
  if(narrow&&ch===1){x=7;z=-2;a=29}
  savedView=null;wideSpin=0;wideTilt=widePitch;
  focus.set(x,0,z);distance=r;pitch=p;spin=a;view();
}
function pathAt(x){
  const track=[[-320,9],[-282,6],[-255,5],[-214,7],[-185,10],[-122,9],[-82,7],[-45,16],[-25,16],[-5,7],[8,-2],[48,0],[99,0],[134,3],[159,12],[186,6],[216,9],[250,9],[283,6],[320,0]];
  for(let i=1;i<track.length;i++){
    const [u,z]=track[i-1],[v,w]=track[i];
    if(x<=v)return mix(z,w,clamp((x-u)/(v-u),0,1));
  }
  return 0;
}
function goTo(x){
  if(wide>.52){
    savedView=null;wideSpin=0;wideTilt=widePitch;spin=8;pitch=31;distance=camera.aspect<.94?81:58;
  }
  focus.x=x;focus.z=pathAt(x);view();
}
function interact(){byId('tips').style.opacity=0}
function controls(){
  setClosed(innerWidth<=850||innerHeight<=620);
  for(let l of labels){
    let el=document.createElement('span');el.textContent=l.name;byId('tags').append(el);l.el=el;
  }
  window.addEventListener('pointerdown',interact,{once:true});
  window.addEventListener('keydown',interact,{once:true});
  fold.onclick=()=>setClosed(!panel.classList.contains('closed'));
  panoramaButton.onclick=overview;
  byId('reset').onclick=()=>visitChapter(1);
  byId('names').onclick=()=>{
    showNames=!showNames;byId('tags').hidden=!showNames;
    byId('names').setAttribute('aria-pressed',String(showNames));placeLabels();
  };
  zoomInput.oninput=()=>{changeZoom(farZoom*Math.pow(nearZoom/farZoom,zoomInput.value/100)/distance);view()};
  pitchInput.oninput=()=>{orientView(viewSpin,+pitchInput.value);view()};
  yawInput.oninput=()=>{orientView(+yawInput.value,viewPitch);view()};
  chapterLinks.forEach((b,i)=>b.onclick=()=>visitChapter(i));
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();interact();
    changeZoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.043:.00156),-.46,.46)));view();
  },{passive:false});
  let dragId=null,offset=0;
  function mapX(e){let b=strip.getBoundingClientRect();return ((e.clientX-b.left)/b.width-.5)*672}
  strip.onpointerdown=e=>{
    strip.setPointerCapture(e.pointerId);dragId=e.pointerId;
    const grab=e.target===handle&&wide<=.52;
    offset=grab?focus.x-mapX(e):0;
    if(!grab)goTo(mapX(e));
  };
  strip.onpointermove=e=>{if(dragId===e.pointerId)goTo(mapX(e)+offset)};
  strip.onlostpointercapture=()=>dragId=null;
  const fingers=new Map();
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,e);canvas.classList.add('dragging');
  };
  canvas.onlostpointercapture=e=>{
    fingers.delete(e.pointerId);if(!fingers.size)canvas.classList.remove('dragging');
  };
  function gesture(){
    const [a,b]=Array.from(fingers.values());
    let x=b.clientX-a.clientX,y=b.clientY-a.clientY;
    return {r:Math.max(1,Math.hypot(x,y)),a:Math.atan2(y,x),y:(a.clientY+b.clientY)*.5};
  }
  canvas.onpointermove=e=>{
    const p=fingers.get(e.pointerId);if(!p)return;
    const before=fingers.size===2?gesture():null;
    fingers.set(e.pointerId,e);
    if(fingers.size===1){
      const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY;
      if((e.buttons&2)||e.shiftKey){orientView(viewSpin-dx*.285,viewPitch+dy*.211)}
      else travel(-dx,dy);
    }else if(before){
      const after=gesture();
      changeZoom(before.r/after.r);
      if(!isPanorama()&&wide<.5)orientView(viewSpin-(after.a-before.a)/deg,viewPitch+(after.y-before.y)*.24);
    }
    view();
  };
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;
    const arrows={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
    if(e.key in arrows){
      const [x,y]=arrows[e.key];
      if(e.shiftKey){orientView(viewSpin+x*4,viewPitch+y*3)}
      else if(e.target===strip)goTo(focus.x+(x+y)*8);
      else travel(x*innerHeight*.085,y*innerHeight*.065);
    }else if(['+','='].includes(e.key))changeZoom(.82);
    else if(e.key==='-'||e.key==='_')changeZoom(1/.82);
    else return;
    e.preventDefault();view();
  });
  window.addEventListener('resize',()=>{resizeStage();setZoomRange();view()});
}
let elapsed=0,previous=0;
document.addEventListener('visibilitychange',()=>{previous=performance.now()});
function frame(ms){
  requestAnimationFrame(frame);
  if(document.hidden||(!needsFrame&&ms-previous<(wide>.5?60:30)))return;
  needsFrame=false;
  elapsed+=clamp((ms-previous)*.001,0,.28);previous=ms;
  renderInk(elapsed,aim,viewDistance);
  if(showNames)placeLabels();
}
async function openScroll(){
  await document.fonts.load('24px Wen');
  resizeStage();setZoomRange();terrain();country();quays();city();roadTraffic();compile();
  controls();visitChapter(1);
  renderInk(0,aim,viewDistance);
  window.scrollStats=stats;
  byId('opening').style.opacity='0';byId('opening').setAttribute('aria-hidden','true');
  previous=performance.now();requestAnimationFrame(frame);
}
openScroll().catch(error=>{console.error(error);byId('opening').textContent='画卷未能展开，请检查浏览器的图形加速设置。'});
