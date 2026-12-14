const $=id=>document.getElementById(id), deg=PI/180;
const chapters=[
 ['卷三','城门街市','驼队穿城而过，十字街头酒旗高挑，药铺茶坊前人声鼎沸。'],
 ['卷二','汴河虹桥','漕船放倒桅杆，众人合力撑篙。桥上行人纷纷倚栏张望。'],
 ['卷一','郊野春色','驮炭的毛驴走过小桥，踏青归来的轿子渐渐隐入柳林。']
];
const focus=new T.Vector3(), pointers=new Map(), bar=$('scroll');
let d,tilt,yaw,width,height,section=-1,names=false,dirty=true,ratio;
function aim(x,z,dist,pitch=28,a=16,y=1.65){
  focus.set(x,y,z);d=dist;tilt=pitch;yaw=a;dirty=true;
}
function home(){aim(304,-1,mobile?80:58,mobile?42:27,mobile?-24:16,2.25)}
function layout(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  camera.aspect=width/height;
  ratio=min(devicePixelRatio*1.18,1.7,sqrt(2400000/(width*height)));
  renderer.setSize(width*ratio,height*ratio,false);
  art.setSize(canvas.width,canvas.height);
  wash.uniforms.pixel.value.set(1/canvas.width,1/canvas.height);dirty=true;
}
function adjust(){
  d=clamp(d,3.2,158);tilt=clamp(tilt,5,79);yaw=((yaw%360+540)%360)-180;
  focus.x=clamp(focus.x,12,588);focus.z=clamp(focus.z,-29,29);
  const x=focus.x,a=yaw*deg,p=tilt*deg;
  const u=(x-303)*cos(ba)-(focus.z+2)*sin(ba),v=(x-303)*sin(ba)+(focus.z+2)*cos(ba);
  const level=clamp(5.5-abs(v),0,1)*max(0,bridgeH(u));
  focus.y=mix(1.14+level,2.25,clamp((d-6)/42,0,1));
  camera.position.set(x+d*cos(p)*sin(a),focus.y+d*sin(p),focus.z+d*cos(p)*cos(a));
  camera.lookAt(focus);camera.near=max(.045,d*.012);camera.far=max(66,d*2.5);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const i=x<234?0:x<444?1:2;
  if(section!==i){
    section=i;
    ['num','section','story'].forEach((key,k)=>$(key).textContent=chapters[i][k]);
    Array.from($('chapters').children).forEach((el,j)=>el.classList.toggle('now',i===j));
  }
  const passage=x<57?'十字街口，赵太丞家的药铺前，挑担的行人穿过茶摊。':
    x<87?'孙羊正店前搭起彩楼欢门，楼上茶客凭栏望向长街。':
    x<149?chapters[0][2]:
    x<234?'牛车沿着大道缓行，挑夫从路旁的茶棚前走过。':
    x<283?'十千脚店临河而立，泊船沿着汴河转过弯去。':
    x<333?chapters[1][2]:
    x<444?'漕船沿岸停泊，纤夫俯身牵缆，岸上人家炊烟初起。':
    x<522?chapters[2][2]:'小桥横过溪流，几头驴驮着炭，从疏林间走来。';
  if($('story').textContent!==passage)$('story').textContent=passage;
  $('zoom').value=100*Math.log(158/d)/Math.log(158/3.2);
  $('tilt').value=tilt;$('yaw').value=yaw;
  const span=.65*d*(camera.aspect*abs(cos(a))+abs(sin(a)));
  const w=min(1,max(8/bar.clientWidth,span/600));
  $('range').style.width=w*100+'%';$('range').style.left=clamp(x/600-w/2,0,1-w)*100+'%';
  bar.setAttribute('aria-valuenow',Math.round(x));
  $('labels').replaceChildren();
  const boxes=[];
  if(names)for(const {name,p} of labels){
    const q=p.clone().project(camera),sx=(q.x+1)*width/2,sy=(1-q.y)*height/2;
    if(q.z>1||q.z<0||sx<38||sx>width-38||sy<42||sy>height||boxes.some(([a,b])=>abs(a-sx)<112&&abs(b-sy)<34))continue;
    const el=document.createElement('span');el.textContent=name;el.style.left=sx+'px';el.style.top=sy+'px';
    $('labels').append(el);boxes.push([sx,sy]);
  }
  dirty=false;
}
function pan(dx,dy){
  let k=d*.65/height,a=yaw*deg;
  dy/=max(.28,sin(tilt*deg));
  focus.x-=k*(dx*cos(a)+dy*sin(a));focus.z-=k*(dy*cos(a)-dx*sin(a));dirty=true;
}
function scale(q){
  let before=d;d=clamp(d*q,3.2,158);
  tilt+=.24*(max(0,28-before)-max(0,28-d));
  if(d<25||before<25)tilt+=.58*(min(d,25)-min(before,25));
  dirty=true;
}
function collapse(small){$('panel').classList.toggle('small',small);$('fold').setAttribute('aria-expanded',!small)}
function interact(){$('hint').style.opacity=0;dirty=true}
function controls(){
  window.addEventListener('resize',layout);collapse(matchMedia('(max-width:760px),(max-height:560px)').matches);
  for(const ev of ['pointerdown','wheel','keydown'])window.addEventListener(ev,interact,{once:true});
  $('fold').onclick=()=>collapse(!$('panel').classList.contains('small'));
  $('names').onclick=()=>{names=!names;$('names').setAttribute('aria-pressed',names);dirty=true};
  $('reset').onclick=home;
  $('zoom').oninput=e=>scale(158*(3.2/158)**(+e.target.value/100)/d);
  $('tilt').oninput=e=>{tilt=+e.target.value;dirty=true};
  $('yaw').oninput=e=>{yaw=+e.target.value;dirty=true};
  const goto=[()=>aim(109,4,mobile?72:56,22,55),home,()=>aim(488,-2,mobile?63:51,35,21)];
  Array.from($('chapters').children).forEach((btn,i)=>btn.onclick=goto[i]);
  let offset=0;
  function seek(e){
    let x=clamp((e.clientX-bar.getBoundingClientRect().left)/bar.clientWidth*600+offset,12,588);
    focus.x=x;focus.z=follow([[0,5],[145,4],[190,-2],[222,0],[250,10],[280,13],[303,-2],[344,2],[412,-1],[445,4],[500,0],[600,-1]],x);
    dirty=true;
  }
  bar.onpointerdown=e=>{
    bar.setPointerCapture(e.pointerId);
    offset=e.target===$('range')?focus.x-(e.clientX-bar.getBoundingClientRect().left)/bar.clientWidth*600:0;seek(e);
  };
  bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))seek(e)};
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.00145,-.35,.35)))};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    pointers.set(e.pointerId,e);
    const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
    if(pointers.size===2){
      const other=Array.from(pointers.values()).find(p=>p!==e);
      const x=e.clientX-other.clientX,y=e.clientY-other.clientY;
      scale(max(10,hypot(x-dx,y-dy))/max(10,hypot(x,y)));
      yaw+=(atan2(y,x)-atan2(y-dy,x-dx))/deg;
      tilt+=dy*.105;
    }else if(e.buttons===2||e.shiftKey){yaw-=dx*.26;tilt+=dy*.2}
    else pan(dx,dy);
    dirty=true;
  };
  window.onkeydown=e=>{
    if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;
    const fn={ArrowLeft:()=>pan(48,0),ArrowRight:()=>pan(-48,0),ArrowUp:()=>pan(0,34),ArrowDown:()=>pan(0,-34),
      '=':()=>scale(.86),'+':()=>scale(.86),'-':()=>scale(1.16),Home:home}[e.key];
    if(fn){e.preventDefault();fn()}
  };
}
