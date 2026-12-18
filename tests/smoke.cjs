const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
assert.match(html,/<canvas[^>]+width="1080"[^>]+height="1350"/);
const run=(name,context)=>vm.runInNewContext(fs.readFileSync(path.join(root,name),"utf8"),context);
const env={window:{},document:{createElement(){return {getContext(){return {};}};}},Math};
run("scene.js",env);
const scene=env.window.AyinScene;
for(const sx of [.6,1,1.6])for(const sh of [-.466,0,.466])for(const rx of [-180,-90,0,90,180])for(const ry of [-180,-90,0,90,180])for(const rz of [-135,0,135]){
 const s={sx,sh,rx,ry,rz,depth:100},g=scene.prepare(s);
 for(const p of scene.outline)for(const z of [-g.half,g.half]){
   const [x,y,q]=g.project(...p,z);
   assert.ok([x,y,q].every(Number.isFinite));
   assert.ok(x>=35.99&&x<=1044.01&&y>=35.99&&y<=1314.01,"Geometry stays inside artboard");
 }
}
function element(value){
 return {value,disabled:false,textContent:"",dataset:{},attrs:{},listeners:{},addEventListener(k,fn){this.listeners[k]=fn;},setAttribute(k,v){this.attrs[k]=v;},emit(k){this.listeners[k]();}};
}
const ids=["ayin-width","ayin-italic","rot-x","rot-y","rot-z","depth","density","phase"];
const modes=["optical","rays","prism","mosaic","fluid","dots"];
const elements=Object.fromEntries(ids.flatMap((id,i)=>[[id,element([100,0,0,0,0,28,100,0][i])],[id+"-value",element()]]));
for(const id of ["reset","export","export-status"])elements[id]=element();
let exported,download,state,frame,seq=0;
elements["ayin-art"]={getContext(){return{};},toBlob(fn,type){exported=type;fn({});}};
const buttons=modes.map(mode=>Object.assign(element(),{dataset:{mode}}));
const document={getElementById:id=>elements[id],querySelectorAll(){return buttons;},body:{appendChild(){}},createElement(){return{click(){download=this.download;},remove(){}};}};
const testEnv={document,window:{AyinScene:{prepare:scene.prepare,render(){}},AyinTextures:{update(s){state=s;return{};},rect:{},edgeColors:{}}},Math,requestAnimationFrame(fn){frame=fn;return ++seq;},cancelAnimationFrame(){frame=null;},setTimeout(fn){fn();},URL:{createObjectURL(){return "blob:test";},revokeObjectURL(){}}};
run("app.js",testEnv);
assert.equal(state.mode,"optical");
const flush=()=>{let f=frame;frame=null;if(f)f();};
for(const b of buttons){b.emit("click");flush();assert.equal(state.mode,b.dataset.mode);assert.equal(b.attrs["aria-pressed"],"true");}
elements["rot-y"].value="70";elements["rot-y"].emit("input");flush();assert.equal(state.ry,70);
elements.density.value="150";elements.density.emit("input");flush();assert.equal(state.density,1.5);
elements.export.emit("click");assert.equal(exported,"image/png");assert.equal(download,"ayin-dots-1080x1350.png");
elements.reset.emit("click");flush();assert.equal(state.mode,"optical");assert.equal(state.ry,0);assert.equal(state.density,1);
console.log("PASS — artboard, bounds across rotation extremes, six preset selectors, sliders, PNG handler and reset");
