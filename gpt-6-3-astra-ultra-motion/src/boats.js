// 汴河船只。船首朝局部 +x，水线 y=0；两端上翘的舷弧同时决定船板、工作面和船工的高度。
const boat = (() => {
  const sides=[-1,1], ink=0x4c372b, iron=0x665446, dark=0x71472e, wood=0x94603c,
    tan=0xb28755, bamboo=0xc89e61, cord=0x83623b, cream=0xe1c691, straw=0xd4ac6c,
    red=0x995038, lined=0x8d734e;
  // Small tiles in the common atlas. The fastenings follow the plank seams.
  function strakes() {
    return paint('strakes',192,128,(c,w,h)=>{
      for(let i=0;i<5;i++){
        const y=i*h/5, H=h/5;
        c.fillStyle=['#bf9360','#b98a58','#b4804b','#a76f44','#96613b'][i];
        c.fillRect(0,y,w,H+1);
        c.fillStyle='#693c29'; c.fillRect(0,y,w,1.35);
        c.fillStyle='#deae72'; c.fillRect(0,y+1.4,w,1.15);
        for(let j=0;j<18;j++){
          const x=rand(-75,w-30), a=y+rand(3,H-1);
          c.beginPath(); c.moveTo(x,a);
          c.bezierCurveTo(x+30,a+1,x+50,a-2,x+rand(80,135),a);
          c.strokeStyle=j%2?'#60371f45':'#ffe4aa47'; c.lineWidth=.72; c.stroke();
        }
        for(const X of [18,66,114,162]){
          c.fillStyle='#70432e';c.beginPath();c.arc(X,y+5,1.35,0,TAU);c.fill();
        }
      }
    });
  }
  function reedMat() {
    return paint('reed-mat',128,96,(c,w,h)=>{
      c.fillStyle='#c6a26b';c.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=4){
        c.fillStyle=i%12?'#997448':'#a78351';c.fillRect(i,0,1,h);
        c.fillStyle='#ecd39c';c.fillRect(i+1,0,1,h);
        for(let j=0;j<h;j+=12){
          c.fillStyle='#58432e';c.fillRect(i,j+(i%8?6:0),4,1.25);
          c.fillStyle='#ebcb8c';c.fillRect(i,j+(i%8?7:1),4,.8);
        }
      }
    });
  }
  function ropeLoop(g,x,y,z,r) {
    const points=[];
    for(let i=0;i<61;i++){
      const a=TAU*i/16, k=r*(1-.0108*i);
      points.push([x+k*cos(a),y+.04,z+k*sin(a)]);
    }
    line(g,points,cord);
    for(let i=0;i<12;i++) {
      const a=i*PI/6, b=a+PI/6;
      rod(g,[x+r*cos(a),y+.035,z+r*sin(a)],[x+r*cos(b),y+.035,z+r*sin(b)],.032,bamboo,.032,4);
    }
  }
  function basket(g,x,y,z,r,h,color=pick([0xb88f54,0xcea366,0xb7935b])) {
    cyl(g,x,y+h*.36,z,r,r*.78,.72*h,color,10);
    cyl(g,x,y+h*.82,z,.7*r,r,.2*h,color,10);
    cyl(g,x,y+h*.96,z,.66*r,.7*r,.08*h,cord,10);
    for(const a of [.18,.66]) {
      const R=r*(.806+.31*a);
      cyl(g,x,y+h*a,z,R,R,.04,wood,10);
    }
    for(let i=0;i<10;i++){
      const a=TAU*i/10, u=r*sin(a), v=r*cos(a);
      line(g,[[x+u*.78,y,z+v*.78],[x+u*1.02,y+.72*h,z+v*1.02],
        [x+u*.69,y+h,z+v*.69]],cord);
    }
  }
  function roll(g,x,y,z,r,l) {
    cyl(g,x,y,z,r,r,l,lined,10,0,0,PI/2);
    for(const s of [-.34,.34]) cyl(g,x+l*s,y,z,r+.017,r+.017,.063,bamboo,10,0,0,PI/2);
    for(const s of sides) {
      const X=x+s*(l*.5+.007);
      const path=[];
      for(let i=0;i<39;i++) {
        const a=i*PI/6, rr=r*(1-.024*i);
        path.push([X,y+rr*sin(a),z+rr*cos(a)]);
      }
      line(g,path,straw);
    }
  }
  function ripple(g,x,z,rx,rz,a,b,c) {
    const points=[];
    for(let i=0;i<=16;i++){
      const q=mix(a,b,i/16);
      points.push([x+rx*cos(q),.036,z+rz*sin(q)]);
    }
    line(g,points,c);
  }
  // Fine bows of foam curl down the sides. Each stern ripple travels aft
  // by the actual distance the boat has covered, widening as it disperses.
  function wake(g,L,W,motion,phase){
    for(const s of sides){
      let prev;
      for(let j=0;j<=12;j++){
        const u=j/12, x=L*(.47-.72*u);
        const z=W*(.54+.78*(1-(1-u)**4))+.18*u;
        const a=[x,.034,s*z], b=[x,.034,s*(z+.075*sin(u*PI))];
        if(prev)quad(g,prev[0],a,b,prev[1],0xdacaa5);
        prev=[a,b];
      }
      for(let j=0;j<6;j++){
        const p=group(g), q=j/6+phase*.18+.04*s;
        const length=1.05+.38*cos(j*2.8+s);
        line(p,[[.28,.037,-s*.06],[0,.037,0],[-length,.037,.23*s]],0xe7d7ae);
        quad(p,[.09,.032,0],[-length,.032,.21*s],[-length*.89,.032,.257*s],
          [-.24,.032,.126*s],j%2?0xcab78f:0xdecda2);
        line(p,[[-.15,.032,-.14*s],[-length*.71,.032,-.03*s]],0x908160);
        animate(p,()=>{
          const u=(motion.meters/9+q+1)%1, r=sin(PI*u);
          const wakeQ=9*u;
          p.position.set(-L*.437-wakeQ,0,s*(W*.63+.254*wakeQ)+motion.turn*3*u);
          p.scale.set(r,1,r);
        });
      }
    }
  }
  return function boat(parent,x,y,z,yaw,L,opt={}) {
    stats.boats++;
    const kind=opt.kind||(L<12?'skiff':'freight');
    const small=kind==='skiff', bridge=kind==='bridge', mast=kind==='mast',
      screen=kind==='passenger', open=kind==='barge', sweep=kind==='rowing';
    const sailing=opt.sailing, oars=opt.oars??bridge;
    const W=(opt.beam||L*.225)/2, deck0=L*(small?.041:open?.067:.052);
    const width=t=>W*(1-.155*t*t-.535*t**4-.071*t**7);
    const deck=t=>deck0+L*.051*t**4*(1-.2*t), D=deck(0);
    const parentBoat=group(parent,x,y,z,yaw), hull=group(parentBoat), near=detail(hull);
    const ph=rand(0,TAU), rate=rand(.88,1.41);
    animate(hull,t=>{
      const q=t*rate+ph;
      hull.position.y=.034*sin(q)+.012*sin(1.52*q);
      hull.position.x=sailing?.026*sin(q*.32):.05*sin(q*.5);
      hull.rotation.x=(small?.045:.022)*sin(q*.78);
      hull.rotation.z=.0055*cos(q*.86);
    });
    shadow(parentBoat,0,.006,0,L*.575,W*1.26,.48);
    const light=0xe6d3ab, dim=0x857d5b;
    for (const side of sides) {
      for (let j=0;j<(sailing?5:3);j++) {
        const a=rand(.05,1.9), r=1+j*.044;
        ripple(parentBoat,0,0,L*r*.48,W*r,side*a,side*(a+rand(.38,1.5)),j%2?light:dim);
      }
    }
    if(sailing)wake(parentBoat,L,W,sailing,ph);

    // Flared frames with a flat bottom, short transoms, wales and a stepped sheer.
    const skin=strakes(), mat=reedMat(), n=small?10:16;
    const point=(t,s,k)=>[t*L*(.45+.05*k),mix(-.27,deck(t),k),
      s*width(t)*(1-.32*(1-k)**2)];
    for(let i=0;i<n;i++){
      const a=2*i/n-1, b=2*(i+1)/n-1;
      const frame=(t,s)=>point(t,s,1);
      quad(hull,frame(a,-1),frame(b,-1),frame(b,1),frame(a,1),
        pick([0xc39862,0xc89d65,0xc79a62,0xb98d58]));
      for(let k=0;k<(small?2:3);k++){
        const t= k/(small?2:3);
        const d=s=>frame(a,s).map((v,j)=>mix(v,frame(b,s)[j],t)+(j===1?.006:0));
        line(near,[d(-1),d(1)],0x956b46);
      }
      for(const s of sides) {
        quad(hull,point(a,s,0),point(b,s,0),frame(b,s),frame(a,s),skin);
        const A=frame(a,s), B=frame(b,s);
        rod(hull,A,B,.079,dark);
        const rail=(p,dy,dz)=>[p[0],p[1]+dy,p[2]+s*dz];
        rod(hull,rail(A,.063,0),rail(B,.063,0),.039,bamboo);
        line(near,[rail(A,-.1,.016),rail(B,-.1,.016)],ink);
        if(i%2===0) {
          const H=rail(A,.18,0);
          rod(near,A,H,.058,wood);
          cyl(near,H[0],H[1],H[2],.067,.067,.044,cord);
        }
        if(!small&&Math.abs(a)<.78) {
          const p=rail(A,.018,-.09), q=rail(B,.018,-.09);
          quad(hull,p,q,rail(B,.018,-.36),rail(A,.018,-.36),tan);
          line(near,[rail(A,.03,-.30),rail(B,.03,-.30)],dark);
        }
      }
    }
    for(const a of sides) {
      quad(hull,point(a,-1,0),point(a,1,0),point(a,1,1),point(a,-1,1),skin);
      rod(hull,point(a,-1,1),point(a,1,1),.092,dark);
      const h=deck(a), w=width(a);
      box(hull,a*L*.5,h+.13,0,.115,.22,2*w+.07,wood);
      for(const s of sides) {
        const p=[a*L*.5,h,s*w*.77], q=[a*(L*.5+.07),h+.42,s*w*.77];
        rod(hull,p,q,.083,dark);
        for(const dy of [.24,.29]) cyl(near,a*(L*.5+.047),h+dy,s*w*.77,.092,.086,.041,bamboo);
      }
    }
    // Stern rudder. The blade pivots about the post under the tiller.
    const tail=deck(-1), rudder=group(hull,-.505*L,0,0);
    animate(rudder,t=>{
      rudder.rotation.y=sailing?1.05*sailing.turn+.106*sin(t*.94+ph):.028*sin(t*.83+ph);
    });
    cyl(rudder,0,tail*.52,0,.094,.129,tail+.83,dark);
    rod(rudder,[0,tail+.36,0],[.097*L,tail+.66,0],.071,wood,.046);
    const blade=small?.9:1.64;
    for(const s of sides) {
      const zz=.061*s;
      quad(rudder,[0,-.35,zz],[-blade,-.35,zz],[-blade*.84,.26,zz],[0,.75,zz],wood);
      for(let k=1;k<=5;k++) {
        const f=k/6;
        line(rudder,[[-blade*f,-.35,zz+.003*s],[-blade*.84*f,mix(.75,.26,f),zz+.003*s]],ink);
      }
      rod(rudder,[0,.72,zz],[-blade*.845,.23,zz],.041,dark);
      rod(rudder,[0,.29,zz],[-blade*.89,.04,zz],.038,bamboo);
      rod(hull,[-L*.466,tail-.29,width(-.91)*s],[-L*.51,tail-.52,.065*s],.057,iron);
    }
    for(const h of [.75,.84]) cyl(rudder,0,tail*h,0,.155,.155,.098,bamboo);

    // Wheelhouse with a hipped mat awning and open sides.
    if(!small&&!sweep) {
      const X=-.414*L, H=deck(-.828), w=.61*W, depth=.067*L;
      const cover=pick([0x866544,0x796044,0x90744d,0x80654c]);
      box(hull,X,H,0,depth*2,.16,w*2.12,tan);
      for(const f of sides) {
        const A=X+f*depth*.9;
        for(const s of sides) {
          const Z=w*s;
          cyl(hull,A,H+.84,Z,.052,.071,1.8,dark);
          rod(hull,[A,H+1.27,Z],[A-f*.38,H+1.7,Z],.045,wood);
          rod(hull,[A,H+1.69,Z],[A,H+1.98,0],.053,wood);
          rod(near,[A,H+.16,Z],[A,H+.46,Z-s*.29],.038,wood);
        }
      }
      for(const s of sides) {
        for(const h of [.32,.51,1.74]) box(hull,X,H+h,w*s,depth*2,.068,.104,h>1?dark:wood);
        const span=depth+.19;
        quad(hull,[X-span,H+1.66,s*w*1.18],[X+span,H+1.66,s*w*1.18],
          [X+span,H+1.98,0],[X-span,H+1.98,0],cover);
        rod(hull,[X-span,H+1.66,s*w*1.18],[X+span,H+1.66,s*w*1.18],.046,dark);
        for(let j=-2;j<=2;j++){
          const A=X+j*span*.45;
          rod(near,[A,H+1.68,s*w*1.18],[A,H+2.0,0],.029,cord);
        }
      }
      box(hull,X,H+1.99,0,2*depth+.46,.08,.14,dark);
    }

    // A row of bent bamboo hoops; each mat spans one bay and overlaps the
    // preceding mat. Tall cabins have removable shutters below the rolled eaves.
    const cabin=bridge||screen||mast;
    const first=L*(small?-.26:sweep?-.28:open?-.30:-.34);
    const last=L*(open?-.055:screen?.333:bridge?.209:small?.158:.225);
    const sill=D+.11, archBase=sill+(cabin?1.44:small?.18:.32);
    const radius=W*(cabin?.787:open?.66:.814);
    const height=cabin?.46:radius*(small?.95:open?.71:.78), peak=archBase+height;
    const spans=Math.max(2,Math.round((last-first)/1.78));
    const ribs=cabin?6:10;
    const hoop=(x,j,r=0)=>{
      const a=PI*(j/ribs-.5);
      return [x,archBase+(height+r)*cos(a),(radius+r)*sin(a)];
    };
    for(let i=0;i<=spans;i++) {
      const A=mix(first,last,i/spans), B=mix(first,last,(i+1)/spans);
      for(let j=0;j<ribs;j++) {
        if(i<spans)quad(hull,hoop(A,j),hoop(B,j),hoop(B,j+1),hoop(A,j+1),mat);
        rod(hull,hoop(A,j,.024),hoop(A,j+1,.024),.037,i%2?cord:dark,.037,5);
      }
      for(const s of sides){
        const side=s*radius;
        box(hull,A,(sill+archBase)/2,side,.092,archBase-sill+.17,.106,dark);
        if(i===spans)continue;
        const c=(A+B)*.5, w=B-A;
        box(hull,c,(sill+D)*.5,side,w,.245,.083,wood);
        if(cabin) {
          const shaded=i%3===1||i===0;
          box(hull,c,sill+.387,side,w-.03,.81,.047,pick([tan,0xbb8c51,0x995d37]));
          box(hull,c,sill+1.08,side-s*.065,w-.04,.68,.032,ink);
          for(let k=1;k<5;k++){
            const X=mix(A,B,k/5);
            line(near,[[X,sill,side+s*.027],[X,sill+.78,side+s*.027]],dark);
          }
          if(shaded) {
            const edge=side+s*.012;
            quad(hull,[A+.05,sill+.9,edge],[B-.04,sill+.9,edge],
              [B-.04,archBase,edge],[A+.05,archBase,edge],mat);
            box(hull,c,sill+.9,edge,w-.09,.055,.061,dark);
          } else {
            for(let k=1;k<7;k++)
              box(near,mix(A,B,k/7),sill+1.11,side,.03,.616,.038,bamboo);
            for(const h of [.93,1.095,1.258])
              box(near,c,sill+h,side,w,.026,.044,tan);
          }
          box(hull,c,sill+.79,side,w,.078,.115,dark);
          quad(hull,[A,archBase-.17,side+s*.284],[B,archBase-.17,side+s*.284],
            [B,archBase+.05,side],[A,archBase+.05,side],mat);
          rod(hull,[A,archBase-.17,side+s*.284],[B,archBase-.17,side+s*.284],.033,dark);
        } else {
          box(hull,c,(sill+archBase)*.5,side,w-.046,archBase-sill,.034,wood);
        }
      }
    }
    for(const s of sides){
      rod(hull,[first-.069,archBase,s*radius],[last+.078,archBase,s*radius],.059,dark);
      const e=hoop(last,s<0?2:ribs-2,.034);
      rod(hull,[first-.03,e[1],e[2]],e,.032,bamboo);
      if(cabin) {
        for(const A of [first,last]) {
          const K=s*radius*.65;
          box(hull,A,sill+.72,K,.055,1.45,radius*.684,tan);
          box(hull,A,sill+.72,s*radius*.31,.10,1.52,.107,dark);
          box(hull,A,archBase,K*.58,.098,.103,radius*1.26,wood);
          for(let j=0;j<ribs/2;j++)
            tri(hull,[A,archBase,0],hoop(A,j+(s>0?ribs/2:0)),hoop(A,j+1+(s>0?ribs/2:0)),tan);
        }
      }
    }
    for(const X of [first,last]) {
      // A shadowed interior just inside each open entrance.
      const end=X+(X===first?.21:-.21);
      for(let j=0;j<ribs;j++) tri(hull,[end,archBase,0],hoop(end,j),hoop(end,j+1),ink);
      box(hull,end,(D+archBase)*.5,0,.017,archBase-D,radius*1.96,ink);
    }
    if(cabin) {
      // The rope between two pegs sags below the rolled-up screens.
      for(const s of sides){
        const Z=(radius+.18)*s, H=archBase-.19;
        const bay=t=>mix(first,last,t/spans);
        for(const [i,j,h] of [[0,2,.63],[2,spans-1,.93],[spans-1,spans,.34]]){
          if(i>=j)continue;
          const curve=t=>[bay(mix(i,j,t)),H-h*4*t*(1-t),Z+.112*s*sin(PI*t)];
          for(let k=0;k<8;k++)rod(hull,curve(k/8),curve((k+1)/8),.016,cord,.016,4);
          rod(hull,[bay(i),H,radius*s],curve(0),.034,wood);
        }
        const coil=group(hull,bay(spans-1),H-.249,Z+.064*s);
        coil.rotation.x=s*PI/2;
        ropeLoop(coil,0,0,0,.255);
        // Bound reed fenders hang outside the rubbing strake.
        for(const X of [bay(.53),bay(spans-.43)]){
          const t=X*2/L, w=width(t), d=deck(t), zz=(w+.13)*s;
          cyl(hull,X,d,zz,.088,.134,.66,straw,8);
          for(const dh of [-.25,.18])cyl(hull,X,d+dh,zz,.139,.139,.064,cord);
          rod(hull,[X,d+.32,zz],[X+.21,H,Z],.015,cord);
        }
      }
    }
    if(open) {
      const rows=Math.max(2,Math.floor(W*1.76/.884));
      for(let i=0;i<3;i++) for(let j=0;j<rows;j++){
        const X=.014*L+i*.089*L, Z=mix(-.72*W,.72*W,j/(rows-1));
        const base=deck(X*2/L);
        if(i===0||j===0) {
          basket(hull,X,base,Z,Math.min(.44,.24*W),rand(.62,.94));
        } else {
          const d=.079*L;
          box(hull,X,base+.328,Z,d,.648,.748,i===1?tan:straw);
          for(const k of sides) box(hull,X+k*d*.28,base+.33,Z,.059,.673,.775,cord);
        }
      }
    } else if (!small && !bridge && !mast) {
      const l=(last-first)*.44;
      for(const s of sides)roll(near,first+l*.69,peak+.168,s*.228,.175,l);
    }

    // Hinge axis is across the boat. The long legs meet above the centreline.
    // In the bridge scene the crew ease the mast aft into the stern cradle.
    if(bridge||mast||(!open&&!small&&!screen&&!sweep)) {
      const anchor=mast?0:bridge?last-.12:last-.32;
      const Y=peak+.26, length=mast?L*.64-Y+.34:L*(bridge?.581:.521);
      const frame=group(hull,anchor,Y,0), bindings=detail(frame);
      const foot=radius*.84;
      const tilt=opt.tilt??(mast?PI/2:bridge?.373:.035), rig=sailing&&(bridge||mast);
      frame.rotation.z=-tilt;
      if(rig)animate(frame,()=>{
        frame.rotation.z=-sailing.mast;
        // The actual tow pin follows the heel, the rocking hull and the
        // sliding masthead. Its result is in the carrier's local coordinates.
        sailing.head.set(-length*.965,0,0).applyQuaternion(frame.quaternion)
          .add(frame.position).applyQuaternion(hull.quaternion).add(hull.position);
      });
      rod(hull,[anchor,Y,-foot-.24],[anchor,Y,foot+.24],.108,dark);
      for(const s of sides) {
        box(hull,anchor,Y-.236,s*foot,.18,.78,.154,wood);
        cyl(hull,anchor,Y,s*(foot+.17),.154,.154,.146,iron,10,PI/2);
        rod(frame,[0,0,foot*s],[-length*.932,0,.051*s],.091,wood,.069,8);
        rod(frame,[-length*.932,0,.051*s],[-length,0,0],.06,wood,.04);
        for(let j=1;j<8;j++) {
          const a=j*.109, u=-length*a, w=mix(foot,.051,a/.932)*s;
          cyl(bindings,u,0,w,.102,.102,.071,bamboo,8,0,0,PI/2);
        }
      }
      // Keep a clear working lane between the lowered spars.
      for(let i=bridge?5:0;i<=5;i++){
        const a=i*.122+.19, w=mix(foot,.051,a/.932);
        rod(frame,[-a*length,0,-w-.067],[-a*length,0,w+.067],.041,tan);
      }
      for(let j=0;j<4;j++)cyl(frame,-length*.918-.074*j,0,0,.149,.149,.068,j%2?dark:straw,8,0,0,PI/2);
      rod(frame,[-length*.914,-.38,0],[-length*.914,.38,0],.054,wood);
      // Shrouds follow the moving masthead. Each rope is a unit span
      // between two pins, with a shallow fixed sag across its midpoint.
      function stay(X,H,Z,r) {
        const F=group(hull,X,H,Z);
        rod(F,[0,0,0],[.5,-.082,0],r,cord);
        rod(F,[.5,-.082,0],[1,0,0],r,cord);
        const set=()=>{
          const A=-frame.rotation.z, dx=anchor-.914*length*cos(A)-X;
          const dy=Y+.914*length*sin(A)-H;
          F.rotation.order='YXZ';
          F.rotation.y=Math.atan2(Z,dx);
          F.rotation.z=Math.atan2(dy,Math.hypot(dx,Z));
          F.scale.x=Math.hypot(dx,dy,Z);
        };
        set();
        if(rig)animate(F,set);
      }
      for(const s of sides) {
        for(const a of (mast?[-.39,-.281,.258,.371]:[-.416,.295])) {
          const X=L*a, H=deck(a*2)+.12, Z=width(a*2)*s;
          stay(X,H,Z,bridge?.022:.016);
          const p=[X,H,Z];
          rod(near,p,[X+.075,H+.179,Z*.966],.049,wood);
        }
      }
      if(bridge){
        const pulley=-.259*L;
        cyl(hull,pulley,peak+.595,0,.066,.08,1.01,wood);
        cyl(hull,pulley,peak+1.025,0,.13,.13,.16,bamboo,10,PI/2);
        stay(pulley,peak+1.15,0,.029);
      }
    }
    // The scull rocks around an actual pin. Grip motion and the crew's torso
    // share a phase, both when working over the stern and to either side.
    const crew=opt.crew??(bridge?10:sweep?4:small?1:screen?2:mast?3:open?1:2);
    let free=crew;
    function place(g,x,y,z,facing,role,options) {
      if(free<=0)return;
      free--;
      person(g,x,y,z,facing,role,options);
    }
    function scull(X,H,Z,angle,count=1) {
      const g=group(hull,X,H,Z,angle);
      const stern=sweep||small, mirror=angle===PI?-1:1;
      const pace=stern?1.77:2.04, phase=ph;
      const reach=stern?(small?.94:1.3):Math.min(1.02,.47*W);
      const depth=H+.54, length=stern?(small?3.12:4.57):Math.min(depth/.52+.58,3.63);
      const drop=(depth+.32)/length;
      const pivot=1.07-reach*drop;
      cyl(g,0,pivot*.5,0,.059,.081,pivot,wood);
      rod(g,[-.11,pivot,0],[.11,pivot,0],.052,cord);
      const o=group(g,0,pivot,0);
      rod(o,[0,drop*(reach+.27),-reach-.27],[0,-drop*length,length],.038,wood,.062);
      rod(o,[0,drop*(reach+.25),-reach-.25],[0,drop*(reach-.25),-reach+.25],.047,bamboo);
      const pad=sweep?1.6:1.12, middle=length-pad*.5;
      box(o,0,-drop*middle,middle,sweep?.329:.259,.067,pad*Math.hypot(1,drop),tan,Math.atan(drop));
      for(const k of [-.105,0,.105]) line(o,[[k,-drop*(length-pad)+.048,length-pad],[k,-drop*length+.048,length]],dark);
      for(const q of [-.076,.076])cyl(o,0,-drop*q,q,.076,.076,.06,bamboo,8,Math.atan(drop)+PI/2);
      animate(o,t=>{
        const a=t*pace+phase;
        o.rotation.y=-mirror*Math.asin(.21*sin(a)/reach);
        o.rotation.x=.046*cos(a);
      });
      for(let i=0;i<count;i++){
        const offset=(i-(count-1)*.5)*.735;
        place(g,-.4*mirror,-.015,-reach+offset,mirror*PI/2,'row',{pace,phase,scale:1});
      }
      const d=length-.45;
      const splash=group(parentBoat,X,0,Z,angle);
      ripple(splash,0,0,.58,.28,.37,4.85,light);
      ripple(splash,0,0,.74,.41,3.02,5.78,dim);
      animate(splash,t=>{
        const a=t*pace+phase, u=(a/TAU+.25)%1;
        const drift=(sailing?.speed||0)*u*TAU/pace;
        splash.position.set(X+d*sin(angle)-drift,0,Z+d*cos(angle));
        splash.scale.setScalar((.8+u)*sin(PI*u));
      });
    }
    function pole(X,side) {
      if(!free)return;
      const U=X*2/L, Z=side*(width(U)-.317), H=deck(U);
      const g=group(hull,X,H,Z,side>0?0:PI);
      const pace=1.5, phase=ph+side;
      place(g,0,0,0,0,'pole',{phase,pace,scale:1});
      const stick=group(g,0,1.1,.50), dy=H+1.43;
      rod(stick,[0,-dy,dy*.16],[0,1.49,-.239],.044,bamboo,.028);
      rod(stick,[0,-dy,dy*.16],[0,-dy+.46,(dy-.46)*.16],.054,dark);
      animate(stick,t=>{
        const a=t*pace+phase;
        stick.position.z=.5+.16*sin(a);
        stick.rotation.x=.065*sin(a+.61);
      });
    }
    if(oars&&free) {
      const a=.65, w=width(a), X=L*a*.5;
      scull(X,deck(a),w,0);
      if(free)scull(X,deck(a),-w,PI);
    }
    if((sweep||small&&sailing)&&free) {
      const count=Math.min(free,small?1:2);
      const H=deck(-.82);
      box(hull,-.409*L,H-.033,0,.171*L,.144,1.2*W,wood);
      scull(-.48*L,H+.045,0,-PI/2,count);
    }
    if(bridge) {
      const hold=.251*L, floor=deck(.502);
      for(const q of [-.21,.21])
        roll(hull,hold,floor+.2,-W*.457+q,.195,.96);
      roll(hull,hold,floor+.528,-W*.457,.193,.974);
      basket(hull,hold,floor,W*.472,.374,.673,0xc29d5d);
      for(const s of sides)pole(.413*L,s);
      place(hull,L*.366,deck(.732),0,1.35,'boat',{hat:'bun'});
      // Roof planks let the deckhands stand clear of the hinge and haul.
      const mid=(first+last)*.5;
      box(hull,mid,peak+.064,0,last-first,.119,1.14,tan);
      for(const s of sides)line(hull,[[first,peak+.127,s*.24],[last,peak+.127,s*.24]],dark);
      const duck=()=>sailing?.duck||0;
      place(hull,.159*L,peak+.123,0,1.45,'boat',{hat:'wrap',duck});
      place(hull,.043*L,peak+.123,-.143,1.32,'boat',{hat:'bun',duck});
      place(hull,-.089*L,peak+.123,0,-PI/2,'pull',{phase:ph,pace:1.5,hat:'wrap',duck});
      place(hull,-.16*L,peak+.123,0,-PI/2,'pull',{phase:ph+.1,pace:1.5,hat:'bun',duck});
      const grip=peak+1.15;
      rod(hull,[-.078*L,grip,0],[-.259*L,grip,0],.025,cord);
      rod(hull,[-.078*L,grip,0],[-.016*L,peak+.18,.78],.025,cord);
    }
    if (!small && !sweep)place(hull,-.421*L,deck(-.828)+.083,.31,-1.84,'boat',{hat:'wrap'});
    if(free&&!bridge&&!small&&!opt.moored)pole(L*.372,pick(sides));
    if(free)place(hull,L*.41,deck(.82),0,PI/2,'boat',{hat:'straw'});
    if(free&&small)place(hull,-L*.351,deck(-.702),0,-1.17,'boat');
    if(free&&!small)place(hull,L*.284,deck(.568),0,PI/2,'watch');
    if(!small&&!bridge&&!screen&&!oars) {
      for(const s of sides){
        const a=s===1?.287:.258;
        basket(hull,L*a,deck(a*2),W*.48*s,.355,.6);
      }
    }
    if(!small)ropeLoop(near,.354*L,deck(.708)+.039,-.16,Math.min(.39,.156*W));
    return parentBoat;
  };
})();
