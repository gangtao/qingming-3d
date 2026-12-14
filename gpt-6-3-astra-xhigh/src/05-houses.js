function roof(y,w,d,rise,c=tile,hip=.14,thatch=false){
  const edge=(u,v,s)=>[(u-.5)*w*(1-hip*(1-v)),
    y+rise*(1-v)**1.48+(.16+.27*v)*abs(u*2-1)**5,s*d*.5*v];
  for(const s of [-1,1]){
    grid(20,8,(u,v)=>edge(u,v,s),c,w,d*.58,thatch?2:1);
    grid(8,8,(u,v)=>{
      const p=edge(s>0?1:0,v,1);p[2]*=2*u-1;return p;
    },shade(c,.89),d,d*.5,thatch?2:1);
    const eave=Array.from({length:21},(_,i)=>edge(i/20,1,s));
    cord(eave,thatch?.171:.104,thatch?0xb68a50:ink,6);
    cord(eave.map(([a,b,d])=>[a,b-.16,d]),.091,timber,5);
    for(let j of [0,1]){
      const rib=Array.from({length:9},(_,i)=>edge(j,i/8,s));
      cord(rib,.1,thatch?ochre:shade(c,1.32),6);
      if(!thatch){
        const [a,b,z]=rib[8];
        rod([a,b,z],[a+(j-.5)*.49,b+.235,z+s*.15],.105,c,.043);
      }
    }
    fine(()=>{
      const n=Math.ceil(w/(thatch?.117:.25));
      for(let i=1;i<n;i++){
        const p=edge(i/n,1,s);
        if(thatch)rod(p,[p[0]+rnd(-.08,.08),p[1]-rnd(.06,.34),p[2]+s*.22],.057,shade(c,rnd(.71,1.18)),.022,3);
        else rod([p[0],p[1],p[2]-.13*s],[p[0],p[1],p[2]+s*.14],.079,shade(c,1.17),.079,6);
      }
    });
  }
  box(0,y-.154,0,w-.614,.194,d-.6,shade(timber,.69));
  const crest=Array.from({length:17},(_,i)=>edge(i/16,0,1));
  cord(crest,.164,thatch?timber:ink,6);cord(crest.map(([x,y,z])=>[x,y+.184,z]),.076,shade(c,1.37));
  for(const s of [-1,1]){
    const x=s*w*(1-hip)*.5;
    if(!thatch)rod([x,y+rise+.12,0],[x+s*.192,y+rise+.693,0],.168,c,.043,6);
    box(0,y-.15,s*(d/2-.46),w-1,.177,.163,timber);
  }
}
function rail(w,y,z){
  for(const j of [0,.28,.76])box(0,y+j,z,w,.078,.084,timber);
  const n=Math.ceil(w/.31);
  for(let i=0;i<=n;i++){
    let big=i%4===0,x=w*(i/n-.5);
    box(x,y+.393,z,big?.092:.045,big?1:.71,.071,red);
    if(big)pole(x,y+.89,z,.09,.083,straw,.041,5);
  }
}
function screen(x,y,z,w,h){
  box(x,y,z,w,h,.088,pick([0x735132,0x554331,0x8f704d]));
  for(let k of [-1,1])box(x+k*w*.47,y,z+.056,.083,h,.11,timber);
  for(let j=0;j<=4;j++)box(x,y+h*(j/4-.5),z+.062,w,.049,.066,ochre);
  fine(()=>{for(let j=.13;j<w;j+=.198)box(x-w/2+j,y,z+.065,.032,h,.049,0xbb8654)});
}
function table(x,y,z,w=1.58,d=.87){
  box(x,y+.754,z,w,.112,d,ochre);
  for(let j of [-1,1])for(let k of [-1,1])box(x+w*.39*j,y+.37,z+k*.35*d,.082,.74,.079,timber);
}
function tea(x,y,z){
  table(x,y,z);
  for(let k of [-1,1]){
    box(x+k*1.13,y+.36,z,.49,.1,.61,timber);box(x+k*1.13,y+.18,z,.29,.36,.382,ochre);
    person(x+k*1.13,y,z,-k*PI/2,'tea');
    pole(x+k*.46,y+.815,z,.11,.064,bone,.104);
  }
  oval(x,y+.962,z,.16,.18,.16,pine);
  pole(x,y+1.12,z,.042,.112,ochre);
}
function brackets(x,y,z){
  for(let i=0;i<3;i++){
    box(x,y+i*.17,z+i*.113,.32+i*.265,.161,.304,timber);
    box(x,y+i*.17+.083,z+i*.114,.23,.128,.46+i*.167,ochre);
  }
}
function hall(w,d,floors,kind,base=.29){
  const farm=kind==='farm',palace=kind==='tower',open=kind==='shop'||kind==='tea',h=palace?3.94:farm?2.41:3.08;
  const n=max(2,Math.round(w/2.81));
  box(0,base/2,0,w+.553,base,d+.567,0xaa8c67,3);
  box(0,base,0,w+.68,.117,d+.683,0xc8ac83);
  for(let f=0;f<floors;f++){
    const Y=base+h*f;
    box(0,Y+h*.48,-d/2,w,h*.958,.17,plaster);
    if(palace||f){
      place(0,Y,-d/2-.078,PI,()=>{
        for(let j=0;j<n;j++){
          screen(w*((j+.5)/n-.5),h*.51,0,w/n-.23,h*.517);
          brackets(w*(j/n-.5),h-.716,0);
        }
      });
    }
    for(let s of [-1,1]){
      box(s*w/2,Y+h*.48,0,.164,h*.958,d,shade(plaster,.89));
      box(0,Y+h-.224,s*d/2,w+.25,.311,.19,timber);
      box(0,Y+h-.458,s*d/2,w,.104,.19,ochre);
      for(let i=-1;i<=1;i++)box(s*(w/2+.056),Y+h/2,i*d*.46,.158,h,.188,timber);
      if(f||palace||!farm)place(s*(w/2+.077),Y,0,s*PI/2,()=>screen(0,h*.51,0,d*.51,h*.44));
    }
    for(let i=0;i<=n;i++){
      const x=w*(i/n-.5);
      pole(x,Y,d/2,h,palace?.181:.112,palace?red:timber);
      pole(x,Y,d/2,.227,.169,stone);
      if(!farm)brackets(x,Y+h-.664,d/2);
      if(i===n)continue;
      const X=x+w/(2*n),W=w/n-.082;
      if(!f&&(open||i===Math.floor(n/2))){
        box(X,Y+h*.433,-d*.438,W,h*.86,.156,0x594334);
        if(!open)continue;
        if(kind==='tea'&&W>2.15)tea(X,Y+.061,d*.26);
        else{
          table(X,Y,d/2-.321,W-.14,.822);
          for(let j=-2;j<3;j++){
            pole(X+j*.36,Y+.82,d/2-.317,.265,.133,pick([timber,stone,pine,bone]),.093);
          }
          person(X,Y+.07,d/2-1.12,0,'sell');
        }
      }else{
        box(X,Y+h*.44,d/2-.16,W,h*.89,.135,plaster);
        screen(X,Y+h*.5,d/2-.066,W*.86,h*.52);
      }
    }
    if(f){
      box(0,Y-.15,0,w+2.27,.277,d+2.29,timber);
      box(0,Y+.006,0,w+2.32,.082,d+2.38,ochre);
      for(const k of [-1,1]){
        rail(w+2.17,Y+.04,k*(d/2+1.08));
        place(k*(w/2+1.083),0,0,PI/2,()=>rail(d+2.15,Y+.04,0));
      }
      if(!palace)for(let j=1;j<n;j++)person(w*(j/n-.5),Y+.055,d/2+.649,0,'watch');
    }
  }
  roof(base+h*floors,w+(palace?3:1.96),d+2.2,palace?3.411:d*.317,
    farm?pick([0xb68a50,0xb29461,0xac834b]):pick([0x645e55,0x595754,0x716453,0x5a564a]),palace?.38:farm?.275:.088,farm);
}
function house(x,z,w,d,a=0,kind='home',floors=1,name=''){
  counts.buildings++;
  const h=floors*3.09;
  chunk(x,z,h+max(w,d)*.8+3,()=>place(x,0,z,a,()=>{
    hall(w,d,floors,kind);
    if(name){
      tablet(0,2.62,d/2+.263,min(w*.71,3.46),.764,[...name].reverse().join(''),false,true);
      tablet(w*.46,1.833,d/2+.259,.44,2.317,name,true);
      label(x,h+2.41,z,name);
    }
  }),true);
}
function awning(x,z,a,w=4,c=0xb58c56){
  place(x,0,z,a,()=>{
    for(let k of [-1,1])for(let s of [-1,1])pole(k*w*.46,0,s*1.12,2.34-.18*s,.052,timber);
    grid(8,6,(u,v)=>[(u-.5)*w,2.38+.26*cos(v*PI)-.14*sin(u*PI),2.83*(v-.5)],c,w,3,2);
    box(0,2.092,1.26,w,.122,.112,timber);
  });
}
function parasol(x,y,z,r=1.71,c=straw){
  pole(x,y,z,2.85,.052,timber);
  for(let i=0;i<20;i++){
    const edge=(u,v)=>[x+v*r*cos(tau*(i+u)/20),y+2.867-.46*v**1.56+.036*v*sin(PI*u),z+v*r*sin(tau*(i+u)/20)];
    grid(2,3,edge,shade(c,i%2?.97:1.04));
    cord([edge(0,0),edge(0,.52),edge(0,1)],.014,timber,3);
    cord([edge(0,1),edge(1,1)],.018,red);
  }
  pole(x,y+2.87,z,.152,.08,ink,.035);
}
function stall(x,z,a=0,style=1){
  place(x,0,z,a,()=>{
    if(style===1)parasol(-.78,0,-.376,rnd(1.43,1.97),pick([0xc99454,0xd4ac62,0xc07946,0xccab76]));
    if(style===2)awning(0,-.58,0);
    table(0,0,0,2.6,1.04);
    person(0,0,-.879,0,'sell');
    for(let k of [-1,0,1]){
      const color=pick([0xad582d,0x788040,bone,0xe5ab4d,0xb38747]);
      hamper(k*.811,.811,0,.367,.147);
      for(let i=0;i<10;i++)oval(k*.811+rnd(-.199,.199),1.011+rnd(0,.086),rnd(-.21,.21),.111,.106,.111,color,6,3);
    }
    if(rnd()<.73)person(rnd(-.976,.977),0,1.045,PI,'chat');
  });
}
