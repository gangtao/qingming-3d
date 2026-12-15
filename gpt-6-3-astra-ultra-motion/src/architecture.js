// 木作、瓦作及街市。Buildings use the same local frame as the street furniture.
// X follows the ridge, Z points out of the shop, Y=0 at the street.
const {house,gate,wall,glory,parasol,stall}=(()=>{
  const timber=0x795039, dark=0x563825, umber=0x462f25, reed=0xb38552,
        ochre=0xd4ad69, gild=0xe0c383, paper=0xe7ce99, jade=0x697a70,
        stone=0x9e8a72, oxide=0x9d5136, ash=0x685d50, ink=0x3e3028;
  const signPair=[-1,1];
  function tint(c,n){
    n=Math.round(n);
    return (clamp((c>>16)+n,0,255)<<16)|(clamp(((c>>8)&255)+n,0,255)<<8)|clamp((c&255)+n,0,255);
  }
  function css(c){return '#'+c.toString(16).padStart(6,'0')}
  function stroke(ctx,x1,y1,x2,y2,col,width=1){
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  // Each texture covers a small panel of several courses. All are drawn once.
  function roofing(kind){
    return paint('wa'+kind,256,224,(c,w,h)=>{
      const base=[0x756b5c,0x887663,0x68645b,0xb2864f][kind];
      c.fillStyle=css(base);c.fillRect(0,0,w,h);
      if(kind===3){
        for(let i=0;i<740;i++){
          let x=rand(0,w),y=rand(-.5*h,h);
          stroke(c,x,y,x+rand(-7,7),y+rand(35,.65*h),css(tint(base,rand(-42,47))),rand(.7,3.8));
        }
        for(let i=0;i<6;i++){
          const x=w*(i+.5)/6;
          stroke(c,x,0,x+1.4,h,'#47291177',3);
          stroke(c,x+2,0,x+3.5,h,'#edd48f66',2);
        }
        for(let y=12;y>0;y--)stroke(c,0,y,w,y,'rgba(55,32,19,'+(.5-y*.04)+')');
        return;
      }
      for(let x=0;x<w;x+=64){
        for(let y=h-56;y>=0;y-=56){
          const col=tint(base,rand(-9,8));
          const g=c.createLinearGradient(x,0,x+64,0);
          for(const [k,n] of [[0,-25],[.19,4],[.5,12],[.9,-14],[1,-22]]) g.addColorStop(k,css(tint(col,n)));
          c.fillStyle=g;c.fillRect(x,y,64,56);
          c.beginPath();c.moveTo(x+2,y+50);c.quadraticCurveTo(x+30,y+60,x+63,y+50);
          c.strokeStyle='#39281ccc';c.lineWidth=3;c.stroke();
          c.strokeStyle='#e5cc9d66';c.lineWidth=1;c.translate(0,-2);c.stroke();c.translate(0,2);
        }
      }
      for(let x=0;x<=w;x+=64){
        for(let y=0;y<h;y+=56){
          const g=c.createLinearGradient(x-10,0,x+10,0);
          for(const [k,n] of [[0,-42],[.12,-12],[.4,32],[.58,20],[.9,-21],[1,-46]])g.addColorStop(k,css(tint(base,n)));
          c.fillStyle=g;c.fillRect(x-10,y,20,56);
          stroke(c,x-9,y+54,x+10,y+54,'#32241acc',2);
          stroke(c,x-8,y+52,x+6,y+52,'#e5cc9d99',1);
        }
      }
      for(let i=0;i<1900;i++) {
        c.fillStyle=pick(['#3b251d22','#e1cea022']);c.fillRect(rand(0,w),rand(0,h),rand(.5,2.4),rand(1,4));
      }
    });
  }
  function brick(){
    return paint('chengzhuan',256,256,(c,w,h)=>{
      c.fillStyle='#75614c';c.fillRect(0,0,w,h);
      for(let j=0;j<10;j++)for(let i=-1;i<4;i++){
        let x=i*64+(j%2)*32,y=j*h/10;
        c.fillStyle=css(tint(0xa18c72,rand(-11,12)));c.fillRect(x+1,y+1,63,h/10-1);
        stroke(c,x+2,y+2,x+62,y+2,'#e2ceaa99',1.6);
        for(let k=0;k<18;k++){
          let sx=x+rand(0,51),sy=y+rand(1,24);
          stroke(c,sx,sy,sx+rand(2,16),sy+rand(-1,1),pick(['#422c1a17','#eddbae27']),rand(.4,1.8));
        }
      }
    });
  }
  function lattice(kind){
    return paint('gezixin'+kind,192,192,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,kind?'#33261c':'#8c6740');g.addColorStop(1,kind?'#6d4f36':'#d5b783');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      let latticeBar=(x1,y1,x2,y2)=>{
        stroke(c,x1+1,y1+2,x2+1,y2+2,'#291e19',6);
        stroke(c,x1,y1,x2,y2,kind?'#956341':'#694632',5);
        stroke(c,x1-1,y1-1,x2-1,y2-1,'#ce9e6b',1.5);
      };
      if(kind){
        for(let i=-w;i<=w;i+=48){latticeBar(i,0,i+w,h);latticeBar(i,h,i+w,0)}
        for(let y=24;y<h;y+=48)latticeBar(0,y,w,y);
      }
      for(let i=0;i<=w;i+=24)latticeBar(i,0,i,h);
      if(!kind) for(let y of [0,21,87,105,171,192])latticeBar(0,y,w,y);
    });
  }
  // Painted signs are local surfaces. Horizontal signs read from right to left.
  function lettering(text,upright,black=false){
    const len=text.length,a=Math.min(384,96*len),b=106;
    return paint('bange'+text+(upright?'v':'h')+Number(black),upright?b:a,upright?a:b,(c,w,h)=>{
      const fg=black?'#f0d598':'#402719';
      c.fillStyle=black?'#44342a':'#e1c18a';c.fillRect(0,0,w,h);
      for(let i=0;i<300;i++){
        let x=rand(0,w),y=rand(0,h);
        stroke(c,x,y,x+(upright?0:35),y+(upright?35:0),pick(['#6441231c','#ead6a21a']),rand(1,2.5));
      }
      c.strokeStyle=black?'#dfb272':'#843c2a';c.lineWidth=4;c.strokeRect(3,3,w-6,h-6);
      c.lineWidth=1.2;c.strokeRect(9,9,w-18,h-18);
      const step=(a-20)/len;
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.font=Math.floor(Math.min(84,step*.97))+'px Wen, STKaiti, serif';
      for(let i=0;i<len;i++){
        let off=10+(i+.5)*step;
        c.save();c.translate(upright?w/2:w-off,upright?off:h/2);c.rotate(rand(-.02,.02));
        c.fillText(text[i],0,1);c.restore();
      }
    });
  }
  function plaque(g,x,y,z,w,h,text,vertical=true,black=false){
    box(g,x,y,z,w+.09,h+.09,.09,dark);
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,p=z+.047;
    quad(g,[l,b,p],[r,b,p],[r,t,p],[l,t,p],lettering(text,vertical,black));
    for(let j of signPair)box(g,x,y+j*(h/2+.027),z+.011,w+.17,.055,.125,black?ochre:timber);
  }
  function wineFlag(g,x,y,z,text){
    const post=group(g,x,y,z), phase=rand(0,TAU);
    rod(post,[0,0,0],[.08,5.16,.08],.071,timber,.045);
    const fly=group(post,.08,4.6,.08,-.26);
    box(fly,.64,.03,0,1.92,.057,.062,timber);
    for(let s of signPair) box(post,.08,4.98,.08,.73,.082,.07,reed,0,-.26,s*.53);
    ball(post,.08,5.24,.08,.08,.12,.08,ochre);
    const sheet=group(fly,.77,0,0);
    animate(sheet,t=>{
      sheet.rotation.x=-.17+.18*sin(t*1.64+phase)+.07*sin(t*2.7);
      sheet.rotation.z=.05*sin(t*1.52+phase);
    });
    for(let i of [-2,-1,0,1,2]){
      let strand=group(sheet,i*.274,0,0),c=i%2?paper:0x575d58;
      animate(strand,t=>strand.rotation.x=.1*sin(2.2*t+phase+i*.64));
      quad(strand,[-.138,-1.88,0],[.138,-1.88,0],[.138,0,0],[-.138,0,0],c);
      box(strand,0,-1.87,0,.275,.03,.018,timber);
      if(!i && typeof text==='string') plaque(strand,0,-.87,.021,.36,.4*Math.min(text.length,3),text);
    }
  }

  function lift(p,h){return [p[0],p[1]+h,p[2]]}
  function between(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]}
  function finial(parent,x,y,z,s,h,c){
    const p=group(parent,x,y,z,s===1?0:PI);
    p.scale.setScalar(h);
    let path=[[0,0,0],[.17,.035,0],[.25,.17,0],[.2,.33,0],[.05,.34,0]];
    for(let k=0;k<path.length-1;k++)rod(p,path[k],path[k+1],.14-k*.026,c,.114-k*.026);
    cyl(p,.09,.17,0,.073,.093,.23,tint(c,14));
    ball(p,.12,.27,0,.077,.061,.093,c);
    rod(p,[.215,.225,0],[.32,.45,0],.07,c,.01);
  }
  // A pair of curved roof slopes. For a hipped roof, each verge becomes a
  // hip rafter shared by a side slope. All the patches meet on the same curve.
  function roof(parent,y,a,b,{hip=false,thatch=false,rich=false,tower=false,plaster=paper}={}){
    const main=group(parent,0,y),fine=detail(main);
    const variety=thatch?3:tower?2:pick([0,0,1,2]);
    const texture=roofing(variety), tile=[0x71665a,0x806957,0x5a574f,0xb08554][variety];
    const height=b*(thatch?.68:tower?.46:.535);
    const rise=thatch?.04:tower?.72:rich?.48:.29;
    const ridge=hip?Math.max(a*.22,a-b*(tower?.92:.68)):a;
    const rows=Math.max(3,Math.ceil(b/.96)), thickness=thatch?.235:.146;
    const tip=thatch?.04:rich||tower?.25:.14;
    // t=0 along the ridge, 1 at the eaves. u spans the front or side.
    function point(u,t,side,s){
      const sh=height*(1-t)*(1-(thatch?.09:.36)*t);
      const rim=(1-t)*tip+t*t*rise;
      if(side)return [s*mix(ridge,a,t),sh+(1-t)*tip+t*t*rise*(.36+.64*u**4),b*t*u];
      return [mix(ridge,a,t)*u,sh+rim*u**6,s*b*t];
    }
    function slope(side,s){
      const cols=Math.max(3,Math.ceil(2*(side?b:a)/(thatch?1.36:1.04)));
      const at=(i,j)=>point(i*2/cols-1,j/rows,side,s);
      for(let i=0;i<cols;i++){
        for(let j=0;j<rows;j++){
          const l=at(i,j+1),r=at(i+1,j+1),u=at(i+1,j),v=at(i,j);
          quad(main,l,r,u,v,texture);
          // Dark boards under the eaves carry the visible ends of the rafters.
          if(j===rows-1 || (i===0||i===cols-1)&&!hip)
            quad(main,lift(l,-thickness),lift(r,-thickness),lift(u,-thickness),lift(v,-thickness),thatch?0x745333:0x50352a);
          if(!thatch&&j>0) {
            rod(fine,lift(l,.002),lift(v,.002),.029,tint(tile,14),.029,4);
          }
        }
        const l=at(i,rows),r=at(i+1,rows);
        quad(main,lift(l,-thickness),lift(r,-thickness),r,l,thatch?texture:dark);
        if(thatch){
          for(let k=0;k<16;k++){
            const p=between(l,r,k/16);
            line(fine,[p,[p[0]+rand(-.04,.04),p[1]-rand(.19,.35),p[2]+s*rand(.025,.074)]],tint(tile,rand(-40,29)));
          }
        }else{
          rod(main,lift(l,-.12),lift(r,-.12),.045,tower||rich?oxide:timber);
          line(main,[lift(l,-.08),lift(r,-.08)],ochre);
          for(let k=0;k<4;k++){
            const p=between(l,r,k/4),q=between(at(i,rows-1),at(i+1,rows-1),k/4);
            const n=side?[s*.056,0,0]:[0,0,s*.056];
            let end=[p[0]+n[0],p[1]-.019,p[2]+n[2]];
            rod(fine,end,between(p,q,.24),.061,tint(tile,10),.043);
            line(fine,[lift(end,-.022),lift(end,.011)],ink);
          }
        }
      }
    }
    for(let s of signPair){
      slope(false,s);
      if(hip)slope(true,s);
      else{
        // Plastered gables inset from the projecting verge boards.
        const x=s*(a-(thatch?.49:.58)),u=x/a;
        const p=[x,-.07,0];
        for(let k of signPair){
          const path=[];
          for(let j=0;j<=rows;j++){
            let v=point(u,j/rows,false,k);
            if(j)tri(main,p,path[j-1],v,plaster);
            path.push(v);
            if(j)beam(main,lift(path[j-1],-.083),lift(v,-.083),.124,.127,timber);
          }
        }
        box(main,x,0,0,.204,.18,b*2-.12,dark);
        box(main,x,height*.5,0,.17,height,.14,dark);
        if(!thatch)box(main,x,height*.32,0,.149,.107,b*1.12,timber);
      }
      for(let k of signPair){
        for(let j=0;j<rows;j++){
          let p=point(s,j/rows,false,k),q=point(s,(j+1)/rows,false,k);
          if(!hip)quad(main,lift(p,-thickness),lift(q,-thickness),q,p,thatch?texture:timber);
          rod(main,p,q,thatch?.095:rich||tower?.104:.077,thatch?0xa7824d:tile);
          if(!thatch){
            rod(main,lift(p,.071),lift(q,.071),.024,tint(tile,40));
            line(main,[lift(p,-.058),lift(q,-.058)],umber);
          }
        }
        if(!thatch&&(tower||rich)){
          const p=point(s,1,false,k);
          rod(main,p,[p[0]+s*.135,p[1]+.182,p[2]+k*.152],.105,tile,.057);
          ball(main,p[0]+s*.135,p[1]+.188,p[2]+k*.152,.063,.081,.064,tint(tile,18));
        }
      }
    }
    for(let i=0;i<8;i++){
      const p=point(i/4-1,0,false,1),q=point((i+1)/4-1,0,false,1);
      rod(main,p,q,thatch?.17:.123,tile);
      if(!thatch)rod(main,lift(p,.11),lift(q,.11),.044,tint(tile,26));
    }
    if(!thatch){
      for(let s of signPair)finial(main,ridge*s,height+tip+.08,0,s,tower?1.52:rich?1:.69,tile);
    }else{
      for(let i=0;i<9;i++){
        let x=(i/4-1)*ridge*.91;
        rod(main,[x,height-.16,-.38],[x,height+.17,.02],.032,timber);
        rod(main,[x,height-.16,.38],[x,height+.17,.02],.032,timber);
      }
    }
  }
  // 柱础、斗栱、勾栏
  function post(g,x,y,z,h,col=timber,r=.107){
    cyl(g,x,y+h/2,z,r*.94,r,h,col,8);
    cyl(g,x,y+.079,z,r*1.2,r*1.54,.158,stone,6);
    cyl(g,x,y+.16,z,r*1.25,r*1.25,.045,dark,6);
  }
  function bracket(g,x,y,z,size=1){
    let b=group(g,x,y,z);b.scale.setScalar(size);
    box(b,0,0,0,.28,.14,.26,oxide);
    for(let j=0;j<2;j++){
      let y=.122+.204*j,w=.64+.48*j;
      box(b,0,y,.082*j,w,.093,.143,j?reed:timber);
      box(b,0,y-.032,.116+.095*j,.118,.092,.62+.42*j,oxide);
      for(let s of signPair){
        box(b,s*w*.42,y+.091,.085*j,.132,.101,.152,ochre);
        box(b,s*w*.42,y+.165,.137+.139*j,.093,.068,.56+.27*j,timber);
      }
    }
  }
  function rail(g,x,y,z,yaw,w,h=1,rich=false){
    const p=group(g,x,y,z,yaw),count=Math.max(1,Math.round(w/1.34));
    const c=rich?oxide:timber;
    for(let i=0;i<=count;i++){
      let x=w*(i/count-.5);
      box(p,x,h/2,0,.085,h,.085,c);
      box(p,x,h+.041,0,.107,.081,.107,rich?ochre:reed);
    }
    box(p,0,h-.059,0,w+.12,.077,.101,c);
    box(p,0,h*.43,0,w,.072,.069,c);
    box(p,0,h*.12,0,w,.062,.074,c);
    if(rich){
      let f=detail(p);
      for(let i=0;i<count;i++){
        const a=w*(i/count-.5),b=a+w/count;
        for(let k=0;k<2;k++) {
          const m=mix(a,b,.25+.5*k),d=w/count*.23;
          line(f,[[m-d,h*.275,0],[m,h*.413,0],[m+d,h*.275,0],[m,h*.141,0],[m-d,h*.275,0]],gild);
        }
      }
    }
  }

  function screen(g,x,y,z,w,h,kind=0){
    const left=x-w/2,right=x+w/2;
    quad(g,[left,y,z],[right,y,z],[right,y+h,z],[left,y+h,z],lattice(kind));
    for(let v of [y,y+h])box(g,x,v,z,w+.064,.081,.098,timber);
    for(let v of [left,x,right])box(g,v,y+h/2,z,.054,h,.086,dark);
  }
  function table(g,x,y,z,w,d,h=.8){
    box(g,x,y+h-.047,z,w,.094,d,reed);
    box(g,x,y+h-.114,z,w-.08,.082,d-.062,dark);
    for(let i of signPair)for(let j of signPair)box(g,x+i*w*.403,y+h*.45,z+j*d*.385,.068,h*.91,.07,timber);
  }
  function bowl(g,x,y,z,w=.115,c=0xd8cfb4){
    cyl(g,x,y+.32*w,z,w,w*.44,w*.68,c,8);
    cyl(g,x,y+.66*w,z,w*.87,w*.84,.009,0x754a2b,8);
  }
  function jar(g,x,y,z,r,h,c){
    cyl(g,x,y+h*.29,z,r,r*.66,h*.58,c,8);
    cyl(g,x,y+h*.717,z,r*.44,r,h*.28,c,8);
    cyl(g,x,y+h*.91,z,r*.54,r*.445,h*.17,c,8);
    cyl(g,x,y+h,z,r*.386,r*.38,.012,dark,8);
  }
  function teaTable(g,x,z,pair=true){
    table(g,x,0,z,.97,.772,.747);
    shadow(g,x,0,z,.9,.6,.41);
    jar(g,x+.056,.748,z-.145,.117,.222,0x877456);
    for(let s of signPair) {
      bowl(g,x+s*.32,.748,z+.091);
      if(pair||s===1){
        table(g,x+s*.765,0,z,.372,.386,.44);
        person(g,x+s*.765,0,z,-s*PI/2+rand(-.13,.13),'sit');
      }
    }
  }
  // The tray must clear the jars as the server turns. Approach the unoccupied
  // rear edge of each table and leave a full step between the tray and the rack.
  function teaRound(g,w,d,upper,tableZ){
    const front=tableZ-1.09, gap=.247*w;
    const places=[
      {x:-gap,z:front,yaw:0,wait:2.31,serve:true},
      {x:gap,z:front,yaw:0,wait:2.04,serve:true}
    ];
    if(!upper)places.push({x:w*.193-.13,z:-d*.5+2.32,yaw:PI-.1,wait:1.51});
    if(rand()<.5)places.reverse();
    const server=group(g), drive=server.drive={meters:0,speed:0,slope:0,serve:0,pivot:0,turn:0};
    const route=[],speed=rand(.88,1.08),ramp=.32;
    let duration=0,length=0,angle=0;
    function part(from,yaw,seconds,arc=0,walk=0,serve=false){
      route.push({from,yaw,start:duration,seconds,arc,walk,serve,meters:length,pivot:angle});
      duration+=seconds;
      length+=walk;
      angle+=Math.abs(arc);
    }
    function turn(place,yaw,target){
      const delta=Math.atan2(sin(target-yaw),cos(target-yaw));
      if(Math.abs(delta)>.00001)part(place,yaw,.16+Math.abs(delta)*.341,delta);
    }
    for(let i=0;i<places.length;i++){
      const a=places[i],b=places[(i+1)%places.length];
      const dx=b.x-a.x,dz=b.z-a.z,yaw=Math.atan2(dx,dz),run=Math.hypot(dx,dz);
      part(a,a.yaw,a.wait,0,0,a.serve);
      turn(a,a.yaw,yaw);
      part(a,yaw,run/speed+ramp,0,run);
      turn(b,yaw,b.yaw);
    }
    const offset=rand(0,duration);
    const ease=u=>u*u*(3-2*u);
    animate(server,t=>{
      const laps=Math.floor((t+offset)/duration),now=t+offset-laps*duration;
      let j=0;
      while(j+1<route.length&&route[j+1].start<=now)j++;
      const leg=route[j],s=now-leg.start,remaining=leg.seconds-s,u=s/leg.seconds;
      let walk=0;
      drive.speed=0;
      if(leg.walk){
        // Integrate the constant-acceleration ramps analytically. The same
        // distance drives both the actor's position and each planted foot.
        drive.speed=speed*Math.min(1,s/ramp,remaining/ramp);
        walk=s<ramp?speed*s*s/(2*ramp):remaining<ramp?
          leg.walk-speed*remaining*remaining/(2*ramp):speed*(s-ramp*.5);
      }
      drive.meters=laps*length+leg.meters+walk;
      drive.turn=leg.arc*6*u*(1-u)/leg.seconds;
      drive.pivot=laps*angle+leg.pivot+Math.abs(leg.arc)*ease(u);
      drive.serve=leg.serve?ease(clamp((Math.min(s,remaining)-.19)/.61,0,1)):0;
      server.position.set(leg.from.x+walk*sin(leg.yaw),0,leg.from.z+walk*cos(leg.yaw));
      server.rotation.y=leg.yaw+leg.arc*ease(u);
    });
    person(server,0,0,0,0,'server',{hat:upper?'bun':'wrap',scale:1});
  }
  function goods(g,x,y,z,type){
    const p=group(g,x,y,z), f=detail(p),variants=[0xb97a50,0xd9b776,0xd1bc92,0xa45e41,0x738276];
    switch(type){
      case 'pot':
        for(let i=0;i<4;i++){
          let h=rand(.2,.46),col=pick([0xa26b47,0x697165,0xd6c6a2,0x7f523c]);
          jar(p,(i-1.5)*.407,0,-.13,.124*h+.113,h,col);
          bowl(p,(i-1.5)*.407+.08,0,.17,.118,tint(col,13));
        }
        break;
      case 'cloth':
        for(let i=0;i<3;i++){
          let col=pick(variants),x=(i-1)*.53;
          for(let j=0;j<2+(i===1);j++){
            let c=j%2?pick(variants):col,y=.083+j*.137;
            cyl(p,x,y,0,.098,.098,.533,c,8,PI/2);
            cyl(f,x,y,.268,.037,.037,.011,tint(c,-49),8,PI/2);
            for(let s of signPair)cyl(f,x,y,s*.168,.103,.103,.052,paper,8,PI/2);
          }
        }
        break;
      default:
        for(let i=-1;i<=1;i++){
          let x=i*.565,col=type==='food'?pick([paper,0xd7b16f]):pick(variants);
          cyl(p,x,.058,0,.277,.238,.112,reed,12);
          cyl(p,x,.117,0,.25,.25,.018,dark,12);
          for(let j=0;j<7;j++){
            let a=j*TAU/7;
            ball(p,x+.167*cos(a),.152,.168*sin(a),.076,.079,.078,tint(col,rand(-12,13)));
          }
          ball(p,x,.213,0,.103,.094,.098,col);
        }
    }
  }
  function parasol(parent,x,y,z,radius=1.5){
    const p=group(parent,x,y,z), f=detail(p),n=24, h=rand(1.94,2.21),r=radius;
    const c=pick([0xc79c62,0xd4b57d,0x9e7353,0xd6ba86,0xb88455,0xb59470,0xb46e4b]);
    const top=h+.34*r;
    cyl(p,0,top*.5,0,.037,.044,top,timber);
    cyl(p,0,top+.034,0,.07,.125,.084,timber);
    cyl(p,0,top+.137,0,.028,.048,.156,reed);
    cyl(p,0,h-.111,0,.076,.068,.178,reed);
    const point=(i,s)=>[r*s*cos(TAU*i/n),h+(1-s)*r*(.34+.254*s),r*s*sin(TAU*i/n)];
    for(let i=0;i<n;i++){
      let a=point(i,.5),b=point(i+1,.5),c1=point(i,1),d=point(i+1,1),col=tint(c,rand(-8,7));
      tri(p,[0,top,0],a,b,col);
      quad(p,a,c1,d,b,col);
      quad(p,lift(c1,-.052),lift(d,-.052),d,c1,tint(col,-25));
      line(p,[lift(point(i,0),.008),lift(a,.009),lift(c1,.008)],tint(c,-50));
      if(i%2===0)rod(f,[0,h-.095,0],lift(a,-.018),.012,reed,.009,4);
      rod(f,lift(a,-.013),lift(point(i,1.045),-.022),.015,timber,.012,4);
    }
    shadow(p,0,0,0,r*1.44,r*1.28,.26);
    return p;
  }
  // Bamboo lattice with a shallow sag, lashed to two pairs of uprights.
  function shadeCloth(g,x,y,z,w,d,awning){
    const p=group(g,x,y,z), col=awning?pick([paper,0xd3b17c,0xb18a60]):pick([0x92724d,0xb58957,0x96745e,0xafa17f]);
    const pitch=awning?.61:.26,h=2.13;
    for(let s of signPair){
      if(!awning)rod(p,[s*(w/2-.073),0,-d*.43],[s*(w/2-.073),h+pitch+.143,-d*.43],.036,timber,.027);
      rod(p,[s*(w/2-.061),.01,d*.433],[s*(w/2-.061),h+.127,d*.433],.042,timber,.03);
      box(p,0,h+pitch*(.5-s*.43)-.028,s*d*.43,w+.2,.067,.064,timber);
    }
    let count=Math.round(w/.31);
    const pt=(i,t)=>[w*(i/count-.5),h+pitch*(1-t)-.077*sin(t*PI),d*(t-.5)];
    for(let i=0;i<=count;i++){
      for(let j=0;j<2;j++){
        let a=pt(i,j/2),b=pt(i,(j+1)/2);
        rod(p,a,b,awning?.015:.021,awning?tint(col,-19):ochre,.016,4);
        if(i<count)quad(p,a,b,pt(i+1,(j+1)/2),pt(i+1,j/2),tint(col,rand(-7,7)));
      }
      if(i<count){
        let a=pt(i,1),b=pt(i+1,1);
        if(awning)quad(p,a,b,lift(b,-.17),lift(a,-.17),tint(col,-21));
        else{
          line(p,[pt(i,0),lift(pt(i+1,.5),.013),pt(i,1)],dark);
          line(p,[pt(i+1,0),lift(pt(i,.5),.013),pt(i+1,1)],dark);
        }
      }
    }
    for(let j=0;j<=4;j++)rod(p,pt(0,j*.25),pt(count,j*.25),.017,reed,.017,4);
  }
  function stall(parent,x,y,z,yaw,opt={}){
    const p=group(parent,x,y,z,yaw);
    table(p,0,0,.186,1.925,.77,.79);
    box(p,0,.79,.192,1.841,.023,.671,pick([0xbf995e,0x937355,0xe4c999]));
    const item=opt.goods||pick(['fruit','pot','food','cloth']);
    goods(p,0,.802,.185,item);
    if(opt.vendor!==false){
      // Leave the fan and the raised sample clear of the umbrella shaft.
      const back=(item==='pot'||item==='cloth') ? .76 : .65;
      person(p,opt.umbrella?-.114:0,0,-back,rand(-.16,.12),'vendor',{item});
    }
    if(opt.canopy)shadeCloth(p,0,0,-.144,2.185,1.84,false);
    else if(opt.umbrella)parasol(p,.615,0,-.285,1.318);
    shadow(p,0,0,0,1.46,.91,.48);
    return p;
  }

  // Facade modules all face local +Z, including the two return walls.
  function facade(parent,x,z,yaw,w,h,n,col,plaster,mode,rich,thatched){
    const p=group(parent,x,0,z,yaw),bay=w/n;
    const isOpen=mode==='open';
    const frame=mode==='back'?dark:col;
    const latticeType=rich?1:0;
    if(!isOpen) {
      if(mode==='door'){
        const center=Math.floor((n-1)*.5),opening=(center+.5)*bay-w/2;
        for(let s of signPair){
          const end=s*w/2, inEdge=opening+s*bay*.5;
          if(Math.abs(inEdge-end)>.001)box(p,(end+inEdge)*.5,h*.5,-.025,Math.abs(inEdge-end),h,.114,plaster);
          const leaf=group(p,opening+s*bay*.453,0,0,s*rand(-1.42,-.76));
          box(leaf,-s*bay*.2,1.074,0,bay*.4,2.147,.069,col);
          for(let y of [.21,1.1,1.98])box(leaf,-s*bay*.2,y,.042,bay*.391,.054,.042,dark);
          ball(leaf,-s*bay*.344,1.086,.08,.049,.045,.04,gild);
        }
        box(p,opening,h*.5+1.08,0,bay,h-2.16,.114,plaster);
      }else box(p,0,h*.5,-.03,w,h,.12,mode==='back'?tint(plaster,-23):plaster);
      box(p,0,.163,.019,w,.327,.118,mode==='back'?dark:col);
      for(let i=0;i<n;i++){
        let u=(i+.5)*bay-w/2;
        if((mode==='door'&&i===Math.floor((n-1)*.5))||mode==='back'||(thatched&&i%2))continue;
        if(mode==='side'&&!rich&&i%2)continue;
        screen(p,u,.804,.047,bay*.793,Math.min(1.344,h-1.24),latticeType);
        if(rich)box(p,u,.513,.042,bay*.812,.21,.055,frame);
      }
    }
    box(p,0,h-.084,0,w+.271,.226,.203,frame);
    box(p,0,h-.227,.049,w+.104,.053,.132,rich?ochre:timber);
    for(let i=0;i<=n;i++){
      let u=i*bay-w/2;
      // A corner post is shared by the long side and its return wall.
      if(i!==0&&i!==n||Math.abs(yaw)!==PI/2){
        post(p,u,0,0,h,frame,rich?.128:.102);
        if(isOpen)shadow(p,u,0,0,.452,.42,.34);
      }
      if(rich)bracket(p,u,h-.407,0,.811);
      else if(isOpen){
        for(let s of signPair)if(i+s>=0&&i+s<=n)
          beam(p,[u,h-.605,0],[u+s*.508,h-.142,0],.098,.102,col);
      }
    }
  }
  function floorFrame(parent,y,w,d,h,setup,upper){
    const {shop,open,rich,thatch,tea,pier,two,name,col,plaster,shore}=setup;
    const p=group(parent,0,y),n=Math.max(2,Math.round(w/2.84)),m=Math.max(1,Math.round(d/2.86));
    const half=w*.5,deep=d*.5;
    const opening=open||shop||upper;
    const base=upper?0x85634c:pier?0x977150:0xb59a78;
    box(p,0,-.11,0,w+.446,.221,d+.442,base);
    box(p,0,-.181,0,w+.55,.081,d+.523,upper?dark:pier?timber:stone);
    if(upper||pier){
      for(let i=0;i<=n*2;i++)box(p,(i/n-.999)*half,-.144,0,.123,.136,d+.736,col);
      const floor=detail(p);
      for(let j=-deep;j<deep;j+=.331)line(floor,[[-half,.007,j],[half,.007,j]],dark);
    }
    // Recessed gallery on the balcony leaves room for a continuous railing.
    const inset=upper?.469:0;
    const clearance=upper||pier;
    facade(p,0,deep-inset,0,w-2*inset,h,n,col,plaster,opening?'open':'door',rich,thatch);
    facade(p,0,-deep,PI,w-2*inset,h,n,col,plaster,shore?'open':'back',false,thatch);
    for(let s of signPair)facade(p,s*(half-inset),-.5*inset,s*PI/2,d-inset,h,m,col,plaster,
      upper||open||pier?'open':'side',rich&&!thatch,thatch);
    if(clearance){
      for(let s of signPair)rail(p,s*(half+.145),0,0,s*PI/2,d+.29,.943,rich);
      if(upper||shore){
        rail(p,0,0,deep+.145,0,w+.28,1.033,rich);
        if(!shore)rail(p,0,0,-deep-.145,PI,w+.28,.942,rich);
      }else{
        for(let s of signPair)rail(p,s*(w*.25+.466),0,deep+.129,0,w*.5-.8,.814,false);
      }
    }
    // Exposed tie beams and vertical panels in the shaded rear of the room.
    for(let i=0;i<=n;i++){
      let xx=(i/n-.5)*(w-2*inset);
      box(p,xx,h-.043,0,.146,.174,d+.605,dark);
      if(opening&&!shore&&i!==0)screen(p,xx-(w-2*inset)/n*.5,.711,-deep+.108,(w-2*inset)/n*.77,1.389,1);
      if(opening)box(p,xx,h*.5,-deep+.103,.122,h,.114,dark);
    }
    if(opening&&!shore) {
      box(p,0,.337,-deep+.055,w-2*inset,.674,.087,col);
      box(p,0,.493,-deep+.117,w-2*inset,.065,.053,reed);
      shadow(p,0,0,-deep+.354,w*.767,.936,.31);
    }
    box(p,0,h+.014,0,w,.084,d,0x68442e);
    if(upper||tea){
      const tableZ=deep-(upper ? 1.66 : w>6.42 ? 1.084 : 1.096);
      if(w>6.42)for(let s of signPair)teaTable(p,s*w*.247,tableZ,s<0||rich);
      else teaTable(p,0,tableZ);
      const rounds=w>6.42&&d>=5.1;
      if(upper&&w>5.85){
        person(p,n%2?.182:.64,0,deep-.29,.19,'lean');
        if(rounds)teaRound(p,w,d,true,tableZ);
      }
      else if(!upper){
        const counter=d>=4.87&&w>=5;
        if(rounds)teaRound(p,w,d,false,tableZ);
        // Larger restaurants keep a second worker behind the preparation
        // counter while a server collects the tray from the opposite side.
        const attendant=counter&&(rich||!rounds);
        if(attendant)person(p,w*.193+.038,0,-deep+.806,0,'vendor',{item:'tea',scale:1.05,hat:'wrap'});
        else if(!counter)person(p,w*.193,0,-deep+.77,rand(-.18,.18),'talk');
        if(counter){
          table(p,w*.193,0,-deep+1.45,1.632,.684,.872);
          for(let j=0;j<3;j++)bowl(p,w*.193+(j-1)*.357,.875,-deep+(j===1&&attendant?1.322:1.526));
          jar(p,w*.193+.545,.874,-deep+1.331,.114,.226,0x726e56);
        }
      }
      if(!upper&&d>=4.87){
        table(p,-w*.19,0,-deep+.71,w*.39,.76,.872);
        for(let i=0;i<3;i++)jar(p,-w*.19+(i-1)*.47,.876,-deep+.711,.174,rand(.336,.496),pick([0x8f5436,0x5c5d47,0x775337]));
      }
    }else if(shop){
      let counter=(.5/n-.5)*w,center=deep-.364;
      table(p,counter,0,center,Math.min(2.244,w/n*.91),.746,.842);
      const item=name&&name.includes('家')?'pot':pick(['cloth','pot','fruit','food']);
      goods(p,counter,.843,center,item);
      const back=(item==='pot'||item==='cloth') ? .942 : .836;
      person(p,counter,0,center-back,.085,'vendor',{item});
      if(w>=6.35){
        let x=-counter;
        for(let j=-1;j<=1;j++)jar(p,x+j*.584,0,center-.203,.274,rand(.531,.752),pick([0x764f32,0x65513f,0x84593a]));
        table(p,x,0,-deep+.5,w*.275,.738,.852);
        for(let j=-1;j<=1;j++)jar(p,x+j*.417,.854,-deep+.5,.142,rand(.26,.361),0x65523d);
      }
    }
    if(!upper&&name){
      const h1=Math.min(name.length*.435,1.96),x=-half+.09;
      box(p,x,h-.434,.367+deep,.112,.121,.938,col);
      for(let s of signPair)rod(p,[x+s*.18,h-.421,deep+.775],[x+s*.18,h-.666,deep+.775],.023,reed);
      plaque(p,x,h-.66-h1*.5,deep+.764,.516,h1,name);
      const board=Math.min(name.length*.555,w*.747);
      if(!two)for(let s of signPair)box(p,s*board*.382,h-.17,deep+.134,.076,.184,.227,col);
      plaque(p,0,two?h+.17:h-.399,deep+(two?.441:.226),board,.565,name,false,true);
      label(parent,0,y+(two?h*2+.596:h+.53),deep+.408,name);
    }
  }
  function house(parent,x,y,z,yaw,width,depth,opt={}){
    stats.houses++;
    const p=group(parent,x,y,z,yaw),w=width,d=depth;
    const {thatch=false,two=false,open=false,pier=false,name,tea,flag,awning}=opt;
    obstacle(x,z,w/2+.28,d/2+.28,yaw);
    if(awning)for(let s of [-1,1]){
      const u=s*(Math.min(w-.218,5.86)*.5-.061),v=d/2+1.56;
      obstacle(x+u*cos(yaw)+v*sin(yaw),z-u*sin(yaw)+v*cos(yaw),.09,.09,yaw);
    }
    foreground(p,w/2+.71,two?8.18:4.61,d/2+.8);
    const shop=!!(opt.shop||name||tea),rich=!!(opt.rich||two);
    const col=rich?pick([0x925034,0x8f4832,0x83452e]):pick([0x805039,0x72503a,0x74432e,0x825839]);
    const plaster=thatch?pick([0xb08b60,0xbf9b6f]):pick([0xe3cfa8,0xe0c496,0xdec69f,0xd3b98e,0xe2ca9f]);
    const base=pier?.928:.244, h=thatch?rand(2.355,2.492):rich?3.03:rand(2.672,2.913);
    const shore=pier&&cos(yaw)>0;
    const setup={thatch,two,open,pier,name,tea,shop,rich,col,plaster,shore};
    shadow(p,0,0,0,w*.88,d*.883,.584);
    if(pier){
      for(let i=0;i<=3;i++)for(let s of signPair){
        let x=w*(i/3-.5),z=s*d*.46;
        cyl(p,x,-.415,z,.105,.151,2.624,dark);
        beam(p,[x,-.397,z],[x,base-.103,z-s*1.021],.116,.114,reed);
      }
      for(let i=0;i<4;i++)box(p,0,base*(i+.5)*.2,(shore?-1:1)*(d*.5+.332+(3-i)*.249),1.655,base*.2,.273,reed);
    }else {
      box(p,0,.058,0,w+.17,.118,d+.725,stone);
      const fine=detail(p);
      for(let i=1;i<=w;i++){
        const x=(i-.5)-w*.5;
        line(fine,[[x,.218,d*.5+.223],[x,.119,d*.5+.223],[x,.119,d*.5+.364],[x,.024,d*.5+.364]],ash);
      }
    }
    floorFrame(p,base,w,d,h,setup,false);
    let top=base+h;
    if(two){
      const h2=2.704;
      floorFrame(p,top+.469,w+.284,d+.165,h2,setup,true);
      for(let s of signPair){
        box(p,0,top+.047,s*(d/2+.232),w+.89,.159,.218,dark);
        box(p,0,top+.111,s*(d/2+.297),w+.774,.064,.146,ochre);
        box(p,s*(w/2+.227),top+.084,0,.173,.135,d+.713,oxide);
      }
      top+=h2+.469;
    }
    const hip=opt.hip??(rich&&rand()>.48);
    roof(p,top,w*.5+(two?.805:thatch?.49:.58),d*.5+(two?.914:.773),{hip,thatch,rich,plaster});
    if(awning)shadeCloth(p,0,base,d*.5+.734,Math.min(w-.218,5.86),1.916,true);
    if(flag)wineFlag(p,w*.5-.316,0,d*.5+.986,flag);
    return p;
  }

  // The gate's opening is trabeated, as in panels 13 and 14. Courses
  // continue up battered faces and across the two square reveal walls.
  function masonry(g,columns,rows,point){
    let mat=brick();
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      let a=i/columns,b=(i+1)/columns,c=j/rows,d=(j+1)/rows;
      quad(g,point(a,c),point(b,c),point(b,d),point(a,d),mat);
    }
  }
  function wall(parent,x,y,z,yaw,length){
    let p=group(parent,x,y,z,yaw),a=length/2;
    for(let s of signPair){
      masonry(p,Math.ceil(length/2.12),4,(u,v)=>[mix(-a,a,u),v*6.6,s*(3.3-v*.722)]);
      masonry(p,3,4,(u,v)=>[s*(a-.016),v*6.6,(u*2-1)*(3.3-v*.722)]);
      box(p,0,6.611,s*2.552,length,.12,.344,0x84715c);
      box(p,0,6.452,s*2.629,length,.146,.244,stone);
      box(p,0,.176,s*3.241,length,.354,.341,0x83715d);
      rail(p,0,6.624,s*2.372,0,length,.824);
    }
    box(p,0,6.538,0,length,.124,5.152,0xaa9276);
    shadow(p,0,0,0,length*.848,5.161,.51);
    return p;
  }
  function gate(parent,x,y,z,yaw){
    stats.houses++;
    const p=group(parent,x,y,z,yaw),fine=detail(p);
    const half=7,clear=2.75,top=7.612,lintel=6.4;
    let depth=(h)=>4.6-.706*h/top;
    for(let s of signPair){
      // Large panels on either side of the passage.
      for(let k of signPair){
        masonry(p,2,5,(u,v)=>[s*mix(clear,half,u),v*top,k*depth(v*top)]);
        box(p,s*(half+clear)/2,.155,k*4.548,half-clear,.312,.293,0x81715e);
        box(p,s*(half+clear)/2,.36,k*4.523,half-clear,.087,.273,stone);
        box(p,s*2.718,3.19,k*3.874,.219,6.414,.219,0x684030);
        // Open timber leaves lie along the walls of the passage.
        box(p,s*2.701,3.069,k*2.51,.144,6.138,2.644,0x77432e);
        for(let j=0;j<9;j++){
          box(p,s*2.612,3.085,k*(1.236+j*.313),.059,6.032,.04,dark);
          if(j%2===0)for(let row=0;row<8;row++)
            ball(fine,s*2.554,.631+row*.703,k*(1.313+j*.29),.048,.059,.059,0xbd9762);
        }
      }
      masonry(p,4,5,(u,v)=>[s*half,v*top,(u*2-1)*depth(v*top)]);
      masonry(p,4,4,(u,v)=>[s*clear,v*lintel,(u*2-1)*depth(v*lintel)]);
      masonry(p,3,1,(u,v)=>{
        let h=mix(lintel,top,v);
        return [mix(-clear,clear,u),h,s*depth(h)];
      });
      // Raised stone surround, vertical bars over the lintel, cornice and rails.
      box(p,0,6.354,s*4.058,5.862,.214,.265,dark);
      for(let i=-11;i<=11;i++)box(p,i*.226,6.782,s*4.055,.076,.648,.123,timber);
      for(let k of signPair){
        box(p,k*2.84,6.803,s*4.022,.143,.804,.253,gild);
        beam(p,[k*2.76,0,s*4.62],[k*2.76,6.4,s*4.053],.154,.168,timber);
        beam(p,[k*2.887,0,s*4.62],[k*2.887,6.4,s*4.053],.084,.138,0xbb9d76);
      }
      box(p,0,7.085,s*4.012,5.809,.122,.231,gild);
      box(p,0,7.184,s*4.032,6.028,.114,.361,ash);
      box(p,0,7.525,s*3.955,14.137,.167,.171,0x8b735b);
      rail(p,0,top,s*3.836,0,13.85,.807,false);
      if(s===1)rail(p,6.939,top,0,PI/2,7.613,.802);
      else for(let k of signPair)rail(p,-6.929,top,k*2.44,PI/2,2.842,.802);
      shadow(p,s*4.47,0,0,4.49,6.21,.56);
    }
    box(p,0,6.504,0,5.568,.203,8.061,umber);
    for(let i=-3;i<=3;i++)box(p,0,6.32,i*1.153,5.612,.191,.237,dark);
    box(p,0,top-.032,0,14.214,.084,7.913,0xb59a75);
    shadow(p,0,0,0,6.91,5.594,.67);
    // Raised timber platform and exposed tiers of supporting brackets.
    const deck=8.904;
    box(p,0,8.013,0,9.951,.913,5.852,0x74503a);
    for(let k=0;k<3;k++)box(p,0,top+.095+k*.336,0,10.203,.13,6.072,k===1?reed:oxide);
    for(let s of signPair){
      for(let i=-4;i<=4;i++)bracket(p,i*1.182,8.026,s*3.011,.989);
      for(let i=-2;i<=2;i++){
        let b=group(p,s*4.985,8.016,i*1.221,s*PI/2);bracket(b,0,0,0);
      }
    }
    box(p,0,deck-.149,0,11.431,.306,7.015,oxide);
    box(p,0,deck-.224,0,11.628,.072,7.214,ochre);
    // Stairs continue from the near wall walk to the gallery.
    function flight(x0,h0,x1,h1,count){
      const step=(x1-x0)/count,rise=(h1-h0)/count;
      for(let j=0;j<count;j++)box(p,x0+(j+.5)*step,h0+(j+.5)*rise,0,step+.021,rise+.018,1.638,reed);
      for(let s of signPair){
        for(let i=0;i<3;i++){
          const v=i/2;
          box(p,mix(x0,x1,v),mix(h0,h1,v)+.418,s*.801,.115,.967,.118,oxide);
        }
        for(let dh of [-.093,.417,.818])
          beam(p,[x0,h0+dh,s*.814],[x1,h1+dh,s*.814],.113,dh<0?.217:.089,dh<0?dark:timber);
      }
    }
    flight(-9.314,6.615,-7.002,top,6);flight(-7.003,top,-5.669,deck,7);
    for(let s of signPair){
      rail(p,0,deck,s*3.395,0,11.086,1.074,true);
      rail(p,5.54*s,deck,2.143,PI/2,2.418,1.074,true);
      rail(p,5.54*s,deck,-2.143,PI/2,2.418,1.074,true);
      if(s===1)rail(p,5.54,deck,0,PI/2,1.881,1.074,true);
    }
    // Five-bay watchtower with bar windows, not an extra upper floor.
    const chamber=group(p,0,deck),h=3.637;
    box(chamber,0,h*.5,0,9.067,h,4.405,0x503424);
    for(let side=0;side<4;side++){
      const q=group(chamber,0,0,0,side*PI/2);
      let w=side%2?4.746:9.226, d=side%2?4.643:2.378, bays=side%2?3:5, bay=w/bays;
      for(let j=0;j<=bays;j++){
        let u=j*bay-w/2;
        post(q,u,0,d,h,oxide,.15);
        bracket(q,u,h-.406,d,.981);
        if(j===bays)continue;
        let a=u+bay*.5;
        bracket(q,a,h-.336,d,.796);
        if(side===3&&j===1)continue;
        box(q,a,.451,d-.061,bay-.134,.907,.097,0xac7449);
        box(q,a,2.717,d-.061,bay-.134,.421,.097,reed);
        screen(q,a,.872,d-.014,bay-.195,1.573,0);
        for(let k=-1;k<=1;k++)box(q,a+k*bay*.217,.45,d+.016,.046,.713,.074,timber);
      }
      for(let level of [.194,.735,2.439,2.905,3.286,3.624])box(q,0,level,d,w+.413,.099,.174,level<3?timber:oxide);
      for(let level of [2.519,3.125,3.558])box(q,0,level,d+.101,w+.325,.054,.082,ochre);
      box(q,0,3.646,d+.535,w+1.067,.216,.341,timber);
      for(let i=0;i<=bays*4;i++)box(q,(i/(bays*4)-.5)*(w+.834),3.719,d+.553,.127,.147,1.176,reed);
    }
    box(chamber,0,3.741,0,10.972,.201,6.426,dark);
    roof(chamber,3.885,6.431,4.292,{hip:true,rich:true,tower:true});
    return p;
  }

  // 彩楼欢门. On the quay the structure is a tall open frame of lashed
  // bamboo (tile 9). The wider city version carries a lower bank of blossoms.
  function glory(parent,x,y,z,yaw,opt={}){
    const p=group(parent,x,y,z,yaw), fine=detail(p), wide=!!opt.wide;
    const a=wide?3.15:2.216,levels=wide?2:3,base=3.156;
    const palette=[oxide,reed,jade,gild,0xaf6c4c];
    shadow(p,0,0,0,a*1.36,1.33,.35);
    for(let s of signPair){
      for(let k of signPair){
        post(p,s*(a-.258),0,k*.491,base,oxide,.125);
        box(p,s*(a-.258),base-.417,k*.491,.318,.175,.292,reed);
        box(p,s*(a-.258),base-.236,k*.491,.473,.151,.324,oxide);
        beam(p,[s*(a-.258),base-.86,k*.491],[s*(a-.886),base-.168,k*.491],.107,.083,reed);
        box(p,s*(a-.258),.315,k*.491,.303,.133,.312,ochre);
      }
      box(p,0,base-.104,.492*s,a*2,.207,.137,oxide);
      box(p,s*(a-.243),base-.08,0,.18,.21,1.51,reed);
      for(let j=0;j<4;j++){
        const x=s*(a-.27)+j*.008, z=mix(-.322,.326,j/3);
        let curtain=group(p,x,base-.167,z),phase=rand(0,TAU);
        animate(curtain,t=>curtain.rotation.z=.039*sin(1.87*t+phase));
        let q=[x*.07,-1.35*(1+j*.021),0];
        quad(curtain,[0,0,-.119],[0,0,.118],[q[0],q[1],.06],[q[0],q[1],-.06],palette[j]);
        quad(curtain,[q[0],q[1],-.06],[q[0],q[1],.06],[s*.072,-2.543,.143],[s*.072,-2.543,-.143],palette[j]);
      }
      // Woven silk knots gather the curtains.
      ball(p,s*(a-.118),1.604,.462,.135,.131,.103,ochre);
    }
    if(opt.name){
      const text=String(opt.name);
      plaque(p,-a+.251,1.689,.673,.643,Math.min(text.length*.577,1.979),text,true);
    }
    function valance(y,z,w,drop){
      const n=Math.ceil(w/.133);
      function point(i){let u=i*2/n-1;return [u*w*.5,y+.397*u**6,z]}
      for(let i=0;i<n;i++){
        const p1=point(i),p2=point(i+1);
        quad(p,lift(p1,-drop),lift(p2,-drop),p2,p1,palette[(i>>1)%5]);
        quad(p,p1,p2,lift(p2,.162),lift(p1,.162),oxide);
        line(fine,[lift(p1,-drop),lift(p1,.168)],dark);
        if(i%2===0)line(fine,[lift(p1,-drop-.122),lift(p1,-drop)],reed);
      }
      for(let j=0;j<10;j++){
        let v=point(j*n/10),q=point((j+1)*n/10);
        for(let h of [-drop,.174])rod(p,lift(v,h),lift(q,h),.035,ochre);
      }
      for(let s of signPair){
        const edge=point((s+1)*n/2);
        rod(p,edge,[s*(w/2+.096),edge[1]+.382,edge[2]],.048,timber,.029);
        ball(p,s*(w/2+.096),edge[1]+.394,edge[2],.073,.075,.068,ochre);
      }
    }
    valance(base,.713,a*2+.296,.336);
    const n=wide?14:10;
    for(let j=0;j<levels;j++){
      const y=base+.214+j*.642,r=a-j*.236;
      for(let s of signPair){
        const k=s*(.572-j*.044);
        for(let t of [0,.543,.634])box(p,0,y+t,k,2*r+.172,.063,.056,t===.543?ochre:oxide);
        for(let i=0;i<=n;i++){
          const x=(i/n*2-1)*r;
          rod(p,[x,y-.14,k],[x,y+.686,k],.032,reed,.026);
          if(i===n)continue;
          let x1=x+2*r/n;
          for(let h of [0,1])rod(p,[x,y+h*.54,k],[x1,y+(1-h)*.54,k],.019,h?reed:oxide,.019,4);
          if(wide||j===0)ball(fine,(x+x1)/2,y+.274,k+.041,.078,.082,.064,palette[(i+j)%5]);
        }
        for(let h of [0,.547])box(p,s*r,y+h,0,.065,.075,Math.abs(k)*2+.214,ochre);
        for(let t of [-1,1]){
          let x=s*r,z=t*Math.abs(k);
          rod(p,[x,y-.034,z],[x+s*.428,y+.979,z+t*.145],.037,reed,.021);
          rod(p,[x+s*.128,y+.55,z],[x+s*.428,y+.979,z+t*.145],.028,oxide,.02);
        }
      }
    }
    const crown=base+.194+levels*.642;
    if(wide)valance(crown,.578,a*2+.053,.196);
    // Peak frames and brocade rosettes.
    const peaks=wide?7:5;
    for(let i=0;i<peaks;i++){
      const u=i*2/(peaks-1)-1,x=u*(a-.536);
      const h=wide?1.19+.432*(i%2):1.413+1.022*(i%2===0);
      const k=.329;
      rod(p,[x,crown-.11,k],[x,crown+h+.31,k],.041,timber,.019);
      for(let s of signPair){
        rod(p,[x+s*.358,crown,k],[x,crown+h,k],.034,reed,.021);
        rod(p,[x+s*.262,crown,-k],[x,crown+h,k],.023,timber,.018);
      }
      for(let j=0;j<5;j++){
        let v=j/5, w=.808*(1-.8*v);
        box(p,x,crown+v*h,k,w,.045,.073,j%2?oxide:ochre);
        if(wide){
          const y1=crown+v*h+.235;
          for(let s of signPair)ball(fine,x+s*w*.225,y1,k+.11,.118,.121,.085,palette[(j+i)%5]);
        }
      }
      if(wide){
        for(let j=0;j<7;j++){
          let theta=TAU*j/7;
          ball(p,x+.198*cos(theta),crown+.52+.198*sin(theta),k+.163,.102,.103,.073,j%2?0xb95634:0xa4452e);
        }
        ball(p,x,crown+.518,k+.207,.158,.15,.116,ochre);
      }
      ball(p,x,crown+h+.17,k,.078,.093,.081,ochre);
    }
    return p;
  }
  return {house,gate,wall,glory,parasol,stall};
})();
