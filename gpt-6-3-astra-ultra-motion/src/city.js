// 11–12 · The old road forks just before the moat.
function outskirts(){
  rowOfHomes([[-91,24.2,-2.71,8.2,6.4,{shop:true}],[-101.8,25.6,-2.05,8.7,7.3,{}],
    [-119.4,25,1.23,9.3,6.2,{tea:true}],[-127,19,-3.06,8.2,6.3,{shop:true}],
    [-138,19.2,3.03,10,7.2,{}],[-149,18.6,-2.99,8.7,6.9,{open:true}],
    [-130,30,.19,10.9,7.3,{}],[-146,30.5,.25,12.6,7.1,{hip:true}],
    [-110,-.1,.04,10,6.9,{tea:true,hip:true}],[-108,-10,east,8.4,5.4,{shop:true,awning:true}],
    [-103.8,-20,east,9.3,6.7,{shop:true}],[-86.4,-20,-1.48,8.9,6,{open:true}],
    [-119,-10,.19,9.2,6.8,{thatch:true}],[-129,-2,.22,8.5,6.4,{shop:true,flag:'酒'}],
    [-141,-5,.12,10.6,6.4,{thatch:true,shop:true}],[-138,-15,-.42,11,7.3,{tea:true}],
    [-157,-15,east,9,6.7,{shop:true}],[-162,-.5,1.04,7.6,5.4,{open:true}]]);
  grove([[-92,-4,1.23,0],[-96,16,1.14,0],[-106,18.2,1.1],[-111,30,1.13,0],
    [-118,3,1.33],[-121,1.21,1.11],[-126,-8,1.24,0],[-133,2,1.01],
    [-142,1.4,1.23],[-147,1.12,1.2],[-148,23,1.25,0],[-156,16,1.1],
    [-165,4,1.17],[-165,18.5,1.34],[-161.55,24,1.23]]);
  haze(-112,-1,5.2);haze(-127,18.2,4);haze(-157,-14,4.28);
  for(let args of [[-94.2,1.65,west,'棚'],[-94,-9.5,west,'棚'],[-98,-14,east,'伞'],
    [-103,-6,east,'','cloth'],[-116,6,0,'伞'],[-123,4,.15,'','pot'],
    [-137,3.2,0,'棚'],[-153,1,.5,'伞'],[-161,5.6,.12,'棚'],[-162.3,14.32,3.08,'伞']])kiosk(...args);
  talkers(-98.03,4,3);talkers(-113,5,4);talkers(-126,5.65,3);talkers(-141,3.6,3);
  talkers(-149,4.6,4);talkers(-159,5.88,3);
  birds(-140,-11);
}
function moat(){
  // 13 · Plank bridge over the moat, parallel to the street.
  let g=littleCrossing(-181.2,10,0,16.3,7.84);
  for(let [x,z,a] of [[-7,3.31,.69],[-6.14,2.94,-.57],[-4.05,-3.37,2.4],
    [-3.19,-3.18,3.89],[-2.31,-3.41,4.4],[-1.02,3.23,.61],[-.1,3.41,-.72],
    [2.7,3.36,.35],[3.49,3.08,-.55],[5.05,-3.32,2.84],[6.31,3.11,.67],[7.13,3.38,-.46]]){
    obstacle(-181.2+x,10+z,.29,.29,0);
    person(g,x,.075+.36*(1-(x/8.15)**2),z,a,pick(['lean','talk','watch','point']));
  }
  label(world,-181,2.58,10,'城濠');
  label(world,-207,15.85,9,'城门');
  grove([[-172,3.2,.9],[-171,16.5,.9,0],[-190,1.12,1.1],[-193,-3,1.27,0],
    [-196,2.6,1.31],[-199,3,1.02],[-190.9,20,1.10],[-195,27,.99],
    [-203,22.5,.86,0],[-202,-18,1.1,0],[-196,-14,1.33],[-159,-26,1.17]]);
  for(let i=0;i<72;i++)growth(rand(-201,-190),pick([rand(-24,4),rand(21,34)]),rand(.41,1.24));
  const fort=group(world,-207,0,9,1.115);
  gate(fort,0,0,0,0);
  for(let s of [-1,1]){
    for(let i=0;i<5;i++)wall(fort,s*(14.5+15*i),0,0,0,15);
  }
  for(let i=0;i<3;i++)person(fort,rand(-4,5),7.63,3.33,0,'watch');
  talkers(-197,6,4);talkers(-201,15.73,3);
}
function market(){
  // 14 · Sun Yang's wine shop faces the open end of the east-west street.
  rowOfHomes([[-221,0,.07,8.2,6,{shop:true,awning:true}],[-232.6,-1.6,-.075,9.4,5.6,{shop:true}],
    [-244,-3.6,.015,12,7.4,{two:true,rich:true,hip:true,tea:true}],
    [-255.9,-4.24,-.01,10.3,7.53,{two:true,rich:true,hip:true,tea:true,name:'孙羊正店',flag:'酒'}],
    [-264.3,-4.23,-.06,5.3,6.6,{shop:true}],[-221.2,-9.1,0,9.43,6.1,{}],
    [-237,-13.8,.12,11,7,{}],[-250.5,-15.36,0,11,6.5,{open:true}],
    [-262,-15,-1.4,9,6.7,{shop:true,flag:'酒'}],[-262.1,-26,-1.37,9,6,{open:true}],
    [-247,-25,.08,12,7,{hip:true}],[-238,18.8,-3.02,10.5,6.3,{shop:true}],
    [-253,17.6,3.06,12.9,6.9,{tea:true}],[-263.9,18.2,3.06,8.3,6.5,{}],
    [-243,28,.02,12,7,{hip:true}],[-259,29,.28,13,7.5,{}],[-225,23,2.35,6,5,{open:true}]]);
  glory(world,-254.62,0,1.43,-.01,{name:'正店',wide:true});
  grove([[-229,1.7,1.01],[-228,19.3,1.32,0],[-227,-15,1.32],[-243,16,.9,0],
    [-265.91,.1,.75],[-264,23,1.2],[-222,33,1.41,0],[-239,-31,1.29]]);
  // 15–16 · Crossroads. Two signs flank the north road. The last shops
  // give way to a screen wall and the large tree beside the street.
  rowOfHomes([[-284,-4,.11,12,6.8,{shop:true,name:'久住王员外家'}],
    [-294.8,-4.3,-.13,7.4,6.1,{shop:true}],[-304,-2.6,.29,7.8,6.4,{shop:true,awning:true}],
    [-313,-1,.03,7.75,6.1,{open:true}],[-278,-17,east-.12,9.5,6.9,{shop:true}],
    [-278.5,-29,east-.09,10,7.3,{}],[-289,-15,.09,11.2,7.1,{hip:true}],
    [-302,-14,.09,11.83,7,{}],[-313.5,-10,-.2,8.25,5.8,{}],
    [-280.5,17.1,2.72,10.7,6.3,{shop:true,name:'赵太丞家'}],
    [-293.5,18.17,-2.95,10.2,5.9,{shop:true,awning:true}],
    [-308,21.4,-3.06,13.45,7.1,{tea:true,hip:true}],[-277,29.2,-.17,12.1,7.2,{}],
    [-293,30.1,.11,12.4,7.55,{}],[-306,33,.37,9,6,{}]]);
  grove([[-285,12.1,1.13],[-292,1.4,1.37,0],[-298,-.4,.92],[-300,23,1.04,0],
    [-315,12.3,1.22,0],[-318,-3,1.22],[-285,-25,1.03],[-263,-32,1.1,0]]);
  fence(-319.32,3.68,-313,3.64);
  for(let x of [-225,-238,-252,-261,-281,-297,-306]){
    const z=x===-238||x===-297?19:-4;
    haze(x,z,x===-252?7.67:4.52);
  }
  for(let args of [[-220,3.7,.32,'棚'],[-226,4,-.06,'','pot'],[-233,2,.19,'棚'],
    [-239.4,2,.12,'伞','cloth'],[-244,1.74,0,'','pot'],[-264.05,1.78,.26,'伞'],
    [-266.5,-6,west,'棚'],[-267,-13,west,'伞'],[-274,-18,east,'','cloth'],
    [-283,1.15,.12,'棚'],[-291.15,1.84,0,'','food'],[-294,3,.15,'伞','food'],
    [-298,3,.03,'伞','fruit'],[-302,2,.14,'','pot'],[-310,3,.23,'棚'],
    [-230,14,PI,'棚'],[-240,13,PI,''],[-260,12.6,PI,'伞'],
    [-269,12.6,-3,'棚'],[-287.5,13,PI,'伞'],[-299,14.5,-2.82,'棚'],
    [-307,14.2,3.08,'伞']])kiosk(...args);
  for(let [x,z,n] of [[-223,12.66,3],[-234,11.56,4],[-247,10.56,4],[-251,2.75,3],[-255,3,4],
    [-263,2.32,3],[-268,2.6,3],[-275,10.24,3],[-278,2.25,4],[-281,10.37,3],[-291,10.86,4],[-301,12.25,4],
    [-313,5,3],[-274.9,-5,4],[-267.6,-10,3],[-273.5,-21,3],[-265,10.6,3]])talkers(x,z,n);
  birds(-261,-9,5);
  label(world,-273,3,4,'十字街口');label(world,-252,7.47,1.49,'彩楼欢门');
}
function city(){outskirts();moat();market()}

// The moat bridge lies east–west. At the gate the road has to turn onto
// the tilted axis of the two open timber doors before entering the market.
function cityTraffic(){
  const gateAxis=s=>[-207+s*sin(1.115),9+s*cos(1.115)];
  const highStreet=[[-110,10.12],[-121,9.97],[-134,8.2],[-146,8.2],[-158,9.96],
    [-168,10],[-173.05,10],[-181.2,10],[-189.35,10],[-195,10.1],
    ...[6.6,4.6,0,-4.6,-6.6].map(gateAxis),
    [-219,7.87],[-225,8.23],[-235,7.51],[-247,6.86],[-255,6.78],[-265,6.53],
    [-273,6.34],[-284,6.51],[-292,7.36],[-301,8.39],[-313,8.75],[-325,9],[-356,9.2]];
  const waterfront=[[44,66],[43,41],[40.5,25],[37.8,20],[32,17.32],[19,15.95],[6,14.78],
    [-5,16.09],[-17,16.42],[-32,16.23],[-45,16.08],[-61,13.6],[-74,10.74],
    [-82,9.33],[-91,9.06],[-99,9.2],...highStreet];
  const embankment=(x,z)=>{
    const u=Math.abs(x+181.2);
    if(u>8.6)return 0;
    return u<8.15?.075+.36*(1-(u/8.15)**2):.075*(8.6-u)/.45;
  };
  const width=x=>1.83-.59*clamp((x+104)/18,0,1)+.32*clamp((x+4)/28,0,1);
  const westbound=road(waterfront,(x)=>-width(x),1.22,embankment);
  const eastbound=road(waterfront,width,-1.13,embankment);
  const loads=road([[-93,-66],[-94,-32],[-94.5,-18],[-97,-8],[-101,4],[-105.5,8.88],...highStreet],0,.97,embankment);
  loads.freight=true;
  loads.put(-96,-10,'donkey',{pack:true});
  loads.put(-109.6,10,'oxcart');loads.put(-119.6,10,'oxcart');
  loads.put(-127,10,'horse',{rider:true});loads.put(-134,8,'barrow');
  loads.put(-144,8,'sedan');loads.put(-151.3,8,'ox');loads.put(-153.57,9,'lead');
  loads.put(-160,10,'cart');loads.put(-169.2,10,'oxcart');
  // Keep the herd and its keeper together between the two sets of wheels.
  const herd=loads.near(-179.2,10);
  for(let i=0;i<5;i++)loads.add(herd+(2-i)*1.53,'pig',{},i%2?.37:-.28);
  loads.add(herd-4.7,'lead');
  loads.put(-186.7,10,'barrow');loads.put(-192,10,'donkey',{pack:true});
  loads.put(-196,10,'donkey',{rider:true});loads.put(-198.25,10.6,'lead');
  const caravan=loads.near(-207,9);
  for(let i=0;i<4;i++)loads.add(caravan-4.95+3.58*i,'camel',{pack:true,phase:i*.76});
  loads.add(caravan+8.38,'lead');
  loads.put(-229,8,'cart');loads.put(-236,8,'barrow');loads.put(-241,7,'donkey',{pack:true});
  loads.put(-243,7,'lead');loads.put(-248,7,'horse',{rider:true});
  loads.put(-253.6,7,'sedan');loads.put(-259.6,7,'sedan');
  loads.put(-275,6,'horse',{rider:true});loads.put(-287,7,'barrow');
  loads.put(-295,8,'donkey',{pack:true});loads.put(-297,8,'lead');
  loads.put(-304,9,'cart');loads.put(-329,9,'oxcart');
  loads.put(-94,-40,'cart');loads.put(-94,-29,'horse',{rider:true});
  loads.walk(4.55,1.31);
  westbound.put(-235,5,'dog');westbound.put(-61,12,'barrow');
  eastbound.put(-48,17,'horse',{rider:true});eastbound.put(-283,8,'dog');
  for(let lane of [westbound,eastbound]){
    lane.walk(x=>x<-212?2.29:x<-105?2.71:3.16,(x,z)=>{
      const portal=Math.abs(x+207)<6.8;
      const edge=portal?.26:x>-191&&x<-172?.9:x<-91?1.95:1.3;
      return [-edge,1.85];
    });
  }
  // Secondary north/south streets. Only intersecting streams yield. A
  // stationary group at a stall is kept outside these through lanes.
  const fork=[[-147,-66],[-149,-23],[-150,-10],[-154,-3],[-157.7,9.57],
    [-160,15.7],[-163.1,21],[-165,30],[-164,66]];
  const cross=[[-269,-66],[-270.4,-31],[-270.77,-15],[-271.55,-4],[-272.4,5],
    [-272.2,14],[-270.75,20.5],[-268.49,27.5],[-268,40],[-270,66]];
  for(let s of [-1,1]){
    const marketSide=road(cross,s*.79,s*1.16);
    if(s===1)marketSide.put(-270,-22,'donkey',{pack:true});
    marketSide.walk(3.17,1.18);
    const lane=road(fork,s*.69,s*1.08);
    if(s<0)lane.put(-154,-5,'barrow');
    lane.walk(4.86,1.1);
  }
}
