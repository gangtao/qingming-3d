// x = pixel in overview.jpg / 10, z increases toward the foreground.
const banks=[[214,-55,-55],[224,-52,-32],[235,-41,-13],[246,-30,-3],
 [260,-24,2],[278,-18,5],[293,-15,8],[303,-14,9],[316,-12,10],[329,-11,12],
 [347,-10,20],[364,-8,22],[381,-9,21],[405,-8,19],[420,-7,23],[430,-4,32],
 [441,10,48],[449,28,52],[456,55,55]];
function follow(nodes,x,j=1){
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i];
    if(x<=b[0])return mix(a[j],b[j],clamp((x-a[0])/(b[0]-a[0]),0,1));
  }return nodes[nodes.length-1][j];
}
function bank(x,j){return follow(banks,x,j)+.3*sin(x*.52+j)+.14*cos(x*1.37)}
function path(nodes,width=5,c=0xe4c28a,y=.012){
  for(let i=1;i<nodes.length;i++){
    let [x,z]=nodes[i-1],[X,Z]=nodes[i],len=hypot(x-X,z-Z);
    let a=atan2(z-Z,X-x);
    place(x,y,z,a,()=>{
      grid(Math.ceil(len/1.5),4,(u,v)=>[len*u+.5*(2*u-1),0,(v-.5)*(width+rnd(-.6,.6))],
        (u,v)=>shade(c,v===0||v===1?rnd(.85,.96):rnd(.99,1.035)),1,1,-1);
      for(let k=0;k<len*1.9;k++){
        const l=rnd(0,len),s=rnd(-width*.46,width*.46);
        rod([l,.007,s],[l+rnd(.09,1),.007,s+rnd(-.04,.04)],rnd(.009,.03),shade(c,rnd(.74,.94)),.003,3,false);
      }
    });
  }
}
function land(){
  for(let l=-20;l<620;l+=20)chunk(l+10,0,62,()=>{
    if(l>=460||l<200)face([l,0,-55],[l+20,0,-55],[l+20,0,55],[l,0,55],0xd3b47f,1,1,-1);
    else{
      grid(40,1,(u,v)=>[l+u*20,-.72,mix(bank(l+u*20,1)-.3,bank(l+u*20,2)+.3,v)],0x9d9b7a,20,1,4);
      for(let j of [1,2]){
        const s=j===1?-1:1;
        grid(40,1,(u,v)=>[l+u*20,0,mix(bank(l+u*20,j),s*55,v)],0xd3b47f,1,1,-1);
        grid(40,3,(u,v)=>[l+u*20,-v*.95,bank(l+u*20,j)-s*(v*.8+rnd(0,.14))],
          (u,v)=>shade(0x967352,1.19-v*.56+rnd(-.12,.1)));
        for(let i=0;i<29;i++){
          let x=rnd(l,l+20),z=bank(x,j);
          if(abs(z)>33)continue;
          oval(x,-.4,z-s*.4,rnd(.18,.94),rnd(.25,.62),rnd(.36,.76),pick([0x937450,0x82694b,0xb69a68]),6,3);
          if(i%3===0)grass(x,z+s*.42);
        }
      }
      for(let i=0;i<115;i++){
        let x=rnd(l,l+20),z=rnd(bank(x,1)+.8,bank(x,2)-.8);
        rod([x,-.702,z],[x+rnd(.24,1.65),-.702,z+rnd(-.04,.04)],rnd(.008,.027),pick([0xc8bc90,0x7f856a,0xd6c496]),.002,3,false);
      }
    }
    for(let j=0;j<85;j++){
      const x=rnd(l,l+20),z=rnd(-33,33);
      if(z>bank(x,1)-1&&z<bank(x,2)+1)continue;
      if(abs(z)>13||x>465)grass(x,z);
      else oval(x,.01,z,.13,.052,.09,0xb19572,5,2);
    }
  });
  chunk(302,0,300,()=>{
    path([[5,4],[51,5],[78,4],[108,4],[148,5],[163,0],[190,-2],[214,0],[234,10],[254,13],[276,17],[292,14]],7.4);
    path([[315,-18],[329,-22],[373,-18],[411,-15],[443,-10],[458,-4],[486,-2],[506,-14],[525,-33]],7.4);
    path([[46,29],[50,5],[55,-11],[58,-37]],7);
    path([[141,15],[154,9],[170,-4],[174,-34]],4);
    path([[222,31],[218,2],[229,-20]],5);
    path([[279,36],[286,18],[312,15],[336,24],[375,29]],5);
    path([[445,-10],[459,9],[475,18],[510,24]],4);
    path([[486,-3],[523,4],[553,-2],[571,-3],[584,-14]],3.4);
  });
}
function grass(x,z){
  const c=pick([0x83743f,0xa68a4f,0x999451,0x777849]);
  for(let n=0;n<7;n++){
    const a=rnd(0,tau),r=rnd(.07,.41);
    rod([x,.0,z],[x+cos(a)*r,rnd(.12,.49),z+sin(a)*r],.031,c,.002,3,false);
  }
}
const ba=.873,bridgeH=x=>5.55*(1-(x/18)**2)+.19;
let deckX=null;
function onBridge(x,z,build){
  deckX=x;
  place(303,0,-2,ba,()=>place(x,bridgeH(x)+.045,z,0,build));
  deckX=null;
}
function bridge(){
  chunk(303,0,22,()=>place(303,0,-2,ba,()=>{
    for(let i=-60;i<60;i++){
      let x=i*.3;
      face([x,bridgeH(x),-4],[x+.3,bridgeH(x+.3),-4],[x+.3,bridgeH(x+.3),4],[x,bridgeH(x),4],shade(0xc18e56,rnd(.83,1.13)));
      if(i%4===0)box(x,bridgeH(x)-.31,0,.23,.33,8.9,0x693b26);
    }
    // The bridge is supported by interlocking strings of straight timber.
    for(let j=-4;j<=4;j++){
      const z=j*.95;
      for(let row=0;row<2;row++){
        for(let k=-18+row*3;k<18;k+=6){
          const h=u=>bridgeH(u)-.55-row*.44;
          rod([k,h(k),z],[min(18,k+6),h(min(18,k+6)),z],.235,row?0x6b3c26:0x8f5431,.235,8);
        }
      }
    }
    for(const s of [-1,1]){
      const z=s*3.96;
      for(let i=-18;i<=18;i+=1.2){
        let k=min(i+1.2,18);
        pole(i,bridgeH(i)-.43,z,1.54,.092,0x743f2b);
        oval(i,bridgeH(i)+1.14,z,.123,.145,.123,0xb98242,7,4);
        if(k<=i+.02)continue;
        for(const h of [-.63,-.3,-.09,.19,.55,.97]){
          rod([i,bridgeH(i)+h,z],[k,bridgeH(k)+h,z],h<0?.156:.052,h<0?0x8a4d2e:0x713623,h<0?.156:.052,6);
        }
        for(let q=1;q<=3;q++){
          const x=i+q*.3;pole(x,bridgeH(x)+.2,z,.39,.028,ochre);
        }
      }
      for(let j=-4;j<=4;j++)rod([s*16,-.88,j],[s*12,bridgeH(12)-.88,j],.22,timber);
      box(s*17,-.31,0,3,.59,9,stone,3);
    }
  }));
  label(303,7.8,-2,'虹桥');
}
