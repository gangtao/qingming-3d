function tree(x,z,size=1,willow=false){
  chunk(x,z,12*size,()=>place(x,0,z,rnd(0,tau),()=>{
    const c=pick([0x56412c,0x634631,0x70543c]),h=willow?3.25:4.95,r=willow?.66:.388,lean=rnd(-1.53,.99);
    shadow(0,.001,0,r*1.79,r*1.54);
    let last=[0,-.25,0];
    for(let j=1;j<=5;j++){
      const next=[lean*j/5+sin(j*1.41)*.233,h*j/5,sin(j*2.46)*.13];
      rod(last,next,r*(1.39-.14*j),c,r*(1.2-.12*j),9);
      oval(...next,r*(1.16-j*.097),r*.734,r*(1.15-j*.088),c,8,4);
      for(let k=0;k<6;k++){
        const dx=cos(k*2.4),dz=sin(k*2.4);
        rod([last[0]+dx*r*(1.35-.14*j),last[1],last[2]+dz*r*(1.35-.14*j)],
          [next[0]+dx*r*(1.21-.12*j),next[1],next[2]+dz*r*(1.21-.12*j)],.047,shade(c,k%2?.73:1.31),.019,4);
      }
      last=next;
    }
    for(let n=0;n<7;n++)rod([0,.42,0],[1.47*cos(n*.898),-.08,1.47*sin(n*.898)],r*.42,c,.059);
    function twig(p,a,len,width,up,level){
      const b=[p[0]+cos(a)*len,p[1]+up,p[2]+sin(a)*len];
      const mid=[mix(p[0],b[0],.48)+rnd(-.17,.17),mix(p[1],b[1],.46),mix(p[2],b[2],.48)+rnd(-.154,.154)];
      if(level<=1){
        const a2=a+sin(p[0]*134+p[1]*68)*1.393;
        const tip=[p[0]+cos(a2)*len*.74,p[1]+up*.79,p[2]+sin(a2)*len*.74];
        rod(p,tip,width*.64,c,.008,3,false);
        if(willow)flutter(.071,()=>rod(tip,[tip[0]+.123,tip[1]+.279,tip[2]+.151],.037,0x7a7c41,.004,3,false));
      }
      rod(p,mid,width,c,width*.69,4,false);rod(mid,b,width*.71,c,width*.48,4,false);
      if(level){
        twig(b,a+rnd(-.517,.43),len*rnd(.61,.94),width*.537,up*rnd(.58,.95),level-1);
        twig(mid,a+pick([-1,1])*rnd(.56,1.52),len*rnd(.53,1.12),width*.45,up*rnd(.51,1.03),level-1);
      }else{
        if(willow){
          const l=rnd(.61,2.09);
          let q=b;
          for(let j=1;j<=3;j++){
            const t=[b[0]+cos(a)*.23*j,b[1]+.264-l*(j/3)**2,b[2]+sin(a)*.19*j];
            flutter(.053*j,()=>{
              rod(q,t,.016,0x736736,.008,3,false);
              if(rnd()<.66)rod(t,[t[0]+.162,t[1]-.29,t[2]+.065],.066,pick([0x86854a,0x929050,0x6c783c]),.004,3);
            });q=t;
          }
        }else fine(()=>{
          for(let j=-1;j<=1;j++)rod(b,[b[0]+rnd(-.57,.57),b[1]+rnd(.172,.89),b[2]+rnd(-.4,.4)],.018,c,.004,3,false);
        });
      }
    }
    for(let j=0;j<(willow?12:8);j++){
      const p=j<3&&!willow?[lean*.6,h*.59,0]:last;
      twig(p,j*2.4,rnd(.82,1.93),willow?.196:.159,rnd(1.09,2.47),3);
    }
  },size),true);
}
function pennant(x,y,z,h){
  pole(x,y,z,h,.064,timber,.034);box(x,y+h-.44,z,1.997,.069,.069,timber);
  for(let j=-1;j<=1;j++){
    for(let k=0;k<9;k++){
      const p=(s,v)=>[x+j*.466+s*.226,y+h-.485-v*.29,z+sin(v*.88)*.139];
      flutter(k*.031,()=>face(p(-1,k),p(1,k),p(1,k+1),p(-1,k+1),j===0?0xd9ae69:0x754333));
    }
  }
}
function smoke(x,y,z){
  chunk(x,z,13,()=>{
    for(let j=0;j<9;j++)pivot(x,y,z,t=>{
      const u=(t*.146+j/9)%1;
      return [2.58*u*u+sin(u*9+t)*.27,5.56*u,.22*cos(t+u),0,0,0,.2+sin(u*PI)];
    },()=>face([-.844,-.781,0],[.844,-.781,0],[.844,.781,0],[-.844,.781,0],0xe5d5b5,1,1,7));
  });
  groups[groups.length-1].meshes[0].material=vapor;
}
function flock(x,z){
  chunk(x,z,26,()=>{
    for(let i=0;i<6;i++){
      const p=rnd(0,tau);
      pivot(x+i*1.288,9+rnd(0,3),z+i*.91,t=>[14*sin(t*.31+p*.18),sin(t*1.3+p),7*cos(t*.31+p*.18),t*.31+p*.18],()=>{
        oval(0,0,0,.179,.068,.057,ink,5,3);
        for(let k of [-1,1])pivot(0,0,0,t=>[0,0,0,0,k*(.74*sin(7*t+p)-.28)],()=>{
          face([-.166,0,0],[.098,0,0],[.013,.055,.24*k],[-.203,0,.52*k],0x483a2a);
        });
      });
    }
  });
}
