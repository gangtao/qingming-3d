// Pollarded willows and taller, open-branched trees. Each crown grows
// from a small number of irregular knuckles on a contoured trunk.
function tree(x,z,scale=1,willow=true){
  stats.trees++;obstacle(x,z,scale*.61,scale*.61,0);
  const root=group(world,x,0,z,rand(0,TAU));root.scale.setScalar(scale);foreground(root,3.36*scale,8.3*scale);
  const yaw=root.rotation.y;
  obstacle(x+scale*(.29*cos(yaw)+.27*sin(yaw)),z+scale*(.27*cos(yaw)-.29*sin(yaw)),
    .4*scale,.4*scale,yaw);
  const far=detail(root,66),bark=pick([0x614934,0x68513c,0x5c4938,0x655543]),dark=0x473a2c;
  const sample=(p,a,r,h)=>[p[0]+cos(a)*r,p[1]+h,p[2]+sin(a)*r];
  const s=willow?1:.73;
  const pts=[[0,-.11,0],[.21,.72,.12],[.31,1.23,.29],[.13,1.96,.19],[-.22,2.68,.03],[-.36,3.24,-.07]];
  const widths=[.65,.466,.38,.39,.29,.39];
  if(!willow)for(let i=1;i<pts.length;i++)pts[i][1]*=1.43;
  const grooves=Array.from({length:13},()=>rand(.71,1.23));
  let prev;
  pts.forEach((v,j)=>{
    let ring=grooves.map((q,i)=>sample(v,i*TAU/13+sin(j+i)*.1,widths[j]*s*q,rand(-.1,.08)));
    if(j)for(let i=0;i<13;i++){
      const n=(i+1)%13;
      quad(root,prev[i],prev[n],ring[n],ring[i],i%3?bark:0x766046);
      line(far,[prev[i],ring[i]],i%2?dark:0x806643);
    }
    prev=ring;
    if(j>1&&j<5)for(let i=0;i<4;i++){
      let u=sample(v,rand(0,TAU),s*widths[j]*.94,rand(-.17,.19));
      ball(root,...u,.116,.19,.14,bark,rand(-.48,.59));
    }
  });
  shadow(root,.2,0,0,2.5,1.94,.57);
  for(let i=0;i<9;i++){
    let a=TAU*i/9;
    const b=sample(pts[0],a,rand(.53,1),.24);
    rod(root,pts[1],b,.21,bark,.117);
    rod(root,b,sample(b,a+rand(-1,1),rand(.35,.94),-.214),.122,bark,.026);
  }
  const dense=willow?10:7;
  const leaf=pick([0x858351,0x717740,0x8d894c,0x697147]);
  function shoot(g,p,angle,w,h,n){
    let a=angle,d=p;
    const stroke=[p];
    for(let k=0;k<3;k++){
      a+=rand(-.43,.43);
      let q=sample(d,a,rand(.29,.47)*w,h*(.40-k*.067)+rand(-.109,.109));
      if(n)rod(g,d,q,(n===2?.12:.047)*(1-k*.266),bark,(n===2?.12:.047)*(.73-k*.263),5);
      else stroke.push(q);
      if(k>0&&n){
        shoot(g,q,a+rand(.36,1.2)*(k===2?1:-1),w*rand(.39,.92),h*rand(.38,.9),n-1);
        if(k===2)shoot(g,q,a-rand(.25,.96),w*rand(.46,.91),h*rand(.51,.9),n-1);
      }
      d=q;
    }
    if(!n){
      line(g,stroke,rand()>.48?bark:dark);
      if(!willow&&rand()<.65)return;
      for(let j=0;j<(willow?3:2);j++){
        let p0=stroke[j===0?2:3], ln=rand(.39,1.51);
        let a0=a+rand(-1.36,1.36);
        let q=sample(p0,a0,rand(.14,.51),rand(.17,.41)), dr=willow&&j>0;
        let r=sample(q,a0,dr?.11:.255,dr?-ln*.4:rand(.09,.28));
        let end=sample(r,a0-.3,dr?-.068:.27,dr?-ln*.63:.36);
        line(g,[p0,q,r,end],pick([0x806846,0x736342,leaf]));
        if(willow&&rand()<.64){
          for(let v of [q,r,end]){
            const b=sample(v,a0,.085,-.126);
            tri(g,v,sample(v,a0+.89,.07,-.066),b,leaf);
          }
        }
      }
    }
  }
  for(let i=0;i<dense;i++){
    let a=i*TAU/dense+rand(-.46,.32), from=pts[i%4===0?4:5];
    let joint=sample(from,a,rand(.37,.94),rand(.32,1.11));
    rod(root,from,joint,.215*s,bark,.129*s,7);ball(root,...joint,.158,.178,.143,bark);
    const crown=group(root,...joint),ph=rand(0,6);
    animate(crown,t=>{crown.rotation.z=.022*sin(1.38*t+ph)+.016*sin(t*.82+x*.24);crown.rotation.x=.024*cos(t*1.43+ph)});
    shoot(crown,[0,0,0],a,rand(1.05,2.09),willow?rand(.95,1.88):rand(.81,2.51),2);
  }
  return root;
}
function growth(x,z,s=1){
  const g=group(world,x,0,z);g.scale.setScalar(s);
  shadow(g,0,0,0,1.4,.7,.24);
  for(let i=0;i<12;i++){
    const p=rand(-1,1),q=rand(-.4,.4),h=rand(.1,.44);
    tri(g,[p-.035,0,q],[p+.042,0,q],[p+rand(-.13,.22),h,q+.18],pick([0x807e48,0xa79051,0x706238]));
  }
  if(rand()<.24)ball(g,.19,.075,0,.24,.17,.165,0x97826c);
}
function fence(x,z,X,Z,h=1){
  const count=Math.ceil(Math.hypot(x-X,z-Z)/1.8);
  for(let i=0;i<=count;i++){
    let a=mix(x,X,i/count),b=mix(z,Z,i/count);
    cyl(world,a,h*.5,b,.058,.08,h*rand(.91,1.21),0x795131,6);
    if(i===0)continue;
    for(let f of [.4,.82])rod(world,[a,f*h,b],[a-(X-x)/count,f*h,b-(Z-z)/count],.041,0x89603b);
  }
}
function haze(x,z,y){
  for(let j=0;j<10;j++){
    const puff=group(world,x,y,z),off=rand(-.32,.32);
    shape(puff,'shade',[[ -1.24,-1.3,0],[1.24,-1.3,0],[1.24,1.3,0],[-1.24,1.3,0],-.165]);
    animate(puff,t=>{
      const f=(t/8+j/10)%1;
      puff.position.set(x+f*2.55+sin(f*6+t*.77)*.33+off,y+f*5,z+sin(f*4+t)*.24);
      puff.quaternion.copy(camera.quaternion);puff.scale.setScalar((.41+f)*Math.min(1,f*16,(1-f)*7));
    });
  }
}
function birds(x,z,count=4){
  for(let j=0;j<count;j++){
    const g=group(world,x+j,10,z),off=j*.16,dy=rand(-1.2,1.16),f=rand(5,7);
    animate(g,t=>{
      const a=t*.33+off;
      g.position.set(x+12*sin(a),11+dy+1.65*sin(a*3+off),z+6*cos(a)+j);
      g.rotation.y=Math.atan2(2*cos(a),-sin(a));
    });
    ball(g,0,0,0,.068,.063,.24,0x4e3e30);
    for(let s of [-1,1]){
      const wing=group(g);
      tri(wing,[0,0,-.1],[0,0,.14],[s*.51,.102,-.09],0x534232);
      tri(wing,[s*.52,.102,-.09],[s*.31,.047,.014],[s*.72,0,-.26],0x49382b);
      animate(wing,t=>wing.rotation.z=s*(.14+.48*sin(t*f+off)));
    }
  }
}
