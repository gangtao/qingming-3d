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
  // The road or shop owns the world transform. Read the same odometer for
  // every articulated part, including the draught animal and both bearers.
  function driveFor(parent) {
    for(let g=parent;g;g=g.parent)if(g.drive)return g.drive;
    return null;
  }
  const smooth=u=>{u=clamp(u,0,1); return u*u*(3-2*u)};
  const fraction=u=>u-Math.floor(u);
  const activity=d=>smooth(Math.abs(d.speed)/.22);
  const pitch=d=>Math.atan(d.slope||0);
  const cycle=(d,scale,step,phase)=>d.meters/(2*step*scale)+phase/TAU;
  // A contact patch moves back exactly one metre per metre travelled.
  // A cubic return stroke keeps the velocity continuous at lift and landing.
  function contact(out,u,length,stance,active,sole,clearance,a) {
    u=fraction(u);
    const swing=Math.max(0,(u-stance)/(1-stance));
    const wave=sin(PI*swing);
    const toeDown=.268*smooth((u-stance+.139)/.166)*(1-smooth((swing-.155)/.52));
    const heelDown=.083*(1-smooth(u/.106)+smooth((swing-.65)/.31));
    const tilt=(toeDown-heelDown)*active;
    const pivot=tilt>0?.168:-.063;
    const z=(length*(stance*.5-u+smooth(swing)))*active+
      pivot*(1-cos(tilt))+sole*sin(tilt);
    const y=sole*cos(tilt)+pivot*sin(tilt)+clearance*wave*wave*active;
    out.y=y*cos(a)+z*sin(a);
    out.z=z*cos(a)-y*sin(a);
    out.rotation=tilt-a;
    out.lift=wave*wave*active;
  }
  function footfall(m,d,phase,scale,step) {
    const u=cycle(d,scale,step,phase)+(d.pivot||0)*.34;
    m.q=TAU*fraction(u);
    m.grade=pitch(d);
    const forward=activity(d), turning=smooth(Math.abs(d.turn||0)/1.4);
    m.active=Math.max(forward,.72*turning);
    const lift=.089+.046*Math.abs(d.slope||0);
    const run=forward*2*step, pivot=.206*turning*Math.sign(d.turn||0)*(1-forward);
    contact(m.left,u,run+pivot,.563,m.active,.087,lift,m.grade);
    contact(m.right,u+.5,run-pivot,.563,m.active,.087,lift,m.grade);
    // Shorten the uphill step by flexing both knees. Keep the lower foot
    // reachable without letting either shin stretch or a sole leave the deck.
    const reach=f=>f.y+Math.sqrt(Math.max(.001,.813**2-f.z**2));
    const stand=.87-(.013+.028*cos(2*m.q-.395))*m.active;
    m.hip=Math.min(stand,reach(m.left),reach(m.right));
    m.roll=.029*sin(m.q-.15)*m.active;
    m.sway=-.028*sin(m.q-.19)*m.active;
  }
  // Slow, overlapping envelopes give speech, serving and looking around
  // distinct pauses. Nothing here integrates time, so culling never skips a beat.
  function gesture(m,t,phase,pace) {
    const a=t*(.62+.16*pace)+phase;
    const b=a+.52*sin(.421*a+phase)+.22*sin(.737*a);
    m.breath=sin(1.79*a+.4*sin(.827*a));
    m.offer=smooth((sin(b)-.023)*1.49);
    m.sip=smooth((sin(.753*b+phase)-.442)*2.05);
    m.look=sin(.626*b+.4)*smooth((cos(.422*a)+.9)*.86);
    m.reply=sin(3.31*b)*smooth((cos(1.31*b)+.1)*1.41);
    m.rest=sin(.37*a+phase);
    m.show=smooth((cos(.81*b)-.395)*2.31);
    m.serve=m.drive?.serve||0;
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
  function baggage(body,role,m) {
    if(role==='porter') {
      const p=group(body,.165,.50,-.022);
      animate(p,()=>{
        p.rotation.x=-body.rotation.x+.038*sin(m.q-.36)*m.active+.013*m.breath;
        p.rotation.z=-body.rotation.z*.7;
      });
      for(const i of side) {
        rod(p,[0,0,0],[0,-.014,i*.39],.026,wood);
        rod(p,[0,-.014,i*.39],[0,-.106,i*.79],.026,wood,.019);
        const a=group(p,0,-.10,i*.74);
        animate(a,()=>{
          a.rotation.x=-p.rotation.x-body.rotation.x-.097*sin(m.q-.86+i*.21)*m.active;
          a.rotation.z=.037*m.active*cos(m.q-i*.32);
        });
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
  function legs(p,s,c,pants,m,sitting,riding,hem){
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
    if(hem<-.5&&m.walk) {
      // Hide the knee within a long robe even at full extension. Only the
      // stocking below the hem is exposed, turning inward from the shoe.
      const stocking=group(ankle), foot=s<0?m.left:m.right;
      cyl(stocking,0,.174,0,.067,.044,.358,sock);
      animate(stocking,()=>{
        const dy=m.hip-.386-foot.y, dz=-foot.z*.89;
        stocking.rotation.x=Math.atan2(dz,dy)-foot.rotation;
        stocking.scale.y=Math.hypot(dz,dy)/.354;
      });
    }else{
      cyl(knee,0,-.294,0,.063,.044,.24,sock);
      cyl(detail(knee,32),0,-.198,0,.072,.072,.027,leather);
    }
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
    } else if(m.walk||m.duck){
      const foot=s<0?m.left:m.right;
      let bend=0,footAngle=0;
      animate(hip,()=>{
        const rise=m.hip-foot.y;
        hip.position.y=m.hip;
        bend=Math.acos(clamp(Math.hypot(foot.z,rise)/.814,0,1));
        hip.rotation.x=-Math.atan2(foot.z,rise)-bend;
        footAngle=foot.rotation-2*bend-hip.rotation.x;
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
  function teaPot(g,x,y,z) {
    const ware=0x789189;
    ball(g,x,y+.069,z,.087,.085,.087,ware);
    cyl(g,x,y+.149,z,.047,.068,.025,ware,9);
    ball(g,x,y+.17,z,.017,.017,.017,dark);
    rod(g,[x-.061,y+.066,z],[x-.14,y+.144,z],.036,ware,.019);
    rod(g,[x+.063,y+.043,z],[x+.124,y+.089,z],.012,ware);
    rod(g,[x+.124,y+.089,z],[x+.069,y+.121,z],.012,ware);
  }
  function offerItem(g,item) {
    if(item==='fruit') {
      ball(g,0,.079,0,.069,.072,.066,0xbd7631);
      rod(g,[0,.143,0],[.029,.173,0],.009,0x657448);
    } else if(item==='tea')teaPot(g,0,.019,0);
    else if(item==='pot'){
      cyl(g,0,.109,0,.064,.084,.147,0x906043,10);
      cyl(g,0,.181,0,.077,.077,.018,dark,10);
      cyl(g,0,.088,0,.082,.082,.019,straw,10);
    } else if(item==='cloth'){
      box(g,0,.056,0,.253,.057,.154,0x9d5a45);
      box(g,0,.079,0,.236,.039,.144,0xc99965);
      box(g,0,.091,0,.042,.028,.152,bone);
    } else if(item==='food'){
      rod(g,[0,-.036,0],[0,.21,0],.013,wood);
      ball(g,0,.227,0,.133,.152,.012,straw);
      for(let i=-2;i<=2;i++)line(g,[[0,.086,.011],[i*.046,.341-.017*i*i,.011]],reed);
    }
  }
  function service(p,m) {
    const tray=group(p,0,1.07,.4);
    cyl(tray,0,0,0,.254,.24,.033,red,12);
    cyl(tray,0,.019,0,.227,.228,.009,dark,12);
    teaPot(tray,.032,.039,-.043);
    for(const s of side){
      cyl(tray,s*.094,.06,.114,.058,.037,.07,bone);
      cyl(tray,s*.094,.097,.114,.049,.049,.005,wood);
    }
    animate(tray,()=>{
      tray.position.set(0,m.trayY,m.trayZ);
      tray.rotation.z=.017*m.breath+.029*m.roll;
    });
  }
  // Solve the elbow in the torso frame. The shoulder follows the chest
  // while the hand stays on the oar, pole or tow rope throughout its stroke.
  function workerArm(p,s,role,c,trim,flesh,phase,pace,m){
    const arm=group(p,s*.184,.452,0), upper=group(arm), lower=group(arm);
    const axis=new THREE.Vector3(0,1,0), wrist=new THREE.Vector3(), elbow=new THREE.Vector3();
    const bend=new THREE.Vector3(), fore=new THREE.Vector3(), inv=new THREE.Quaternion();
    ball(arm,0,0,0,.089,.087,.096,c);
    cyl(upper,0,.15,0,.092,.089,.30,c);
    ball(lower,0,0,0,.094,.099,.096,c);
    cyl(lower,0,.13,0,.081,.098,.26,c);
    cyl(lower,0,.279,0,.062,.081,.045,trim);
    ball(lower,0,.301,0,.057,.06,.057,flesh);
    if(role==='point')rod(lower,[0,.321,0],[0,.418,0],.021,flesh,.011);
    animate(upper,t=>{
      const a=t*pace+phase,q=sin(a);
      if(role==='row')wrist.set(s*.13,1.085+.044*cos(a)+s*.066,.40+.21*q);
      else if(role==='pull')wrist.set(s*.031,1.03,.48+(m.walk?.041*sin(m.q)*m.active:.09*q)+s*.062);
      else if(role==='server')wrist.set(s*.205,m.trayY-.014,m.trayZ-.047);
      else if(role==='carrier')wrist.set(s*.508,1.35+(m.hip-.87)+.045*Math.tan(m.grade),.045);
      else if(role==='pusher')wrist.set(s*.295,.795*cos(m.grade)+.367*sin(m.grade),.367*cos(m.grade)-.795*sin(m.grade));
      else if(role==='point')wrist.set(.218+.139*m.look,1.092+.238*m.show,.306+.223*m.show);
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
  function sleeves(p,s,role,c,trim,flesh,m,phase,pace,item){
    if(['row','pole','pull','server','carrier','pusher'].includes(role)||s>0&&m.points)
      return workerArm(p,s,m.points?'point':role,c,trim,flesh,phase,pace,m);
    const posed={
      watch:[.13,-.28,.256], scholar:[.019,-.23,.244], woman:[.056,-.27,.233],
      ride:[.10,-.22,.39], sit:[.071,-.19,.32], lean:[.228,-.21,.351],
      talk:s>0?[.20,-.011,.376]:[.056,-.27,.241], vendor:[.174,-.265,.344],
      boat:s>0?[.23,.096,.473]:[.272,-.417,.268],
      porter:s>0?[.175,.038,.30]:null, lead:s>0?[.309,-.205,.406]:null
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
    if(role==='vendor'&&s>0&&item) {
      const stock=group(arm,...wrist);
      offerItem(stock,item);
      animate(stock,t=>{
        stock.rotation.x=-arm.rotation.x-p.rotation.x+(item==='food'?(.68+.45*sin(t*5+phase))*m.offer:0);
        stock.rotation.z=item==='tea'?.91*m.show:-.13*m.offer;
      });
    }
    if(!posed&&m.walk)animate(arm,()=>{
      arm.rotation.x=-.085-.407*s*cos(m.q-.24)*m.active+.034*m.breath;
      arm.rotation.z=s*(.052+.07*m.active*sin(m.q));
    });
    else if(role==='sit'&&s<0)animate(arm,()=>{
      arm.rotation.x=-1.04*m.sip+.036*m.breath;
      arm.rotation.y=.139*m.sip;
    });
    else if(role==='talk'||role==='boat'||role==='vendor')animate(arm,()=>{
      const busy=s>0?m.offer:m.show;
      if(role==='talk')arm.rotation.x=s>0?.62-.96*busy+.12*m.reply:-.32*busy;
      else if(role==='boat')arm.rotation.x=s>0?.82-1.25*busy+.1*m.reply:-.41*busy;
      else arm.rotation.x=.28-(s>0?.716:.46)*busy+.069*m.reply;
      arm.rotation.y=(s>0?.32:-.21)*(m.look-.47*busy);
      arm.rotation.z=.136*s*busy;
    });
    else if(role==='lean'&&s<0)animate(arm,()=>{arm.rotation.x=-.316*m.offer;});
    else if(role==='watch'&&s>0)animate(arm,()=>{
      arm.rotation.x=-.359*m.sip;
      arm.rotation.y=.263*m.look;
    });
  }
  function person(parent,x,y,z,yaw=0,role='walk',o={}) {
    stats.people++;
    const root=group(parent,x,y,z,yaw), p=group(root);
    const drive=driveFor(parent);
    const item=o.item??(role==='pour'?'tea':role==='sell'?'fruit':null);
    if(role==='pour'||role==='sell')role='vendor';
    const porter=['walk','porter','woman','bundle','basket','child','lead','pusher','carrier','server'].includes(role);
    const walk=!!drive&&!o.stationary&&(porter||role==='pull'||role==='scholar');
    const seated=role==='sit', rider=role==='ride', child=role==='child', woman=role==='woman';
    const work=['row','pole','pull','lean','boat','pusher','carrier','ride','sit','server'].includes(role);
    const phase=o.phase??rand(0,TAU), pace=o.pace??rand(1.4,2.3);
    const scale=o.scale??(work?1:child?rand(.59,.74):rand(.94,1.055));
    const stride=o.stride??({pull:.452,porter:.513,server:.459,woman:.485,scholar:.498}[role]||.563);
    const m={walk,drive,duck:o.duck,hip:.87,q:0,grade:0,roll:0,active:0,sway:0,
      left:{y:.087,z:.087,rotation:0},right:{y:.087,z:-.087,rotation:0},
      points:role==='point'||role==='watch'&&cos(phase)>.56};
    p.scale.setScalar(scale);
    // A vehicle's frame already follows the road. Counter-rotate each person
    // about the midpoint of the soles to keep their spine near vertical.
    if(o.onAxle&&drive)animate(p,()=>{p.rotation.x=pitch(drive);});
    const c=o.robe??pick(woman?silks:cloth), trim=tint(c,.72);
    const pants=pick([0x7b7464,0xbba584,0x5f635e,0x666159]), belt=pick([dark,leather,black,0x80543e]);
    const flesh=pick(woman||child?[0xe8bb8b,0xedc7a2]:skin);
    const hat=o.hat??(role==='scholar'?'scholar':role==='ride'?'cap':
      porter||work&&!seated?pick(['bun','wrap','straw','bun','wrap']):pick(['cap','cap','bun','wrap']));
    const long=woman||role==='scholar'||(!work&&!porter&&rand()<.64)||role==='walk'&&rand()<.36;
    const lean={pull:.35,row:.14,pole:.12,lean:.219,sit:.13,ride:.063,carrier:.07,pusher:.241,
      basket:.19,bundle:.081,boat:.14,porter:.081,vendor:.086,server:.064}[role]??rand(-.05,.052);
    const torso=group(p,0,seated?.515:.87,0), torsoFine=detail(torso,32);
    const face=group(torso,0,.487,.009);
    const gaze=role==='lean'?.31:role==='watch'?.19:role==='talk'?-.04:.034;
    const brow=rand(-.19,.19);
    animate(torso,t=>{
      gesture(m,t,phase,pace);
      if(o.follow)o.follow(m);
      if(walk)footfall(m,drive,phase,scale,stride);
      const q=t*pace+phase, duck=m.duck?clamp(m.duck(),0,1):0;
      if(!walk)m.hip=(seated?.515:.87)-.28*duck;
      const workStroke=role==='row'?.269:role==='pole'?.167:role==='pull'&&!walk?.108:0;
      let bend=lean+.32*duck+.017*m.breath;
      if(workStroke)bend+=workStroke*sin(q);
      if(walk)bend+=.21*m.grade+.027*m.active*cos(2*m.q+.45);
      if(role==='server')bend+=.193*m.serve;
      if(role==='lean')bend+=.134*m.show;
      if(role==='vendor')bend+=.071*m.show;
      if(role==='talk')bend+=.052*m.offer+.019*m.reply;
      if(role==='ride'&&drive)bend+=.75*pitch(drive);
      torso.position.y=m.hip+.005*m.breath;
      torso.position.x=m.sway+(walk?.007:.018)*m.rest;
      torso.rotation.x=bend;
      torso.rotation.z=m.roll+.016*m.rest;
      torso.rotation.y=(walk?.086*cos(m.q)*m.active:0)+.058*m.look+
        (role==='talk'||role==='vendor'?.127*m.offer:0);
      m.trayY=1.07-.2*m.serve+.34*(m.hip-.87)+.005*m.breath;
      m.trayZ=.4+.14*m.serve;
    });
    animate(face,()=>{
      const observer=role==='lean'||role==='watch'||role==='point';
      face.rotation.y=(drive?.glance||0)+brow+(observer?.704:.33)*m.look+(role==='vendor'?.21*m.offer:0);
      face.rotation.x=gaze-.54*lean+.047*m.breath+(observer?.129*m.show:0)+
        (role==='talk'?.103*m.reply:0)+(role==='sit'?-.162*m.sip:0)+
        (role==='server'?.174*m.serve:0)-.13*m.grade;
      face.rotation.z=-.42*m.roll+.032*m.look;
    });
    if(!rider) {
      const floor=walk?group(p):p;
      if(walk)animate(floor,()=>{floor.rotation.x=-m.grade;});
      shadow(floor,0,0,seated?.18:0,.398,seated?.56:.332,.38);
    }
    if(role==='server')service(p,m);
    const hem=seated||rider?-.092:long?-.693:rand(-.34,-.201);
    for(const s of side)legs(p,s,c,pants,m,seated,rider,hem);
    // Split at the sash: a weighted robe trails the step while the shoulders
    // turn above the waist. Cloth continues to hang down on the bridge.
    const flare=long?.278:.247, billow=long?(walk?.366:.303):porter?.255:.209;
    const skirt=walk||m.duck?group(torso):torso;
    if(skirt!==torso)animate(skirt,()=>{
      skirt.rotation.x=-.82*torso.rotation.x+.061*m.active*cos(2*m.q-.63);
      skirt.rotation.y=-.116*m.active*cos(m.q-.52);
      skirt.rotation.z=-.36*m.roll;
      if(long){
        skirt.scale.y=Math.min(1,(m.hip-.154-.09*Math.abs(m.grade))/.693);
        skirt.rotation.x-=.36*m.grade;
      }
    });
    clothBody(skirt,[[hem,flare,billow],[.109,.179,.134]],c,10,.034);
    clothBody(torso,[[.10,.179,.134],[.166,.196,.151],[.40,.217,.151],[.475,.194,.121],[.508,.079,.09]],c,10,.034);
    band(skirt,hem+.021,flare,billow,.042,trim);
    band(torso,.104,.193,.144,.066,belt);
    box(torsoFine,.041,.104,.146,.062,.041,.016,0xcfaa6a);
    const lapel=(a,b)=>{
      rod(torso,a,b,.034,trim,.028);
      rod(torso,a.map((v,i)=>i===2?v+.018:v),b.map((v,i)=>i===2?v+.019:v),.021,bone,.014);
    };
    lapel([-.095,.499,.06],[.022,.319,.15]);
    lapel([.102,.499,.057],[-.007,.323,.148]);
    lapel([-.007,.323,.148],[-.145,.125,.095]);
    const seams=skirt===torso?torsoFine:detail(skirt,32);
    line(seams,[[-.15,.064,.091],[-.183,hem+.036,billow*.759]],trim);
    line(seams,[[.11,.061,.121],[.055,hem+.041,billow*.979]],trim);
    head(face,hat,flesh,woman,child,!woman&&!child&&!work&&rand()<.38);
    for(const s of side)sleeves(torso,s,role,c,trim,flesh,m,phase,pace,item);
    baggage(torso,role,m);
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
    const root=group(parent,x,y,z,yaw), p=group(root), drive=driveFor(parent);
    const ox=kind==='ox', camel=kind==='camel', donkey=kind==='donkey', dog=kind==='dog', pig=kind==='pig', small=dog||pig;
    const scale=o.scale??(ox?.984:donkey?.799:camel?1.079:dog?.406:pig?.441:1);
    const coat=o.coat??pick(donkey?[0xa39985,0x83796c,0x847868]:pig?[0x956f5e,0xb1846c,0x6f6560]:
      dog?[0x966840,0xc39359,0x61483a]:camel?[0xbc8856,0xa7774a]:ox?[0x9b623f,0xb38658,0xbe945f]:
      [0x9b6042,0x7c5041,0x694d3e,0xc6aa88,0xad754c,0x54473d]);
    const mane=tint(coat,camel?.68:.49), muzzle=pig?0xc38a76:tint(coat,.83), stocking=rand()<.24?bone:tint(coat,.74);
    const phase=o.phase??rand(0,TAU);
    const step=o.stride??(pig?.463:ox?.592:camel?.748:dog?.617:.704);
    p.scale.setScalar(scale);
    if(drive&&!o.onAxle)animate(p,()=>{p.rotation.x=-pitch(drive);});
    const body=group(p);
    const gait={u:0,bob:0,strength:0};
    animate(body,t=>{
      const idle=t*.83+phase;
      gait.u=drive?cycle(drive,scale,step,phase):phase/TAU;
      gait.strength=drive?activity(drive):0;
      const q=gait.u*TAU;
      gait.bob=.021*sin(2*q-.28)*gait.strength;
      body.position.y=gait.bob+.006*sin(1.979*idle);
      body.rotation.z=.028*sin(q)*gait.strength+.008*cos(idle);
      body.rotation.x=.013*cos(2*q)*gait.strength+.006*sin(.72*idle);
    });
    const y0=pig?.704:dog?.93:1.045;
    const girth=ox?.427:pig?.473:dog?.225:.337;
    ball(body,0,y0,-.014,girth,ox?.439:dog?.268:.389,.853,coat);
    for(const s of side)ball(body,0,y0+(!small?.046:.019),.497*s,girth*.943,small?.301:.357,.374,coat);
    shadow(p,0,0,0,girth*1.94,1.023,.38);

    // Four-beat walk in the tangent plane of the road. Each hoof has a
    // planted interval longer than the air stroke. Keep the sole level in
    // stance while the fore knee and hind hock fold in opposite directions.
    for(const i of side)for(const s of side){
      const fore=i>0;
      const upper=group(p,s*girth*.594,y0,i*.511);
      const L=(y0-.054)/2, radius=dog?.066:ox?.129:.105;
      const lower=group(upper,0,-L,0), hoof=group(lower,0,-L,0);
      const offset=(s>0?.5:0)+(fore?.25:0);
      const foot={}, flex=fore?1:-1;
      let knee=0, ankle=0;
      if(drive){
        animate(upper,()=>{
          contact(foot,gait.u+offset,2*step,.622,gait.strength,.072,small?.12:.15,0);
          const maxRise=Math.sqrt(Math.max(.001,4*L*L-foot.z*foot.z-.001));
          const rise=Math.min(maxRise,y0+gait.bob-foot.y);
          upper.position.y=rise+foot.y;
          const bend=Math.acos(clamp(Math.hypot(foot.z,rise)/(2*L),0,1));
          upper.rotation.x=-Math.atan2(foot.z,rise)-flex*bend;
          knee=2*flex*bend;
          ankle=foot.rotation-knee-upper.rotation.x;
        });
        animate(lower,()=>{lower.rotation.x=knee;});
        animate(hoof,()=>{hoof.rotation.x=ankle;});
      }else{
        const rake=s*(fore?.073:-.118);
        const turn=flex*Math.acos((y0-.072)/(2*L*cos(rake)));
        upper.rotation.x=rake-turn;
        lower.rotation.x=2*turn;
        hoof.rotation.x=-rake-turn;
      }
      rod(upper,[0,.09,.006],[0,-L,0],radius*1.54,coat,radius*.702,8);
      if(!fore)ball(upper,0,-.081,.058,radius*1.418,L*.771,radius*1.91,coat);
      ball(lower,0,0,0,radius*.832,radius*.915,radius*.834,coat);
      rod(lower,[0,0,0],[0,-L+.124,-.032],radius*.688,coat,radius*.423);
      rod(lower,[0,-L+.135,-.032],[0,-L,.004],radius*.502,stocking,radius*.63);
      if(dog)ball(hoof,0,-.008,.043,.09,.064,.122,muzzle);
      else cyl(hoof,0,0,.027,radius*.694,radius*.861,.144,ink,7);
      if(ox||pig)line(hoof,[[0,.063,.026+radius*.703],[0,-.059,.03+radius*.861]],0x87705a);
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
      const a=t*.925+phase, sniff=smooth((sin(a+.33*sin(a*.88))-.13)*1.56);
      skull.rotation.x=nod+.065*sin(TAU*gait.u)*gait.strength+(small?.46:.118)*sniff-.046*cos(a*.49);
      skull.rotation.y=(small?.385:.155)*sin(a*.704+.33*sin(a));
      skull.rotation.z=.093*sin(a*.653)*sniff;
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
    animate(tail,t=>{
      const a=t*.86+phase, swish=smooth((sin(a)+.32)*1.08);
      tail.rotation.z=(small?.61:.434)*sin(a*(dog?7.2:3.92))*(.24+.76*swish)+.15*sin(TAU*gait.u);
      tail.rotation.x=.088*swish+.054*cos(2.2*a);
    });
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

  function wheel(p,x,r,z,n) {
    const w=group(p,x,r,z);
    const drive=driveFor(p);
    if(drive)animate(w,()=>{w.rotation.x=(drive.meters/r)%TAU;});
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
  function coveredCart(p,donkey,phase,pace) {
    const r=.779;
    for(const i of side)wheel(p,i*.982,r,0,16);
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
    beast(p,0,0,2.53,0,donkey?'donkey':'ox',{phase,pace,onAxle:true,stride:.594});
    rod(p,[-.66,1.37,2.907],[.66,1.37,2.907],.069,wood);
    for(const s of side) {
      rod(p,[s*.53,1.165,2.92],[s*.53,1.421,2.92],.035,dark);
      line(p,[[s*.16,1.089,3.628],[s*.614,1.22,3.045],[.782,1.09,2.741]],dark);
    }
    person(p,.902,0,2.60,0,'lead',{phase,pace,onAxle:true,stride:.51,hat:'straw'});
  }
  function sedan(p,phase,pace) {
    const chair=group(p);
    const drive=driveFor(p);
    if(drive){
      const m={left:{},right:{}};
      animate(chair,()=>{
        footfall(m,drive,phase,1,.477);
        chair.position.y=(1.35+m.hip-.87)*cos(m.grade)-1.35;
        chair.rotation.z=.021*sin(m.q-.18)*m.active;
        chair.rotation.x=.009*cos(2*m.q-.51)*m.active;
      });
    }
    const lacquer=pick([0x8f4932,0x915738,0x954a34,0x79503c]);
    box(chair,0,.841,0,.947,.896,1.092,lacquer);
    box(chair,0,1.628,0,.838,.714,.998,0xa27c52);
    for(const s of side){
      rod(chair,[s*.508,1.35,-2.311],[s*.508,1.35,2.311],.04,wood);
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
    for(const i of side)person(p,0,0,i*1.517,0,'carrier',{phase,pace,onAxle:true,stride:.477,hat:'wrap'});
  }
  function vehicle(parent,x,y,z,yaw=0,kind='oxcart',o={}){
    stats.vehicles++;
    const root=group(parent,x,y,z,yaw), route=group(root);
    const phase=o.phase??rand(0,TAU), pace=o.pace??(kind==='sedan'?4.84:3.24);
    const drive=driveFor(parent);
    if(drive)animate(route,()=>{route.rotation.x=-pitch(drive);});
    if(kind==='sedan')sedan(route,phase,pace);
    else if(kind==='barrow'){
      wheel(route,0,.582,0,12);
      box(route,0,.581,0,1.04,.068,.074,dark);
      for(const s of side){
        beam(route,[s*.292,.801,-1.167],[s*.303,.586,.867],.064,.054,wood);
        box(route,s*.261,.651,.011,.42,.087,1.3,wood);
        box(route,s*.286,.969,.059,.394,.532,1.014,straw);
        for(const i of side)rod(route,[s*.5,.659,i*.29],[s*.5,1.24,i*.29],.027,wood);
        for(const i of [-1,0,1])box(route,s*.49,.734+.173*(1+i),.024,.037,.04,1.13,wood);
      }
      shadow(route,0,0,0,.67,.89,.342);
      person(route,0,0,-1.474,0,'pusher',{phase,pace,onAxle:true,stride:.55,hat:'bun'});
    } else coveredCart(route,kind==='cart',phase,pace);
    return root;
  }
  return {person, beast, vehicle};
})();
