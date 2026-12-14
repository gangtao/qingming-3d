const clothes=[0x556667,0x405358,0x968873,0xb57850,0x7e4836,0x9b8e6e,0xebe0bc,0x675e49,0xbbaf93,0x97533a,0xe3c590,0x6f7b68];
function hamper(x,y,z,r,h,c=straw){
  pole(x,y,z,h,r*.77,c,r,9);
  pole(x,y+h,z,.015,r*.91,0x78512c);
  fine(()=>{for(let j=0;j<4;j++)ring(x,y+h*(j+.8)/4,z,r*(.8+j*.064),.016,timber,9)});
}
function parcel(x,y,z,w,h,d){
  const c=pick([0xb7915d,0xa77a45,0xdcb879,0xddc9a0]);
  box(x,y,z,w,h,d,c);
  for(const a of [-1,1])box(x+a*w*.3,y,z,.034,h+.025,d+.026,timber);
  box(x,y,z,w+.02,h+.032,.032,timber);
}
function coat(levels,c,n=9){
  grid(n,levels.length-1,(u,v)=>{
    const [y,w,d,z=0]=levels[Math.round(v*(levels.length-1))];
    return [w*cos(u*tau),y,z+d*sin(tau*u)];
  },c);
}
function person(x,y,z,a=0,role='walk',s=1,color=pick(clothes)){
  counts.people++;
  const port=role==='porter',sit=role==='tea',ride=role==='ride',bent=role==='tow'||role==='push',
    boat=role==='pole'||role==='row',walk=['porter','walk','pack','tow','push','carry','march'].includes(role),
    lean=role==='watch',call=role==='call', vendor=role==='sell',lady=role==='lady'||(role==='chat'&&rnd()<.24),
    skin=pick([0xe3ac78,0xd79861,0xf1c38e,0xc99060]),hair=0x302827,belt=pick([ink,0x603725,red]),
    hat=port||bent||role==='pack'||(role==='walk'&&rnd()<.29)||boat&&rnd()<.37,cap=!hat&&!lady&&rnd()<.61,
    beard=!lady&&rnd()<.29,phase=rnd(0,tau),rate=rnd(3.7,5.1),arm=shade(color,1.04),trouser=pick([ink,0x6e5e4e,0x877967]),
    long=(!sit&&!ride&&!port&&!bent&&!boat&&!walk||lady), stride=walk?.46:0;
  const step=t=>sin(t*rate+phase), idle=t=>sin(t*1.9+phase), bankX=deckX, range=role==='walk'?rnd(1.28,2.12):role==='pack'||port||role==='march'&&bankX!==null?1.17:0;
  // Move at walking speed between the two ends of each local route.
  const travel=t=>{
    if(!range)return [0,0,0];
    const u=.74*t/range+phase;
    const shift=range*sin(u);
    const lift=bankX===null?0:bridgeH(bankX+sin(a)*shift)-bridgeH(bankX);
    return [0,lift,shift,PI*.5*(1-Math.tanh(6*cos(u)))];
  };
  place(x,y,z,a,()=>{
    pivot(0,0,0,travel,()=>{
      if(!ride)shadow(0,0,.02,.32,.24);
      for(const k of [-1,1]){
        pivot(k*(ride?.24:.101),.78,0,t=>[0,0,0,0,sit||ride?-1.45:stride*k*step(t),ride?k*.24:0],()=>{
          rod([0,0,0],[0,-.36,.015],.097,trouser,.087);
          pivot(0,-.35,.015,t=>[0,0,0,0,sit||ride?1.53:walk?.46*max(0,-k*cos(t*rate+phase)):0],()=>{
            rod([0,0,0],[0,-.37,0],.088,trouser,.055);
            oval(0,-.38,.052,.078,.06,.146,hair,6,3);
            fine(()=>box(0,-.425,.044,.13,.018,.23,plaster));
          });
        });
      }
      pivot(0,sit||ride?.81:.79,0,t=>[0,(walk?.043*step(t)**2:0)+idle(t)*.009,0,.06*idle(t),
        (bent?.57:lean?.37:boat?.23+.22*idle(t):vendor?.18:.05)+.026*idle(t),walk?.045*step(t):0],()=>{
        coat([[-(long?.54:sit||ride?.07:.22),long?.284:.229,.193],[-.035,.211,.163],[.177,.16,.122],[.48,.238,.139],[.537,.119,.099]],color);
        pole(0,.123,0,.081,.189,belt,.178);
        rod([-.126,.51,.063],[.119,.263,.123],.032,bone,.022,4);
        rod([.13,.51,.064],[-.05,.359,.142],.029,bone,.021,4);
        pole(0,.48,0,.13,.075,skin);
        pivot(0,.554,0,t=>[0,0,0,(lean?.45:.26)*sin(1.3*t+phase),.11*idle(t)+(lean?.31:bent?-.32:0)],()=>{
          oval(0,.131,.016,.136,.182,.139,skin,8,5);
          oval(0,.208,-.02,.152,.128,.142,hair,8,4);
          if(hat){
            pole(0,.254,0,.162,.342,straw,.057,12);
            pole(0,.24,0,.02,.345,timber,.345,12);
            fine(()=>{for(let i=0;i<9;i++)rod([0,.421,0],[.34*cos(i*.698),.259,.34*sin(i*.698)],.007,ochre,.009,3)});
          }else if(cap){
            pole(0,.225,0,.122,.157,hair,.134);
            oval(0,.33,-.048,.129,.095,.115,hair,7,3);
            for(const k of [-1,1])rod([k*.08,.287,-.1],[k*.265,.203,-.245],.033,hair,.02,4);
          }else{
            oval(0,.344,-.031,lady?.115:.07,lady?.112:.081,lady?.115:.077,hair,7,4);
            pole(0,.297,-.032,.034,.079,lady?red:timber);
            if(lady)rod([-.195,.36,-.05],[.18,.427,-.053],.017,straw);
          }
          fine(()=>{
            for(const k of [-1,1]){
              oval(k*.053,.135,.147,.016,.011,.011,ink,5,2);
              rod([k*.026,.164,.15],[k*.09,.174,.122],.009,hair,.005,3);
              oval(k*.131,.105,0,.024,.041,.029,skin,5,3);
            }
            oval(0,.098,.152,.021,.03,.027,shade(skin,.92),5,3);
            rod([-.033,.05,.134],[.031,.05,.134],.008,0x863e29);
          });
          if(beard)rod([0,.021,.098],[0,-.112,.145],.073,hair,.014);
        });
        for(const k of [-1,1]){
          const raise=(call&&k===1)||boat&&k===-1;
          const front=lean||bent||role==='carry'||boat;
          pivot(k*.19,.451,0,t=>[0,0,0,0,
            raise?-1.91+.24*idle(t):lean?-.31+.16*idle(t):front?-.94+.11*idle(t):sit||vendor?-.7-.28*idle(t):port?-.49:
            walk?.34*k*step(t)-.17:-.21+.19*k*idle(t),k*(front?.09:.19)],()=>{
            rod([0,.02,0],[0,-.282,.035],.105,arm,.116);
            const hand=[-k*(front?.012:.133),raise?-.47:sit?-.216:port?-.106:walk?-.44:-.30,walk&&!port?.205:.248];
            rod([0,-.25,.02],hand,.119,arm,long?.144:.092);
            oval(hand[0],hand[1],hand[2]+.067,.062,.065,.089,skin,6,3);
            fine(()=>rod([hand[0],hand[1],hand[2]-.046],hand,.101,shade(color,.72),.095));
            if(sit&&k===1)pole(hand[0],hand[1],hand[2]+.09,.087,.05,bone,.079);
          });
        }
        if(port)place(.173,0,0,1.415,()=>{
          cord([[-.87,.43,.09],[0,.552,.09],[.87,.43,.09]],.036,ochre);
          for(const k of [-1,1]){
            for(const l of [-1,1])rod([k*.85,.43,.09],[k*.85,-.16,.09+l*.22],.012,ink);
            hamper(k*.85,-.48,.09,.234,.341);
          }
        });
        if(role==='pack'){
          hamper(0,.08,-.32,.237,.45,ochre);
          for(let i=-1;i<=1;i++)rod([i*.1,.4,-.3],[i*.17,.827,-.438],.046,timber);
        }
      });
    });
  },s*rnd(.94,1.055));
}
