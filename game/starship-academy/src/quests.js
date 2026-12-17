// A level file is a self-contained puzzle. Only full game saves carry solutions.
data.quests??={}
let questId='',flightDistance=0
const objectives={beacon:'扫描信标',planet:'勘测星球',station:'停靠空间站'}
const headings=['→ 右','↓ 下','← 左','↑ 上']
const coords=i=>'['+i%9+', '+Math.floor(i/9)+']'
const questTitleTaken=(name,except)=>Object.entries(data.quests).some(([id,q])=>id!==except&&nameKey(q.trials[0].spec.name)===nameKey(name))
function uniqueQuestTitle(base){
 let name=base
 for(let i=2;questTitleTaken(name);i++){
  const suffix=' ('+i+')'
  name=base.slice(0,60-suffix.length)+suffix
 }
 return name
}
function questProblem(q){
 const within=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
 if(!q||!validMap(q.map)||!validProgramName(q.name)||typeof q.brief!=='string'||q.brief.length>350||
    !within(q.protocol,3)||!within(q.start,54)||!within(q.dir,4)||!(q.end===null||within(q.end,54))||
    !(q.face===null||within(q.face,4))||!within(q.limit,4001)||
    Object.keys(q).some(k=>!['protocol','map','name','brief','start','end','dir','face','limit',...Object.keys(objectives)].includes(k)))return '请检查关卡名称、星图与参数。'
 const cells=q.map.cells
 if(cells[q.start]==='asteroid'||cells[q.end]==='asteroid')return '起点和终点不能放在小行星上。'
 // Shortest distances through the four navigable neighbors, excluding asteroids.
 function distances(start){
  const queue=[start],dist=Array(54).fill(Infinity)
  dist[start]=0
  for(const i of queue){
   for(const j of [i-9,i+9,i-1,i+1]){
    if(j<0||j>=54||Math.abs(j%9-i%9)>1||cells[j]==='asteroid'||dist[j]!==Infinity)continue
    dist[j]=dist[i]+1;queue.push(j)
   }
  }
  return dist
 }
 const from=distances(q.start),to=q.end===null?Array(54).fill(0):distances(q.end)
 if(!Number.isFinite(to[q.start]))return '小行星封住了去终点的路，请调整起点或终点。'
 if(q.limit&&to[q.start]>q.limit)return '到终点至少需要移动 '+to[q.start]+' 格。'
 let required=0
 for(const [type,title] of Object.entries(objectives)){
  if(!within(q[type],54))return '请设置有效的目标数量。'
  const available=Object.keys(cells).filter(i=>cells[i]===type&&from[i]+to[i]<=(q.limit||4000)).length
  if(q[type]>available)return title+'的数量过多。当前航线范围内最多有 '+available+' 个可达目标。'
  required+=q[type]
 }
 if(!required&&(q.end===null||q.end===q.start)&&(q.face===null||q.face===q.dir))return '请指定一个不同的终点、结束朝向，或至少一项探索目标。'
 if(q.limit&&required>q.limit+1)return '移动格数不足以访问这些目标。'
 return ''
}
function goalList(q,live=false){
 const at=y*9+x
 const goals=[]
 if(q.protocol)goals.push({label:'出发前自检',met:checked})
 for(const [type,title] of Object.entries(objectives)){
  if(!q[type])continue
  const n=live?(type==='beacon'?found.size:[...visitedBodies].filter(i=>q.map.cells[i]===type).length):0
  goals.push({label:title+' '+(live?n+' / ':'')+q[type],met:n>=q[type]})
 }
 if(q.end!==null)goals.push({label:'停在 '+coords(q.end),met:at===q.end})
 if(q.face!==null)goals.push({label:'朝向 '+headings[q.face],met:dir()===q.face})
 if(q.limit)goals.push({label:'移动 '+(live?flightDistance+' / ':'最多 ')+q.limit+' 格',met:flightDistance<=q.limit})
 if(q.protocol===2)goals.push({label:'最后回传',met:reported,report:true})
 return goals
}
function renderQuestProgress(){
 const q=questTrial().spec
 $('questProgress').replaceChildren(...goalList(q,true).map(g=>{
  const tag=document.createElement('span')
  tag.classList.toggle('met',g.met);tag.textContent=(g.met?'✓ ':'○ ')+g.label;return tag
 }))
 if(q.end!==null){
  const mark=document.createElementNS('http://www.w3.org/2000/svg','rect')
  const attrs={x:q.end%9*80+6,y:Math.floor(q.end/9)*80+6,width:68,height:68,rx:12,fill:'none',stroke:'#ffd379','stroke-width':3,'stroke-dasharray':'7 4'}
  for(const [k,v] of Object.entries(attrs))mark.setAttribute(k,v)
  $('objects').append(mark)
 }
}
const library=$('questLibrary'),editor=$('questEditor')
function playQuest(id,t){
 if(t!==undefined)data.quests[id].active=t
 if(library.open)library.close()
 enterSpace(id)
}
function libraryAction(label,fn){
 const el=document.createElement('button');el.textContent=label;el.onclick=fn;return el
}
function showLibrary(note=''){
 const list=$('questList')
 list.replaceChildren()
 $('libraryNote').textContent=note||(!Object.keys(data.quests).length?'还没有关卡。可以使用内置星图，或先在自由探索中绘制星图。':'')
 for(const [id,entry] of Object.entries(data.quests)){
  const q=entry.trials[entry.active].spec
  const card=document.createElement('article'),title=document.createElement('b'),desc=document.createElement('p'),actions=document.createElement('div')
  title.textContent=questStars(entry)+'　'+q.name+(questEarned(entry)?' · 已通关':'')
  desc.textContent=tiers[entry.active]+' · '+q.map.name+'　'+coords(q.start)+' '+headings[q.dir]+'　·　'+goalList(q).map(g=>g.label).join(' · ')
  actions.className='questActions'
  const play=libraryAction('开始挑战',()=>playQuest(id));play.className='primary'
  const choices=document.createElement('div');choices.className='questActions'
  entry.trials.forEach((trial,i)=>{
   const b=libraryAction((trial.passed?'★ ':'☆ ')+tiers[i],()=>playQuest(id,i))
   if(trial.passed)b.className='earned'
   choices.append(b)
  })
  actions.append(play,libraryAction('编辑',()=>editQuest(id)),libraryAction('导出',()=>exportQuest(entry)),libraryAction('删除',()=>{
   if(!confirm('删除「'+q.name+'」以及这关的解题代码和断点？原星图不会删除。'))return
   delete data.quests[id];tiers.forEach((_,i)=>{delete data.breakpoints[questBreakpoint(id,i)];delete data.blockEdits[questBreakpoint(id,i)]})
   if(id===questId)enterSpace()
   showLibrary(save()?'已删除关卡。':'浏览器未能保存，请导出完整存档。')
  }))
  card.append(title,desc,choices,actions);list.append(card)
 }
 if(!library.open)library.showModal()
}
$('quests').onclick=()=>{
 if(debugging())return say('请先停止程序或等待运行结束，再打开自定义关卡。')
 showLibrary()
}
$('closeLibrary').onclick=()=>library.close()
$('replayQuest').onclick=()=>$('questVictory').close()
$('returnLibrary').onclick=()=>{$('questVictory').close();showLibrary()}
$('newQuest').onclick=()=>editQuest('')
$('cancelQuest').onclick=()=>editor.close()
let editId,gridMap,gridStart,gridEnd,pick,editingTier,drafts
for(const [type,title] of Object.entries(objectives)){
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='number';input.min='0';input.required=true;input.id='goal-'+type
 label.append(document.createElement('span'),input);$('questCounts').append(label)
}
$('questFace').add(new Option('不限',''))
headings.forEach((text,n)=>{
 $('questDir').add(new Option(text,n));$('questFace').add(new Option(text,n))
})
function showGrid(){
 $('pickStart').setAttribute('aria-pressed',pick==='start')
 $('pickEnd').setAttribute('aria-pressed',pick==='end')
 $('questGrid').replaceChildren()
 for(let i=0;i<54;i++){
  const button=document.createElement('button'),type=gridMap.cells[i]
  button.type='button';button.dataset.cell=i;button.title=coords(i)+' '+(bodyTypes[type]||'空格')
  button.setAttribute('aria-label',button.title)
  if(i<9||i%9===0)button.dataset.tick=i<9?i:i/9
  if(type)button.innerHTML='<svg viewBox="-36 -36 72 72">'+artwork[type]+'</svg>'
  if(i===gridStart){button.classList.add('origin');button.dataset.dir=headings[$('questDir').value][0]}
  if(i===gridEnd)button.classList.add('finish')
  button.disabled=type==='asteroid'
  button.onclick=()=>{
   if(pick==='start'){gridStart=i;pick='end'}else gridEnd=i
   showGrid()
  }
  $('questGrid').append(button)
 }
 $('gridHelp').textContent='起点 '+coords(gridStart)+'　终点 '+(gridEnd===null?'不限':coords(gridEnd))+'。点击格子设置'+(pick==='start'?'起点':'终点')+'。'
 $('questError').textContent=''
}
function updateGridMap(q){
 for(const [type,title] of Object.entries(objectives)){
  const count=Object.values(gridMap.cells).filter(v=>v===type).length,input=$('goal-'+type)
  input.previousSibling.textContent=title+'（共 '+count+' 个）'
  input.max=count;input.value=q?q[type]:type==='beacon'?count:0
 }
 gridStart=q?.start??0;gridEnd=q?.end??null;pick='start';showGrid()
}
$('pickStart').onclick=()=>{pick='start';showGrid()}
$('pickEnd').onclick=()=>{pick='end';showGrid()}
$('noEnd').onclick=()=>{gridEnd=null;pick='end';showGrid()}
$('questDir').onchange=showGrid
$('questMap').onchange=()=>{
 const value=$('questMap').value
 gridMap=value==='snapshot'?drafts[editingTier].map:data.maps[value]||builtInMaps[value]
 updateGridMap()
}
function readTier(){
 const spec={name:$('questName').value.trim().normalize('NFC'),brief:$('questBrief').value.trim(),
  map:{name:gridMap.name,cells:{...gridMap.cells}},start:gridStart,end:gridEnd,dir:+$('questDir').value,
  face:$('questFace').value===''?null:+$('questFace').value,limit:+$('questLimit').value,protocol:+$('protocol').value}
 for(const type of Object.keys(objectives))spec[type]=+$('goal-'+type).value
 return spec
}
function showTier(i){
 editingTier=i
 $('questTabs').replaceChildren(...tiers.map((title,j)=>{
  const button=libraryAction(title,()=>{
   if(j===i||!$('questForm').reportValidity())return
   drafts[i]=readTier()
   if(!drafts[j])drafts[j]={...(drafts[j-1]||drafts[0]),protocol:j}
   showTier(j)
  })
  button.type='button';button.setAttribute('aria-pressed',j===i);return button
 }))
 const q=drafts[i],select=$('questMap')
 $('questBrief').value=q?.brief||''
 $('questDir').value=q?.dir??0;$('questFace').value=q?.face??'';$('questLimit').value=q?.limit||''
 $('protocol').value=q?.protocol??i
 select.replaceChildren()
 if(q)select.add(new Option('当前方案 · '+q.map.name,'snapshot'))
 for(const [key,map] of Object.entries({...data.maps,...builtInMaps}))select.add(new Option(map.name,key))
 if(!q&&data.exploring&&!questId)select.value=mapId
 gridMap=q?.map||data.maps[select.value]||builtInMaps[select.value]
 updateGridMap(q)
 $('tierHelp').textContent=i===0?'未编辑的更高档会沿用这条航线，并逐档增加自检、回传。':'可分别调整航线、目标和额外任务。三档共用关卡名称，完成任一档即可通关。'
}
function editQuest(id){
 editId=id
 const entry=data.quests[id]
 drafts=entry?entry.trials.map(t=>t.spec):[]
 $('questEditorTitle').textContent=entry?'编辑关卡':'新建关卡'
 $('questName').value=entry?.trials[0].spec.name||uniqueQuestTitle('星际任务')
 showTier(0);editor.showModal()
}
$('questForm').onsubmit=e=>{
 e.preventDefault()
 drafts[editingTier]=readTier()
 const name=drafts[editingTier].name
 if(questTitleTaken(name,editId))return $('questError').textContent='已有同名关卡，请换个名字。'
 const specs=[],seen=new Set()
 for(let i=0;i<3;i++){
  const q={...(drafts[i]||{...specs[i-1],protocol:i}),name}
  const problem=questProblem(q)||(seen.has(questRules(q))?'与另一档的条件相同，请增加难度或改变航线。':'')
  if(problem){
   drafts[i]=q;showTier(i);$('questError').textContent=tiers[i]+'：'+problem;return
  }
  seen.add(questRules(q));specs.push(q)
 }
 const id=editId||questKey()
 data.quests[id]=makeQuest(specs,data.quests[id],editingTier)
 editor.close();playQuest(id)
 if(!save())say('未能保存到浏览器，请导出完整存档。')
}
function questKey(){
 return 'q-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
}
function exportQuest(entry){
 const specs=entry.trials.map(t=>t.spec)
 const file={format:'starship-academy-level',version:2,specs}
 const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
 const link=document.createElement('a');link.href=url;link.download=specs[0].name+'.level.json'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('importQuest').onclick=()=>{$('questFile').value='';$('questFile').click()}
$('questFile').onchange=async()=>{
 const file=$('questFile').files[0]
 if(!file)return
 try{
  if(file.size>65536)throw Error()
  const doc=JSON.parse(await file.text())
  if(!library.open)return
  if(doc?.format!=='starship-academy-level'||![1,2].includes(doc.version))throw Error()
  const specs=doc.version===1?questSpecs(doc.spec):doc.specs
  if(!Array.isArray(specs)||specs.length!==3)throw Error()
  const entry=makeQuest(specs)
  if(!validQuestTrials(entry.trials))throw Error()
  const name=uniqueQuestTitle(specs[0].name)
  for(const spec of specs)spec.name=name
  data.quests[questKey()]=entry
  showLibrary(save()?'已导入「'+name+'」。':'仅本次有效，请导出完整存档。')
 }catch{$('libraryNote').textContent='无法读取关卡。请选择有效的 .level.json 文件。'}
}
