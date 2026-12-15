// Spatial batches. A moving joint costs four texels, independent of its decoration.
const {PI,sin,cos}=Math, TAU=2*PI, clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), mix=(a,b,t)=>a+(b-a)*t;
let seed=273601;
function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
const pick=a=>a[Math.floor(rand(0,a.length))];
const stats={people:0,animals:0,vehicles:0,houses:0,boats:0,trees:0};
const world=new THREE.Object3D(), stage=new THREE.Scene(), labels=[];
const M4=THREE.Matrix4,V3=THREE.Vector3;
function group(p,x=0,y=0,z=0,yaw=0){
  const g=new THREE.Object3D();
  g.position.set(x,y,z);g.rotation.y=yaw;p.add(g);return g;
}
function detail(p,range=42){let g=group(p);g.range=range;return g}
function animate(g,action){(g.actions||(g.actions=[])).push(action);return g}
// Rigid bodies in transit share a live culling sphere with their immediate
// neighbours on the same road. The body itself is the root joint of its rig.
const travelers=[], convoys=new Map();
function moving(parent,x,y,z,yaw,tag){
  const g=group(parent,x,y,z,yaw);
  g.drive={meters:0,speed:0,slope:0};
  g.transit={g,tag,key:tag+travelers.length,pad:tag==='boat'?21:tag==='tow'?9:5};
  travelers.push(g.transit);
  return g;
}
function label(g,x,y,z,name){labels.push({g,pt:new V3(x,y,z),name})}
// At street level a roof or tree immediately in front of the eye can fill
// the entire screen. Cut it, including its nested joints, as one object.
function foreground(g,r,h,depth=0){
  const x=g.position.x,z=g.position.z,c=cos(g.rotation.y),s=sin(g.rotation.y);
  animate(g,()=>{
    let hidden=false;
    if(uniforms.pan.value===0 && distance<41){
      const f=uniforms.focus.value, eye=camera.position;
      const dx=eye.x-f.x,dz=eye.z-f.z,L=dx*dx+dz*dz;
      let t=((x-f.x)*dx+(z-f.z)*dz)/Math.max(.0001,L);
      if(depth&&t>.12){
        // Intersect the view segment with the oriented footprint of the eaves.
        const u=(f.x-x)*c-(f.z-z)*s,v=(f.x-x)*s+(f.z-z)*c;
        const du=dx*c-dz*s||1e-8,dv=dx*s+dz*c||1e-8;
        const a=(-r-u)/du,b=(r-u)/du,j=(-depth-v)/dv,k=(depth-v)/dv;
        const enter=Math.max(.12,Math.min(a,b),Math.min(j,k));
        const exit=Math.min(1,Math.max(a,b),Math.max(j,k));
        hidden=enter<exit && mix(f.y,eye.y,enter)<h+.55;
      }else if(t>.12&&t<1+r/Math.sqrt(L)){
        t=Math.min(1,t);
        hidden=Math.hypot(x-f.x-t*dx,z-f.z-t*dz)<r && mix(f.y,eye.y,t)<h;
      }
    }
    g.cut=hidden;
  });
}
function shape(g,type,data){(g.parts||(g.parts=[])).push(type,data)}
function box(g,...v){shape(g,'box',v)}
function cyl(g,...v){shape(g,'cyl',v)}
function ball(g,...v){shape(g,'ball',v)}
function rod(g,...v){shape(g,'rod',v)}
function beam(g,...v){shape(g,'beam',v)}
function quad(g,...v){shape(g,'face',v)}
function tri(g,a,b,c,k){shape(g,'face',[a,b,c,null,k])}
function line(g,...v){shape(g,'line',v)}
function shadow(g,x,y,z,rx,rz,strength=.35){
  const h=y+.018;shape(g,'shade',[[x-rx,h,z-rz],[x+rx,h,z-rz],[x+rx,h,z+rz],[x-rx,h,z+rz],strength]);
}
const atlas=document.createElement('canvas'), ink=atlas.getContext('2d'), paints=new Map();
atlas.width=atlas.height=2048;
let cursor=4,rowY=4,rowH=0;
function paint(key,w,h,draw){
  if(paints.has(key))return paints.get(key);
  if(cursor+w+4>2048){cursor=4;rowY+=rowH+8;rowH=0}
  if(rowY+h+4>2048)throw Error('纹样过多 '+key);
  const tile=document.createElement('canvas');tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d');ctx.save();draw(ctx,w,h);ctx.restore();
  // Extruded border avoids bleeding from neighbouring strips at small scales.
  const u=cursor,v=rowY;
  ink.drawImage(tile,u,v);
  for(let i of [0,1]){
    ink.drawImage(tile,i*(w-1),0,1,h,u+(i?w:-4),v,4,h);
    ink.drawImage(tile,0,i*(h-1),w,1,u,v+(i?h:-4),w,4);
  }
  const val={rect:[(u+.5)/2048,1-(v+h-.5)/2048,(w-1)/2048,(h-1)/2048]};
  paints.set(key,val);cursor+=w+8;rowH=Math.max(rowH,h);return val;
}
const linen=new THREE.CanvasTexture(atlas);
linen.anisotropy=2;
const blank=[0,0,0,0], colors=new Map();
function pigment(c){
  if(c&&c.rect)return [1,1,1];
  let t=colors.get(c);if(!t){t=new THREE.Color(c).toArray();colors.set(c,t)}
  return t;
}
const bones=[], batches=[], clusters=[], units=new Map(), cells=new Map();
const tableWidth=1024, tileSpan=24;
function primitive(type,n){
  const id=type+n;
  if(!units.has(id)){
    let geo;
    if(type==='box')geo=new THREE.BoxGeometry();
    if(type==='cyl')geo=new THREE.CylinderGeometry(1,1,1,n);
    if(type==='ball')geo=new THREE.SphereGeometry(1,8,5);
    if(geo)units.set(id,geo);
  }
  return units.get(id);
}
function batch(x,y,z,type,n,range,bone){
  if(range<Infinity)range=range>48?60:32;
  const convoy=bone&&bones[bone-1].convoy;
  const cell=convoy?convoy.key:[Math.floor(x/tileSpan),Math.floor(z/tileSpan)].join('/');
  const key=[cell,type,n,range].join('/');
  let b=cells.get(key);
  if(!b){
    const geo=primitive(type,n);
    b={geo,type,range,convoy,bound:new THREE.Box3(),data:[],indices:[]};
    cells.set(key,b);
  }
  b.bound.expandByPoint(tmp.set(x,y,z));
  return b;
}
const tmp=new V3(), up=new V3(0,1,0), translation=new V3(), orient=new THREE.Quaternion(),
      angle=new THREE.Euler(), size=new V3(), matrix=new M4(), location=new V3();
function meshPart(type,v,frame,anchor,bone,range){
  if(type==='face'||type==='line'||type==='shade'){
    const seg=type==='line', shadow=type==='shade', p=seg?v[0]:v, n=seg?p.length:(p[3]?4:3);
    if(n<2)return;
    const c=seg?v[1]:v[4],tex=c.rect||blank,col=shadow?(c<0?[1,.964,.85]:[.205,.113,.06]):pigment(c);
    location.fromArray(p[0]).applyMatrix4(frame).applyMatrix4(anchor);
    if(c.surface){location.set(0,0,0);type='ground'}
    const b=batch(location.x,location.y,location.z,type,0,range,bone),start=b.data.length/10;
    for(let j=0;j<n;j++){
      tmp.fromArray(p[j]).applyMatrix4(frame);
      const u=seg?0:+(j===1||j===2),w=seg?0:+(j>1);
      b.data.push(tmp.x,tmp.y,tmp.z,col[0],col[1],col[2],bone,
        shadow?u:tex[0]+tex[2]*u,shadow?w:tex[1]+tex[3]*w,shadow?Math.abs(c):c.surface||(tex[2]>0?1:0));
      if(seg&&j)b.indices.push(start+j-1,start+j);
    }
    if(!seg){
      b.indices.push(start,start+1,start+2);
      if(n===4)b.indices.push(start+2,start+3,start);
    }
    return;
  }
  let c,n=0,params=blank;
  if(type==='rod'||type==='beam'){
    const [a,b,r]=v;
    translation.fromArray(a);tmp.fromArray(b).sub(translation);
    const len=tmp.length();if(len<.00001)return;
    translation.addScaledVector(tmp,.5);orient.setFromUnitVectors(up,tmp.multiplyScalar(1/len));
    if(type==='rod'){
      type='cyl';size.set(1,len,1);c=v[3];params=[v[4]??r,r,0,0];n=v[5]||6;
    }else{type='box';size.set(r,len,v[3]);c=v[4]}
  }else{
    const i=type==='cyl'?8:7;
    translation.fromArray(v);
    orient.setFromEuler(angle.set(v[i]||0,v[i+1]||0,v[i+2]||0));
    c=v[6];
    if(type==='cyl'){size.set(1,v[5],1);params=[v[3],v[4],0,0];n=v[7]||8}
    else size.fromArray(v,3);
  }
  if(c?.rect)params=c.rect;
  matrix.compose(translation,orient,size).premultiply(frame);
  location.setFromMatrixPosition(matrix).applyMatrix4(anchor);
  if(type==='cyl')n=n<=4?4:n<=6?6:n<=8?8:n<=12?12:20;
  const b=batch(location.x,location.y,location.z,type,n,range,bone), m=matrix.elements,col=pigment(c);
  b.data.push(m[0],m[4],m[8],m[12],m[1],m[5],m[9],m[13],m[2],m[6],m[10],m[14],
              col[0],col[1],col[2],bone,...params);
}
const identity=new M4(),smallBall=new THREE.SphereGeometry(1,5,3),zero=new V3();
function visit(g,parentFrame,anchor,bone,range,cluster){
  g.updateMatrix();
  let frame=new M4().multiplyMatrices(parentFrame,g.matrix);
  range=g.range??range;
  if(g.actions){
    if(!cluster){
      cluster={center:new V3().setFromMatrixPosition(frame),items:[]};
      if(g.transit){
        const {key,pad}=g.transit;
        if(!convoys.has(key))convoys.set(key,{key,pad,bound:new THREE.Box3(),sphere:new THREE.Sphere()});
        cluster.convoy=convoys.get(key);
      }
      clusters.push(cluster);
    }
    const joint={g,convoy:cluster.convoy,base:parentFrame,parent:bone,mat:new M4().multiplyMatrices(anchor,frame),id:bones.length+1};
    cluster.items.push(joint);bones.push(joint);
    bone=joint.id;frame=identity;anchor=joint.mat;
  }
  if(g.parts){
    for(let j=0;j<g.parts.length;j+=2)meshPart(g.parts[j],g.parts[j+1],frame,anchor,bone,range);
    g.parts=null;
  }
  for(let ch of g.children)visit(ch,frame,anchor,bone,range,cluster);
}
function compile(){
  world.updateMatrixWorld(true);
  for(let l of labels){
    l.pt.applyMatrix4(l.g.matrixWorld);
    for(let g=l.g;g;g=g.parent)if(g.transit){
      l.body=g;
      l.local=l.pt.clone().applyMatrix4(new M4().copy(g.matrixWorld).invert());
      break;
    }
  }
  visit(world,identity,identity,0,Infinity,null);
  const h=Math.ceil((bones.length+1)*4/tableWidth), floats=new Float32Array(tableWidth*h*4);
  identity.toArray(floats);
  const joints=new THREE.DataTexture(floats,tableWidth,h,THREE.RGBAFormat,THREE.FloatType);
  joints.needsUpdate=true;
  uniforms.joints.value=joints;uniforms.paletteHeight.value=h;
  for(let b of cells.values()){
    const base=b.geo, geo=base?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();
    const dat=Float32Array.from(b.data);
    if(!dat.every(Number.isFinite))throw Error('Invalid shape '+b.type+' near '+b.bound.min.toArray());
    const ib=base?new THREE.InstancedInterleavedBuffer(dat,20):new THREE.InterleavedBuffer(dat,10);
    function attr(k,n,o){geo.setAttribute(k,new THREE.InterleavedBufferAttribute(ib,n,o))}
    if(base){
      geo.setIndex(base.index);geo.setAttribute('position',base.attributes.position);geo.setAttribute('uv',base.attributes.uv);
      attr('row0',4,0);attr('row1',4,4);attr('row2',4,8);attr('tint',4,12);attr('tileRect',4,16);
      geo.instanceCount=ib.count;
    }else{
      attr('position',3,0);attr('tint',4,3);attr('st',3,7);geo.setIndex(b.indices);
    }
    const mat=surface(b.type);
    const draw=b.type==='line'?new THREE.LineSegments(geo,mat):new THREE.Mesh(geo,mat);
    draw.frustumCulled=false;stage.add(draw);
    let sphere=b.bound.getBoundingSphere(new THREE.Sphere());
    sphere.radius+=b.type==='line'?3:5.5;
    if(b.type==='ground')sphere.radius=410;
    let coarse=geo;
    if(b.type==='ball'||b.type==='cyl'){
      const proto=b.type==='ball'?smallBall:primitive('cyl',4);
      coarse=new THREE.InstancedBufferGeometry().setIndex(proto.index);
      for(let k in geo.attributes)coarse.setAttribute(k,proto.attributes[k]||geo.attributes[k]);
      coarse.instanceCount=geo.instanceCount;
    }
    batches.push({draw,geo,coarse,sphere:b.convoy?b.convoy.sphere:sphere,range:b.range,type:b.type,mat,depth:surface(b.type,true)});
    b.data=b.indices=null;
  }
  cells.clear();
  stats.travelers=travelers.length;stats.joints=bones.length;stats.batches=batches.length;
}
function motion(t,eye,all,reach){
  const tex=uniforms.joints.value;
  advanceRoads(t);
  for(let c of convoys.values())c.bound.makeEmpty();
  const limit=Math.max(146,reach)**2;
  for(let pack of clusters){
    // A traveler can enter from outside the original tile. Always advance
    // the root before deciding whether the fingers, wheels etc. are in view.
    const root=pack.items[0];
    if(pack.convoy){
      for(let act of root.g.actions)act(t);
      pack.center.copy(root.g.position);
      if(!root.g.cut)pack.convoy.bound.expandByPoint(pack.center);
    }
    const visible=all||eye.distanceToSquared(pack.center)<=limit;
    if(!visible&&!pack.convoy)continue;
    for(let j of pack.items){
      if(!visible&&!pack.visible)break;
      if(!visible){
        // Clear stale joints when several actors share the same draw call.
        tex.image.data.fill(0,j.id*16,j.id*16+16);
        continue;
      }
      if(!pack.convoy||j!==root)for(let act of j.g.actions)act(t);
      j.g.updateMatrix();
      j.mat.multiplyMatrices(j.base,j.g.matrix);
      if(j.parent)j.mat.premultiply(bones[j.parent-1].mat);
      if(j.g.cut)j.mat.scale(zero);
      j.mat.toArray(tex.image.data,j.id*16);
    }
    pack.visible=visible;
  }
  for(let c of convoys.values()){
    if(c.bound.isEmpty())c.sphere.radius=-1;
    else {c.bound.getBoundingSphere(c.sphere);c.sphere.radius+=c.pad}
  }
  for(let l of labels)if(l.body)l.pt.copy(l.local).applyMatrix4(l.body.matrix);
  tex.needsUpdate=true;
}
