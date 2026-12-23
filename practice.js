const historyKey='ct-training-v1',levels=['基本の識別','日常の推論','複数の論点','論説と統計','長文の精査']
let log={attempts:[],run:null}
try{log=JSON.parse(localStorage.getItem(historyKey))||log}catch{saveOK=false}
const persist=()=>{try{localStorage.setItem(historyKey,JSON.stringify(log))}catch{saveOK=false}}
const label=x=>x?title(x-1):'誤謬なし',lookup=id=>questions[id-1],last=id=>log.attempts.findLast(a=>a.id===id),pending=q=>last(q.id)&&!last(q.id).ok
function grade(q,a){
 const k=q.keys.map(x=>x[0]),miss=k.filter(x=>!a.includes(x)),extra=a.filter(x=>!k.includes(x))
 return {miss,extra,ok:!miss.length&&!extra.length,points:Math.round(100*(k.length-miss.length)/(k.length+extra.length))}
}
function page(s,active='train'){
 show('<div class="narrow practice">'+s+'</div>')
 document.querySelectorAll('nav button').forEach(b=>b.className=b.id===active?'on':'')
}
function hub(){
 let r=log.run
 page('<div class="between"><h2>通常演習</h2><small>全60問</small></div><div class="reading">'+
 (r?go('再開　'+r.name+'　'+(r.pos+1)+' / '+r.ids.length,'play()'):'')+
 '<p class="muted">該当する種類をすべて選択。同じ誤りは最も具体的な一種だけ。長押しで定義を確認できます。</p>'+
 levels.map((t,i)=>{let qs=questions.filter(q=>q.l===i+1),c=qs.filter(q=>last(q.id)?.ok).length
 return `<button class="row level" onclick="begin(${i+1})"><small>Lv.${i+1}</small><b>${t}</b><span>${c} / ${qs.length}　›</span></button>`}).join('')+
 '<p class="muted">各レベルは直近で正解した問題数を表示。未回答から順に出題します。</p><small id="offline"></small></div>')
 if(navigator.serviceWorker) navigator.serviceWorker.ready.then(()=>{if($('#offline'))$('#offline').textContent='オフライン利用可'})
}
function begin(l){
 let list=questions.filter(q=>l?q.l===l:pending(q))
 if(!list.length)return
 let name=l?'Lv.'+l:'復習'
 if(log.run?.name===name)return play()
 if(log.run&&!confirm('進行中のセットを終了しますか？ 回答済みの記録は残ります。'))return
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 list.sort((a,b)=>rank(a)-rank(b))
 function rank(q){return !last(q.id)?0:pending(q)?1:2}
 log.run={name,ids:list.map(q=>q.id),pos:0,answers:[],points:[],marked:false}
 persist();play()
}
function play(){
 let r=log.run,q=lookup(r.ids[r.pos]),a=r.answers
 let top=`<div class="between top"><button onclick="hub()">←　${r.name}</button><small>${r.pos+1} / ${r.ids.length}</small></div>`
 if(r.marked)return page(top+'<div class="review">'+analysisView(q,a)+'</div>'+go(r.pos+1===r.ids.length?'結果を見る':'次の問題','advance()'))
 let options=Array.from({length:25},(_,j)=>{let x=(j+1)%25
 return (x%4===1?'<div class="groupname">'+cats[(x-1)/4|0]+'</div>':'')+`<button class="opt" data-x="${x}" aria-pressed="${a.includes(x)}">${label(x)}</button>`}).join('')
 page(top+'<div class="passage" tabindex="0">'+q.t+'</div><div class="between prompt"><b class="cue">含まれる誤謬をすべて選択</b><button onclick="help()">定義を見る</button></div><div class="options">'+options+'</div>'+go('回答する','submitSet()'))
 const passage=$('.passage'),cue=$('.cue')
 const hint=()=>cue.textContent=passage.scrollHeight-passage.clientHeight-passage.scrollTop>3?'本文に続きあり ↓　複数選択可':'含まれる誤謬をすべて選択'
 passage.onscroll=hint;new ResizeObserver(hint).observe(passage);hint()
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
function help(x){
 let d=$('dialog')
 d.innerHTML='<button class="close" onclick="this.parentNode.close()">閉じる　×</button>'+lessons.map((v,j)=>x===undefined||x===j+1?'<h3>'+v.title+'</h3><p>'+v.lines[0]+'</p><p class="muted">'+v.lines[3]+'</p>':'').join('')+(x===0?'対象の誤謬が一つもない場合に選びます。':'')
 d.showModal();d.scrollTop=0
}
function submitSet(){
 let r=log.run;if(!r||!r.answers.length||r.marked)return
 let id=r.ids[r.pos],g=grade(lookup(id),r.answers)
 log.attempts.push({id,a:r.answers.slice(),time:Date.now(),...g})
 r.points.push(g.points);r.marked=true;persist();play()
}
function analysisView(q,a){
 let g=grade(q,a),s=q.t
 if(q.keys[0][0])q.keys.forEach(([x,f])=>s=s.replace(f,'<mark>'+f+'</mark>'))
 return `<div class="between"><h2>${g.ok?'正解':g.points?'部分正解':'不正解'}</h2><b>${g.points} 点</b></div><p>${s}</p>`+
 q.keys.map(([x,f,e])=>`<section class="box"><b>${a.includes(x)?'✓ 正しく選択':'見逃し'}　${label(x)}</b><p class="muted">「${f}」</p><p>${e}</p></section>`).join('')+
 g.extra.map(x=>'<p><b>誤選択　'+label(x)+'</b><br>'+(x?lessons[x-1].lines[0]+' '+lessons[x-1].lines[3]:'上の推論に誤りがあります。')+'</p>').join('')+
 '<p class="muted">得点は一致した種類数 ÷ 正解と選択を合わせた種類数（重複を除く）。完全一致のみ正解。</p>'
}
function advance(){
 let r=log.run;if(++r.pos<r.ids.length){r.answers=[];r.marked=false;persist();play();return}
 log.run=null;persist()
 page('<h2>'+r.name+'　結果</h2><div class="box black">完全正解　'+r.points.filter(x=>x===100).length+' / '+r.ids.length+'　　平均 '+Math.round(r.points.reduce((s,x)=>s+x,0)/r.ids.length)+' 点</div><div class="review">'+r.ids.map((id,j)=>attemptRow(last(id),j+1)).join('')+'</div>'+go('記録と復習','records()'))
}
function attemptRow(a,j){
 return `<details><summary>${j?'第'+j+'問':new Date(a.time).toLocaleDateString('ja-JP')}　Lv.${lookup(a.id).l}　#${a.id}　${a.points}点</summary>${analysisView(lookup(a.id),a.a)}</details>`
}
function records(){
 let all=log.attempts,count=questions.filter(pending).length
 let weak=lessons.map((_,j)=>[j+1,all.filter(a=>a.miss.includes(j+1)).length,all.filter(a=>a.extra.includes(j+1)).length]).filter(x=>x[1]+x[2]).sort((a,b)=>b[1]+b[2]-a[1]-a[2])
 page('<h2>演習記録</h2><div class="reading"><div class="box black">回答　'+all.length+' 回　　完全正解率　'+(all.length?Math.round(all.filter(x=>x.ok).length*100/all.length)+'%':'—')+'</div>'+
 (weak.length?'<h3>苦手な種類</h3>'+weak.map(([x,m,e])=>'<button class="row" onclick="help('+x+')">'+label(x)+'<span class="muted">見逃し '+m+'　誤選択 '+e+'</span></button>').join(''):'')+
 '<h3>回答履歴</h3>'+(all.length?all.slice().reverse().map(a=>attemptRow(a)).join(''):'通常演習の結果がここに残ります。')+'</div>'+(count?go('未克服の問題を復習　'+count+'問','begin(0)'):go('演習へ','hub()')),'stats')
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
