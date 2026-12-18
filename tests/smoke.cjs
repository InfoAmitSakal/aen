// Dependency-free rendering and interaction smoke test using a Canvas/DOM stub.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /<canvas[^>]+width="1080"[^>]+height="1350"/);
assert.ok(fs.existsSync(path.join(root, 'style.css')));
let shapes = [], pending = new Map(), nextFrame = 0, downloaded = null, exported = null;
let matrix = [1,0,0,1,0,0], stack = [];
function mult(a,b) {
  return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],
    a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],
    a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
let coords = [];
const ctx = {
  fillStyle: '',
  setTransform(...a) {matrix = a;},
  transform(...a) {matrix = mult(matrix,a);},
  translate(x,y) {this.transform(1,0,0,1,x,y);},
  scale(x,y) {this.transform(x,0,0,y,0,0);},
  fillRect(x,y,w,h) {assert.deepEqual([x,y,w,h],[0,0,1080,1350]); shapes=[];},
  save() {stack.push(matrix.slice());},
  restore() {matrix=stack.pop();},
  clip(p) {assert.ok(p.d.startsWith('M677.79'));},
  beginPath() {coords=[];},
  moveTo(x,y) {this.lineTo(x,y);},
  lineTo(x,y) {
    const [a,b,c,d,e,f] = matrix;
    const px = a*x+c*y+e, py = b*x+d*y+f;
    assert.ok(Number.isFinite(px) && Number.isFinite(py));
    assert.ok(px >= 0 && px <= 1080 && py >= 0 && py <= 1350, 'All geometry must fit the fixed canvas');
    coords.push([px,py]);
  },
  closePath() {},
  fill() {shapes.push([this.fillStyle,coords]);}
};
function element(value) {
  return {value, textContent:'', disabled:false, listeners:{},
    addEventListener(name,fn){this.listeners[name]=fn;},
    emit(name){this.listeners[name]();}};
}
const width=element("100"), italic=element("0"), reset=element(), button=element(), status=element(), widthVal=element(), italicVal=element();
const canvas={getContext:()=>ctx,toBlob(fn,type){exported=type;fn({});}};
const elements={"ayin-art":canvas,"ayin-width":width,"ayin-italic":italic,"ayin-width-value":widthVal,"ayin-italic-value":italicVal,"reset":reset,"export":button,"export-status":status};
const document={
  getElementById:id=>elements[id],
  body:{appendChild(){}},
  createElement(tag){assert.equal(tag,"a");return {click(){downloaded=this.download;},remove(){}};}
};
vm.runInNewContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),{
  document,Path2D:class{constructor(d){this.d=d;}},
  requestAnimationFrame(fn){const id=++nextFrame;pending.set(id,fn);return id;},
  cancelAnimationFrame(id){pending.delete(id);},
  URL:{createObjectURL(){return 'blob:test';},revokeObjectURL(){}},
  setTimeout(fn){fn();}
});
assert.equal(widthVal.textContent,"100%");
assert.equal(italicVal.textContent,"0°");
assert.ok(shapes.some(s=>s[0]==='#1700ff'));
const initial=JSON.stringify(shapes);
function flush(){const frames=[...pending.values()];pending.clear();frames.forEach(fn=>fn());}
for(const [w,a] of [[60,-25],[160,25],[160,-25],[60,25],[100,15],[125,0]]) {
  width.value=String(w);italic.value=String(a);
  width.emit("input");italic.emit("input");flush();
  assert.equal(widthVal.textContent,w+"%");
  assert.equal(italicVal.textContent,(a>0?"+":"")+a+"°");
  assert.notEqual(JSON.stringify(shapes),initial);
}
reset.emit('click');flush();
assert.equal(JSON.stringify(shapes),initial);
button.emit('click');
assert.equal(exported,'image/png');
assert.equal(downloaded,'ayin-1080x1350.png');
assert.equal(button.disabled,false);
console.log('PASS — 1080×1350 canvas, both sliders at extremes, dynamic color geometry, reset, PNG export handler');
