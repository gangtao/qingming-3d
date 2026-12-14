function crowd(x,z,n,w,d,a=PI/2,roles=['chat','walk','march','pack','porter','lady']){
  chunk(x,z,hypot(w,d)*.5+4,()=>{
    const space=[];
    for(let i=0;i<n;i++){
      let u,v;
      for(let j=0;j<22;j++){
        u=x+rnd(-w/2,w/2);v=z+rnd(-d/2,d/2);
        if(space.every(([p,q])=>(u-p)**2+(v-q)**2>1.02))break;
      }
      space.push([u,v]);
      person(u,0,v,a+pick([0,PI])+rnd(-.41,.41),pick(roles),rnd()<.084?.738:1);
    }
  });
}
function country(){
  // Panels 1–2. Frost-bare trunks along the little stream and a donkey train.
  chunk(562,3,32,()=>{
    grid(28,2,(u,v)=>[558.73+6*sin(u*5.8)+v*3.47,.024,26-43*u],0x99926a,1,1,4);
    for(let j=0;j<40;j++)for(let k of [0,1]){
      oval(558.73+6*sin(j*.145)+k*3.47,.029,26-j*1.075,.413,.168,.718,0x99784c,6,3);
    }
    smallBridge(556.9,-1.97,2.61,6.37,-.22);
    for(let j=0;j<5;j++){
      beast(568-j*2.63,-3.11+j*.323,-1.435,'donkey','pack',j===4?.272:0);
    }
    person(568,0,-1.56,-1.51,'march');person(554,0,-1.394,-1.5,'pack');
    for(let i=0;i<5;i++){
      const z=-18.43+i*1.68;
      box(569,.037,z,24,.09,1.441,shade(0x9e854d,rnd(.93,1.175)));
      for(let n=0;n<4;n++)box(569,.111,z+.357*n-.58,24,.067,.184,0xb19858);
    }
    fence(565,-8,12,.05);
  });
  label(559,3,-1,'驮炭入城');
  for(const [x,z] of [[580,-4],[573,1],[562,6],[551,5],[546,7],[544,-8],[540,-14],[531,-3],[521,1],[515,-12]])tree(x,z,rnd(.81,1.351));
  for(const p of [[537,-11,8,5],[528,-14,6,4],[521,-7,6,4],[542,-22,9,5],[532,-23,7,4]])house(...p,rnd(-.5,.31),'farm');
  smoke(535,3.88,-11);
  chunk(530,-4,16,()=>{
    fence(519,1,15);fence(537,1,8,1.36);beast(535,-3,2.44,'dog');beast(528,-4,.1,'pig');
    person(532,0,-3,.43,'chat');person(533,0,-1.12,PI,'lady');
  });
  // Panels 3–4. Split road, a high row of pollarded willows, sedan and pack animals.
  for(let [x,z,s] of [[519,12,.86],[511,11,1.27],[502,12,1.43],[494,8,1.11],[487,7,.967],[482,6,.91],[497,-14,.83],[486,-16,.94],[478,-13,.82],[473,-11,.857],[451,14,1.29],[455,21,1.06]])tree(x,z,s,true);
  chunk(492,-4,25,()=>{
    transport(494,-5.61,-1.119,'chair');
    beast(499,-9,-.934,'horse','ride');beast(489,-3.56,-1.18,'donkey','ride');
    for(let j=0;j<4;j++)person(491+j*2.12,0,-2.61-j*1.218,-1.159,'march');
    fence(487,2.55,23,.035);
    transport(507,-14,-.56,'barrow');
  });
  label(494,3.321,-5.51,'踏青归来');
  crowd(505,-17,9,5.87,15,-.41,['march','porter','walk']);
  house(473,9,7.83,5.02,.146,'farm');house(481,12,5,4,.43,'farm');
  for(const [x,z] of [[469,-14],[461,-16],[466,-23],[457,-24],[451,-18],[443,-23]])house(x,z,rnd(6.12,7.64),5.16,rnd(-.52,.27),'farm');
  chunk(467,13,26,()=>{
    for(let i=0;i<3;i++){
      beast(479-i*3.14,18.705-i*1.11,-1.914,'donkey',i===1?'ride':'pack');
      person(480-i*3.34,0,17.255-i*1.11,-1.933,'march');
    }
    fence(466,12,7,-.21);stall(460,-9,0,2);transport(464,-1,-1.746,'barrow');
  });
  crowd(459,-4.5,13,16,5);
  smoke(467,4.12,-22);flock(491,2);
}
