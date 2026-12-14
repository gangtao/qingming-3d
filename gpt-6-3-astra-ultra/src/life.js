// Figure conventions: the local +z axis follows the road, +x is across it.
// All three constructors take the ground point, even for a guest on a stool.
const {person, beast, vehicle} = (() => {
  const ink=0x322a27, black=0x413a34, bone=0xecdbb4, straw=0xc89e5e, reed=0x9b713e,
    wood=0x8c5a38, dark=0x563c2e, iron=0x53463a, red=0x9d4833, leather=0x754630;
  const cloth=[0x7d9092,0x657579,0x819489,0xb0aa90,0x9e8e7a,0xc3aa84,0xb6ae98,
    0xd1c29d,0xa77659,0xcea370,0xa18b6e,0xdac7a6,0x79755c,0x8d6a5b,0x666763];
  const silks=[0xba7561,0xa65744,0xc98459,0xcfa87b,0x7d9181,0xc6b18e];
  const skin=[0xcf9869,0xd8a77d,0xd19c70,0xb8805a,0xc89068,0xe1b388];
  const side=[-1,1];
  const tint=(c,k)=>new THREE.Color(c).multiplyScalar(k).getHex();
  // Horizontal sections [height, radius x, radius z, offset z]. Variation in
  // the folds is geometric so the weave catches light from either side.
  function clothBody(p,sections,c,n=10,fold=0) {
    let prev;
    for (let j=0;j<sections.length;j++) {
      const [y,rx,rz,dz=0]=sections[j], ring=[];
      for(let i=0;i<n;i++){
        const f=1+(i%2?fold:-fold), a=TAU*i/n;
        ring.push([f*rx*sin(a),y,dz+f*rz*cos(a)]);
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        quad(p,prev[i],prev[k],ring[k],ring[i],c);
      }
      prev=ring;
    }
  }
  function band(p,y,rx,rz,h,c,z=0,n=10) {
    const b=group(p,0,y,z);
    b.scale.set(rx,1,rz);
    cyl(b,0,0,0,1,1,h,c,n);
  }
  // Path distance determines the foot cycle and wheel angle. At a walker's
  // turning point the shoulders round a small arc before the return stride.
  function path(p,range,speed,phase,turn,dy=0) {
    if(!range)return;
    const omega=Math.min(turn?1.23:1.04,speed*1.4/range);
    animate(p,t=>{
      const a=omega*t+phase;
      p.position.z=range*Math.asin(.987*sin(a))/1.40936;
      if(turn){
        p.rotation.y=Math.atan2(.33*sin(a),cos(a));
        p.position.x=-.075*cos(a);
      }
      p.position.y=dy*p.position.z;
    });
  }

  function wovenBasket(p,y,z,r,h,fill) {
    cyl(p,0,y+h*.5,z,r,.71*r,h,straw,10);
    cyl(p,0,y+h,z,r*1.04,r*1.04,.033,reed,10);
    cyl(p,0,y+h+.015,z,r*.92,r*.92,.005,wood,10);
    const b=detail(p,32);
    for(let i=1;i<6;i++) {
      const s=i/6, w=r*(.725+.29*s);
      cyl(b,0,y+h*s,z,w,w,.009,i%2?reed:0xe1bd7e,10);
    }
    for(let i=0;i<10;i++){
      const a=i*TAU/10, x=sin(a)*r, q=cos(a)*r;
      line(b,[[x*.71,y,z+q*.71],[x,y+h,z+q]],dark);
    }
    if(fill){
      for(let i=0;i<6;i++){
        const a=i*2.4, q=i===0?0:.55*r;
        ball(p,sin(a)*q,y+h+(i===0?.31:.1)*r,z+cos(a)*q,r*.34,r*.36,r*.34,fill);
      }
    }
  }
  function baggage(body,role,phase,pace) {
    if(role==='porter') {
      const p=group(body,.165,.50,-.022);
      animate(p,t=>{p.rotation.x=.065*sin(phase+t*pace);});
      for(const i of side) {
        rod(p,[0,0,0],[0,-.014,i*.39],.026,wood);
        rod(p,[0,-.014,i*.39],[0,-.106,i*.79],.026,wood,.019);
        const a=group(p,0,-.10,i*.74);
        animate(a,t=>{a.rotation.x=-.085-.11*sin(phase+pace*t+i*.45);});
        for(const s of side)rod(a,[0,0,0],[s*.225,-.58,0],.009,leather);
        rod(a,[-.05,-.02,0],[0,.012,0],.016,reed);
        wovenBasket(a,-.92,0,.24,.34,pick([0x928646,0xdbbd81,0xb66f42,0x7b8658]));
      }
    } else if(role==='basket'||role==='bundle') {
      for(const i of side) {
        const a=i*.16;
        rod(body,[a,.035,.082],[a,.42,.098],.02,reed);
        rod(body,[a,.42,.098],[a,.493,-.03],.02,reed);
        rod(body,[a,.493,-.03],[a,.16,-.3],.02,reed);
      }
      if(role==='basket'){
        wovenBasket(body,-.058,-.303,.21,.54);
        for(let i=0;i<7;i++)rod(body,[0,.39,-.30],[rand(-.21,.21),rand(.59,.78),rand(-.52,-.34)],.02,pick([dark,wood,reed]));
      } else {
        const c=pick([0x686e70,0x7d8e85,0xae7250]);
        ball(body,0,.268,-.30,.239,.237,.202,c);
        for(const s of side)rod(body,[s*.205,.22,-.38],[0,.464,-.419],.018,bone);
        ball(body,0,.445,-.401,.064,.048,.055,bone);
      }
    }
  }
  function head(p,hat,complexion,woman,child,bearded) {
    const hair=pick([ink,0x302b2a,0x453831,0x393432]), f=detail(p,32);
    // Origin at the base of the neck.
    cyl(p,0,.041,0,.077,.067,.134,complexion);
    ball(p,0,.174,.018,.128,.151,.129,complexion);
    ball(p,0,.226,-.013,.137,.134,.138,hair);
    ball(f,0,.101,.055,.097,.067,.082,complexion);
    for(const s of side) {
      ball(f,s*.12,.149,.009,.022,.037,.026,complexion);
      ball(f,s*.107,.205,-.003,.028,.067,.051,hair);
      rod(f,[s*.025,.201,.145],[s*.078,.21,.128],.009,hair,.005,4);
      ball(f,s*.05,.171,.139,.021,.008,.007,ink,0,.29*s,.03*s);
      ball(f,s*.05,.171,.146,.006,.008,.005,ink);
      if(woman)ball(f,s*.125,.117,.019,.01,.019,.013,0xe3c783);
    }
    rod(f,[0,.18,.14],[0,.132,.161],.01,tint(complexion,.95),.019,5);
    rod(f,[-.026,.098,.135],[.026,.098,.135],.007,woman?red:0x874d3c,.006,4);
    if(bearded) {
      const c=pick([hair,hair,black,0x6b6152]), len=rand(.06,.17);
      for(const s of side) {
        rod(f,[0,.117,.146],[.061*s,.088,.13],.011,c,.006,5);
        rod(f,[s*.101,.139,.057],[s*.055,.049,.105],.012,c,.02,4);
      }
      rod(p,[0,.06,.092],[0,.042-len,.139],.061,c,.019);
    }
    if(hat==='straw'){
      const c=pick([0xb18650,0xcba764,0xd9b47a,0xae8146]);
      cyl(p,0,.345,.015,.05,.297,.155,c,14);
      cyl(p,0,.266,.015,.3,.3,.019,reed,14);
      cyl(p,0,.426,.015,.041,.057,.027,dark);
      for(let j=0;j<14;j++) {
        const a=j*TAU/14;
        line(f,[[.05*sin(a),.424,.015+.05*cos(a)],[.30*sin(a),.273,.015+.30*cos(a)]],reed);
      }
      for(const s of side)line(f,[[s*.137,.26,.032],[s*.11,.109,.052],[0,.025,.116]],dark);
    } else if(hat==='bun'||woman||child) {
      const ribbon=woman||child?red:reed;
      for(const s of child?side:[0]){
        ball(p,s*.123,.366-(child?.067:0),-.069,woman?.105:.07,woman?.104:.077,.08,hair);
        cyl(f,s*.123,.325-(child?.057:0),-.064,.077,.08,.032,ribbon);
      }
      if(woman) {
        rod(p,[-.149,.351,-.075],[.137,.411,-.075],.011,straw);
        for(let i=0;i<4;i++)ball(f,-.119+sin(i*1.57)*.03,.363+cos(i*1.57)*.03,-.065,.027,.026,.022,red);
      }
    } else if(hat==='wrap'){
      const c=pick([bone,0x7a7665,0x827764,0x707b78,0xb1a688]);
      band(p,.267,.149,.16,.081,c,-.004);
      rod(p,[0,.275,-.16],[.073,.087,-.174],.036,c,.019);
    } else {
      cyl(p,0,.300,-.007,.137,.157,.106,hair,10);
      ball(p,0,.355,-.031,.127,.067,.128,hair);
      band(f,.256,.159,.16,.027,ink,-.007);
      for(const s of side) {
        const ears=hat==='scholar';
        rod(p,[s*.077,.312,-.092],[s*(ears?.337:.115),ears?.31:.153,ears?-.154:-.224],.018,hair,.012,5);
      }
    }
  }

  function shoe(p,c){
    ball(p,0,-.035,.048,.066,.049,.141,c);
    ball(detail(p,32),0,-.065,.046,.067,.022,.14,0xb49a72);
    ball(detail(p,32),0,-.029,.145,.059,.047,.055,c,-.24);
  }
  // Two rigid links meet at a bent knee. The foot stays in contact during
  // the backstroke, then rises through the step before the heel touches down.
  function legs(p,s,c,pants,walk,sitting,riding,phase,pace,stride,hem){
    const sock=pick([bone,0xbca782,0xe3d1ae]);
    const hip=group(p,s*.11,sitting?.515:.87,0), knee=group(hip,0,-.407,0), ankle=group(knee,0,-.407,0);
    if(hem>-.5) {
      if(sitting||riding)cyl(hip,0,-.19,0,.085,.081,.453,c);
      else{
        // The upper leg is inside the tunic. Match the cloth where the
        // knee pulls the front of the tunic out on a forward step.
        cyl(hip,0,hem*.5,0,.07,.082,-hem,c);
        cyl(hip,0,(hem-.411)*.5,0,.078,.081,.411+hem,pants);
      }
      cyl(knee,0,-.092,0,.081,.069,.243,pants);
    }
    cyl(knee,0,-.294,0,.063,.044,.24,sock);
    cyl(detail(knee,32),0,-.198,0,.072,.072,.027,leather);
    shoe(ankle,black);
    if(sitting){
      hip.rotation.x=-PI/2;
      knee.rotation.x=1.55;
      ankle.rotation.x=.02;
    } else if(riding){
      hip.rotation.x=-1.08;
      hip.rotation.z=.58*s;
      knee.rotation.x=1.23;
      knee.rotation.z=-.47*s;
      ankle.rotation.x=-.15;
    } else if(walk){
      // One time sample shared by all descendants.
      let bend=0,footAngle=0;
      animate(hip,t=>{
        const q=(t*pace+phase+(s>0?PI:0))/TAU, u=(q-Math.floor(q))*2;
        const footZ=stride*(u<1?.5-u:-.5*cos(PI*(u-1)));
        const lift=u<1?0:sin(PI*(u-1));
        const rise=.87-.019*cos(u*TAU)-.086-.086*lift;
        hip.position.y=rise+.086+.086*lift;
        bend=Math.acos(clamp(Math.hypot(footZ,rise)/.814,0,1));
        hip.rotation.x=-Math.atan2(footZ,rise)-bend;
        footAngle=-2*bend-hip.rotation.x+.17*lift;
      });
      animate(knee,()=>{knee.rotation.x=2*bend;});
      animate(ankle,()=>{ankle.rotation.x=footAngle;});
    } else {
      const d=s*rand(.04,.18);
      hip.rotation.x=-.19-d;
      knee.rotation.x=.38;
      ankle.rotation.x=d-.19;
    }
  }
  // Solve the elbow in the torso frame. The shoulder follows the chest
  // while the hand stays on the oar, pole or tow rope throughout its stroke.
  function workerArm(p,s,role,c,trim,flesh,phase,pace){
    const arm=group(p,s*.184,.452,0), upper=group(arm), lower=group(arm);
    const axis=new THREE.Vector3(0,1,0), wrist=new THREE.Vector3(), elbow=new THREE.Vector3();
    const bend=new THREE.Vector3(), fore=new THREE.Vector3(), inv=new THREE.Quaternion();
    ball(arm,0,0,0,.089,.087,.096,c);
    cyl(upper,0,.15,0,.092,.089,.30,c);
    ball(lower,0,0,0,.094,.099,.096,c);
    cyl(lower,0,.13,0,.081,.098,.26,c);
    cyl(lower,0,.279,0,.062,.081,.045,trim);
    ball(lower,0,.301,0,.057,.06,.057,flesh);
    animate(upper,t=>{
      const a=t*pace+phase,q=sin(a);
      if(role==='row')wrist.set(s*.13,1.085+.044*cos(a)+s*.066,.40+.21*q);
      else if(role==='pull')wrist.set(s*.031,1.03,.48+.09*q+s*.062);
      else wrist.set(s*.024,s<0?1.60:1.10,(s<0?.42+.032*sin(a+.61):.5)+.16*q);
      wrist.sub(p.position).applyQuaternion(inv.copy(p.quaternion).invert()).sub(arm.position);
      const dist=Math.max(.001,wrist.lengthSq());
      bend.set(s*.67,-1,-.6);
      bend.addScaledVector(wrist,-bend.dot(wrist)/dist);
      elbow.copy(wrist).multiplyScalar(.5).add(bend.setLength(Math.sqrt(Math.max(.001,.3*.3-dist*.25))));
      upper.scale.y=elbow.length()/.30;
      lower.position.copy(elbow);
      fore.copy(wrist).sub(elbow);
      upper.quaternion.setFromUnitVectors(axis,elbow.normalize());
    });
    animate(lower,()=>{
      lower.scale.y=fore.length()/.301;
      lower.quaternion.setFromUnitVectors(axis,fore.normalize());
    });
  }
  function sleeves(p,s,role,c,trim,flesh,walk,phase,pace){
    if(role==='row'||role==='pole'||role==='pull')return workerArm(p,s,role,c,trim,flesh,phase,pace);
    const posed={
      watch:[.13,-.28,.256], scholar:[.019,-.23,.244], woman:[.056,-.27,.233],
      ride:[.10,-.22,.39], sit:[.071,-.19,.32], lean:[.228,-.21,.351],
      talk:s>0?[.20,-.011,.376]:[.056,-.27,.241], vendor:[.174,-.265,.344],
      boat:s>0?[.23,.096,.473]:[.272,-.417,.268],
      porter:s>0?[.175,.038,.30]:null, carrier:[.497,.022,.125],
      pusher:[.294,-.439,.378], lead:s>0?[.309,-.205,.406]:null
    }[role];
    const arm=group(p,s*.184,.452,0), d=detail(arm,32);
    const [x,y,z]=posed||[.23,-.53,.071];
    const wide=role==='scholar'||role==='woman'||role==='talk'||role==='watch';
    const wrist=[s*(x-.184),y,z], norm=Math.hypot(...wrist);
    const elbow=[s*(.052+(x-.184)*.32),y*.5-Math.sqrt(Math.max(.005,.29**2-(norm*.5)**2))*(z/norm),z*.46-.066];
    const length=Math.hypot(...elbow);
    if(length>.32)for(let i=0;i<3;i++)elbow[i]*=.32/length;
    const cuff=elbow.map((e,i)=>mix(e,wrist[i],.83));
    ball(arm,0,0,0,.088,.086,.10,c);
    rod(arm,[0,0,0],elbow,.092,c,wide?.127:.095,8);
    ball(arm,...elbow,wide?.125:.098,.112,wide?.127:.098,c);
    rod(arm,elbow,cuff,wide?.127:.102,c,wide?.131:.084,8);
    rod(arm,cuff,wrist,wide?.126:.084,trim,wide?.101:.065,8);
    rod(d,cuff,wrist,.057,bone,.067,7);
    ball(arm,...wrist,.052,.054,.065,flesh);
    if(role==='sit'&&s<0) {
      cyl(arm,wrist[0],wrist[1]+.063,z,.075,.047,.081,bone);
      cyl(d,wrist[0],wrist[1]+.105,z,.063,.063,.006,dark);
    }
    if(!posed&&walk)animate(arm,t=>{arm.rotation.x=-.12+.33*s*cos(t*pace+phase);});
    else if(role==='sit'&&s<0)animate(arm,t=>{
      const sip=Math.pow(.5+.5*sin(.7*t+phase),4);
      arm.rotation.x=-.98*sip;
    });
    else if(role==='talk'||role==='vendor'||role==='boat')animate(arm,t=>{
      arm.rotation.x=(role==='vendor'?.26:.19)*sin(t*pace+phase+s);
      arm.rotation.y=.18*sin(t*pace*.7+phase+s);
    });
  }
  function person(parent,x,y,z,yaw=0,role='walk',o={}) {
    stats.people++;
    const root=group(parent,x,y,z,yaw), pathRoot=group(root);
    const walk=['walk','porter','woman','bundle','basket','child','lead','pusher','carrier'].includes(role);
    const seated=role==='sit', rider=role==='ride', child=role==='child', woman=role==='woman';
    const work=['row','pole','pull','lean','boat','pusher','carrier','ride','sit'].includes(role);
    const phase=o.phase??rand(0,TAU), pace=o.pace??(walk?rand(4.4,5.6):rand(1.4,2.3));
    const travel=o.travel??(walk?.62:0);
    const scale=o.scale??(work?1:child?rand(.59,.74):rand(.94,1.055));
    const stride=o.stride??(walk?clamp(travel*.69,.16,.44):.44);
    const p=group(pathRoot);
    p.scale.setScalar(scale);
    if(travel)path(pathRoot,travel,stride*scale*pace/PI,phase,travel>=.4,o.slope);
    const c=o.robe??pick(woman?silks:cloth), trim=tint(c,.72);
    const pants=pick([0x7b7464,0xbba584,0x5f635e,0x666159]), belt=pick([dark,leather,black,0x80543e]);
    const flesh=pick(woman||child?[0xe8bb8b,0xedc7a2]:skin);
    const hat=o.hat??(role==='scholar'?'scholar':role==='ride'?'cap':
      walk||work&&!seated?pick(['bun','wrap','straw','bun','wrap']):pick(['cap','cap','bun','wrap']));
    const long=woman||role==='scholar'||(!work&&!walk&&rand()<.64)||role==='walk'&&rand()<.36;
    const lean={pull:.35,row:.14,pole:.12,lean:.219,sit:.13,ride:.063,carrier:.07,pusher:.241,
      basket:.19,bundle:.081,boat:.14,porter:.081,vendor:.086}[role]??rand(-.05,.052);
    const torso=group(p,0,seated?.515:.87,0), torsoFine=detail(torso,32);
    const face=group(torso,0,.487,.009);
    const gaze=role==='lean'?.31:role==='watch'?.19:role==='talk'?-.04:.034;
    const brow=rand(-.19,.19);
    animate(torso,t=>{
      const q=t*pace+phase;
      torso.position.y=(seated?.515:.87)+(walk?-.019*cos(2*q):.005*sin(q));
      torso.rotation.x=lean+(role==='row'?.269:role==='pole'?.167:role==='pull'?.108:.021)*sin(q);
      torso.rotation.z=walk?.034*sin(q):.016*sin(q*.61);
      torso.rotation.y=walk?.057*cos(q):.04*sin(q*.66);
    });
    animate(face,t=>{
      face.rotation.y=brow+(role==='watch'?.42:.19)*sin(t*.82+phase);
      face.rotation.x=gaze-.48*lean+.061*sin(t*pace+phase);
    });
    if(!rider)shadow(p,0,0,seated?.18:0,.398,seated?.56:.332,.38);
    // A flared skirt hangs from the belt independently of the trouser legs.
    const hem=seated||rider?-.092:long?-.693:rand(-.34,-.201);
    for(const s of side)legs(p,s,c,pants,walk,seated,rider,phase,pace,stride,hem);
    const flare=long?.278:.247, billow=long?.303:walk?.255:.209;
    clothBody(torso,[[hem,flare,billow],[.10,.179,.134],[.166,.196,.151],[.40,.217,.151],[.475,.194,.121],[.508,.079,.09]],c,10,.034);
    band(torso,hem+.021,flare,billow,.042,trim);
    band(torso,.104,.193,.144,.066,belt);
    box(torsoFine,.041,.104,.146,.062,.041,.016,0xcfaa6a);
    const lapel=(a,b)=>{
      rod(torso,a,b,.034,trim,.028);
      rod(torso,a.map((v,i)=>i===2?v+.018:v),b.map((v,i)=>i===2?v+.019:v),.021,bone,.014);
    };
    lapel([-.095,.499,.06],[.022,.319,.15]);
    lapel([.102,.499,.057],[-.007,.323,.148]);
    lapel([-.007,.323,.148],[-.145,.125,.095]);
    line(torsoFine,[[-.15,.064,.091],[-.183,hem+.036,billow*.759]],trim);
    line(torsoFine,[[.11,.061,.121],[.055,hem+.041,billow*.979]],trim);
    head(face,hat,flesh,woman,child,!woman&&!child&&!work&&rand()<.38);
    for(const s of side)sleeves(torso,s,role,c,trim,flesh,walk,phase,pace);
    baggage(torso,role,phase,pace);
    return root;
  }

  function tack(body,rider,pack,camel) {
    const c=pick([0x725344,0x657475,red,0x655d49]);
    for (const i of side) {
      box(body,.316*i,1.105,0,.048,.535,.783,c,0,0,.09*i);
      box(body,.338*i,.86,0,.061,.038,.795,straw);
      for(const s of side) {
        rod(body,[i*.35,.854,s*.39],[i*.315,1.37,s*.37],.018,straw);
        rod(body,[i*.345,.87,s*.232],[i*.301,1.385,s*.232],.026,dark);
      }
      if(pack) {
        const c=pick([0xb58f60,0xb3936a,0xa57d58,0xc3aa79]), top=camel?1.417:1.39;
        box(body,i*.436,top-.293,0,.349,.544,.721,c);
        for(const s of side){
          const z=s*.208;
          rod(body,[i*.623,top-.547,z],[i*.623,top-.024,z],.024,dark);
          rod(body,[i*.623,top-.024,z],[i*.12,top+.109,z],.024,dark);
          rod(body,[i*.529,top+.249,z],[i*.336,top+.425,z],.024,wood);
          rod(body,[i*.616,top-.296,s*.361],[i*.616,top-.299,0],.016,reed);
        }
        rod(body,[i*.44,top+.124,-.36],[i*.44,top+.124,.36],.139,straw,.139,10);
        for(const z of [-.197,.197])cyl(body,.44*i,top+.124,z,.148,.148,.034,reed,10,PI/2);
      }
    }
    if(!camel) {
      ball(body,0,1.414,-.03,.335,.087,.405,c);
      for(const z of [-.34,.294])rod(body,[-.23,1.481,z],[.23,1.481,z],.077,leather);
    }
    if(rider){
      person(body,0,camel?.785:.632,-.015,0,'ride',{hat:'cap'});
      for(const s of side) {
        rod(body,[s*.107,1.725,.333],[s*.204,1.342,1.02],.012,leather);
        rod(body,[s*.356,1.366,.013],[s*.352,.899,.412],.021,leather);
        rod(body,[s*.295,.881,.432],[s*.421,.881,.432],.027,iron);
      }
    }
  }
  function beast(parent,x,y,z,yaw=0,kind='horse',o={}){
    stats.animals++;
    const root=group(parent,x,y,z,yaw), route=group(root), p=group(route);
    const ox=kind==='ox', camel=kind==='camel', donkey=kind==='donkey', dog=kind==='dog', pig=kind==='pig', small=dog||pig;
    const scale=o.scale??(ox?.984:donkey?.799:camel?1.079:dog?.406:pig?.441:1);
    const coat=o.coat??pick(donkey?[0xa39985,0x83796c,0x847868]:pig?[0x956f5e,0xb1846c,0x6f6560]:
      dog?[0x966840,0xc39359,0x61483a]:camel?[0xbc8856,0xa7774a]:ox?[0x9b623f,0xb38658,0xbe945f]:
      [0x9b6042,0x7c5041,0x694d3e,0xc6aa88,0xad754c,0x54473d]);
    const mane=tint(coat,camel?.68:.49), muzzle=pig?0xc38a76:tint(coat,.83), stocking=rand()<.24?bone:tint(coat,.74);
    const phase=o.phase??rand(0,TAU), pace=o.pace??(small?6.0:3.54);
    const travel=o.travel??.75, stride=o.stride??(travel?.63:.25);
    const turn=o.turn??(dog||pig);
    const speed=stride*scale*pace/PI;
    if(travel)path(route,travel,speed,phase,turn,o.slope);
    p.scale.setScalar(scale);
    const body=group(p);
    animate(body,t=>{
      const q=t*pace+phase;
      body.position.y=.025*cos(2*q);
      body.rotation.z=.023*sin(q);
      body.rotation.x=.017*cos(q);
    });
    const y0=pig?.704:dog?.93:1.045;
    const girth=ox?.427:pig?.473:dog?.225:.337;
    ball(body,0,y0,-.014,girth,ox?.439:dog?.268:.389,.853,coat);
    for(const s of side)ball(body,0,y0+(!small?.046:.019),.497*s,girth*.943,small?.301:.357,.374,coat);
    shadow(p,0,0,0,girth*1.94,1.023,.38);

    // Four-beat gait. Hocks bend toward the tail, fore knees toward the jaw.
    for(const i of side)for(const s of side){
      const fore=i>0;
      const upper=group(p,s*girth*.594,y0,i*.511);
      const L=(y0-.103)/2, k=fore?.048:-.107;
      const lower=group(upper,0,-L,k), radius=dog?.066:ox?.129:.105;
      const q0=phase+(s>0?0:PI)+(fore?0:PI*.54);
      animate(upper,t=>{
        const direction=travel&&!turn?Math.tanh(6*cos(Math.min(1.04,speed*1.4/travel)*t+phase)):1;
        const q=t*pace+q0;
        upper.rotation.x=direction*stride*.49*(cos(q)-.36*Math.max(0,sin(q)));
      });
      animate(lower,t=>{
        const q=t*pace+q0;
        lower.rotation.x=(fore?.37:.26)*Math.max(0,sin(q));
      });
      rod(upper,[0,.09,.006],[0,-L,k],radius*1.54,coat,radius*.702,8);
      if(!fore)ball(upper,0,-.081,.058,radius*1.418,L*.771,radius*1.91,coat);
      ball(lower,0,0,0,radius*.832,radius*.915,radius*.834,coat);
      rod(lower,[0,0,0],[0,-L+.124,-k],radius*.688,coat,radius*.423);
      rod(lower,[0,-L+.135,-k],[0,-L,-k+.045],radius*.502,stocking,radius*.63);
      cyl(lower,0,-L+.012,-k+.074,radius*.694,radius*.861,.141,dog?muzzle:ink,7,-.173);
      if(ox||pig)line(lower,[[0,-L+.058,-k+.161],[0,-L-.043,-k+.187]],ink);
    }
    // Neck profiles and poll position are specific to each species.
    const crest=camel?2.05:ox?1.129:dog?1.28:pig?.707:1.711;
    const front=camel?.989:ox?.917:pig?.789:.824;
    if(camel){
      rod(body,[0,1.19,.568],[0,1.372,.945],.263,coat,.19,9);
      rod(body,[0,1.372,.945],[0,2.051,.975],.193,coat,.128,9);
      for(const s of side){
        ball(body,0,1.466,.264*s,.249,.436,.26,coat);
        ball(body,0,1.836,.257*s,.119,.133,.132,tint(coat,.82));
      }
      for(let j=0;j<7;j++)rod(body,[0,1.245+j*.101,1.082],[0,1.044+j*.101,1.163],.086,mane,.017);
    } else {
      rod(body,[0,y0+.018,.446],[0,crest,front],girth*.961,coat,small?.144:ox?.236:.164,9);
      if(!small&&!ox) {
        rod(body,[0,1.339,.394],[0,crest+.086,front-.084],.104,mane,.079);
        for(let j=0;j<9;j++){
          const a=j*.046;
          rod(body,[-.035,1.41+a,.393+a],[.081,1.213+a,.295+a],.051,mane,.011);
        }
      }
    }
    const skull=group(body,0,crest,front), snout=group(skull);
    const d=detail(snout,32);
    const width=ox?.251:dog?.18:pig?.263:.165;
    const length=pig?.467:ox?.569:dog?.435:camel?.388:.489;
    const nod=ox?.413:camel?.079:pig?.399:dog?.107:.71;
    animate(skull,t=>{
      skull.rotation.x=nod+.061*sin(t*pace+phase)+(small?.275:.061)*sin(t*1.312+phase);
      skull.rotation.y=(small?.328:.127)*sin(t*.846+phase);
    });
    ball(snout,0,.003,.127,width,width*1.021,.252,coat);
    rod(snout,[0,.012,.059],[0,-.015,length],width*.978,coat,width*.61,9);
    ball(snout,0,-.019,length,width*.711,width*.569,small?.057:.127,muzzle);
    for(const s of side){
      ball(snout,s*.929*width,.048,.15,.029,.037,.043,ink);
      ball(d,s*width,.061,.166,.011,.011,.011,bone);
      ball(d,s*.341*width,.007,length+(small?.044:.102),.021,.016,.028,ink);
      const tip=donkey?.46:dog?.291:.253;
      const ear=[s*(ox?.363:.17),tip,ox?.07:-.066];
      rod(snout,[s*.103,.098,.021],ear,ox?.094:.064,coat,.027,6);
      rod(d,[s*.12,.106,.058],[ear[0],ear[1]-.034,ear[2]+.026],.039,muzzle,.014,6);
      if(ox) {
        rod(snout,[s*.108,.17,.075],[s*.385,.254,-.019],.06,bone,.047);
        rod(snout,[s*.385,.254,-.019],[s*.466,.434,.032],.048,bone,.009);
      }
      if(!small) {
        rod(snout,[s*.131,.109,.018],[s*width,-.019,.218],.018,dark);
        rod(snout,[s*width,-.019,.218],[s*width*.723,-.027,length-.061],.018,dark);
        rod(snout,[s*width*.753,-.012,length-.078],[s*.157,-.388,-.159],.01,wood);
        ball(d,s*width*.77,-.016,length-.069,.033,.03,.031,straw);
      }
    }
    if(!small) {
      cyl(snout,0,-.011,length-.087,width*.788,width*.821,.042,leather,10,PI/2);
      if(camel)rod(snout,[0,-.11,.112],[0,-.282,.194],.058,mane,.016);
    }
    if(dog)ball(snout,0,.017,length+.032,.088,.066,.062,ink);
    line(d,[[-width*.559,-.059,length-.051],[0,-.064,length+(small?.058:.109)],[width*.559,-.059,length-.051]],dark);
    const tail=group(body,0,y0+.118,-.786);
    animate(tail,t=>{tail.rotation.z=(small?.612:.324)*sin(t*3.29+phase);});
    if(small){
      rod(tail,[0,0,0],[0,.236,-.242],.052,coat,.039);
      rod(tail,[0,.236,-.242],[0,.395,-.143],.039,coat,.016);
    } else {
      const thin=ox||camel||donkey;
      rod(tail,[0,0,0],[0,-.397,-.218],thin?.032:.09,thin?coat:mane,thin?.032:.103);
      rod(tail,[0,-.397,-.218],[0,-.869,-.296],thin?.048:.103,mane,.04);
    }
    if(!small&&!ox&&(o.rider||o.pack||camel))tack(body,o.rider,o.pack??camel,camel);
    return root;
  }

  function wheel(p,x,r,z,n,route) {
    const w=group(p,x,r,z);
    animate(w,()=>{w.rotation.x=route.position.z/r;});
    cyl(w,0,0,0,r*.171,r*.171,.281,dark,10,0,0,PI/2);
    cyl(w,0,0,0,r*.087,r*.087,.313,iron,10,0,0,PI/2);
    const rim=(i,h)=>[0,h*sin(TAU*i/n),h*cos(TAU*i/n)];
    for(let i=0;i<n;i++) {
      beam(w,rim(i,r-.041),rim(i+1,r-.041),.086,.091,wood);
      rod(w,[0,0,0],rim(i,r-.061),.023,dark,.019,5);
      beam(w,rim(i,r-.005),rim(i+1,r-.005),.094,.026,iron);
    }
    shadow(p,x,0,z,.215,.393,.452);
  }
  function coveredCart(p,route,donkey,phase,pace) {
    const r=.779;
    for(const i of side)wheel(p,i*.982,r,0,16,route);
    box(p,0,r,0,2.119,.137,.126,dark);
    for(const s of side) {
      beam(p,[s*.644,.833,-1.268],[s*.49,1.178,3.056],.08,.074,wood);
      beam(p,[s*.885,.864,-1.30],[s*.885,.864,1.30],.124,.112,dark);
    }
    box(p,0,.923,0,1.755,.136,2.637,wood);
    const weave=paint('cart-weave',144,192,(ctx,w,h)=>{
      ctx.fillStyle='#b58e5c';ctx.fillRect(0,0,w,h);
      for(let i=0;i<24;i++)for(let j=0;j<12;j++){
        ctx.fillStyle=(i+j)%2?'#d0a771':'#c09962';
        ctx.fillRect(6*i,16*j,5,15);
      }
    });
    for(const s of side){
      box(p,s*.803,1.346,0,.069,.757,2.499,weave);
      box(p,s*.851,1.27,0,.054,.067,2.541,wood);
      for(let j=-2;j<=2;j++)box(p,s*.847,1.342,.617*j,.052,.765,.041,dark);
      box(p,0,1.33,s*1.235,1.65,.776,.084,s<0?weave:dark);
      for(let j=-5;j<=5;j++)box(p,j*.144,1.299,s*1.294,.034,.626,.038,wood);
      for(let j=0;j<=2;j++)box(p,0,1.023+j*.28,s*1.301,1.714,.045,.045,wood);
    }
    const peak=(j,z,r=.931)=>[r*cos(j*PI/14),1.696+.611*sin(j*PI/14),z];
    for(let i=0;i<14;i++){
      quad(p,peak(i,-1.413),peak(i,1.413),peak(i+1,1.413),peak(i+1,-1.413),weave);
      for(const s of side){
        tri(p,peak(i,1.265*s,.816),peak(i+1,1.265*s,.816),[0,1.689,1.265*s],s<0?straw:dark);
        for(const z of [.466,1.37])rod(p,peak(i,s*z),peak(i+1,s*z),.035,dark);
        rod(p,peak(i,1.271*s,.815),peak(i+1,1.271*s,.815),.027,wood);
      }
    }
    for(const i of [0,7,14])rod(p,peak(i,-1.438),peak(i,1.438),.041,wood);
    beast(p,0,0,2.53,0,donkey?'donkey':'ox',{phase,pace,travel:0,stride:.594});
    rod(p,[-.66,1.37,2.907],[.66,1.37,2.907],.069,wood);
    for(const s of side) {
      rod(p,[s*.53,1.165,2.92],[s*.53,1.421,2.92],.035,dark);
      line(p,[[s*.16,1.089,3.628],[s*.614,1.22,3.045],[.782,1.09,2.741]],dark);
    }
    person(p,.902,0,2.60,0,'lead',{phase,pace,travel:0,stride:.51,hat:'straw'});
  }
  function sedan(p,phase,pace) {
    const chair=group(p);
    animate(chair,t=>{
      chair.position.y=-.022*cos(2*(t*pace+phase));
      chair.rotation.z=.021*sin(t*pace+phase);
    });
    const lacquer=pick([0x8f4932,0x915738,0x954a34,0x79503c]);
    box(chair,0,.841,0,.947,.896,1.092,lacquer);
    box(chair,0,1.628,0,.838,.714,.998,0xa27c52);
    for(const s of side){
      rod(chair,[s*.508,1.35,-2.047],[s*.508,1.35,2.047],.04,wood);
      box(chair,0,.428,s*.548,.979,.087,.054,dark);
      box(chair,s*.479,.431,0,.06,.082,1.097,dark);
      box(chair,s*.461,1.611,0,.032,.558,.825,0x534332);
      box(chair,0,1.611,s*.527,.795,.558,.033,0x5d4632);
      for(let i=-4;i<=4;i++) {
        box(chair,s*.484,1.612,.096*i,.025,.571,.022,straw);
        box(chair,.081*i,1.612,.548*s,.021,.568,.023,straw);
      }
      for(const y of [1.314,1.461,1.746,1.912]) {
        box(chair,s*.486,y,0,.03,.034,1.119,wood);
        box(chair,0,y,.548*s,.934,.034,.036,wood);
      }
      for(const i of side) {
        box(chair,s*.445,1.208,i*.533,.071,1.667,.073,dark);
        box(chair,s*.453,.882,i*.395,.064,.812,.054,wood);
        rod(chair,[s*.53,1.983,i*.624],[s*.45,2.14,i*.45],.027,dark);
      }
      for(const y of [.541,1.18,1.303,1.958]){
        box(chair,s*.476,y,0,.054,.048,1.109,dark);
        box(chair,0,y,s*.55,.953,.048,.059,dark);
      }
    }
    const edge=(i,z)=>[.568*cos(i*PI/12),1.991+.22*sin(i*PI/12),z];
    for(let i=0;i<12;i++) {
      quad(chair,edge(i,-.637),edge(i,.637),edge(i+1,.637),edge(i+1,-.637),lacquer);
      for(const s of side) {
        tri(chair,edge(i,s*.597),edge(i+1,s*.597),[0,1.942,s*.597],lacquer);
        rod(chair,edge(i,s*.637),edge(i+1,s*.637),.024,dark);
      }
    }
    for(const i of [0,6,12])rod(chair,edge(i,-.713),edge(i,.713),.028,dark);
    shadow(p,0,0,0,.824,.898,.375);
    for(const i of side)person(p,0,0,i*1.517,0,'carrier',{phase,pace,travel:0,stride:.477,hat:'wrap'});
  }
  function vehicle(parent,x,y,z,yaw=0,kind='oxcart',o={}){
    stats.vehicles++;
    const root=group(parent,x,y,z,yaw), route=group(root);
    const phase=o.phase??rand(0,TAU), pace=o.pace??(kind==='sedan'?4.84:3.24);
    const range=o.travel??.748;
    path(route,range,(kind==='sedan'?.477:.594)*pace/PI,phase,false,o.slope);
    if(kind==='sedan')sedan(route,phase,pace);
    else if(kind==='barrow'){
      wheel(route,0,.582,0,12,route);
      box(route,0,.581,0,1.04,.068,.074,dark);
      for(const s of side){
        beam(route,[s*.292,.801,-1.167],[s*.303,.586,.867],.064,.054,wood);
        box(route,s*.261,.651,.011,.42,.087,1.3,wood);
        box(route,s*.286,.969,.059,.394,.532,1.014,straw);
        for(const i of side)rod(route,[s*.5,.659,i*.29],[s*.5,1.24,i*.29],.027,wood);
        for(const i of [-1,0,1])box(route,s*.49,.734+.173*(1+i),.024,.037,.04,1.13,wood);
      }
      shadow(route,0,0,0,.67,.89,.342);
      person(route,0,0,-1.474,0,'pusher',{phase,pace,travel:0,stride:.55,hat:'bun'});
    } else coveredCart(route,route,kind==='cart',phase,pace);
    return root;
  }
  return {person, beast, vehicle};
})();
