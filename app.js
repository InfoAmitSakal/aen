(() => {
  "use strict";
  const canvas = document.getElementById("ayin-art");
  const ctx = canvas.getContext("2d");
  const width = document.getElementById("ayin-width");
  const italic = document.getElementById("ayin-italic");
  const widthVal = document.getElementById("ayin-width-value");
  const italicVal = document.getElementById("ayin-italic-value");
  const reset = document.getElementById("reset");
  const exportButton = document.getElementById("export");
  const status = document.getElementById("export-status");
  // The bitmap is always exactly 1080 × 1350, irrespective of display scaling.
  const artW = 1080, artH = 1350;
  const glyph = new Path2D("M677.79,426.4c83.81,0,152,67.47,154.84,150.58v191.78c0,102.99-92.34,154.84-134.95,154.84H247.37v-154.84h169.75v-342.35h45.46v342.35h353.72c15.63-159.1-85.94-183.96-174.73-186.8h-28.41v-155.55h64.64Z");
  const BLUE = "#1700ff", WHITE = "#f6f6f0", BLACK = "#000000";
  // The two ribbons follow the custom letter. Each pair defines opposite edges.
  const rI = [
    [[613.16,426.4],[613.16,478],[613.16,534],[613.16,581.96]],
    [[613.16,581.96],[730.36,581.96],[831.93,609.66],[816.3,768.76]],
    [[816.3,768.76],[777,768.76],[737,768.76],[697.68,768.76]],
    [[697.68,768.76],[548,768.76],[398,768.76],[247.37,768.76]]
  ];
  const rO = [
    [[677.79,426.4],[761.60,426.4],[829.79,493.87],[832.63,576.98]],
    [[832.63,576.98],[832.63,640.91],[832.63,704.83],[832.63,768.76]],
    [[832.63,768.76],[832.63,871.75],[740.29,923.60],[697.68,923.60]],
    [[697.68,923.60],[548,923.60],[398,923.60],[247.37,923.60]]
  ];
  const lI = [
    [[417.12,426.4],[417.12,530],[417.12,632],[417.12,742]],
    [[417.12,742],[417.12,762],[407,768.76],[381,768.76]],
    [[381,768.76],[336,768.76],[291,768.76],[247.37,768.76]]
  ];
  const lO = [
    [[462.58,426.4],[462.58,530],[462.58,632],[462.58,742]],
    [[462.58,742],[462.58,840],[431,923.6],[365,923.6]],
    [[365,923.6],[326,923.6],[286,923.6],[247.37,923.6]]
  ];
  const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  function bez(p,t) {
    const a=1-t,b=a*a*a,c=3*a*a*t,d=3*a*t*t,e=t*t*t;
    return [b*p[0][0]+c*p[1][0]+d*p[2][0]+e*p[3][0], b*p[0][1]+c*p[1][1]+d*p[2][1]+e*p[3][1]];
  }
  function makeRibbon(a,b) {
    const data=[];
    for (let k=0;k<a.length;k++) {
      for (let j=k?1:0;j<=85;j++) data.push([bez(a[k],j/85),bez(b[k],j/85)]);
    }
    return data;
  }
  const rightR=makeRibbon(rI,rO), leftR=makeRibbon(lI,lO);
  function stripe(ribbon,u0,u1,shear,sx,fit) {
    const a=[],b=[],s=[0]; let prev=null;
    for (let i=0;i<ribbon.length;i++) {
      const p=mix(ribbon[i][0],ribbon[i][1],u0),q=mix(ribbon[i][0],ribbon[i][1],u1);
      a.push(p); b.push(q);
      const m=mix(p,q,.5);
      if (prev) {
        const dy=m[1]-prev[1],dx=(m[0]-prev[0])*sx-shear*dy;
        s.push(s[s.length-1]+fit*Math.hypot(dx,dy));
      }
      prev=m;
    }
    return {a,b,s};
  }
  function edgeAt(arr,s,d) {
    if(d<=0)return arr[0];
    const end=s.length-1;
    if(d>=s[end])return arr[end];
    let lo=0,hi=end;
    while(hi-lo>1){const k=(lo+hi)>>1; if(s[k]<d)lo=k; else hi=k;}
    return mix(arr[lo],arr[hi],(d-s[lo])/(s[hi]-s[lo]||1));
  }
  function segment(st,from,to,color) {
    const {a,b,s}=st;
    if(to-from<.01)return;
    const first=edgeAt(a,s,from),last=edgeAt(a,s,to),backLast=edgeAt(b,s,to),backFirst=edgeAt(b,s,from);
    ctx.beginPath();ctx.moveTo(first[0],first[1]);
    for(let i=1;i<s.length-1;i++)if(s[i]>from&&s[i]<to)ctx.lineTo(a[i][0],a[i][1]);
    ctx.lineTo(last[0],last[1]);ctx.lineTo(backLast[0],backLast[1]);
    for(let i=s.length-2;i>0;i--)if(s[i]>from&&s[i]<to)ctx.lineTo(b[i][0],b[i][1]);
    ctx.lineTo(backFirst[0],backFirst[1]);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
  }
  function ribbon(rib,n,sx,shear,fit,kind) {
    const spread=stripe(rib,0,1,shear,sx,fit);
    segment(spread,0,spread.s[spread.s.length-1],BLACK);
    const step=1/n;
    for(let k=0;k<n;k++){
      const u=(k+.5)*step;
      const gap=.23+.19*(.5+.5*Math.sin(2*Math.PI*(u*.95+.16)));
      const st=stripe(rib,k*step+step*gap/2,(k+1)*step-step*gap/2,shear,sx,fit);
      const end=st.s[st.s.length-1];
      segment(st,0,end,WHITE);
      // Recalculate the phase, period and blue coverage as the glyph changes.
      const period=(kind===0?51:48)*(1+.19*(sx-1)+.16*Math.abs(shear));
      const shift=(sx-1)*1.5+shear*1.8;
      const phase=period*(.70*Math.sin(u*Math.PI*3.2+shift+(kind?1.05:0))+1.55*u+shear*1.9*u+(sx-1)*.7);
      const duty=.19+.53*(.5+.5*Math.sin(u*Math.PI*2.3-1.15+shift*.42));
      const first=Math.floor(phase/period)-1, last=Math.ceil((end+phase)/period)+1;
      for(let p=first;p<=last;p++){
        const start=p*period-phase;
        const a=Math.max(0,start),b=Math.min(end,start+period*duty);
        if(b>a)segment(st,a,b,BLUE);
      }
    }
  }

  // Centre visual bounds and keep extreme combinations within the portrait.
  // The original letter measures 585.26 × 497.2 at the default setting.
  function layout(sx,shear) {
    const x0=247.37,x1=832.63,y0=426.4,y1=923.6;
    let minX=Infinity,maxX=-Infinity;
    for (const x of [x0,x1]) for (const y of [y0,y1]) {
      const px=sx*x-shear*y;
      minX=Math.min(minX,px); maxX=Math.max(maxX,px);
    }
    const fit=Math.min(1,(artW-72)/(maxX-minX));
    return {fit,midX:(maxX+minX)/2,midY:(y0+y1)/2};
  }

  let raf=0;
  function draw() {
    raf=0;
    const sx=Number(width.value)/100, angle=Number(italic.value), sh=Math.tan(angle*Math.PI/180);
    const {fit,midX,midY}=layout(sx,sh);
    widthVal.textContent=Math.round(sx*100)+"%";
    italicVal.textContent=(angle>0?"+":"")+angle+"°";
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=BLACK;ctx.fillRect(0,0,artW,artH);
    ctx.save();
    ctx.translate(artW/2,artH/2);
    ctx.scale(fit,fit);
    ctx.translate(-midX,-midY);
    ctx.transform(sx,0,-sh,1,0,0);
    ctx.clip(glyph);
    ribbon(rightR,29,sx,sh,fit,0);
    ribbon(leftR,13,sx,sh,fit,1);
    ctx.restore();
  }
  function invalidate(){if(!raf)raf=requestAnimationFrame(draw);}
  width.addEventListener("input",invalidate);
  italic.addEventListener("input",invalidate);
  reset.addEventListener("click",()=>{
    width.value="100";italic.value="0";
    status.textContent="";
    invalidate();
  });
  exportButton.addEventListener("click",()=>{
    // Render the precise current slider values, even if an animation frame is pending.
    if(raf)cancelAnimationFrame(raf);
    draw();
    exportButton.disabled=true;
    status.textContent="";
    canvas.toBlob((blob)=>{
      exportButton.disabled=false;
      if(!blob){status.textContent="לא ניתן היה ליצור את הקובץ. נסי שוב.";return;}
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;a.download="ayin-1080x1350.png";
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent="קובץ PNG נוצר בגודל 1080×1350.";
    },"image/png");
  });
  draw();
})();
