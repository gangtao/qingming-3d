// Local forward points along +z for people, draught animals and vehicles.
function beast(x,z,a,kind='donkey',load='',y=0){
  counts.animals++;
  const camel=kind==='camel',ox=kind==='ox',pig=kind==='pig',dog=kind==='dog',small=pig||dog,
    horse=kind==='horse',f=camel?1.23:horse||ox?1.06:dog?.48:pig?.57:.86,
    c=camel?0xc49053:pig?0x866150:dog?0xbd864c:ox?0x76513c:pick([0x55443a,0x9c5a34,0x6f5948,0xac957b,0xe5ce9e]),
    mane=shade(c,.56),h=pig?.68:dog?.94:1.03,phase=rnd(0,tau);
  place(x,y,z,a,()=>pivot(0,0,0,t=>{
    if(ox)return [0,0,0];
    const u=t*.413+phase;
    return [0,0,(small?1.062:.579)*sin(u),.043*sin(2*u)];
  },()=>{
    shadow(0,0,0,.54,1.12);
    for(let k of [-1,1])for(let j of [-1,1]){
      pivot(k*.17,h,j*.51,t=>[0,0,0,0,.252*j*k*sin(t*3.92+phase)],()=>{
        rod([0,0,0],[0,-h*.51,j*.055],.143,c,.079);
        rod([0,-h*.51,j*.055],[0,-h+.09,0],.075,c,.041);
        pole(0,-h,0,.116,.078,ink,.061);
      });
    }
    pivot(0,h,0,t=>[0,.032*sin(t*7.84+phase),0,0,.025*cos(t*3.92+phase)],()=>{
      oval(0,0,0,dog?.217:.355,dog?.27:.388,.835,c,10,6);
      pivot(0,0,-.703,t=>[0,0,0,.41*sin(t*3+phase),dog?1.67:.15,.21*sin(t*3.2+phase)],()=>{
        rod([0,0,0],[0,-.474,-.171],.065,mane,.038);
        rod([0,-.43,-.17],[0,-.71,-.21],.085,mane,.035);
      });
      pivot(0,.063,.528,t=>[0,0,0,.09*sin(t*1.6+phase),.07+.139*sin(2.1*t+phase)],()=>{
        let H=camel?.956:ox?.45:pig?.052:dog?.36:.772,Z=camel?1:.43;
        rod([0,0,0],[0,H,Z],.255,c,.143,9);
        if(!small&&!ox)rod([0,.22,-.141],[0,H+.094,Z-.094],.108,mane,.063);
        oval(0,H,Z+.077,.191,.21,.265,c,8,5);
        rod([0,H,Z+.065],[0,H-.187,Z+.433],.17,c,.129,8);
        oval(0,H-.195,Z+.427,.137,.11,.123,pig?0xcc906c:shade(c,1.25));
        for(const k of [-1,1]){
          oval(k*.17,H+.016,Z+.17,.029,.031,.029,ink,5,3);
          rod([k*.091,H+.124,Z],[k*.137,H+(kind==='donkey'?.47:.308),Z-.068],.064,c,.019);
          if(ox){
            rod([k*.084,H+.13,Z],[k*.36,H+.21,Z],.071,plaster,.036);
            rod([k*.36,H+.21,Z],[k*.37,H+.36,Z+.07],.036,bone,.009);
          }
          if(!small)cord([[k*.164,H-.117,Z+.371],[k*.202,H+.083,Z],[k*.24,.07,-.55]],.018,0x652c1e);
        }
        if(!small)rod([0,H-.117,Z+.302],[0,H-.145,Z+.346],.156,red,.15,9);
      });
      if(camel)for(const j of [-1,1])oval(0,.31,j*.36,.25,.349,.25,c);
      if(load){
        box(0,.339,0,.751,.115,.781,red);
        for(const j of [-1,1]){
          box(j*.341,.14,0,.084,.451,.78,0x465859);
          if(load==='pack')parcel(j*.4,.296,0,.419,.548,.775);
        }
        if(load==='ride')person(0,-.377,-.07,0,'ride',1/f);
      }
    });
  }),f);
}
function wheel(x,y,z,r){
  pivot(x,y,z,t=>[0,0,0,0,drive(t)/r],()=>place(0,0,0,0,()=>{
    ring(0,0,0,r-.044,.057,ink,22);
    ring(0,0,0,r-.116,.041,ochre,22);
    pole(0,-.138,0,.276,.119,timber);
    for(let k=0;k<7;k++){
      const a=k*PI/7;rod([-r*.91*cos(a),0,-r*.91*sin(a)],[r*.91*cos(a),0,r*.91*sin(a)],.029,timber);
    }
  },1,0,PI/2));
}
function matRoof(w,l,h,y,c){
  const point=(u,v)=>[w*cos(u*PI)/2,y+h*sin(u*PI),l*(v-.5)];
  grid(12,1,point,c,l,w,2);
  for(let j=0;j<=5;j++)cord(Array.from({length:13},(_,i)=>point(i/12,j/5)),.038,timber);
}
function drive(t){return .89*sin(t*.771)}
function transport(x,z,a,kind,y=0){
  const slope=deckX===null?0:-11.1*deckX/324;
  place(x,y,z,a,()=>pivot(0,0,0,t=>[0,slope*drive(t),drive(t)],()=>{
    shadow(0,0,0,1,1.63);
    if(kind==='chair'){
      for(let k of [-1,1]){
        box(k*.462,1,0,.074,.074,4.27,timber);
        person(0,slope*k*1.731,k*1.731,0,'carry');
      }
      box(0,1.295,0,1,1.37,1.216,0x692e20);
      for(const k of [-1,1]){
        box(k*.505,1.49,0,.04,.578,.778,plaster);
        for(let j=-3;j<=3;j++)box(k*.531,1.49,j*.12,.035,.58,.024,timber);
        for(let j=-1;j<=1;j++)box(k*.533,1.49+j*.17,0,.036,.026,.788,timber);
      }
      box(0,2,0,1.36,.135,1.621,pine);
      pole(0,2.05,0,.37,.972,0x445354,.227,4);
      oval(0,2.49,0,.091,.12,.091,straw);
    }else if(kind==='barrow'){
      wheel(0,.593,0,.593);
      for(let k of [-1,1]){
        box(k*.248,.605,-.31,.064,.079,2.41,timber);
        parcel(k*.369,.858,0,.447,.524,1.233);
      }
      person(0,0,-1.737,0,'push');
    }else{
      for(let k of [-1,1]){
        wheel(k*.927,.789,0,.789);
        box(k*.61,.952,1.017,.089,.106,5.03,timber);
        box(k*.792,1.23,0,.082,.527,2.87,timber);
      }
      box(0,.998,0,1.73,.14,3,ochre);box(0,.78,0,2.12,.151,.14,ink);
      matRoof(1.76,3,.893,1.46,straw);
      for(let j=-1;j<=1;j++)parcel(0,1.313,j*.9,1.441,.491,.867);
      beast(0,2.847,0,'ox');box(0,1.38,3.244,1.438,.11,.14,ink);
      person(-1.09,0,3.01,0,'march');
    }
  }));
}
