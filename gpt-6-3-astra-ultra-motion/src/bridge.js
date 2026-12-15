// 虹桥。甲、乙两排长木交织，五道横梁贯穿桥身。局部 +z 指向画中近岸。
function bridge(parent, x, y, z, yaw) {
  const b = group(parent,x,y,z,yaw), close = detail(b,66);
  const half = 16.5, rise = 5.35, edge = 4.40, sides = [-1,1];
  const level = s => rise*(1-(s/half)**2);
  const bank = s => Math.atan(2*rise*s/(half*half));
  const post = 0x714331, dark = 0x513628, rail = 0x995d3e;
  const straw = 0xc69d64, oak = 0x996a42, pale = 0xc79960;
  const planes = [0xc49664,0xc39766,0xc79a68,0xbf905c,0xc59863,0xbc8d59];

  // The two families of timbers rest on different sides of alternate crosspieces.
  const truss = [[[-16.35,-.94],[-6.05,3.87],[6.05,3.87],[16.35,-.94]],
                 [[-16.35,-1.24],[-9.65,2.33],[0,4.54],[9.65,2.33],[16.35,-1.24]]];
  for (let i=-10; i<=10; i++) {
    const path = truss[Math.abs(i)%2], a = i*.414;
    for (let j=1; j<path.length; j++) {
      const [s,h]=path[j-1], [t,k]=path[j];
      const len = Math.hypot(k-h,t-s), dz=(t-s)/len*.2, dy=(k-h)/len*.2;
      rod(b,[a,h-dy,s-dz],[a,k+dy,t+dz],.192,pick([0x81533b,oak,0x724a33]),.185,8);
    }
  }
  for (const u of sides) {
    // Mortised sill and masonry seats, well back on each bank, no pier in the channel.
    box(b,0,-.86,u*16.32,9.75,1.48,.9,0x918068);
    box(b,0,-.13,u*16.29,9.9,.19,1.05,0xb89b74);
    // At the acute corner the abutment must continue beyond the last
    // plank until the diagonal approach meets the straight river wall.
    for(let i=0;i<6;i++) {
      const len=.57+i*.6, a=-(i*.92-.135)*u;
      box(b,a,-.792,u*(16.61+len*.5),.926,1.361,len,0x927d63);
      box(b,a,-.113,u*(16.61+len*.5),.897,.167,len+.04,0xb99c73);
      if(i===5)for(let j=0;j<3;j++)
        box(b,a-.47*u,-.34-.46*j,u*(16.61+len*.5),.11,.438,len,0xa48b67);
    }
    for(let i=-4;i<=4;i++) {
      box(b,i*1.06,-.67,15.87*u,1.025,.65,.23,pick([0xa48763,0xad936c,0xa99070]));
      box(b,(i+.36)*1.06,-1.27,15.83*u,1.025,.47,.26,0x87715c);
    }
  }
  for (const [s,h] of [[-9.65,1.99],[-6.05,3.51],[0,4.14],[6.05,3.51],[9.65,1.99]]) {
    rod(b,[-4.85,h,s],[4.85,h,s],.238,post,.238,10);
    for(const u of sides) {
      rod(b,[4.851*u,h,s],[4.88*u,h,s],.197,pale,.197,10);
      cyl(close,4.886*u,h,s,.075,.075,.014,oak,10,0,0,PI/2);
      for(const dx of [-.07,0,.07]) cyl(b,(4.47+dx)*u,h,s,.259,.259,.059,straw,10,0,0,PI/2);
    }
  }

  // A continuous wearing surface made from shallow, tapered planks.
  const n=100, step=half*2/n;
  for (let i=0; i<n; i++) {
    const s=-half+step*(i+.5), a=s-.5*step, t=s+.5*step;
    const slope=bank(s), color=pick(planes);
    box(b,0,level(s)-.103,s,8.96,.18,step/cos(slope)+.009,color,slope);
    line(close,[[-4.48,level(t)+.004,t],[4.48,level(t)+.004,t]],0x825b3e);
    const x0=rand(-4.4,1.25), np=rand(1.1,3.1), g=rand(a+.04,t-.06);
    line(close,[[x0,level(g)+.005,g],[x0+np*.55,level(g)+.005,g+.012],[x0+np,level(g)+.005,g]],0xb08053);
    if(i%3===0) box(b,0,level(s)-.33,s,9.2,.28,.24,post,slope);
  }
  for (const u of sides) {
    const X=edge*u;
    for (let i=0;i<32;i++) {
      const a=mix(-half,half,i/32), t=mix(-half,half,(i+1)/32);
      const A=level(a), B=level(t), m=(a+t)/2;
      const turn=bank(m), span=Math.hypot(B-A,t-a);
      box(b,X,(A+B)/2-.35,m,.31,.69,span+.026,0xc28d57,turn);
      box(b,X+u*.041,(A+B)/2-.69,m,.313,.085,span+.035,dark,turn);
      box(b,X+u*.034,(A+B)/2-.052,m,.338,.12,span+.025,pale,turn);
      for(const f of [.19,.75]) {
        const H=mix(A,B,f), S=mix(a,t,f);
        cyl(close,X+.16*u,H-.34,S,.047,.047,.036,post,7,0,0,PI/2);
      }
      line(close,[[X+.159*u,A-.45,a],[X+.159*u,B-.45,t]],0x99623f);
    }

    // Handrail with four narrow rails and squared posts capped in dark wood.
    for (let i=0;i<=18;i++) {
      const a=mix(-half,half,i/18), A=level(a);
      box(b,X,A+.50,a,.184,1.37,.19,post);
      box(b,X,A+.16,a,.245,.32,.235,rail);
      box(b,X,A+1.16,a,.245,.085,.24,dark);
      cyl(b,X,A+1.25,a,.063,.129,.132,pale,4,0,PI/4);
      for (const h of [.29,1.065]) box(close,X+u*.102,A+h,a,.039,.06,.27,straw);
      if (i===18) break;
      const t=a+half/9, B=level(t);
      for(const h of [.15,.365,.53,.69,.86,1.068]) {
        const large = h===1.068 || h===.15;
        box(b,X,(A+B)/2+h,(a+t)/2,large?.14:.079,large?.112:.057,
          Math.hypot(B-A,t-a)+.044,h===1.068?rail:h===.15?post:oak,bank((a+t)/2));
      }
      for(const f of [.28,.72]) {
        const S=mix(a,t,f), H=mix(A,B,f);
        box(b,X+.046*u,H+.58,S,.056,.895,.065,post);
      }
    }
    // Crossed vanes and a small egret perched above the entry poles.
    for(const v of sides) {
      const pole=group(b,4.79*u,0,v*15.83,v>0?.06:PI+.06);
      cyl(pole,0,2.78,0,.053,.098,7.1,oak);
      for(const h of [.14,1.08,5.42,6.24]) cyl(pole,0,h,0,.118,.118,.119,dark);
      for (const q of sides) box(pole,.0,5.42,q*.048,1.34,.122,.064,pale,0,0,q*.54);
      cyl(pole,0,6.36,0,.19,.127,.085,post);
      const vane=group(pole,0,6.405,0,rand(-.8,.8));
      const white=0xdfcda4;
      for(const q of sides) rod(vane,[q*.07,0,0],[q*.033,.21,0],.013,dark);
      ball(vane,0,.237,0,.238,.084,.079,white);
      rod(vane,[.147,.23,0],[.226,.42,0],.055,white,.042);
      ball(vane,.24,.425,0,.082,.053,.052,white);
      rod(vane,[.29,.42,0],[.466,.391,0],.025,post,.004);
      rod(vane,[-.12,.24,0],[-.333,.30,0],.052,0x635449,.012);
      box(pole,0,.74,.02,1.03,.105,.125,post,0,0,.4*u);
    }
  }

  // People stay upright on the slope. Sedan poles, tables and moving traffic
  // have their own frames tangent to the arch.
  function plane(a,s) {
    const p=group(b,a,level(s),s);
    p.rotation.x=bank(s);
    return p;
  }
  function pedestrian(a,s,angle,role,item) {
    obstacle(x+cos(yaw)*a+sin(yaw)*s,z-sin(yaw)*a+cos(yaw)*s,.27,.27,yaw);
    const options={item};
    if(a>2&&Math.abs(s)<10&&role!=='talk'){
      // Follow the nearest upstream bow in bridge coordinates. Each
      // spectator notices it at a slightly different distance.
      const sight=cos(a*9+s*2);
      options.follow=m=>{
        let weight=0;
        for(let vessel of travelers){
          if(vessel.tag!=='boat')continue;
          const hull=vessel.g;
          if(cos(hull.rotation.y)>-.6)continue;
          const dx=hull.position.x-x,dz=hull.position.z-z;
          const approach=dx*cos(yaw)-dz*sin(yaw);
          if(approach<1.8||approach>26)continue;
          const near=clamp((approach-1.8)/4,0,1)*clamp((22+3*sight-approach)/9,0,1);
          if(near<=weight)continue;
          const along=dx*sin(yaw)+dz*cos(yaw);
          const bearing=Math.atan2(approach-a,along-s)-angle;
          weight=near;
          m.look=mix(m.look,clamp(bearing/.71,-1,1),near*.85);
          m.show=mix(m.show,.6+.4*m.reply,near*.84);
        }
      };
    }
    person(b,a,level(s),s,angle,role,options);
  }
  for (const [a,s,kind] of [[-3.54,13.45,'cloth'],[-3.46,10.72,'fruit'],[3.42,12.94,'pot'],
                            [3.47,-12.34,'food'],[-3.55,-12.4,'pot'],[-3.54,-9.46,'cloth']]) {
    const toward=-Math.sign(a)*PI/2;
    obstacle(x+cos(yaw)*a+sin(yaw)*s,z-sin(yaw)*a+cos(yaw)*s,.74,1.06,yaw,true);
    stall(plane(a,s),0,0,0,toward,{goods:kind,canopy:false,umbrella:false,vendor:false});
    pedestrian(a+Math.sign(a)*.48,s,toward,'vendor',kind);
    pedestrian(a-Math.sign(a)*.84,s+rand(-.4,.4),toward+PI,'talk');
    if(kind==='fruit'||kind==='food') parasol(b,a,level(s+.53),s+.53,1.36);
    if(kind==='pot' && s>0) {
      const awning=plane(a,s);
      for(const m of sides) for(const k of sides)
        cyl(awning,m*.73,1.09,k*1.12,.032,.05,2.18,post,6);
      for(const m of sides) {
        box(awning,m*.48,2.29,0,1.025,.055,2.55,0x97734f,0,0,-m*.265);
        for(let j=-3;j<=3;j++)
          rod(awning,[0,2.47,j*.407],[m*.985,2.206,j*.407],.028,post);
      }
    }
  }

  // Keep the riverside path just outside the projecting ends of the rails.
  for(let i of sides)for(let j of sides){
    const a=4.4*i,s=16.45*j;
    obstacle(x+cos(yaw)*a+sin(yaw)*s,z-sin(yaw)*a+cos(yaw)*s,.14,.38,yaw);
  }
  // A tight knot of onlookers above the bow on the upstream rail.
  for(const s of [-9.7,-8.84,-8.12,-6.54,-5.83,-5.08,-4.31,-2.59,-1.9,-1.19,-.45,
    .26,1.01,2.48,3.27,3.99,5.48,6.17,7.8,8.81,9.5]) {
    pedestrian(rand(3.62,4.04),s+rand(-.081,.081),PI/2+rand(-.58,.56),pick(['lean','watch','point','lean']));
  }
  for(const s of [-8.93,-6.23,-5.25,-3.14,-2.28,-1.53,1.23,2.19,3.6,4.48,6.6,8.66])
    pedestrian(rand(2.71,3.1),s,PI/2+rand(-.71,.96),pick(['watch','talk','watch','child']));
  for(const s of [-6.91,-5.44,-3.21,-1.96,.24,1.42,4.73,5.66,7.83,8.51])
    pedestrian(rand(-3.89,-3.29),s,rand(.61,2.35),pick(['talk','watch','scholar','talk']));

  return b;
}

// North approach, crown, south market and the road beyond. Both porters
// and the chair use this exact arch, in the same frame as its planking.
function bridgeTraffic(){
  const arch=s=>[bridgeX+sin(-.5)*s,bridgeZ+cos(-.5)*s];
  const path=[[17,-68],[15.2,-43],[15.23,-32],[15.13,-25],
    ...[-17.8,-16,-10,0,10,16,18.3].map(arch),
    [-6.3,17.43],[-13.4,25],[-22.9,32.7],[-31,38],[-37,46],[-42,69]];
  const grade=(x,z)=>Math.max(0,5.35*(1-(((x-bridgeX)*sin(-.5)+(z-bridgeZ)*cos(-.5))/16.5)**2));
  const outer=road(path,-1.83,-1.19,grade),north=road(path,-.64,-1.04,grade);
  const south=road(path,.64,.96,grade),inner=road(path,1.83,1.31,grade);
  north.put(...arch(2.8),'sedan');
  north.put(...arch(-7.3),'donkey',{pack:true});
  north.put(...arch(-9.28),'lead');
  north.put(-19,30,'donkey',{rider:true});
  north.put(-27,36,'barrow');
  north.put(15,-46,'horse',{rider:true});
  south.put(...arch(-2.01),'horse',{rider:true});
  south.put(...arch(.46),'lead');
  south.put(15,-32,'donkey',{pack:true});
  south.put(-14,25,'barrow');
  south.put(-35,43,'sedan');
  const gaps=(x,z)=>Math.abs(z)<21?2.57:Math.abs(z)<41?3.46:4.6;
  const room=(x,z)=>2.35+.94*clamp((Math.abs(z+4)-14)/5.1,0,1);
  const flank=(x,z)=>[-1.29,room(x,z)-1.83], middle=(x,z)=>[-.87,room(x,z)-.64];
  outer.walk(gaps,flank);inner.walk(gaps,flank);
  north.walk(gaps,middle);south.walk(gaps,middle);
}
