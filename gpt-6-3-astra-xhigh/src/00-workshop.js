'use strict';
const T=THREE, PI=Math.PI, tau=2*PI, {sin,cos,abs,sqrt,hypot,min,max,atan2}=Math;
let seed=1085;
function rnd(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
const pick=a=>a[Math.floor(rnd(0,a.length))],clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const ink=0x392c27, timber=0x815235, ochre=0xae7845, red=0x953f2b, pine=0x48645e,
  bone=0xf6ddab, plaster=0xe6c99a, straw=0xc89b58, tile=0x605951, stone=0xac9480;
const counts={people:0,animals:0,boats:0,buildings:0}, labels=[];
function shade(c,f){return (min(255,(c>>16)*f)<<16)|(min(255,(c>>8&255)*f)<<8)|min(255,(c&255)*f)}
function label(x,y,z,name){labels.push({p:new T.Vector3(x,y,z),name})}

// Static transforms are baked. Moving joints share one floating point matrix texture.
const scene=new T.Scene(), groups=[], joints=[], palette=new Float32Array(256*512*4);
const poses=new T.DataTexture(palette,256,512,T.RGBAFormat,T.FloatType);
new T.Matrix4().toArray(palette);
const angles=new T.Euler(0,0,0,'YXZ');
let frame=new T.Matrix4(), joint=0, batch, detail=0, wind=0;
function transform(x,y,z,ry=0,rx=0,rz=0,s=1,m=new T.Matrix4()){
  m.makeRotationFromEuler(angles.set(rx,ry,rz));
  if(s!==1)m.scale(new T.Vector3(s,s,s));
  return m.setPosition(x,y,z);
}
function place(x,y,z,a,build,s=1,rx=0,rz=0){
  const old=frame;
  frame=old.clone().multiply(transform(x,y,z,a,rx,rz,s));
  build();frame=old;
}
function fine(build){const old=detail;detail=1;build();detail=old}
function flutter(k,build){const old=wind;wind=k;build();wind=old}
function pivot(x,y,z,pose,build){
  const old=frame,parent=joint,id=joints.length+1;
  if(id>=32768)throw Error('joint capacity');
  const base=old.clone().multiply(new T.Matrix4().makeTranslation(x,y,z));
  const matrix=new T.Matrix4(),tmp=new T.Matrix4(),ancestor=parent?joints[parent-1].matrix:null;
  joints.push({matrix,group:batch,step(t){
    if(ancestor)matrix.multiplyMatrices(ancestor,base);else matrix.copy(base);
    const p=pose(t);
    matrix.multiply(transform(p[0],p[1],p[2],p[3],p[4],p[5],p[6],tmp)).toArray(palette,id*16);
  }});
  joint=id;frame=new T.Matrix4();build();joint=parent;frame=old;
}
function trimPalette(){
  const rows=Math.ceil((joints.length+1)/64);
  poses.image={width:256,height:rows,data:palette.subarray(0,rows*1024)};
  uniforms.matrixRows.value=rows;
}
function animate(t){
  for(const j of joints)if(j.group.active)j.step(t);
  poses.needsUpdate=true;
}

// Keep the number of draw calls independent of the number of small parts.
function chunk(x,z,r,build,cut=false){
  const old=batch;
  batch={x,z,r,cut,active:true,meshes:[],data:[0,1].map(()=>({v:[],c:[],i:[]}))};
  groups.push(batch);build();
  for(const b of batch.data){
    if(!b.i.length)continue;
    const g=new T.BufferGeometry(), buf=new T.InterleavedBuffer(new Float32Array(b.v),8);
    for(const [key,size,offset] of [['position',3,0],['pattern',3,3],['pose',2,6]])
      g.setAttribute(key,new T.InterleavedBufferAttribute(buf,size,offset));
    g.setAttribute('pigment',new T.Uint8BufferAttribute(b.c,3,true));g.setIndex(b.i);
    const obj=new T.Mesh(g,paint);obj.frustumCulled=false;
    obj.userData.fine=b===batch.data[1];scene.add(obj);batch.meshes.push(obj);
  }
  delete batch.data;batch=old;
}
function vertex(p,c,u=0,v=0,type=0){
  const b=batch.data[detail],e=frame.elements,[x,y,z]=p;
  b.v.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],
    e[2]*x+e[6]*y+e[10]*z+e[14],u,v,type,joint,wind);
  b.c.push(c>>16,c>>8&255,c&255);return b.c.length/3-1;
}
function face(a,b,c,d,col,w=1,h=1,type=0){
  const i=vertex(a,col,0,0,type);
  vertex(b,col,w,0,type);vertex(c,col,w,h,type);vertex(d,col,0,h,type);
  batch.data[detail].i.push(i,i+1,i+2,i,i+2,i+3);
}
function grid(nx,ny,get,c,w=1,h=1,type=0){
  const idx=batch.data[detail].i;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny,p=get(u,v);
    const k=vertex(p,typeof c==='function'?c(u,v):c,u*w,v*h,type);
    if(i&&j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
  }
}
function box(x,y,z,w,h,d,c,type=0){
  let i;
  for(let j=0;j<8;j++){
    let k=vertex([x+((j&1)-.5)*w,y+((j>>1&1)-.5)*h,z+((j>>2)-.5)*d],c,0,0,type);
    if(!j)i=k;
  }
  const b=batch.data[detail].i;
  for(const n of [0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,1,5,7,1,7,3,0,2,6,0,6,4])b.push(i+n);
}
function oval(x,y,z,rx,ry,rz,c,n=8,m=5){
  grid(n,m,(u,v)=>{const a=tau*u,h=PI*(v-.5);return [x+rx*cos(a)*cos(h),y+ry*sin(h),z+rz*sin(a)*cos(h)]},c);
}
function rod(a,b,r,c,r2=r,n=6,cap=true){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)||1;
  const l=hypot(dx,dz),ux=l?dz/l:1,uz=l?-dx/l:0,vx=dy*uz/len,vy=l/len,vz=-dy*ux/len;
  const buf=batch.data[detail].i;let k;
  for(let j=0;j<n;j++){
    const angle=j*tau/n,ca=cos(angle),sa=sin(angle),x=ux*ca+vx*sa,y=vy*sa,z=uz*ca+vz*sa;
    const i=vertex([a[0]+x*r,a[1]+y*r,a[2]+z*r],c);
    vertex([b[0]+x*r2,b[1]+y*r2,b[2]+z*r2],c);
    if(!j)k=i;
    const next=j+1<n?i+2:k;
    buf.push(i,next,i+1,next,next+1,i+1);
    if(cap&&j>0&&j<n-1)buf.push(k,i,next,k+1,next+1,i+1);
  }
}
function pole(x,y,z,h,r,c,r2=r,n=8){rod([x,y,z],[x,y+h,z],r,c,r2,n)}
function cord(pts,r,c,n=4){for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],r,c,r,n,false)}
function ring(x,y,z,r,t,c,n=14){
  grid(n,4,(u,v)=>[x+(r+t*cos(v*tau))*cos(u*tau),y+t*sin(v*tau),z+(r+t*cos(v*tau))*sin(u*tau)],c);
}
function shadow(x,y,z,rx,rz){
  face([x-rx,y+.018,z-rz],[x+rx,y+.018,z-rz],[x+rx,y+.018,z+rz],[x-rx,y+.018,z+rz],0x9a7751,1,1,6);
}
