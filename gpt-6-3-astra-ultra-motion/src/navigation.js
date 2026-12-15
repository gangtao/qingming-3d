// 航道里程自画卷东南端起算，过虹桥后沿河湾向北。两条水路的首尾均在画外。
// The heading is a chord across several metres of hull. A long barge therefore
// starts its turn before the centre reaches a bend, and clears it stern last.
function riverTraffic(){
  const mod=(d,L)=>d-L*Math.floor(d/L);
  const ramp=(a,b,d)=>{const q=clamp((d-a)/(b-a),0,1);return q*q*(3-2*q)};
  function passage(nodes,closed=false){
    const curve=new THREE.CatmullRomCurve3(nodes.map(([x,z])=>new V3(x,0,z)),closed);
    curve.arcLengthDivisions=1200;
    const length=curve.getLength(), pts=curve.getSpacedPoints(Math.ceil(length*3));
    function at(d,out){
      const f=clamp(d/length,0,1)*(pts.length-1), i=Math.min(Math.floor(f),pts.length-2);
      return out.copy(pts[i]).lerp(pts[i+1],f-i);
    }
    function near(x,z){
      let best=Infinity,d=0;
      for(let i=0;i<pts.length;i++){
        const cost=(x-pts[i].x)**2+(z-pts[i].z)**2;
        if(cost<best){best=cost;d=i*length/(pts.length-1);}
      }
      return d;
    }
    return {length,at,near};
  }
  const main=passage([
    [208,83],[182,52],[161,36],[145,21],[130,10.5],[112,3.1],[88,2],
    [64,.9],[46,-1],[29,-3.4],[17,-3.25],[12,-3.05],[6,-4.35],
    [-1,-6.01],[-13,-6.25],[-32,-7.62],[-45,-9.12],[-56,-14.13],
    [-63.82,-22],[-66.75,-34],[-65.1,-47],[-56,-82]
  ]);
  // Small craft head downriver against the laden procession. The dogleg at
  // the bridge keeps them and their stern sweeps clear of the barge oars.
  const back=passage([
    [-64,-83],[-73,-49],[-75.1,-34],[-72.1,-20],[-64,-10],[-52,-3.61],
    [-42,.07],[-28,1.4],[-15,2.16],[-6,2.08],[1,2.36],[9,4.62],
    [18,5.12],[31,5.9],[46,7.91],[65,9.75],[87,11.18],[110,12.6],
    [126,19.04],[139,29.01],[156,43.4],[177,58],[201,85]
  ]);
  const arch=main.near(bridgeX,bridgeZ), start=main.near(17.25,-3.25);
  const speed=1.14, spacing=main.length/12, up=[];
  function sail(route,initial,v,L,kind,beam,crew,paired=false){
    const craft=moving(world,0,waterY,0,0,'boat');
    craft.drive=null;
    const state={speed:v,meters:0,turn:0,mast:0,duck:0,head:new V3()};
    const A=new V3(),B=new V3(),P=new V3();
    const reach=L*.322;
    function steer(t){
      const d=mod(initial+v*t,route.length);
      route.at(d,P);route.at(d-reach,A);route.at(d+reach,B);
      craft.position.set(P.x,waterY,P.z);
      craft.rotation.y=Math.atan2(A.z-B.z,B.x-A.x);
      state.meters=t*v;
      const ax=P.x-A.x, az=P.z-A.z, bx=B.x-P.x, bz=B.z-P.z;
      state.turn=clamp((ax*bz-az*bx)/(reach*reach),-.42,.42);
      const before=arch-d;
      // Hinge down on the approach, hold until the masthead, wheelhouse and
      // tiller have all cleared the downstream edge, then haul it up again.
      const free=ramp(4,24,before)+ramp(-15,-32,before);
      state.mast=mix(kind==='mast'?.099:.053,PI/2,free);
      state.duck=ramp(15,9,Math.abs(before));
    }
    steer(0);
    animate(craft,steer);
    boat(craft,0,0,0,0,L,{kind,beam,crew,oars:paired,sailing:state});
    if(kind==='bridge')label(craft,0,5.77,0,'虹桥漕船');
    return {craft,state,initial};
  }
  // A common through speed and spacing are measured along the channel, not
  // along the x axis. The next load can never catch the previous boat.
  const loads=[
    [20,'bridge',4.5,10,true],[14.7,'freight',3.2,4,true],[18.7,'mast',4,4,true],
    [18.8,'bridge',4.13,10,true],[13.9,'barge',3.3,4,true],[17.6,'mast',3.94,4,true],
    [19.3,'bridge',4.35,10,true],[16.1,'passenger',3.6,2],[16.9,'mast',3.88,4,true],
    [18.4,'bridge',4.07,10,true],[11.3,'rowing',2.74,4],[17.7,'mast',3.89,4,true]
  ];
  loads.forEach((spec,i)=>up.push(sail(main,start-i*spacing,speed,...spec)));
  for(let i=0;i<4;i++){
    sail(back,back.near(-23,1.7)+i*back.length/4,1.52,[8.1,9.35,8.65,9.1][i],'skiff',1.71,2);
  }

  // Mooring warps end at shore bollards. The boats have a little play but
  // cannot drift out into either fairway.
  function moor(x,z,a,L,kind,X,Z){
    const wharf=group(world,X,0,Z);
    cyl(wharf,0,-.35,0,.115,.146,1.71,0x65442f);
    cyl(wharf,0,.42,0,.155,.155,.095,0x916442);
    const tied=boat(world,x,waterY,z,a,L,{kind,crew:1,moored:true});
    for(const s of [-1,1]){
      const u=L*s*.418, sign=Math.sign((X-x)*sin(a)+(Z-z)*cos(a));
      const h=(kind==='barge'?.067:.052)*L+.051*L*.836**4*(1-.1672*s)+.09;
      const p=new V3(u,h,L*.068*sign);
      const lineEnd=new V3(X-x,.29-waterY,Z-z).applyAxisAngle(new V3(0,1,0),-a);
      const rope=k=>[mix(p.x,lineEnd.x,k),mix(p.y,lineEnd.y,k)-1.08*k*(1-k),mix(p.z,lineEnd.z,k)];
      for(let k=0;k<5;k++)rod(tied,rope(k/5),rope((k+1)/5),.023,0x715138);
    }
  }
  moor(152.1,45.85,2.414,14.1,'barge',146.2,48.8);
  moor(122,-3.57,2.788,14.3,'freight',124.1,-7.41);
  moor(100,-6.54,3.096,12.9,'barge',101.5,-10.72);
  moor(30,9.46,-.172,14.1,'freight',30.67,12.28);
  moor(-23.2,-16.05,-.105,16.2,'passenger',-25,-19.89);
  moor(-77.8,-27.75,1.855,10.78,'barge',-80.17,-29.68);

  // A team works one open reach. On release the boatmen haul the line in.
  // The team returns along the inner edge of the path, ready for the next
  // tow. Both paths are sampled by travelled distance, including the turns.
  function towpath(nodes,x,z,run,n){
    const path=passage(nodes,true), entry=main.near(x,z), period=spacing*3;
    const stride=path.length/period, phase=up[2].initial-entry;
    const pt=new V3(),lo=new V3(),hi=new V3();
    function station(t,k){
      const d=mod((speed*t+phase)*stride+k*1.31+1,path.length);
      path.at(d,pt);path.at(mod(d-.17,path.length),lo);path.at(mod(d+.17,path.length),hi);
      return Math.atan2(hi.x-lo.x,hi.z-lo.z);
    }
    function hand(t,k,out){
      const a=station(t,k);
      return out.set(pt.x+.48*sin(a),1.03,pt.z+.48*cos(a));
    }
    for(let i=0;i<n;i++){
      const walker=moving(world,0,0,0,0,'tow');
      function walk(t){
        walker.rotation.y=station(t,i);
        walker.position.copy(pt);
        walker.drive.meters=t*speed*stride;
        walker.drive.speed=speed*stride;
      }
      walk(0);
      animate(walker,walk);
      person(walker,0,0,0,0,'pull',{phase:.44*i,hat:i%3?'wrap':'bun',scale:1});
      if(i===1)label(walker,0,2.31,0,'纤夫');
      if(i<n-1){
        const grip=group(walker,0,1.03,.48), next=new V3();
        rod(grip,[0,0,0],[0,-.047,.5],.024,0x9c6e43);
        rod(grip,[0,-.047,.5],[0,0,1],.024,0x9c6e43);
        animate(grip,t=>{
          hand(t,i+1,next).sub(walker.position);
          const a=walker.rotation.y, f=next.x*sin(a)+next.z*cos(a)-.48;
          const side=next.x*cos(a)-next.z*sin(a);
          grip.rotation.y=Math.atan2(side,f);
          grip.scale.z=Math.hypot(f,side);
        });
      }
    }
    for(let i=2;i<up.length;i+=3){
      const {craft,state,initial}=up[i], rope=group(craft), end=new V3();
      craft.transit.pad=33;
      rope.rotation.order='YXZ';
      const pin=u=>[u,-2.7*u*(1-u),0];
      for(let j=0;j<12;j++)rod(rope,pin(j/12),pin((j+1)/12),.027,0x715034);
      animate(rope,t=>{
        const d=mod(initial+speed*t-entry,main.length);
        rope.cut=d>=run;
        if(rope.cut)return;
        const stretch=ramp(0,2,d)*ramp(run,run-2.3,d);
        rope.position.copy(state.head);
        hand(t,0,end).sub(craft.position).applyAxisAngle(upAxis,-craft.rotation.y).sub(state.head);
        rope.rotation.y=Math.atan2(-end.z,end.x);
        rope.rotation.z=Math.atan2(end.y,Math.hypot(end.x,end.z));
        rope.scale.set(end.length()*stretch,stretch,stretch);
      });
    }
  }
  const upAxis=new V3(0,1,0);
  towpath([[86,-12.87],[80,-13.02],[70,-13.45],[62,-14.07],[56,-14.89],
    [51,-15.63],[45,-16.61],[43.8,-16.82],[43.31,-17.58],[44.1,-18.14],
    [50,-16.93],[55,-16.02],[62,-15.19],[70,-14.68],[82,-14.23],
    [86,-14.18],[86.91,-13.55]],94,2,35,6);
  towpath([[-31,-22.35],[-39,-23.48],[-46,-25.10],[-51,-27.10],
    [-53.61,-29.61],[-55,-34.94],[-55.25,-41],[-55,-46],[-54.42,-47.93],
    [-53.46,-47.81],[-53.49,-44.58],[-53.71,-36.28],[-52.39,-30.36],
    [-49.3,-27.69],[-42,-25.48],[-34,-24.23],[-30,-23.56],[-29.23,-22.71]],
    -27.92,-7,34,4);
}
