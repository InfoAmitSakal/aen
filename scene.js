(() => {
  "use strict";
  // Geometry is an extrusion of the exact supplied vector outline, sampled along its original curves.
  const outline=[];
  const push=(x,y)=>outline.push([x,y]);
  function cubic(a,b,c,d){
    for(let i=1;i<=36;i++){
      const t=i/36,u=1-t;
      push(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
           u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]);
    }
  }
  push(677.79,426.4);
  cubic([677.79,426.4],[761.6,426.4],[829.79,493.87],[832.63,576.98]);
  push(832.63,768.76);
  cubic([832.63,768.76],[832.63,871.75],[740.29,923.6],[697.68,923.6]);
  push(247.37,923.6);push(247.37,768.76);push(417.12,768.76);push(417.12,426.41);
  push(462.58,426.41);push(462.58,768.76);push(816.3,768.76);
  cubic([816.3,768.76],[831.93,609.66],[730.36,584.8],[641.57,581.96]);
  push(613.16,581.96);push(613.16,426.41);
  const radians=x=>x*Math.PI/180;
  const focal=1550;
  const aw=1080,ah=1350;
  function prepare(s){
    const ax=radians(s.rx),ay=radians(s.ry),az=radians(s.rz);
    const ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay),cc=Math.cos(az),sc=Math.sin(az);
    function rotate(x,y,z){
      let y1=ca*y-sa*z,z1=sa*y+ca*z;
      let x2=cb*x+sb*z1,z2=-sb*x+cb*z1;
      return [cc*x2-sc*y1,sc*x2+cc*y1,z2];
    }
    function raw(x,y,z){
      const [a,b,c]=rotate((x-540)*s.sx-s.sh*(y-675),y-675,z);
      const f=focal/(focal-c);
      return [a*f,b*f,c];
    }
    const half=s.depth/2;
    const all=outline.flatMap(([x,y])=>[raw(x,y,half),raw(x,y,-half)]);
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    all.forEach(([x,y])=>{minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);});
    const fit=Math.min(1,(aw-72)/Math.max(1,maxX-minX),(ah-72)/Math.max(1,maxY-minY));
    function project(x,y,z){
      const [a,b,c]=raw(x,y,z);
      return [aw/2+fit*(a-(minX+maxX)/2),ah/2+fit*(b-(minY+maxY)/2),c];
    }
    // The face visible to the perspective camera may be front or back.
    const nz=rotate(0,0,1)[2];
    const side=nz>=0?1:-1;
    return {project,fit,half,side,faceVisible:Math.abs(nz)*focal>half+.01,affine:Math.abs(sa)+Math.abs(sb)<.000001};
  }
  function polygon(ctx,pts){
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();
  }
  function area(p){
    return p.reduce((a,q,i)=>{const r=p[(i+1)%p.length];return a+q[0]*r[1]-r[0]*q[1];},0)*.5;
  }
  function drawWalls(ctx,scene,color){
    if(scene.half<=.005)return;
    const q=scene.project, walls=[];
    for(let i=0;i<outline.length;i++){
      const p=outline[i],r=outline[(i+1)%outline.length];
      const points=[q(...p,scene.half),q(...r,scene.half),q(...r,-scene.half),q(...p,-scene.half)];
      if(Math.abs(area(points))<.01)continue;
      const dx=r[0]-p[0],dy=r[1]-p[1],light=.48+.32*Math.abs(Math.sin(Math.atan2(dy,dx)-.7));
      const z=points.reduce((sum,v)=>sum+v[2],0)/4;
      walls.push({points,light,z});
    }
    walls.sort((a,b)=>a.z-b.z);
    for(const w of walls){
      polygon(ctx,w.points);
      ctx.fillStyle="rgb("+color.map(c=>Math.round(c*w.light+14)).join(",")+")";
      ctx.fill();
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.stroke();
    }
  }
  // Map one triangular piece of the face with an affine transform. The complete
  // grid forms a perspective-correct approximation without a GPU dependency.
  function triangle(ctx,tex,src,dst,clip=true,box=null){
    const [p0,p1,p2]=src,[q0,q1,q2]=dst;
    const x1=p1[0]-p0[0],y1=p1[1]-p0[1],x2=p2[0]-p0[0],y2=p2[1]-p0[1];
    const den=x1*y2-y1*x2;
    if(Math.abs(den)<.001||Math.abs(area(dst))<.015)return;
    const X1=q1[0]-q0[0],Y1=q1[1]-q0[1],X2=q2[0]-q0[0],Y2=q2[1]-q0[1];
    const a=(X1*y2-X2*y1)/den,c=(X2*x1-X1*x2)/den;
    const b=(Y1*y2-Y2*y1)/den,d=(Y2*x1-Y1*x2)/den;
    const e=q0[0]-a*p0[0]-c*p0[1],f=q0[1]-b*p0[0]-d*p0[1];
    ctx.save();
    if(clip){
      const cx=dst.reduce((t,p)=>t+p[0],0)/3,cy=dst.reduce((t,p)=>t+p[1],0)/3;
      const expanded=dst.map(([x,y])=>{const dx=x-cx,dy=y-cy,l=Math.hypot(dx,dy)||1;return [x+.95*dx/l,y+.95*dy/l];});
      polygon(ctx,expanded);ctx.clip();
    }
    ctx.setTransform(a,b,c,d,e,f);
    if(box){const [x,y,w,h]=box;ctx.drawImage(tex,x,y,w,h,x,y,w,h);}else ctx.drawImage(tex,0,0);
    ctx.restore();
  }
  const faceCanvas=document.createElement("canvas"), faceCtx=faceCanvas.getContext("2d");
  // Invert the four-corner projective transform once, then sample the texture
  // in screen space. This avoids the visible seams and overhead of triangle meshes.
  function inverseQuad(p0,p1,p2,p3){
    const dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0];
    const dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1];
    const den=dx1*dy2-dx2*dy1;
    if(Math.abs(den)<1e-9)return null;
    const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den;
    const a=p1[0]-p0[0]+g*p1[0],b=p3[0]-p0[0]+h*p3[0],c=p0[0];
    const d=p1[1]-p0[1]+g*p1[1],e=p3[1]-p0[1]+h*p3[1],f=p0[1];
    const m=[e-f*h,c*h-b,b*f-c*e,f*g-d,a-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
    return m;
  }
  function drawFace(ctx,tex,scene,rect){
    if(!scene.faceVisible&&scene.half>0)return;
    const z=scene.side*scene.half,p=scene.project;
    const points=outline.map(([x,y])=>p(x,y,z));
    if(Math.abs(area(points))<.2)return;
    const tw=tex.width,th=tex.height;
    const p00=p(rect.x,rect.y,z),p10=p(rect.x+rect.w,rect.y,z),p11=p(rect.x+rect.w,rect.y+rect.h,z),p01=p(rect.x,rect.y+rect.h,z);
    if(scene.affine){
      ctx.save();polygon(ctx,points);ctx.clip();
      triangle(ctx,tex,[[0,0],[tw,0],[0,th]],[p00,p10,p01],false);
      ctx.restore();return;
    }
    const m=inverseQuad(p00,p10,p11,p01);
    if(!m)return;
    const x0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0])))-1),y0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1])))-1);
    const x1=Math.min(aw,Math.ceil(Math.max(...points.map(p=>p[0])))+1),y1=Math.min(ah,Math.ceil(Math.max(...points.map(p=>p[1])))+1);
    const w=x1-x0,h=y1-y0;if(w<1||h<1)return;
    faceCanvas.width=w;faceCanvas.height=h;
    const src=tex.getContext("2d").getImageData(0,0,tw,th).data;
    const img=faceCtx.createImageData(w,h),dst=img.data;
    for(let j=0;j<h;j++){
      const y=y0+j+.5,x=x0+.5;
      let A=m[0]*x+m[1]*y+m[2],B=m[3]*x+m[4]*y+m[5],C=m[6]*x+m[7]*y+m[8];
      for(let i=0;i<w;i++,A+=m[0],B+=m[3],C+=m[6]){
        const U=tw*A/C-.5,V=th*B/C-.5;
        if(U<0||V<0||U>=tw-1||V>=th-1||!Number.isFinite(U+V))continue;
        const ix=Math.floor(U),iy=Math.floor(V),u=U-ix,v=V-iy;
        const p=(iy*tw+ix)*4,q=p+4,r=p+tw*4,t=r+4;
        // Interpolate premultiplied colors for clean antialiased letter edges.
        const w0=(1-u)*(1-v)*src[p+3],w1=u*(1-v)*src[q+3],w2=(1-u)*v*src[r+3],w3=u*v*src[t+3];
        const alpha=w0+w1+w2+w3;
        if(alpha<.5)continue;
        const d=(j*w+i)*4;
        for(let k=0;k<3;k++)dst[d+k]=(w0*src[p+k]+w1*src[q+k]+w2*src[r+k]+w3*src[t+k])/alpha;
        dst[d+3]=alpha;
      }
    }
    faceCtx.putImageData(img,0,0);ctx.drawImage(faceCanvas,x0,y0);
  }
  function render(ctx,tex,scene,rect,color){
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#000";ctx.fillRect(0,0,aw,ah);
    drawWalls(ctx,scene,color);drawFace(ctx,tex,scene,rect);
  }
  window.AyinScene={prepare,render,outline};
})();
