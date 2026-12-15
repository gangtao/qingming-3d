// 6000 x 281 reference overview. x = (pixel - 3000) * .112.
// The river bends away behind the inns on the left. The old channel and
// country brook have separate low water marks. [x, z, bank half-width].
const waterY=-1.35, bridgeX=6, bridgeZ=-4;
const canal=[
 [202,76,17],[182,52,20],[161,37,18],[144,22,17],[130,12,16],[111,5,16],
 [87,4,15.5],[64,3,15.6],[46,1,16],[30,-2,14.8],[16,-4,13.6],
 [3,-4,13.7],[-13,-4,14.9],[-32,-5,16],[-45,-7,16],[-57,-12,15],
 [-66,-21,13.4],[-69,-34,12.5],[-67,-46,11],[-60,-72,9]
];
const brook=[[350,8,5],[322,7,5],[309,6,3.7],[299,10,3],[290,16,4.4],
 [271,19,7],[255,17,6.4],[241,21,4],[230,27,4],[219,30,3],[212,42,2.7],[222,74,3]];
const ditch=[[-159,-74,6],[-166,-36,6.4],[-175,-10,6],[-181,9,6.1],[-183,23,6.3],[-189,48,7],[-200,74,6]];
const ripples={surface:3,rect:blank}, loam={surface:2,rect:blank};
const lanes=[
 [3, [[346,3],[308,-1],[298,-2],[293,6.8],[279,4],[269,3],[256,7],[247,11],[228,14],[214,12],[201,10],[185,13],[167,9],[156,4],[150,-4],[140,-11],[122,-17],[99,-18],[76,-22],[58,-22],[36,-24],[15,-25],[-14,-24],[-34,-27],[-46,-32],[-55,-44]]],
 [2.72, [[297,1],[294,8]]], [2.7,[[287,23],[282,30],[271,40]]],
 [4.7,[[228,-39],[212,-22],[204,-9],[184,0],[164,4],[153,0],[145,-8],[120,-17],[92,-18],[77,-25],[75,-53]]],
 [3, [[199,41],[193,23],[182,13],[178,4],[174,-15]]],
 [5.4, [[20,-46],[15,-28],[14,-18]]],
 [10, [[-1,9],[-6,17],[-13,26],[-23,33],[-34,39],[-41,62]]],
 [5.7, [[37,18],[23,16],[8,15],[-6,17],[-26,16],[-45,16],[-61,13],[-77,10],[-91,7],[-101,9],[-111,18],[-116,37]]],
 [5, [[-95,-43],[-93,-19],[-99,-3],[-104,7],[-112,12]]],
 [8.2, [[-105,11],[-119,10],[-134,8],[-148,7],[-161,9],[-168,10],[-176,10]]],
 [5.2, [[-149,-52],[-149,-15],[-153,-5],[-158,9],[-166,21],[-167,41]]],
 [10.8,[[-187,10],[-196,10],[-207,9],[-221,8],[-235,6],[-250,6],[-270,4],[-286,5],[-300,8],[-320,9],[-340,9]]],
 [8.6,[[-269,-48],[-271,-24],[-271,-10],[-274,4],[-278,15],[-280,35]]],
 [4.6,[[-306,4],[-305,-11],[-302,-27],[-310,-40]]],
 [4.8,[[-228,-20],[-229,-8],[-228,7],[-233,36]]]
];
function spline(nodes,step=1){
  const curve=new THREE.CatmullRomCurve3(nodes.map(([x,z,r])=>new V3(x,r||0,z)));
  return curve.getSpacedPoints(Math.ceil(curve.getLength()/step));
}
function dryLand(){
  const paper=document.createElement('canvas');paper.width=6144;paper.height=1280;
  const c=paper.getContext('2d');c.setTransform(8,0,0,8,3072,640);
  c.fillStyle='#c8b187';c.fillRect(-384,-80,768,160);
  function path(p,color,width){
    c.beginPath();for(let v of p)c.lineTo(v.x,v.z);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  for(let i=0;i<9600;i++){
    let x=rand(-345,345),z=rand(-65,65);
    c.beginPath();c.ellipse(x,z,rand(.9,9),rand(.1,2.8),rand(-.29,.27),0,TAU);
    c.fillStyle=pick(['#7a774a21','#87855422','#eee1af20','#8b643719']);c.fill();
  }
  for(let i=0;i<44;i++){
    let x=rand(201,336),z=rand(-35,32);
    c.save();c.translate(x,z);c.rotate(rand(-.22,.13));
    let w=rand(6,25),d=rand(2,6);
    c.fillStyle=pick(['#89845655','#b597685f','#ad9c6866']);c.fillRect(0,0,w,d);
    for(let s=0;s<d;s+=.29){c.fillStyle='#68533738';c.fillRect(0,s,w,.088)}
    c.restore();
  }
  c.lineJoin=c.lineCap='round';
  for(let [w,nodes] of lanes){
    const p=spline(nodes);
    path(p,'#95754839',w+1.4);path(p,'#b49a74',w+.54);path(p,'#d9be92',w+.18);
    path(p,'#ddc59e',w*.83);
    for(let k=0;k<10;k++){
      let s=rand(-w/2,w/2),q=rand(0,TAU);
      path(p.map((v,j)=>{
        let d=p[Math.min(j+1,p.length-1)].clone().sub(p[Math.max(0,j-1)]).normalize();
        let n=s+.26*sin(j*.16+q)+rand(-.075,.075);
        return {x:v.x+n*d.z,z:v.z-n*d.x};
      }),pick(['#b78c593e','#95744628','#ffe8b751']),rand(.06,.21));
    }
  }
  for(let i=0;i<140000;i++){
    c.fillStyle=pick(['#71503439','#67553228','#ffebb64f','#8e794637']);
    c.fillRect(rand(-342,342),rand(-48,48),rand(.08,.52),rand(.045,.11));
  }
  return {c,path,paper};
}
function channel(nodes,formal,painted){
  const pts=spline(nodes,.84);
  const left=[],right=[];
  const sides=[left,right];
  for(let s=0;s<2;s++){
    let wobble=0;
    for(let i=0;i<pts.length;i++){
      const v=pts[i],d=pts[Math.max(i-1,0)].clone().sub(pts[Math.min(i+1,pts.length-1)]);
      d.y=0;d.normalize();
      wobble=wobble*.81+rand(-.24,.24);
      const r=(v.y+wobble)*(s?1:-1);
      sides[s].push(new V3(v.x+r*d.z,0,v.z-r*d.x));
    }
  }
  const all=left.concat(right.slice().reverse());
  for(let side of sides){
    painted.path(side,'#71624155',2.2);painted.path(side,'#9d805c',.67);
    let last;
    for(let i=0;i<side.length;i++){
      let v=side[i],x=v.x,z=v.z, inside=pts[i].clone();inside.y=0;inside.sub(v).normalize();
      const isPier=formal&&x>-69&&x<142&&((z<0&&x<133)||(z>0&&x<42));
      let slope=isPier?.24:rand(.7,1.9),h=rand(-.44,-.17);
      let verts=[[x,0,z],[x+inside.x*slope*.31,h,z+inside.z*slope*.31],[x+inside.x*slope,-1.48,z+inside.z*slope]];
      if(last){
        for(let k=0;k<2;k++)quad(world,last[k],verts[k],verts[k+1],last[k+1],k?pick([0x99734e,0x977652,0x84634a]):pick([0xab895d,0xb19569,0xb8976d]));
        if(isPier){
          let a=last[0],b=verts[0];
          for(let q of [-.24,-.79,-1.19])
            beam(world,[a[0]+inside.x*.22,q,a[2]+inside.z*.22],[x+inside.x*.22,q,z+inside.z*.22],.15,.18,0x775035);
          if(i%2===0&&Math.abs(x-(z>0?-2:14))>5.75)cyl(world,x+inside.x*.34,-.51,z+inside.z*.34,.106,.15,1.95,0x67442f,7);
        }else if(rand()<.44){
          for(let j=0;j<3;j++)ball(world,x+inside.x*slope+rand(-.34,.34),rand(-1.3,-.99),z+inside.z*slope+rand(-.34,.34),rand(.16,.72),rand(.12,.41),rand(.25,.69),pick([0x87775d,0xad956c,0x918260]));
        }
      }
      last=verts;
    }
  }
  for(let i=1;i<left.length;i++){
    const pt=v=>[v.x,waterY,v.z];
    quad(world,pt(left[i-1]),pt(left[i]),pt(right[i]),pt(right[i-1]),ripples);
    for(let j=0;j<5;j++){
      const r=rand(.07,.93),w=rand(.25,1.65);
      const v=left[i].clone().lerp(right[i],r);
      line(world,[[v.x-w,waterY+.012,v.z],[v.x,waterY+.015,v.z+.02],[v.x+w*.25,waterY+.01,v.z+.067]],pick([0xcfbc93,0x978e6e,0xe6d3ab]));
    }
  }
  return all.map(v=>new THREE.Vector2(v.x,v.z));
}
function terrain(){
  const p=dryLand();
  const outer=[[-384,-80],[-384,80],[384,80],[384,-80]].map(v=>new THREE.Vector2(...v));
  const holes=[channel(canal,true,p),channel(brook,false,p),channel(ditch,false,p)];
  const triangles=THREE.ShapeUtils.triangulateShape(outer,holes);
  const v=outer.concat(...holes).map(q=>[q.x,0,q.y]);
  for(let [a,b,c] of triangles)tri(world,v[a],v[b],v[c],loam);
  const landMap=new THREE.CanvasTexture(p.paper);landMap.anisotropy=4;
  uniforms.earth.value=landMap;
}
