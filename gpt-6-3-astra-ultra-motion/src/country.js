// Staging helpers. Positive X is the opening (right) end of the handscroll.
const east=PI*.5,west=-east;
function passer(x,z,a,role='walk',o={}){obstacle(x,z,.28,.28,a);return person(world,x,0,z,a,role,o)}
function home(x,z,a,w,d,options={}){return house(world,x,0,z,a,w,d,options)}
function rowOfHomes(list){for(const args of list)home(...args)}
function grove(list){for(let [x,z,s,w] of list)tree(x,z,s,w!==0)}
function kiosk(x,z,a,shade='',goods){
  obstacle(x,z,1.09,.89,a,true);
  stall(world,x,0,z,a,{umbrella:shade==='伞',canopy:shade==='棚',goods});
  let n=rand()<.66?2:1;
  for(let i=0;i<n;i++){
    let r=rand(1.06,1.43),v=i?.63:-.45;
    passer(x+r*sin(a)+v*cos(a),z+r*cos(a)-v*sin(a),a+PI+rand(-.23,.23),pick(['talk','watch','woman','point']));
  }
}
function talkers(x,z,n=3,a=0){
  for(let i=0;i<n;i++){
    const q=i*TAU/n+a+rand(-.18,.18),d=.27+n*.13;
    passer(x+d*sin(q),z+d*cos(q),q+PI,pick(['talk','talk','watch','scholar','child']));
  }
}
function littleCrossing(x,z,yaw,length,width){
  const g=group(world,x,0,z,yaw),side=width/2;
  for(let s of [-1,1])obstacle(x+side*s*sin(yaw),z+side*s*cos(yaw),length/2,.09,yaw);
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
  grove([[316,-4,1.23,0],[304,3,1.06,0],[292.1,3.5,1.41,0],[288.1,3.57,1.2,0],[284,24.1,1.09,0],[284,-5,.99],[294,-8,1.22,0],[286,-16,1.1]]);
  // 02–03 · 院落隐在枯木后，一排截干柳沿溪而生。
  rowOfHomes([[275,-3,-.19,8,5,{thatch:true,open:true}],[269,-10,-.08,7,5,{thatch:true}],
    [260,-3,.33,6,4.7,{thatch:true}],[253,1,-.1,5,4,{thatch:true}],[265,-18,.3,6,4,{thatch:true}]]);
  haze(270,-10,3.6);haze(254,1,3);
  fence(280,1,270,1);fence(266,1,257,3);fence(273,-6,277,-7);
  talkers(263,3,2);
  grove([[277,-7,1.21],[269,2,1.4,0],[266,-5,1.14,0],[262,2,1.05,0],[255,-8,1.4,0],
    [250,3,1.2,0],[243,9,.95],[240,14.59,1.1],[237,15.27,1.24],[233,17,1.33],[227,20,1.19],
    [221,22,1.03],[217,18,1.14],[213,16,1.02],[210,-2,1.1,0],[219,-18,1.2]]);
  for(let i=0;i<182;i++){
    let x=rand(211,325),z=rand(-27,26);if(z< -3||x<244&&z<11)growth(x,z,rand(.45,1.5));
  }
  // 04 · 轿子、步行的随从和牲口沿两条不同的路行进。
  rowOfHomes([[207,16,-2.86,6,4,{thatch:true,open:true}],[196,16,PI,7,4,{shop:true}],
    [182,-7,-.22,8.5,5.1,{thatch:true}],[171,-4,.14,8.7,5.2,{thatch:true,tea:true}],[163,-15,.07,8,5.5,{thatch:true}]]);
  haze(182,-7,3.5);grove([[204,17,1.1],[187,-6,1.2,0],[183,18,1.11],[176,-.94,1.12,0],[164,13,1.3],[169,15,.95]]);
  talkers(189,7.2);talkers(173,6,4);
  for(let i=0;i<74;i++)growth(rand(166,212),pick([rand(-14,-9),rand(18,22)]),rand(.4,1.62));
  fence(174,12,184,17);fence(199,-3.6,187,-.34);
  birds(254,-6,5);birds(185,-19,3);
  label(world,291,2.1,15.4,'溪桥');label(world,234,8,17,'堤柳');
}

// Two approach roads meet at the wharves. The long distance between
// travellers in the fields gradually gives way to busier waterside shops.
function countryTraffic(){
  const northBank=[[153.1,1.05],[149,-3.85],[143.5,-8.68],[134,-13.7],[123,-16.68],
    [112,-17.52],[99,-16.87],[89,-16.57],[80,-19],[75,-22.69],[68,-24.26],
    [56,-25.1],[46,-25.44],[39,-25.21],[28,-25.4],[16,-25],[6,-24.2],[-6,-24.67],
    [-18,-25.9],[-31,-28.73],[-38,-31.3],[-45,-36],[-48,-47],[-49,-66]];
  const village=[[358,-1.4],[318,-.32],[301,-1.3],[297,.06],[293.13,5.65],[286,5.57],
    [278,4.39],[270,4.34],[261,6.27],[251,8.51],[243.5,11.37],[234,13.25],
    [226,13.76],[215,11.75],[204,10.55],[192,11.7],[185,12.05],[177,10.42],
    [167,7.75],[160,5.47],...northBank];
  const bankDistance=x=>.7+.65*clamp((164-x)/16,0,1);
  const packs=road(village,(x)=>bankDistance(x),.99);
  const returnPath=road(village,(x)=>-bankDistance(x),-1.2);
  for(let i=0;i<5;i++)packs.put(299+i*3,-1,'donkey',{pack:true});
  packs.put(296.84,-1,'lead');packs.put(313,.3,'basket');
  packs.put(272,3.9,'basket');
  for(let i=0;i<3;i++)packs.put(199-3.4*i,11,'donkey',{pack:true});
  packs.put(190.25,11,'lead');packs.put(183,12.3,'barrow');
  packs.put(149,-3.91,'barrow');packs.put(78,-24,'barrow');
  returnPath.put(278,4,'dog');returnPath.put(103,-17.3,'donkey',{pack:true});
  returnPath.put(105.42,-17.18,'lead');returnPath.put(-3,-25.2,'barrow');
  const visitors=road([[241,-66],[227,-38],[214,-22],[208,-14],[202,-4.1],
    [196,.4],[187,2.04],[176,3.53],[166,3.59],[159,2.94],...northBank],0,1.04);
  const chair=visitors.put(211,-20,'sedan');
  label(chair,0,3.65,0,'踏青归来');
  visitors.put(216,-24,'horse',{rider:true});visitors.put(194,0,'ox');
  visitors.put(191.68,1.18,'lead');visitors.put(82,-19,'barrow');
  for(const lane of [packs,returnPath,visitors]){
    lane.walk(x=>x<150?3.75:x<221?3.55:x<275?7.98:12.3,(x,z)=>x>282&&x<299?.58:x>235?.84:1.28);
  }
  const plank=u=>[291+u*cos(1.11),15.4-u*sin(1.11)];
  const cross=road([[310,-66],[302,-16],[298,1],... [9.5,7,0,-7,-9.5].map(plank),
    [281,31],[270,41],[261,66]],0,1.1,(x,z)=>{
    const u=Math.abs((x-291)*cos(1.11)-(z-15.4)*sin(1.11));
    return u>9?0:u>8.55?.075*(9-u)/.45:.075+.36*(1-(u/8.55)**2);
  });
  cross.put(291,15.4,'basket');cross.put(287.5,22,'donkey',{pack:true});
  cross.walk(11.4,1.04);
}
