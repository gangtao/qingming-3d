function bridgeCrowd(){
  chunk(303,-2,23,()=>{
    for(let j of [-1,1]){
      for(let k=-16;k<=16;k+=1.08){
        if(rnd()<.14)continue;
        onBridge(k,j*3.47,()=>person(0,0,0,(j>0?0:PI)+rnd(-.67,.67),rnd()<.18?'call':'watch'));
      }
    }
    for(const z of [-2.02,-.69,.71,2.07]){
      for(let k=-16.5;k<17;k+=rnd(1.44,2.4)){
        if(abs(k)<3&&abs(z)<1||abs(k-9)<3&&abs(z)<1)continue;
        onBridge(k,z+rnd(-.14,.14),()=>person(0,0,0,(z>0?-1.57:1.57)+rnd(-.32,.32),pick(['march','march','chat','pack','lady'])));
      }
    }
    onBridge(.6,0,()=>beast(0,0,-PI/2,'horse','ride'));
    onBridge(9,0,()=>transport(0,0,PI/2,'chair'));
  });
}
