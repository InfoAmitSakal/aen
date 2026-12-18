(() => {
  "use strict";
  const X=230, Y=410, W=620, H=530, resolution=2;
  const texture=document.createElement("canvas");
  texture.width=W*resolution; texture.height=H*resolution;
  const ctx=texture.getContext("2d",{willReadFrequently:true});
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
  function ribbon(rib,n,sx,shear,fit,kind,density,flow) {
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
      const period=(kind===0?51:48)*(1+.19*(sx-1)+.16*Math.abs(shear))/density;
      const shift=(sx-1)*1.5+shear*1.8+flow;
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

  const PI=Math.PI, TAU=2*PI;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const fract=x=>x-Math.floor(x);
  const hash=(a,b)=>fract(Math.sin(a*127.1+b*311.7+57.3)*43758.5453);
  const rndPalette=["#ff8900","#ffa51f","#ffbc58","#ee3e43","#b7144b","#191b45","#062c55","#2f92c5","#b0d6cf","#ffe7d1","#f9ad9e"];
  function raster(w,h,paint){
    field.width=w;field.height=h;
    const img=fieldCtx.createImageData(w,h),data=img.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const c=paint(X+(i+.5)*W/w,Y+(j+.5)*H/h),n=(j*w+i)*4;
      data[n]=c[0];data[n+1]=c[1];data[n+2]=c[2];data[n+3]=255;
    }
    fieldCtx.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(field,X,Y,W,H);
  }
  function rays(s) {
    const grid=145/s.density,cx=535+92*Math.sin(s.flow),cy=700+55*Math.cos(s.flow);
    const count=Math.max(14,Math.round(28*s.density/2)*2);
    const red=[250,59,36],violet=[129,60,131];
    raster(930,795,(x,y)=>{
      const ix=Math.floor((x-X)/grid),iy=Math.floor((y-Y)/grid);
      const phase=Math.atan2(y-cy,x-cx)-s.flow*.32-(ix+iy)*.013;
      const stripe=Math.floor((phase/TAU+2)*count);
      return ((stripe+ix+iy)&1)?red:violet;
    });
  }
  function prism(s) {
    const tile=165/s.density;
    const shift=s.flow*.2;
    for(let i=-1;i<=Math.ceil(W/tile);i++)for(let j=-1;j<=Math.ceil(H/tile);j++){
      const x=X+i*tile,y=Y+j*tile;
      const q=(((i-j)%4)+4)%4, angle=(q*PI/2+shift);
      const cx=x+tile*(q===0||q===1?0:1),cy=y+tile*(q===0||q===3?1:0);
      let g;
      if(typeof ctx.createConicGradient==="function"){
        g=ctx.createConicGradient(angle,cx,cy);
        [[0,"#1a071d"],[.12,"#220b2a"],[.25,"#084ddf"],[.4,"#07a8ff"],[.54,"#83d5ce"],[.68,"#fbecba"],[.81,"#058af1"],[1,"#1a071d"]].forEach(([p,c])=>g.addColorStop(p,c));
      } else {
        const dx=Math.cos(angle)*tile,dy=Math.sin(angle)*tile;
        g=ctx.createLinearGradient(x+tile/2-dx,y+tile/2-dy,x+tile/2+dx,y+tile/2+dy);
        [[0,"#1a071d"],[.3,"#084ddf"],[.55,"#07a8ff"],[.8,"#83d5ce"],[1,"#fbecba"]].forEach(([p,c])=>g.addColorStop(p,c));
      }
      ctx.fillStyle=g;ctx.fillRect(x,y,tile+.6,tile+.6);
      const shadow=ctx.createRadialGradient(cx,cy,0,cx,cy,tile*.8);
      shadow.addColorStop(0,"rgba(11,4,22,.65)");shadow.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=shadow;ctx.fillRect(x,y,tile+.6,tile+.6);
    }
  }
  function mosaic(s) {
    const cx=550+100*Math.sin(s.flow*.8),cy=727+62*Math.cos(s.flow*.8);
    const dr=23/s.density,maxR=Math.max(...[[X,Y],[X+W,Y],[X,Y+H],[X+W,Y+H]].map(([x,y])=>Math.hypot(x-cx,y-cy)))+dr;
    const rgb=rndPalette.map(hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
    const rings=[];
    for(let r=0;r<maxR;r+=dr){
      const ring=rings.length,count=Math.max(10,Math.round(TAU*(r+dr*.5)/(13/s.density)));
      const rot=ring*.072+s.flow*.27,cols=[];
      for(let k=0;k<count;k++){
        const wave=.5+.5*Math.sin(TAU*k/count+rot*2.1+ring*.54+s.flow);
        const u=hash(ring,Math.floor(k/(2+Math.round(wave*4))));
        let index=Math.floor(hash(ring,k)*rgb.length);
        if((ring%9<4&&u<.88)||(u<.50&&wave>.35))index=Math.floor(hash(ring*2,k)*3);
        cols.push(rgb[index]);
      }
      rings.push({count,rot,cols});
    }
    raster(930,795,(x,y)=>{
      const dx=x-cx,dy=y-cy,r=Math.min(rings.length-1,Math.floor(Math.hypot(dx,dy)/dr)),ring=rings[r];
      const k=Math.min(ring.count-1,Math.floor(fract((Math.atan2(dy,dx)-ring.rot)/TAU)*ring.count));
      return ring.cols[k];
    });
  }
  const soft=[[18,5,40],[23,26,82],[19,138,170],[78,203,187],[255,244,193],[255,169,67],[238,48,73],[113,23,121],[35,42,150],[18,5,40]];
  const dotsPalette=[[36,36,128],[90,62,178],[166,82,140],[219,58,72],[244,104,30],[255,192,94],[255,233,196]];
  function palette(pal,u) {
    u=clamp(u,0,.999999)*(pal.length-1);const i=Math.floor(u),f=u-i;
    return pal[i].map((a,j)=>a+(pal[i+1][j]-a)*f);
  }
  const field=document.createElement("canvas"), fieldCtx=field.getContext("2d");
  function fluid(s) {
    const w=310,h=265; field.width=w; field.height=h;
    const img=fieldCtx.createImageData(w,h), a=img.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/w,y=j/h;
      const fold=y*s.density*2.65+.31*Math.sin((x*1.5+s.flow*.17)*TAU)+.13*Math.sin((x*2.5-y+s.flow*.12)*TAU);
      const line=fract(fold), ridge=.5+.5*Math.cos(line*TAU);
      const u=fract(fold*.79+x*.67+.20*Math.sin(y*TAU+s.flow*.6));
      let rgb=palette(soft,u);
      const glow=Math.pow(ridge,10)*.83,shade=.47+.53*Math.pow(.5+.5*Math.sin(line*TAU+.6),.42);
      rgb=rgb.map((v,k)=>(v*shade)*(1-glow)+[255,245,225][k]*glow);
      const n=(j*w+i)*4;
      a[n]=rgb[0];a[n+1]=rgb[1];a[n+2]=rgb[2];a[n+3]=255;
    }
    fieldCtx.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(field,X,Y,W,H);
  }
  function dots(s) {
    ctx.fillStyle="#050407";ctx.fillRect(X,Y,W,H);
    const step=12/s.density;
    for(let i=-4;i<=Math.ceil(W/step)+4;i++)for(let j=-4;j<=Math.ceil(H/step)+4;j++){
      const x=X+i*step, y=Y+j*step;
      const u=x/170, v=y/144, p=s.flow*.58;
      const wave=Math.sin(u*1.67+v*1.17+p);
      const dx=step*1.5*Math.sin(v*1.7+u*.65+p);
      const dy=step*1.7*Math.sin(u*1.7-v*.55+p);
      const light=.5+.5*Math.sin(u*1.25-v*1.43+p+wave*.85);
      const col=palette(dotsPalette,Math.pow(light,.8));
      const radius=step*(.12+.26*Math.pow(light,.75));
      ctx.fillStyle="rgb("+col.map(Math.round).join(",")+")";
      ctx.beginPath();ctx.arc(x+dx,y+dy,radius,0,TAU);ctx.fill();
    }
  }
  const edgeColors={optical:[45,38,205],rays:[196,49,63],prism:[17,75,160],mosaic:[217,93,32],fluid:[130,56,155],dots:[117,54,68]};
  function update(s){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,texture.width,texture.height);
    ctx.save();ctx.setTransform(resolution,0,0,resolution,-X*resolution,-Y*resolution);ctx.clip(glyph);
    ctx.fillStyle=BLACK;ctx.fillRect(X,Y,W,H);
    if(s.mode==="optical"){
      const d=s.density;
      ribbon(rightR,Math.max(8,Math.round(29*d)),s.sx,s.sh,s.fit,0,d,s.flow);
      ribbon(leftR,Math.max(4,Math.round(13*d)),s.sx,s.sh,s.fit,1,d,s.flow);
    } else ({rays,prism,mosaic,fluid,dots}[s.mode]||rays)(s);
    ctx.restore();
    return texture;
  }
  window.AyinTextures={update,rect:{x:X,y:Y,w:W,h:H},edgeColors};
})();
