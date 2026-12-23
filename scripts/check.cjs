const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=(path,name)=>vm.runInNewContext(fs.readFileSync(path,'utf8')+';'+name)
const q=vm.runInNewContext(['set','bank','features'].map(n=>fs.readFileSync('data/questions/'+n+'.js','utf8')).join('\n')+';questions'),l=read('data/lessons/lv0.js','lessons')
assert.equal(l.length,24)
for(const v of l){assert.equal(v.quiz.length,4);assert.equal(v.quiz.filter(a=>a[2]).length,2)}
assert.equal(q.length,1000)
assert.equal(new Set(q.map(v=>v.t)).size,1000)
for(const [i,c] of [120,240,300,240,100].entries())assert.equal(q.filter(v=>v.l===i+1).length,c)
q.forEach(({id,t,keys,l},i)=>{
 assert.equal(id,i+1);assert.ok(keys.length&&keys.length===new Set(keys.map(a=>a[0])).size)
 for(const [k,f,e] of keys){
 assert.ok(Number.isInteger(k)&&k>=0&&k<=24&&f&&t.includes(f)&&e,id+'')
 if(!k||l<=2)assert.equal(keys.length,1)
 if(l===1)assert.ok(k>0)
 }
})
for(let level=1;level<=5;level++){
 const qs=q.filter(x=>x.l===level)
 const keys=new Set(qs.flatMap(x=>x.keys.map(k=>k[0])))
 assert.equal(keys.size,level===1?24:25)
}
const short=q.filter(x=>x.id>60&&x.l<3).map(x=>x.t.slice(x.t.indexOf('。')+1))
assert.equal(new Set(short).size,short.length)
for(let i=1;i<=24;i++)assert.equal(q.filter(x=>x.l===1&&x.keys[0][0]===i).length,5)
for(let item of q){
 assert.ok(!/undefined|§|NaN|[<>]/.test(item.t))
 for(let [k,f,e] of item.keys)if(k)assert.equal(item.t.split(f).length,2)
}
console.log('24 lessons, 96 drills, 1000 exercises OK')


for(const [id,fragments] of [[44,[[14,'毎日どこでも飲食自由'],[4,'必ず食堂になる']]],[46,[[9,'全員受講済み'],[7,'低い六回を伏せ']]],[51,[[22,'月平均の売上でも'],[7,'甲が勝った二か月だけ']]]]){
 for(const [code,quote] of fragments)assert.ok(q[id-1].keys.some(([k,f])=>k===code&&f===quote))
}
