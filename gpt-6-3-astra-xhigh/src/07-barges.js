// The stem is at -x. Every mast is bare, the one beside the arch is lowered.
function barge(x,z,a=0,l=19,w=4.51,kind='cargo'){
  counts.boats++;
  const skiff=kind==='skiff',lower=kind==='bridge',cabin=kind==='cabin',phase=rnd(0,tau),
    color=pick([0x925731,0x794120,0x9b6639,0x815638]),h=skiff?.61:1.19;
  const beam=u=>w*(.5-.327*abs(u)**3),deck=u=>h+abs(u)**3*(skiff?.41:.96);
  const point=(u,v,k)=>[l*u*(.463+.037*v),mix(-.28,deck(u),v),k*beam(u)*(.627+.373*v)];
  chunk(x,z,l*.74+3,()=>place(x,-.72,z,a,()=>{
    grid(24,1,(u,v)=>[(u-.5)*l,-.001,(v-.5)*beam(2*u-1)*2.21],0x78795d);
    for(let k of [-1,1])for(let j=0;j<34;j++){
      let u=rnd(-1,1),p=point(u,.85,k);
      rod([p[0],.025,p[2]*1.12],[p[0]+rnd(.21,1.69),.024,p[2]*1.14],.025,0xddd1a3,.004,3,false);
    }
    pivot(0,0,0,t=>[.118*sin(.48*t+phase),.057*sin(1.57*t+phase),0,0,.021*sin(1.18*t+phase),.009*cos(1.34*t+phase)],()=>{
      grid(24,1,(u,v)=>point(2*u-1,1,2*v-1),0xc18c54,l,w,5);
      for(let k of [-1,1]){
        grid(24,6,(u,v)=>point(2*u-1,v,k),color,l,h+.4,5);
        grid(1,5,(u,v)=>point(k,v,2*u-1),timber);
        for(let b of [.54,.96,1.028]){
          cord(Array.from({length:25},(_,j)=>point(j/12-1,b,k)),b<1?.048:.084,b<1?ink:ochre,5);
        }
        const railPt=u=>{const p=point(u,1,k);p[1]+=skiff?.175:.479;return p};
        const top=[];
        for(let n=-10;n<=10;n++){
          let u=n/10;top.push(railPt(u));
          rod(point(u,.98,k),railPt(u),.052,ink);
          if(n%3===0)rod(point(u,.29,k),point(u,1,k),.055,shade(color,.7));
        }
        cord(top,.048,timber);
      }
      if(!skiff){
        const W=w*.774,L=l*(lower?.36:.449),cx=l*(lower?.084:-.062);
        place(cx,h+.032,0,PI/2,()=>{
          for(let s of [-1,1]){
            box(s*W/2,.543,0,.098,1.08,L,0xaf8048);
            for(let j=0;j<=12;j++){
              const z=L*(j/12-.5);
              box(s*(W/2+.031),.564,z,.119,1.16,.078,timber);
              if(cabin&&j%2)box(s*(W/2+.087),.635,z,.063,.599,L/13,ink);
            }
          }
          matRoof(W+.14,L+.122,1.021,1.057,0xc39a5e);
          for(let s of [-1,1]){
            box(0,.608,L*.5*s,W,1.207,.101,ink);
            for(let k of [-1,1])box(W*k*.336,.607,L*.52*s,W*.282,1.179,.075,ochre);
          }
        });
        const stern=l*.342;
        for(let k of [-1,1])for(let s of [-1,1])pole(stern+s*1.06,h+.062,k*w*.274,1.91,.062,timber);
        place(stern,h,0,PI/2,()=>matRoof(w*.709,2.61,.598,1.885,0x795136));
        box(stern+.61,h+.663,0,.15,1.1,w*.537,timber);
        for(let k of [-1,1]){
          const heel=[-.24*l,h+.139,k*w*.409], tip=lower?[-l*.467,h+2.849,.057*k]:[-l*.214,h+min(8,l*.398),k*.054];
          rod(heel,tip,.096,timber,.067,7);
          for(let s of [-1,1]){
            const p=point(s*.829,1,k);
            cord([tip,[(tip[0]+p[0])/2,(tip[1]+p[1])*.5-.31,(p[2]+tip[2])*.51],p],.024,ink);
          }
          if(!lower)rod(tip,[tip[0]-.27,tip[1]+.772,tip[2]],.093,ochre,.033);
        }
        for(let j=0;j<5;j++){
          let u=-.38-j*.053;parcel(u*l/2,deck(u)+.286,(j%2?1:-1)*w*.205,.738,.567,.724);
        }
        for(let k of [-1,1]){
          const u=-.661+k*.087;
          person(l*u/2,deck(u),k*.63,-PI*.54,lower?'call':'pole');
          pivot(l*u/2,deck(u)+.843,k*.63,t=>[0,0,0,0,.21*k,-.75+.225*sin(t*1.9+phase+k)],()=>{
            rod([0,-4.8,0],[0,2.39,0],.044,ochre);
          });
        }
        if(lower)for(let j=0;j<4;j++)person(-l*.163+j*2.07,h,w*.423,PI*.34,j%2?'call':'row');
        if(cabin)person(-.19*l,h,-w*.426,-PI,'watch');
        for(let k of [-1,1])ring(.29*l,h+.26,k*w*.308,.362,.056,straw);
      }else if(l>8){
        place(-.38,h,0,PI/2,()=>matRoof(w*.87,l*.45,1.282,0,0xb48249));
      }
      person(l*.396,deck(.792),0,1.57,'row');
      rod([l*.432,h,0],[l*.537,-.451,0],.132,timber);
      box(l*.524,.076,0,.644,1.139,.134,ink);
      pivot(l*.462,deck(.925)+.281,.15,t=>[0,0,0,.37*sin(t*1.9+phase),0,-.485+.132*cos(t*1.9+phase)],()=>{
        rod([-1.64,0,0],[4.56,0,0],.057,ochre);
        box(4.116,0,0,1.641,.094,.334,timber);
      });
    });
  }));
}
function shipping(){
  barge(317,-1,-.237,20.9,4.42,'bridge');label(317,4,-1,'落桅过桥');
  barge(328,-7.24,.033,16,3.72,'cabin');
  barge(335,5.8,.095,12,3.13,'skiff');
  barge(347,15,-.156,10.58,2.98,'skiff');
  barge(361,-.284,.034,19.385,4.344,'cabin');
  barge(378,6.239,.021,22.07,5.12);
  barge(390,-4.06,.028,18.76,4.362);
  barge(404,-2.97,-.202,9.523,2.53,'skiff');
  barge(416,-3.082,.073,13.05,3.59,'cabin');
  barge(430,7.828,-.896,15.362,4.066);
  barge(437,15.024,-1.161,10.14,3,'skiff');
  barge(443,25.47,-1.082,12.783,3.08,'skiff');
  barge(287,-11.97,-.166,14.66,3.388,'cabin');
  barge(270,-14.81,2.954,18.937,4.55,'cabin');
  barge(250,-7.212,-.406,15.569,3.953);
  barge(244,-13.564,-.976,12,3.365,'cabin');
  barge(255,-22.252,-.216,9.251,2.647,'skiff');
  barge(261,-6.13,-.436,7,2.29,'skiff');
  barge(237,-23.391,-1.03,14.589,3.692);
  barge(232,-31.719,-.959,7.79,2.33,'skiff');
  barge(295,4.67,.09,7.46,2.12,'skiff');
}
