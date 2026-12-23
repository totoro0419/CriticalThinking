const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=(path,name)=>vm.runInNewContext(fs.readFileSync(path,'utf8')+';'+name)
const q=read('data/questions/set.js','questions'),l=read('data/lessons/lv0.js','lessons')
assert.equal(l.length,24)
for(const v of l){assert.equal(v.quiz.length,4);assert.equal(v.quiz.filter(a=>a[2]).length,2)}
assert.equal(q.length,60)
assert.equal(new Set(q.map(v=>v.t)).size,60)
for(const [i,c] of [24,12,10,8,6].entries())assert.equal(q.filter(v=>v.l===i+1).length,c)
q.forEach(({id,t,keys,l},i)=>{
 assert.equal(id,i+1);assert.ok(keys.length&&keys.length===new Set(keys.map(a=>a[0])).size)
 for(const [k,f,e] of keys){
 assert.ok(Number.isInteger(k)&&k>=0&&k<=24&&f&&t.includes(f)&&e,id+'')
 if(!k||l<=2)assert.equal(keys.length,1)
 if(l===1)assert.equal(k,id)
 }
})
console.log('24 lessons, 96 drills, 60 exercises OK')
