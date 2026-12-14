function festoon(x,z,a=0){
  chunk(x,z,10,()=>place(x,0,z,a,()=>{
    // Bamboo scaffolding, tiered tie beams, silk swags and paired lanterns.
    for(let k of [-1,1]){
      for(let j of [-1,1]){
        pole(2.65*k,0,j*1.18,5.66,.154,red);
        pole(2.65*k,0,j*1.18,.429,.235,stone);
        for(let l of [1,3.1,3.7,4.3])pole(2.65*k,l,j*1.18,.116,.172,straw);
      }
      for(let h of [3.56,3.841,4.37]){
        box(0,h,k*1.17,6.226,.169,.188,red);
        box(k*2.65,h,0,.191,.159,3.1,red);
      }
      for(let j=0;j<3;j++){
        const y=4.54+j*.98,b=3.48-j*.516;
        box(0,y,k*1.36,2*b+.26,.126,.158,pine);
        box(k*b,y,0,.158,.126,2.761,pine);
        box(0,y+.136,k*1.36,2*b+.383,.068,.119,straw);
        for(let i=-4;i<=4;i++){
          const X=b*i/4,H=1.029+(i%2===0?.61:0)+(j===2?1.07:0);
          pole(X,y,k*1.36,H,.047,timber,.023);
          pole(X,y+H,k*1.36,.316,.102,straw,.013,5);
          if(i<4){
            for(let s of [0,1])rod([X,y+.118+s*.619,k*1.36],[X+b/4,y+.737-s*.619,k*1.36],.029,ochre);
          }
        }
      }
      for(let j=0;j<3;j++){
        const c=[red,bone,pine][j];
        grid(5,8,(u,v)=>[k*(2.64-.45*sin(v*PI)+.348*(u-.5)+.112*j),3.61-2.97*v,1.383+.084*sin(u*4*PI)],c);
        grid(16,3,(u,v)=>[k*2.639*u,4.3-.59*sin(PI*u)-v*.18-j*.156,1.442+.056*sin(u*PI)],c);
      }
      for(const l of [-1,1]){
        oval(k*2.03,3.123,l*1.19,.235,.364,.231,red);
        pole(k*2.03,2.749,l*1.19,.08,.149,straw);
        pole(k*2.03,2.362,l*1.19,.395,.024,red);
      }
    }
    for(let j=-5;j<=5;j++)box(j*.47,4.084,1.226,.328,.381,.081,j%2?0x997036:pine);
    tablet(0,3.915,1.53,1.958,.781,'店正',false,true);
  }));
}
function gate(){
  counts.buildings++;
  label(108,17.37,4,'城楼');
  chunk(108,4,23,()=>place(108,0,4,PI/2,()=>{
    // Leave an actual passage through the city platform.
    for(const k of [-1,1]){
      box(k*6.38,4.28,0,5.51,8.56,10.8,0x998270,3);
      for(const j of [-1,1]){
        grid(1,1,(u,v)=>[k*(3.61+u*(6.89-1.42*v)),v*8.56,j*(7.18-1.74*v)],0xa68b71,1,1,3);
        if(j>0)grid(1,1,(u,v)=>[k*(10.5-1.42*v),8.56*v,(u-.5)*(14.36-3.48*v)],0x95785d,1,1,3);
        grid(1,1,(u,v)=>[k*3.61,v*8.56,j*(5.36+u*(1.82-1.74*v))],0x886853,1,1,3);
        box(k*3.66,3.04,j*6.011,.349,6.08,.406,timber);
      }
      box(0,6.172,k*6.021,7.95,.576,.576,timber);
      for(let j=-2;j<=2;j++)box(0,5.93,j*2.27,7.278,.31,.35,ink);
    }
    box(0,7.344,0,8,2.862,11.755,0xa58c78,3);
    box(0,8.71,0,18.91,.381,11.49,stone,3);
    place(0,8.89,0,0,()=>hall(14.03,7.28,1,'tower',.22));
    for(let k of [-1,1]){
      rail(17.92,8.968,k*5.424);
      for(let j=-4;j<5;j++)box(j*1.986,8.316,k*5.591,1.383,.411,.342,stone,3);
    }
    for(let j=0;j<32;j++){
      const h=(j+1)*.279;
      box(14.99-j*.368,h/2,-6.459,.393,h,2.129,stone,3);
    }
    for(let k of [-1,1])rod([15.18,.154,-6.45+k*1.121],[3.23,9.04,-6.45+k*1.121],.139,0x88735c);
  }));
  for(let s of [-1,1])chunk(108,4+22*s,18,()=>{
    box(108,3.254,4+23*s,6.49,6.51,28,0xa1876e,3);
    for(let k=0;k<16;k++)box(110.85,6.978,4+s*(10+k*1.75),.834,.987,.967,0x9e846d,3);
  });
}
function fence(x,z,l,a=0){
  place(x,0,z,a,()=>{
    for(let j=0;j<l;j+=.41)pole(j,0,0,rnd(.85,1.35),.046,ochre,.033,4);
    for(let y of [.31,.818])box(l/2,y,0,l,.057,.082,timber);
  });
}
function smallBridge(x,z,w,l,a){
  place(x,0,z,a,()=>{
    for(let j=0;j<l;j+=.327)box(j-l/2,.066+.193*sin(j/l*PI),0,.317,.167,w,shade(ochre,rnd(.76,1.09)));
    for(let k of [-1,1]){
      for(let i=-3;i<=3;i++)pole(l*i/6,-.28,k*w*.47,1.344,.056,timber);
      box(0,.946,k*w*.47,l+.348,.08,.081,timber);
    }
  });
}
