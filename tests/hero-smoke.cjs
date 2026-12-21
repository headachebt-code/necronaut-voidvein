const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const env=vm.createContext({});
vm.runInContext(fs.readFileSync('web/hero.js','utf8'),env);
const run=s=>vm.runInContext(s,env);
for(const [x,y,face,key,flip] of [[0,1,'down','walk00',false],[0,-1,'up','walk10',false],[1,0,'right','walk20',false],[-1,0,'left','walk20',true]]){
 assert.equal(run('heroFacing('+x+','+y+')'),face);
 assert.equal(run('heroFrame("'+face+'",true,0).key'),key);
 assert.equal(run('heroFrame("'+face+'",true,0).flip'),flip);
 assert.equal(run('heroFrame("'+face+'",true,17).key').slice(-1),'1')
}
assert.equal(run('heroFacing(0,0,"up")'),'up');
assert.equal(run('heroFacing(1,-1,"right")'),'right');
assert.equal(run('heroFacing(1,-1,"up")'),'up');
assert.equal(run('heroFrame("up",false,39).key'),'walk31');
assert.equal(run('heroFrame("down",false,39).key'),'walk30');
assert.equal(run('heroFrame("left",false,39,true).key'),'walk33');
const source=fs.readFileSync('web/ship.js','utf8');
assert.ok(source.includes('this.props.forEach(s=>s.setAlpha(1))'));
assert.ok(source.includes('.setDepth(o.y+1)'));
assert.ok(source.includes('.setDepth(o.y).setRotation(0)'));
console.log('Directional poses, walking cadence, idle, dash and opaque props passed');
