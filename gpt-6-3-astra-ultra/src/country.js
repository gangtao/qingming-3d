// Staging helpers. Positive X is the opening (right) end of the handscroll.
const east=PI*.5,west=-east;
function passer(x,z,a,role='walk',o={}){return person(world,x,0,z,a,role,o)}
function mount(x,z,a,kind,opts={}){return beast(world,x,0,z,a,kind,opts)}
function convey(x,z,a,kind,travel=.6){return vehicle(world,x,0,z,a,kind,{travel})}
function home(x,z,a,w,d,options={}){return house(world,x,0,z,a,w,d,options)}
function rowOfHomes(list){for(const args of list)home(...args)}
function grove(list){for(let [x,z,s,w] of list)tree(x,z,s,w!==0)}
function kiosk(x,z,a,shade='',goods){
  stall(world,x,0,z,a,{umbrella:shade==='伞',canopy:shade==='棚',goods});
  let n=rand()<.66?2:1;
  for(let i=0;i<n;i++){
    let r=rand(1.06,1.43),v=i?.63:-.45;
    passer(x+r*sin(a)+v*cos(a),z+r*cos(a)-v*sin(a),a+PI+rand(-.23,.23),pick(['talk','watch','woman','vendor']),{travel:0});
  }
}
function talkers(x,z,n=3,a=0){
  for(let i=0;i<n;i++){
    const q=i*TAU/n+a+rand(-.18,.18),d=.27+n*.13;
    passer(x+d*sin(q),z+d*cos(q),q+PI,pick(['talk','talk','watch','scholar','child']));
  }
}
// Separate the two streams of traffic. Use measured spacings along curved paths.
function fileOfPeople(nodes,count,spread=.25,reverse=false,roles=['walk','walk','basket','woman','bundle','porter','scholar','walk','lead']){
  let arr=spline(nodes,.25);
  for(let j=0;j<count;j++){
    let k=clamp(Math.round((j+.5+rand(-.21,.21))*(arr.length-1)/count),1,arr.length-2);
    const p=arr[k], d=arr[k+1].clone().sub(arr[k-1]).normalize();
    let v=rand(-spread,spread),a=Math.atan2(d.x,d.z)+(reverse?PI:0);
    passer(p.x+d.z*v,p.z-d.x*v,a+rand(-.17,.17),pick(roles),{travel:rand(.36,.72)});
  }
}
function littleCrossing(x,z,yaw,length,width){
  const g=group(world,x,0,z,yaw),side=width/2;
  const h=t=>.075+.36*(1-(t*2/length)**2);
  for(let k=-1;k<=1;k++)box(g,0,-.118,side*k*.78,length,.34,.35,0x785236);
  for(let j=0;j<length/.27;j++){
    let u=j*.27-length/2;
    box(g,u,h(u)-.082,0,.265,.165,width,pick([0xaa7646,0xb88250,0x96663e]),0,0,-2.88*u/(length*length));
  }
  for(let s of [-1,1]){
    for(let j=0;j<=10;j++){
      let u=(j-5)*length*.1,v=u-.1*length;
      cyl(g,u,h(u)-.45,side*s,.084,.132,2.97,0x77513a);
      if(j)for(let r of [.51,.91])rod(g,[u,h(u)+r,side*s],[v,h(v)+r,side*s],.068,0x855333);
    }
  }
  return g;
}
function country(){
  // 01 · 驮队出林，小桥越溪。
  littleCrossing(291,15.4,1.11,17.1,3.1);
  for(let i=0;i<5;i++)mount(299+i*3,-1+i*.37,west-.13,'donkey',{pack:true,travel:.46});
  passer(296.65,-1.23,west,'lead');passer(308,1.43,west,'basket');
  grove([[316,-4,1.23,0],[304,3,1.06,0],[294,5,1.41,0],[288.1,5.8,1.2,0],[284,24.1,1.09,0],[284,-5,.99],[294,-8,1.22,0],[286,-16,1.1]]);
  // 02–03 · 院落隐在枯木后，一排截干柳沿溪而生。
  rowOfHomes([[275,-3,-.19,8,5,{thatch:true,open:true}],[269,-10,-.08,7,5,{thatch:true}],
    [260,-3,.33,6,4.7,{thatch:true}],[253,1,-.1,5,4,{thatch:true}],[265,-18,.3,6,4,{thatch:true}]]);
  haze(270,-10,3.6);haze(254,1,3);
  fence(280,1,270,1);fence(266,1,257,3);fence(273,-6,277,-7);
  passer(272,2.9,east,'basket');talkers(263,3,2);mount(278,1.85,west,'dog');
  grove([[277,-7,1.21],[269,2,1.4,0],[266,-5,1.14,0],[262,2,1.05,0],[255,-8,1.4,0],
    [250,3,1.2,0],[243,9,.95],[240,12,1.1],[237,14,1.24],[233,17,1.33],[227,20,1.19],
    [221,22,1.03],[217,18,1.14],[213,16,1.02],[210,-2,1.1,0],[219,-18,1.2]]);
  for(let i=0;i<182;i++){
    let x=rand(211,325),z=rand(-27,26);if(z< -3||x<244&&z<11)growth(x,z,rand(.45,1.5));
  }
  // 04 · 轿子、步行的随从和牲口沿两条不同的路行进。
  rowOfHomes([[207,16,-2.86,6,4,{thatch:true,open:true}],[196,16,PI,7,4,{shop:true}],
    [182,-7,-.22,8.5,5.1,{thatch:true}],[171,-4,.14,8.7,5.2,{thatch:true,tea:true}],[163,-15,.07,8,5.5,{thatch:true}]]);
  haze(182,-7,3.5);grove([[204,17,1.1],[187,-6,1.2,0],[183,18,1.11],[176,-.94,1.12,0],[164,13,1.3],[169,15,.95]]);
  let a=-1.01;
  convey(211,-20,a,'sedan',1.1);
  mount(216,-24,a,'horse',{rider:true});
  fileOfPeople([[210,-17],[205,-10],[199,-6]],8,.86);
  fileOfPeople([[220,-27],[214,-20]],4,.66);
  mount(194,-3,west,'ox',{travel:1});passer(192,-3,west,'lead');
  for(let i=0;i<3;i++)mount(199-3.4*i,10.9+i*.58,west-.04,'donkey',{pack:true});
  passer(197,9.6,west,'lead');passer(190,13,west,'lead');
  convey(183,12.3,west+.14,'barrow');
  talkers(189,7.2);talkers(173,6,4);
  fileOfPeople([[203,12],[186,14],[172,10],[158,6]],15,.62,true);
  fileOfPeople([[185,.62],[174,3],[163,3],[153,.6]],12,.61);
  for(let i=0;i<74;i++)growth(rand(166,212),pick([rand(-14,-9),rand(18,22)]),rand(.4,1.62));
  fence(174,12,184,17);fence(201,-3,187,1);
  birds(254,-6,5);birds(185,-19,3);
  label(world,291,2.1,15.4,'溪桥');label(world,234,8,17,'堤柳');label(world,211,4,-20,'踏青归来');
}
