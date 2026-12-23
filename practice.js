const historyKey='ct-training-v1',levels=['基本の識別','日常の推論','複数の論点','論説と統計','長文の精査']
let log={attempts:[],run:null}
try{log=JSON.parse(localStorage.getItem(historyKey))||log}catch{saveOK=false}
const latest=new Map(log.attempts.map(a=>[a.id,a]))
log.slots??={}
const persist=()=>{try{localStorage.setItem(historyKey,JSON.stringify(log))}catch{saveOK=false}}
const label=x=>x?title(x-1):'誤謬なし',lookup=id=>questions[id-1],last=id=>latest.get(id),pending=q=>last(q.id)&&!last(q.id).ok
function grade(q,a){
 const k=q.keys.map(x=>x[0]),miss=k.filter(x=>!a.includes(x)),extra=a.filter(x=>!k.includes(x))
 return {miss,extra,ok:!miss.length&&!extra.length,points:Math.round(100*(k.length-miss.length)/(k.length+extra.length))}
}
function page(s,active='train'){
 show('<div class="narrow practice">'+s+'</div>')
 document.querySelectorAll('nav button').forEach(b=>b.className=b.id===active?'on':'')
}
const sprintName='5問チャレンジ'
log.bests??={}
if(!log.edition){
 for(let l=1;l<=5;l++){let k='Lv.'+l;if(log.bests[k]){log.bests[k+'（旧版）']=log.bests[k];delete log.bests[k]}}
 log.edition=2;persist()
}
function tally(points){
 let combo=0,max=0,sum=0,bonus=0
 for(let p of points){combo=p===100?combo+1:0;max=Math.max(max,combo);bonus=Math.min(50,Math.max(0,combo-1)*10);sum+=p+bonus}
 let avg=points.reduce((a,b)=>a+b,0)/points.length
 return {combo,max,sum,bonus,rank:avg===100?'S':avg>=80?'A':avg>=60?'B':'C'}
}
function symbol(){
 return '<svg aria-hidden="true" viewBox="-60 -60 120 120" class="symbol">'+Array.from({length:13},(_,i)=>'<rect x="-34" y="-34" width="68" height="68" transform="rotate('+i*7+') scale('+(1-i*.051)+')" fill="none" stroke="currentColor" stroke-width="1.4"/>').join('')+'</svg>'
}
function challengeCard(){
 let r=log.run?.name===sprintName?log.run:log.slots?.[sprintName],b=log.bests[sprintName]
 return `<button class="arena" onclick="challenge()">${symbol()}<span><small>CHALLENGE　/　${b?'BEST '+b.sum:'Lv.1 → 5'}</small><strong>${r?'再開　'+(r.pos+1)+' / 5':sprintName}</strong></span><i>↗</i></button>`
}
function selectRun(name){
 if(log.run?.name!==name){
  if(log.run){log.slots??={};log.slots[log.run.name]=log.run}
  log.run=log.slots?.[name]||null
  if(log.slots)delete log.slots[name]
 }
 if(log.run){persist();play();return true}
 return false
}
function challenge(){
 if(selectRun(sprintName))return
 const usedTopics=new Set();const ids=levels.map((_,i)=>{
  let qs=questions.filter(q=>q.l===i+1)
  let fresh=qs.filter(q=>!last(q.id))
  if(fresh.length)qs=fresh
  else qs=qs.filter(q=>!log.recent?.includes(q.id))
  let pool=qs.filter(q=>q.topic==null||!usedTopics.has(q.topic))
  if(!pool.length)pool=qs
  const item=pool[Math.floor(Math.random()*pool.length)]
  usedTopics.add(item.topic);return item.id
 })
 log.run={name:sprintName,ids,pos:0,answers:[],points:[],marked:false}
 persist();play()
}
function meter(r){
 let t=tally(r.points)
 return `<div class="between top"><button onclick="hub()">←　${r.name===sprintName?'Lv.'+lookup(r.ids[r.pos]).l:r.name}</button><small>${r.pos+1} / ${r.ids.length}</small><button class="hud" onclick="rules()">${t.combo} COMBO　<b>${t.sum} PT</b> ⓘ</button></div><div class="segments">${r.ids.map((_,i)=>'<i class="'+(r.points[i]===100?'perfect':r.points[i]!=null?'partial':i===r.pos?'current':'')+'"></i>').join('')}</div>`
}
function rules(){
 let d=$('dialog')
 d.innerHTML='<button class="close" onclick="this.parentNode.close()">閉じる　×</button><h3>スコアとランク</h3><p>各問100点満点。完全正解を続けると2問目から10、20、30…と最大50 PTまで加算。部分正解・不正解でコンボはリセット。</p><p>ランクはボーナスを除く平均点で決定。S は全問完全正解、A は80点以上、B は60点以上、C は60点未満。</p><p>5問チャレンジは各レベルから1問ずつ。全問正解で600 PT。自己ベストはモード別に保存します（復習を除く）。</p>'
 d.showModal();d.scrollTop=0
}
function flash(r){
 let t=tally(r.points),p=r.points.at(-1)
 return `<div class="burst"><b>${p===100?t.combo>1?t.combo+' COMBO':'PERFECT':p?'PARTIAL':'RETRY'}</b><span>${t.bonus?'連続 +'+t.bonus+'　':''}+${p+t.bonus} PT</span></div>`
}
function finish(r){
 const key=r.name.startsWith('Lv.')&&r.ids.length!==10?r.name+'（旧版）':r.name
 const t=tally(r.points),prev=log.bests[key],best=r.name!=='復習'&&(!prev||prev.sum<t.sum)
 if(best)log.bests[key]=t
 if(r.name===sprintName)log.recent=r.ids
 log.run=null;persist()
 page(`<div class="between"><button onclick="hub()">←　演習</button><button class="hud" onclick="rules()">ランクの基準 ⓘ</button></div>
 <div class="podium"><div class="medal">${symbol()}<b>${t.rank}</b></div><div><small>${best&&prev?'NEW RECORD':best?'BEST SCORE':'RESULT'}　/　${r.name}</small><strong>${t.sum} PT</strong><div>完全正解 ${r.points.filter(p=>p===100).length}/${r.ids.length}　最大 ${t.max} 連続</div></div></div>
 <div class="review">${r.ids.map((id,j)=>attemptRow(r.rows?.[j]||last(id),j+1)).join('')}</div>
 <div class="choice"><button onclick="records()">記録と復習</button><button class="again" onclick="${r.name===sprintName?'challenge()':r.name==='復習'?'hub()':'begin('+lookup(r.ids[0]).l+')'}">${r.name==='復習'?'演習へ':'もう一度'} →</button></div>`)
}
function hub(){
 let r=log.run
 page('<div class="between"><h2>演習</h2><button class="hud" onclick="rules()">スコアのルール ⓘ</button></div><div class="reading">'+
 challengeCard()+(r&&r.name!==sprintName?go('再開　'+r.name+'　'+(r.pos+1)+' / '+r.ids.length,'play()'):'')+
 '<p class="muted">全1,000問 · 1セット10問。長押しで定義を確認。</p>'+
 levels.map((t,i)=>{let qs=questions.filter(q=>q.l===i+1),c=qs.filter(q=>last(q.id)?.ok).length
 return `<button class="row level" onclick="begin(${i+1})"><small>Lv.${i+1}</small><b>${t}</b><span>${log.slots?.['Lv.'+(i+1)]?'途中　':''}${c} / ${qs.length}　<b class="rank">${log.bests['Lv.'+(i+1)]?.rank||'–'}</b></span></button>`}).join('')+
 '<p class="muted">右の数字は直近で正解した問題数。未回答を優先し、続きは自動保存します。</p><small id="offline"></small></div>')
 if(navigator.serviceWorker) navigator.serviceWorker.ready.then(()=>{if($('#offline'))$('#offline').textContent='オフライン利用可'})
}
function begin(l){
 let list=questions.filter(q=>l?q.l===l:pending(q))
 let name=l?'Lv.'+l:'復習'
 if(selectRun(name))return
 if(!list.length)return hub()
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 list.sort((a,b)=>rank(a)-rank(b))
 function rank(q){return !last(q.id)?0:pending(q)?1:2}
 const chosen=[],seen=new Set()
 for(let priority=0;priority<3;priority++){
  const group=list.filter(q=>rank(q)===priority),defer=[]
  for(const q of group){
   if(q.topic!=null&&seen.has(q.topic))defer.push(q)
   else {chosen.push(q);seen.add(q.topic)}
  }
  chosen.push(...defer)
 }
 log.run={name,ids:chosen.slice(0,10).map(q=>q.id),pos:0,answers:[],points:[],marked:false}
 persist();play()
}
function play(){
 let r=log.run,q=lookup(r.ids[r.pos]),a=r.answers
 let top=meter(r)
 if(r.marked)return page(top+'<div class="review">'+flash(r)+analysisView(q,a)+'</div>'+go(r.pos+1===r.ids.length?'結果を見る':'次の問題','advance()'))
 let options=Array.from({length:25},(_,j)=>{let x=(j+1)%25
 return (x%4===1?'<div class="groupname">'+cats[(x-1)/4|0]+'</div>':'')+`<button class="opt" data-x="${x}" aria-pressed="${a.includes(x)}">${label(x)}</button>`}).join('')
 page(top+'<div class="passage" tabindex="0">'+q.t+'</div><div class="between prompt"><b class="cue">含まれる誤謬をすべて選択</b><button onclick="readFull()">全文</button><button onclick="help()">定義</button></div><div class="options">'+options+'</div>'+go('回答する','submitSet()'))
 const passage=$('.passage'),cue=$('.cue')
 const hint=()=>{cue.textContent=passage.scrollHeight-passage.clientHeight-passage.scrollTop>3?'本文に続きあり ↓　複数選択可':'含まれる誤謬をすべて選択'}
 passage.onscroll=hint;play.watcher?.disconnect();play.watcher=new ResizeObserver(hint);play.watcher.observe(passage);hint()
 for(let b of document.querySelectorAll('.opt')){
  let timer,held=false,x=+b.dataset.x
  b.onpointerdown=()=>{held=false;timer=setTimeout(()=>{held=true;help(x)},520)}
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(timer)
  b.oncontextmenu=e=>e.preventDefault()
  b.onclick=()=>{if(held){held=false;return}
   r.answers=a.includes(x)?a.filter(v=>v!==x):x?[...a.filter(Boolean),x]:[0]
   a=r.answers;persist();paint()
  }
 }
 paint()
 function paint(){
  document.querySelectorAll('.opt').forEach(b=>b.setAttribute('aria-pressed',a.includes(+b.dataset.x)))
  let btn=$('.practice .wide');btn.disabled=!a.length;btn.firstChild.textContent=a.length?'回答する　'+a.length+'件選択':'回答する'
 }
}
function readFull(){
 let r=log.run,q=lookup(r.ids[r.pos]),d=$('dialog')
 d.innerHTML='<button class="close" onclick="this.parentNode.close()">閉じる　×</button><p class="extract">'+q.t+'</p>'
 d.showModal();d.scrollTop=0
}
function help(x){
 let d=$('dialog')
 d.innerHTML='<button class="close" onclick="this.parentNode.close()">閉じる　×</button>'+lessons.map((v,j)=>x===undefined||x===j+1?'<h3>'+v.title+'</h3><p>'+v.lines[0]+'</p><p class="muted">'+v.lines[3]+'</p>':'').join('')+(x===0?'対象の誤謬が一つもない場合に選びます。':'')
 d.showModal();d.scrollTop=0
}
function submitSet(){
 let r=log.run;if(!r||!r.answers.length||r.marked)return
 let id=r.ids[r.pos],g=grade(lookup(id),r.answers)
 log.attempts.push({id,a:r.answers.slice(),time:Date.now(),...g})
 latest.set(id,log.attempts.at(-1))
 r.rows??=[];r.rows[r.pos]=log.attempts.at(-1);r.points.push(g.points);r.marked=true;persist();play()
}
function analysisView(q,a){
 let g=grade(q,a),s=q.t
 if(q.keys[0][0])q.keys.forEach(([x,f])=>s=s.replace(f,'<mark>'+f+'</mark>'))
 return `<div class="between"><h2>${g.ok?'正解':g.points?'部分正解':'不正解'}</h2><b>${g.points} 点</b></div><p class="extract">${s}</p>`+
 q.keys.map(([x,f,e])=>`<section class="box"><b>${a.includes(x)?'✓ 正しく選択':'見逃し'}　${label(x)}</b><p class="muted">「${f}」</p><p>${e}</p></section>`).join('')+
 (q.notes?.length?'<details><summary>ほかの推論が成立する理由</summary>'+q.notes.map(n=>'<p>'+n+'</p>').join('')+'</details>':'')+
 g.extra.map(x=>'<p><b>誤選択　'+label(x)+'</b><br>'+(x?lessons[x-1].lines[0]+' '+lessons[x-1].lines[3]:'上の推論に誤りがあります。')+'</p>').join('')+
 '<p class="muted">得点は一致した種類数 ÷ 正解と選択を合わせた種類数（重複を除く）。完全一致のみ正解。</p>'
}
function advance(){
 let r=log.run;if(++r.pos<r.ids.length){r.answers=[];r.marked=false;persist();play();return}
 finish(r)
}
function attemptRow(a,j){
 return `<details><summary>${j?'第'+j+'問':new Date(a.time).toLocaleDateString('ja-JP')}　Lv.${lookup(a.id).l}　#${a.id}　${a.points}点</summary>${analysisView(lookup(a.id),a.a)}</details>`
}
function records(limit=20){
 let all=log.attempts,count=questions.filter(pending).length,reviewing=log.run?.name==='復習'||log.slots?.['復習']
 let weak=lessons.map((_,j)=>[j+1,all.filter(a=>a.miss.includes(j+1)).length,all.filter(a=>a.extra.includes(j+1)).length]).filter(x=>x[1]+x[2]).sort((a,b)=>b[1]+b[2]-a[1]-a[2])
 page('<h2>演習記録</h2><div class="reading"><div class="box black">回答　'+all.length+' 回　　完全正解率　'+(all.length?Math.round(all.filter(x=>x.ok).length*100/all.length)+'%':'—')+'</div>'+
 Object.entries(log.bests).map(([name,t])=>'<div class="between"><b>'+name+'</b><span>BEST　'+t.sum+' PT　'+t.rank+'</span></div>').join('')+
 (weak.length?'<h3>苦手な種類</h3>'+weak.map(([x,m,e])=>'<button class="row" onclick="help('+x+')">'+label(x)+'<span class="muted">見逃し '+m+'　誤選択 '+e+'</span></button>').join(''):'')+
 '<h3>回答履歴</h3>'+(all.length?all.slice(-limit).reverse().map(a=>attemptRow(a)).join('')+(limit<all.length?'<button class="row" onclick="more('+limit+')">さらに20件表示 ↓</button>':''):'通常演習の結果がここに残ります。')+'</div>'+(reviewing?go('復習を再開','begin(0)'):count?go('未克服の問題を復習　'+count+'問','begin(0)'):go('演習へ','hub()')),'stats')
}
function more(limit){
 const container=$('.practice .reading'),b=container.lastElementChild
 b.insertAdjacentHTML('beforebegin',log.attempts.slice(-limit-20,-limit).reverse().map(a=>attemptRow(a)).join(''))
 if(limit+20>=log.attempts.length)b.remove()
 else b.onclick=()=>more(limit+20)
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
