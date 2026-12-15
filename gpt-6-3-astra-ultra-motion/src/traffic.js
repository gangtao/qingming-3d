// Road coordinates are distance along a curve and signed distance across it.
// A road gives direction and bounds. Each walker chooses their own velocity.
const roads=[],obstacles=[],traffic=[];
function obstacle(x,z,w,d,yaw,stall=false){
  obstacles.push({x,z,w,d,c:cos(yaw),s:sin(yaw),stall});
}
// Intersect the road normal with oriented footprints, reserving shoulder room.
// Propagate each bottleneck forward and back so people steer before reaching it.
function pavement(line,width,step){
  const n=line.length-1, limits=[],stops=[];
  for(let i=0;i<=n;i++){
    const {x,z}=line[i],opt=typeof width==='function'?width(x,z):width;
    let [lo,hi]=Array.isArray(opt)?opt:[-opt,opt];
    const dir=line[Math.min(n,i+1)].clone().sub(line[Math.max(0,i-1)]);
    const inv=1/Math.hypot(dir.x,dir.z),nx=dir.z*inv,nz=-dir.x*inv;
    for(let o of obstacles){
      const dx=o.x-x,dz=o.z-z;
      if(Math.abs(dx)>11||Math.abs(dz)>11)continue;
      const a=dx*o.c-dz*o.s,b=dx*o.s+dz*o.c;
      const u=nx*o.c-nz*o.s||1e-7,v=nx*o.s+nz*o.c||1e-7;
      const rx=(o.w+.32)/Math.abs(u),rz=(o.d+.32)/Math.abs(v);
      const entry=Math.max(a/u-rx,b/v-rz),exit=Math.min(a/u+rx,b/v+rz);
      if(entry>exit||entry>hi+.85||exit<lo-.85)continue;
      if(o.stall&&Math.abs(dx*nz-dz*nx)<step*.5)
        stops.push({d:i*step,sign:Math.sign(dx*nx+dz*nz)});
      if(entry+exit>0)hi=Math.min(hi,Math.max(.04,entry));
      else lo=Math.max(lo,Math.min(-.04,exit));
    }
    limits.push({lo,hi});
  }
  function soften(a,b){
    a.lo=Math.max(a.lo,b.lo-step*.42);
    a.hi=Math.min(a.hi,b.hi+step*.42);
  }
  for(let i=n-1;i>=0;i--)soften(limits[i],limits[i+1]);
  for(let i=1;i<=n;i++)soften(limits[i],limits[i-1]);
  return {limits,stops};
}
function road(nodes,offset,pace,elevation=()=>0){
  const id=roads.length,reverse=pace<0, speed=Math.abs(pace);
  const curve=new THREE.CatmullRomCurve3(nodes.map(([x,z])=>new V3(x,0,z)));
  curve.arcLengthDivisions=nodes.length*64;
  const pts=curve.getSpacedPoints(Math.ceil(curve.getLength()*6)), n=pts.length-1;
  const track=[], lengths=[0], actors=[];
  for(let i=0;i<=n;i++){
    const p=pts[i], dir=pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
    const a=typeof offset==='function'?offset(p.x,p.z):offset;
    const x=p.x+dir.z*a,z=p.z-dir.x*a;
    track.push(new V3(x,elevation(x,z),z));
  }
  if(reverse)track.reverse();
  for(let i=1;i<=n;i++)lengths.push(lengths[i-1]+track[i-1].distanceTo(track[i]));
  const length=lengths[n];
  // Resample the offset path as well: inside and outside of a bend differ.
  const line=[];
  for(let i=0,j=0;i<=n;i++){
    const d=length*i/n;
    while(j<n-1&&lengths[j+1]<d)j++;
    line.push(track[j].clone().lerp(track[j+1],(d-lengths[j])/(lengths[j+1]-lengths[j])));
  }
  function at(d,out){
    const u=clamp(d*n/length,0,n), k=Math.min(n-1,Math.floor(u));
    return out.copy(line[k]).lerp(line[k+1],u-k);
  }
  function near(x,z){
    let k=0,best=Infinity;
    for(let i=0;i<=n;i++){
      const p=line[i],cost=(p.x-x)**2+(p.z-z)**2;
      if(cost<best){k=i;best=cost}
    }
    return k*length/n;
  }
  function add(d,kind,options={},side=0){
    const vehicleType=['barrow','sedan','cart','oxcart'].includes(kind);
    const animal=['horse','ox','donkey','pig','dog','camel'].includes(kind);
    const heavy=kind==='cart'||kind==='oxcart', small=kind==='pig'||kind==='dog';
    const tag=vehicleType?'vehicle':animal?'animal':'person';
    const g=moving(world,0,0,0,0,tag);
    g.transit.key='road'+id+'-'+Math.floor(d/24);
    g.transit.kind=kind;
    if(vehicleType)vehicle(g,0,0,0,0,kind,options);
    else if(animal)beast(g,0,0,0,0,kind,options);
    else person(g,0,0,0,0,kind,options);
    const [front,back]=({cart:[4.2,1.6],oxcart:[4.25,1.6],sedan:[2.18,2.18],
      barrow:[1.1,1.94],camel:[1.73,1.34],horse:[1.57,1.16],donkey:[1.34,1.05],
      ox:[1.62,1.21],dog:[.55,.47],pig:[.63,.54],porter:[.86,.88]})[kind]||[.32,.34];
    const fixed=(animal&&kind!=='dog')||vehicleType||kind==='lead';
    const radius=heavy?1.12:kind==='sedan'?.62:vehicleType?.49:small?.28:animal?.47:kind==='child'?.225:.316;
    const a={g,start:d,d,side,u:side,front,back,radius,fixed,kind,phase:rand(0,TAU),
      pace:fixed?speed:speed*rand(.79,1.23),speed,across:0,reach:heavy?1.38:vehicleType?1.53:animal&&!small?.86:.32};
    a.lane=lane;
    a.samples=[0];
    if(fixed){
      // A short chain of discs represents an entire cart, its shafts and ox.
      for(const sign of [-1,1]){
        const end=(sign<0?back:front)-radius*.74;
        if(end>.28)for(let j=1;j<=Math.ceil(end/.88);j++)a.samples.push(sign*end*j/Math.ceil(end/.88));
      }
    }
    a.index=traffic.length;
    actors.push(a);traffic.push(a);
    a.place=()=>{
      g.position.set(a.x,a.y,a.z);
      g.rotation.y=Math.atan2(a.fx,a.fz)+a.heading;
    };
    animate(g,a.place);
    return g;
  }
  function put(x,z,...args){return add(near(x,z),...args)}
  function walk(spacing,width,roles=['walk','walk','basket','woman','bundle','porter','scholar','walk','child']){
    const {limits,stops}=pavement(line,width,length/n);
    lane.limits=limits;lane.stops=stops;lane.scale=n/length;
    // Give groups of friends a shared cadence, a loose formation and gaps
    // of unequal size. Members can split to pass a cart and regroup beyond.
    const p=new V3();
    for(let d=rand(1,3);d<length-2;){
      at(d,p);
      const gap=typeof spacing==='function'?spacing(p.x,p.z):spacing;
      const size=pick([1,1,1,1,1,2,2,2,3]), family=[];
      const center=rand(-.86,.86),pace=speed*rand(.81,1.19);
      if(!actors.some(b=>b.fixed&&d>b.d-b.back-1.55&&d<b.d+b.front+1.55)){
        const together=pick([['woman','child','basket'],['walk','scholar','walk'],['woman','woman','child'],['walk','bundle','walk']]);
        for(let j=0;j<size;j++){
          const role=size>1?together[j]:pick(roles);
          const side=center+(j-(size-1)*.5)*rand(.86,1.14);
          add(d+rand(-.42,.42)-(j===2?.45:0),role,{},side);
          const a=actors[actors.length-1];
          if(size>1){a.family=family;family.push(a);a.pace=pace}
        }
      }
      d+=Math.max(1.46,gap*(size*.61+.58)*rand(.59,1.63));
    }
  }
  const lane={id,length,actors,at,near,add,put,walk,speed};
  roads.push(lane);return lane;
}

const roadAhead=new V3(),roadBehind=new V3(),roadCenter=new V3();
function locate(a){
  const {d,lane,reach:r}=a;
  const p=lane.at(d-r,roadBehind),q=lane.at(d+r,roadAhead),center=lane.at(d,roadCenter);
  const dx=q.x-p.x,dz=q.z-p.z,span=Math.hypot(dx,dz);
  a.fx=dx/span;a.fz=dz/span;
  a.x=center.x+a.fz*a.u;a.z=center.z-a.fx*a.u;
  a.y=(r>.5&&a.radius<1)?mix(center.y,(p.y+q.y)*.5,.86):center.y;
  a.g.drive.slope=(q.y-p.y)/span;
  a.vx=a.speed*a.fx+a.across*a.fz;
  a.vz=a.speed*a.fz-a.across*a.fx;
}
const streetGrid=new Array(256*64);
function cellAt(x,z){return (Math.floor(z*.25)+32)*256+Math.floor(x*.25)+128}
const neighbourCells=[-257,-256,-255,-1,0,1,255,256,257];
function around(a,speed,across,lo,hi){
  const cell=cellAt(a.x,a.z);
  let side=0,brake=0;
  for(let off of neighbourCells){
    for(let b=streetGrid[cell+off];b;b=b.link){
      if(a===b||a.fixed&&(!b.fixed||a.lane===b.lane||a.lane.id<b.lane.id))continue;
      const x=b.x-a.x,z=b.z-a.z;
      if(x*x+z*z>22)continue;
      const rx=a.fx*speed+a.fz*across-b.vx,rz=a.fz*speed-a.fx*across-b.vz;
      const vv=rx*rx+rz*rz+.001;
      // Anticipate the closest approach. Use the most exposed part of a
      // long vehicle, so the person only yields once for the whole cart.
      let worst=0,shift=0,slow=0;
      for(let along of b.samples){
        const dx=x+along*b.fx,dz=z+along*b.fz;
        const t=clamp((dx*rx+dz*rz)/vv,0,1.38);
        const px=dx-t*rx,pz=dz-t*rz;
        const r=a.radius+b.radius+(a.family&&a.family===b.family?.09:.23);
        const d2=px*px+pz*pz;
        if(d2>=r*r)continue;
        const front=dx*a.fx+dz*a.fz,lateral=dx*a.fz-dz*a.fx;
        if(front<-.12&&t<.025&&d2>.34)continue;
        const dist=Math.sqrt(d2),share=b.fixed?1:.66;
        const force=(r-dist)*share/Math.max(.23,t*.79);
        if(force<=worst)continue;
        worst=force;
        const ahead=(px*a.fx+pz*a.fz)/(dist+.001);
        const acrossPath=(px*a.fz-pz*a.fx)/(dist+.001);
        const parallel=a.fx*b.fx+a.fz*b.fz;
        let dir=Math.abs(acrossPath)>.17?-Math.sign(acrossPath):lateral<0?1:-1;
        if(parallel<-.6&&Math.abs(lateral)<.11)dir=1;
        if(dist<.53&&Math.abs(lateral)>.1)dir=-Math.sign(lateral);
        const room=dir>0?hi-a.u:a.u-lo;
        if(parallel>.78&&Math.abs(lateral)<.39&&room<.45)dir=-dir;
        const space=(dir>0?hi-a.u:a.u-lo);
        const mustWait=a.fixed||space<.155||b.fixed&&Math.abs(parallel)<.56&&front>0;
        shift=mustWait?0:dir*force*(parallel<-.6?1:Math.max(.49,Math.abs(acrossPath)));
        slow=front<0?0:mustWait?force*1.27:force*Math.max(.08,ahead,parallel>.68?.54:.08);
      }
      side+=shift;brake=Math.max(brake,slow);
    }
  }
  a.wantSpeed=Math.max(0,speed-brake);
  a.wantSide=clamp(across+side,-.82,.82);
}
function steer(a,time,dt){
  const {lane,d,phase,pace,g}=a;
  const distance=a.progress;
  // A bounded pace adjustment lets a slow family move aside, then catch
  // up after an encounter, without bunching at the end of a long session.
  const behind=time*lane.speed-distance;
  const cadence=sin(.81*time+phase)+.43*sin(1.51*time+2.33*phase);
  const slope=g.drive.slope;
  const climb=1-.36*Math.max(0,slope)-.16*Math.max(0,-slope);
  if(a.fixed){
    const wobble=a.kind==='pig'?.13:.043;
    const broad=lane.freight?clamp((Math.abs(a.x+207)-6)*.2,0,1):0;
    const drift=broad*(.32*sin(d*.21)+.17*cos(phase));
    const across=(a.side+drift+wobble*sin(d*.7+phase)-a.u)*1.65;
    const speed=pace*climb*(1+.032*cadence)+clamp(behind*.16,-.12,.16);
    around(a,speed,across,a.u-.1,a.u+.1);
    return;
  }
  const k=Math.round(d*lane.scale),bounds=lane.limits[k];
  const next=lane.limits[Math.min(lane.limits.length-1,k+6)];
  const lo=Math.max(bounds.lo,next.lo-.21),hi=Math.min(bounds.hi,next.hi+.21);
  let ideal=a.side+.43*sin(.33*d+phase)+.285*sin(.71*d+.3*phase);
  let speed=clamp(pace*(1+.085*cadence)+clamp(behind*.047,-.3,.42),.6,1.72)*climb;
  let look=0,turn=0;
  if(a.kind==='dog'){
    const scent=.5+.5*sin(1.1*time+phase+.61*sin(.57*time));
    speed*=.19+1.51*scent;
    ideal+=.71*cos(time+phase);
  }else if(a.family){
    const friends=a.family;
    const companion=a===friends[0]?friends[1]:friends[0];
    let diff=0;
    for(let b of friends)diff+=b.progress-distance;
    speed+=clamp(diff*.54/friends.length,-.45,.45);
    const sameStreet=Math.abs(companion.d-d)<3;
    if(sameStreet){
      const glance=.5+.5*sin(.89*time+friends[0].phase);
      look=clamp(companion.u-a.u,-1,1)*glance*.78;
      ideal+=clamp(companion.u-companion.side,-.36,.36)*.7;
    }
  }else if(a.kind!=='porter'){
    // Occasionally leave the stream to browse, turn to the stall and
    // resume the walk. A second visit is possible on a later trip.
    if(!a.visit&&time>a.nextVisit){
      for(let s of lane.stops){
        if(s.d-d<1.55||s.d-d>3.33||sin(phase*16+s.d*5.8+a.trip)<.43)continue;
        a.visit=s;break;
      }
    }
    if(a.visit){
      const s=a.visit,remaining=s.d-d;
      ideal=s.sign*3;
      const interest=clamp((3-remaining)*.7,0,1);
      look=interest*.66*s.sign;
      speed=Math.min(speed,Math.max(0,remaining*1.52));
      if(remaining<.13){
        if(!a.leave)a.leave=time+1.9+1.36*(1+sin(phase*6));
        turn=s.sign*1.12;
        if(time>a.leave){a.nextVisit=time+29;a.visit=null;a.leave=0}
      }
    }
  }
  a.turn=turn;
  g.drive.glance+=(look-g.drive.glance)*clamp(dt*3.9,0,1);
  const across=clamp((clamp(ideal,lo,hi)-a.u)*1.17,-.63,.63);
  around(a,speed,across,lo,hi);
}
// Last-step contact constraint. Limit closing speed inside a shoulder's
// breadth. Each pedestrian shares the correction unless the other body
// is a horse or a wagon. Keep a little freedom along the tangent to pass.
function separate(a){
  if(a.fixed)return;
  const cell=cellAt(a.x,a.z);
  for(let off of neighbourCells){
    for(let b=streetGrid[cell+off];b;b=b.link){
      if(!b.fixed&&b.index<=a.index)continue;
      const x=a.x-b.x,z=a.z-b.z;
      if(x*x+z*z>(b.fixed?23:1.7))continue;
      for(let along of b.samples){
        const dx=x-along*b.fx,dz=z-along*b.fz;
        const target=(a.radius+b.radius)*.93,d2=dx*dx+dz*dz;
        if(d2>(target+.57)**2)continue;
        const d=Math.sqrt(d2)||.001,nx=dx/d,nz=dz/d;
        const fa=nx*a.fx+nz*a.fz,sa=nx*a.fz-nz*a.fx;
        const fb=nx*b.fx+nz*b.fz,sb=nx*b.fz-nz*b.fx;
        const opening=fa*a.speed+sa*a.across-fb*b.speed-sb*b.across;
        const correction=Math.min(.98,(target-d)*4.7-opening);
        if(correction<=0)continue;
        const push=b.fixed?correction:correction*.5;
        a.speed=clamp(a.speed+fa*push,0,1.84);
        a.across=clamp(a.across+sa*push,-.89,.89);
        if(!b.fixed){
          b.speed=clamp(b.speed-fb*push,0,1.84);
          b.across=clamp(b.across-sb*push,-.89,.89);
        }
      }
    }
  }
}
function stepTraffic(time,dt){
  streetGrid.fill(null);
  for(let a of traffic){
    const cell=cellAt(a.x,a.z);
    a.link=streetGrid[cell];streetGrid[cell]=a;
  }
  for(let a of traffic)steer(a,time,dt);
  for(let a of traffic){
    a.speed+=clamp(a.wantSpeed-a.speed,-dt*2.62,dt*1.42);
    a.across+=clamp(a.wantSide-a.across,-dt*2.1,dt*2.1);
  }
  for(let a of traffic)separate(a);
  for(let a of traffic){
    const {lane,g}=a;
    // If two walkers yield to each other at a bottleneck, both take a
    // short step to their right. At a wall, step toward the open road.
    a.wait=(!a.fixed&&!a.turn&&a.speed<.22)?a.wait+dt:0;
    if(a.wait>.44){
      const bound=lane.limits[Math.round(a.d*lane.scale)];
      if(!a.escape)a.escape=bound.hi-a.u>.63||a.u-bound.lo<.63?1:-1;
      a.across=mix(a.across,a.escape*.68,clamp((a.wait-.44)*3,0,1));
      if(a.wait>1.61){a.escape*=-1;a.wait=.5}
    }else a.escape=0;
    const u=a.u,x=a.x,y=a.y,z=a.z;
    a.d+=dt*a.speed;a.progress+=dt*a.speed;
    const wrap=a.d>=lane.length;
    if(wrap){a.d-=lane.length;a.trip++}
    a.u+=a.across*dt;
    if(!a.fixed){
      const v=a.d*lane.scale,i=Math.floor(v),b=lane.limits[i],c=lane.limits[i+1]||b;
      a.u=clamp(a.u,mix(b.lo,c.lo,v-i),mix(b.hi,c.hi,v-i));
      a.across=(a.u-u)/dt;
    }
    locate(a);
    const run=wrap?dt*a.speed:Math.hypot(a.x-x,a.y-y,a.z-z);
    const angle=a.turn||Math.atan2(a.across,Math.max(.45,a.speed));
    const swivel=clamp(angle-a.heading,-dt*2.19,dt*2.19);
    a.heading+=swivel;
    g.drive.turn=swivel/dt;g.drive.pivot+=Math.abs(swivel)*(a.turn?1:0);
    g.drive.speed=run/dt;g.drive.meters+=run;
  }
}
let trafficTime=-Infinity;
function advanceRoads(t){
  if(trafficTime>t||!Number.isFinite(trafficTime)){
    // A brief pre-roll lets close neighbours choose a passing side before
    // the opening frame. Restarting the clock reproduces the same scene.
    trafficTime=-2;
    for(let a of traffic){
      a.d=a.start-2*a.pace;
      if(a.d<0)a.d+=a.lane.length;
      a.progress=-2*a.pace;a.speed=a.pace;
      const lim=a.lane.limits[Math.round(a.d*a.lane.scale)];
      a.u=a.fixed?a.side:clamp(a.side,lim.lo,lim.hi);
      a.wait=a.across=a.heading=a.trip=a.nextVisit=a.leave=a.turn=0;
      a.visit=null;
      const drive=a.g.drive;
      drive.meters=drive.glance=drive.pivot=drive.turn=0;
      locate(a);
    }
  }
  while(t-trafficTime>1e-7){
    const dt=Math.min(.08,t-trafficTime);
    stepTraffic(trafficTime,dt);trafficTime+=dt;
  }
}
function roadTraffic(){
  bridgeTraffic();cityTraffic();countryTraffic();
  stats.roads=roads.length;
  advanceRoads(0);
  for(let a of traffic)a.place();
}
