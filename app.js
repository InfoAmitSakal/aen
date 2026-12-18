(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const canvas=$("ayin-art"), ctx=canvas.getContext("2d");
  const ids=["ayin-width","ayin-italic","rot-x","rot-y","rot-z","depth","density","phase"];
  const defaults=[100,0,0,0,0,28,100,0];
  const elements=ids.map($);
  const choices=Array.from(document.querySelectorAll("[data-mode]"));
  const reset=$("reset"),exportButton=$("export"),status=$("export-status");
  let mode="optical",raf=0;
  function changeMode(next){
    mode=next;
    choices.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
    invalidate();
  }
  function state(){
    const [w,angle,rx,ry,rz,depth,density,phase]=elements.map(el=>Number(el.value));
    const sx=w/100,sh=Math.tan(angle*Math.PI/180);
    // The phase is regenerated from shape, rotation and user texture controls.
    const flow=phase*Math.PI/180+(sx-1)*1.65+sh*1.5+
      .68*Math.sin(rx*Math.PI/180)+.68*Math.sin(ry*Math.PI/180)+.36*Math.sin(rz*Math.PI/180);
    return {sx,sh,rx,ry,rz,depth,density:density/100,flow,mode};
  }
  function draw(){
    raf=0;
    const s=state();
    elements.forEach((el,i)=>{
      const num=Number(el.value);
      $(ids[i]+"-value").textContent=(i===0||i===6?num+"%":i===5?num+" px":(num>0?"+":"")+num+"°");
    });
    const scene=window.AyinScene.prepare(s);
    const texture=window.AyinTextures.update({...s,fit:scene.fit});
    window.AyinScene.render(ctx,texture,scene,window.AyinTextures.rect,window.AyinTextures.edgeColors[mode]);
  }
  function invalidate(){if(!raf)raf=requestAnimationFrame(draw);}
  elements.forEach(el=>el.addEventListener("input",invalidate));
  choices.forEach(b=>b.addEventListener("click",()=>changeMode(b.dataset.mode)));
  reset.addEventListener("click",()=>{
    elements.forEach((el,i)=>el.value=String(defaults[i]));
    status.textContent="";changeMode("optical");
  });
  exportButton.addEventListener("click",()=>{
    if(raf)cancelAnimationFrame(raf);
    draw();exportButton.disabled=true;status.textContent="";
    canvas.toBlob(blob=>{
      exportButton.disabled=false;
      if(!blob){status.textContent="לא ניתן היה ליצור את הקובץ. נסי שוב.";return;}
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;a.download="ayin-"+mode+"-1080x1350.png";
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent="קובץ PNG נוצר בגודל 1080×1350.";
    },"image/png");
  });
  draw();
})();
