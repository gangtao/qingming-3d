function start(){
  land();bridge();
  bridgeCrowd();shipping();country();quay();capital();
  trimPalette();letter();layout();home();controls();
  let last=-100;
  function loop(ms){
    if(dirty||ms-last>=32){
      if(dirty)adjust();
      draw(ms*.001,focus,d);
      if(last<0)$('loading').remove();
      last=ms;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
document.fonts.load('16px Kai','清明上河图').then(start);
