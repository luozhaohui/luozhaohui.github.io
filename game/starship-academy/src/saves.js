// Files carry durable player data only. Running workers and editor state are rebuilt at startup.
;(()=>{
 const format='starship-academy',version=13,backupKey=key+'-before-import'
 const dialog=$('saveDialog'),status=$('saveStatus'),input=$('saveFile')
 let pending=null,revision=0
 const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k)
 const record=obj=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)
 const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 const task=id=>/^[0-9](-[12])?$/.test(id)
 const code=s=>typeof s==='string'
 function check(ok,message='存档内容不完整或格式有误。'){
  if(!ok)throw new Error(message)
 }
 function entries(obj,test){
  check(record(obj))
  for(const [id,v] of Object.entries(obj))check(test(id,v))
 }
 function draft(id,d){
  if(task(id)&&Array.isArray(d)){
   const [i,t=0]=id.split('-').map(Number)
   return validBlockTree(d,missionPalette(i,t))&&missionActionCount(d)<=(challenges[i][t-1]?.limit||missions[i][7])
  }
  if(!task(id)||!record(d)||!integer(d.times,1,7)||!Array.isArray(d.rows)||d.rows.length!==2)return false
  const [i,t=0]=id.split('-').map(Number),v=challenges[i][t-1]||{}
  const allowed=(v.tools||missions[i][6]).split(' ')
  return d.rows.every(row=>Array.isArray(row)&&row.every(c=>record(c)&&allowed.includes(c.k)&&
   (integer(c.n,1,5)||(c.k!=='move'&&c.n===undefined))))&&
   d.rows[0].length+d.rows[1].length<=(v.limit||missions[i][7])
 }
 function validate(s,legacy){
  check(record(s))
  const fields=['cadetName','blockEdits','spacePrograms','quests','activeQuest','maps','mapLinks','programNames','logs','drafts','stars','selected','pyDrafts','scripts','breakpoints','current','sample','chart','exploring','pythonMode','sound']
  check(Object.keys(s).every(k=>fields.includes(k)))
  if(own(s,'cadetName'))check(validCadetName(s.cadetName),'存档中的学员名字无效。')
  check(integer(s.current,0,9))
  for(const k of ['exploring','pythonMode','sound'])if(own(s,k))check(typeof s[k]==='boolean')
  const unique=new Set()
  entries(s.programNames,(id,title)=>{
   if(id!=='own'&&!/^p-[a-f0-9]{24}$/.test(id))return false
   if(!validProgramName(title)||unique.has(nameKey(title)))return false
   unique.add(nameKey(title))
   return id==='own'||(record(s.scripts)&&own(s.scripts,id))
  })
  const sample=id=>typeof id==='string'&&(own(programExamples,id)||own(s.programNames,id))
  if(own(s,'sample'))check(sample(s.sample))
  if(own(s,'chart'))check(Array.isArray(s.chart)&&s.chart.length<=53&&s.chart.every(n=>integer(n,1,53))&&new Set(s.chart).size===s.chart.length)
  if(legacy){
   check(!own(s,'maps')&&!own(s,'mapLinks'))
   migrateCharts(s)
  }else check(!own(s,'chart'))
  const titles=new Set(Object.values(builtInMaps).map(m=>nameKey(m.name)))
  entries(s.maps,(id,map)=>{
   if(!/^map-(?:legacy|[0-9a-f]{24})$/.test(id)||!validMap(map)||titles.has(nameKey(map.name)))return false
   titles.add(nameKey(map.name));return true
  })
  entries(s.mapLinks,(id,link)=>sample(id)&&typeof link==='string'&&(own(s.maps,link)||own(builtInMaps,link)))
  const questNames=new Set()
  entries(s.quests,(id,entry)=>{
   if(!/^q-[a-f0-9]{24}$/.test(id)||!record(entry)||!integer(entry.active,0,2)||typeof entry.python!=='boolean'||!validQuestTrials(entry.trials))return false
   const title=nameKey(entry.trials[0].spec.name)
   if(questNames.has(title))return false
   questNames.add(title);return true
  })
  if(own(s,'activeQuest'))check(s.activeQuest===''||(s.exploring&&typeof s.activeQuest==='string'&&own(s.quests,s.activeQuest)))
  entries(s.selected,(id,t)=>/^\d$/.test(id)&&integer(t,0,2))
  entries(s.logs,(id,text)=>/^\d$/.test(id)&&code(text)&&text.length>0)
  entries(s.stars,(id,stars)=>{
   entries(stars,(t,text)=>/^[012]$/.test(t)&&code(text)&&text.length>0)
   return own(s.logs,id)&&Object.values(stars).includes(s.logs[id])
  })
  check(Object.keys(s.logs).length===Object.keys(s.stars).length)
  entries(s.drafts,draft)
  entries(s.pyDrafts,(id,text)=>task(id)&&code(text))
  entries(s.spacePrograms,(id,v)=>sample(id)&&record(v)&&typeof v.python==='boolean'&&
   typeof v.linked==='boolean'&&validBlockTree(v.blocks,spacePalette))
  entries(s.scripts,(id,text)=>sample(id)&&code(text))
  const validKey=id=>id.startsWith('quest:')?own(s.quests,id.slice(6).replace(/:[12]$/,'')):id.startsWith('mission:')?task(id.slice(8)):id.startsWith('space:')&&sample(id.slice(6))
  entries(s.blockEdits,(id,v)=>validKey(id)&&v===true)
  entries(s.breakpoints,(id,lines)=>{
   return validKey(id)&&Array.isArray(lines)&&lines.every((n,i)=>integer(n,1,Number.MAX_SAFE_INTEGER)&&(!i||n>lines[i-1]))
  })
  return s
 }
 function snapshot(){
  return {format,version,exportedAt:new Date().toISOString(),data}
 }
 function readSave(text){
  let file
  try{file=JSON.parse(text)}catch{throw new Error('无法读取 JSON，请选择完整的游戏存档。')}
  check(record(file)&&file.format===format,'请选择《星舰学院》导出的 JSON 存档。')
  check(integer(file.version,1,version),'此存档版本暂不支持，请使用对应版本的游戏。')
  check(typeof file.exportedAt==='string'&&Number.isFinite(Date.parse(file.exportedAt)))
  if(file.version===1&&record(file.data))file.data.programNames={own:'我的程序'}
  if(file.version<4&&record(file.data))file.data.quests={}
  if(file.version===4&&record(file.data)&&record(file.data.quests)){
   for(const [id,entry] of Object.entries(file.data.quests)){
    check(record(entry)&&code(entry.code)&&typeof entry.passed==='boolean')
    file.data.quests[id]=upgradeQuest(entry)
   }
  }
  if(file.version<9&&record(file.data))file.data.blockEdits={}
  if(file.version<8&&record(file.data))file.data.spacePrograms={}
  validate(file.data,file.version<3)
  return file
 }
 function describe(target,s){
  const count=o=>Object.keys(o).length
  const stars=Object.values(s.stars).reduce((sum,v)=>sum+count(v),0)
  function countPoints(list){
   if(!Array.isArray(list))return 0
   return list.reduce((n,c)=>n+Number(!!c.breakpoint&&!c.pyLine)+
    (['repeat','if','while','def'].includes(c.cmd)?countPoints(c.body):0)+
    (c.cmd==='if'?countPoints(c.otherwise):0),0)
  }
  const trees=[...Object.values(s.drafts),...Object.values(s.spacePrograms).map(p=>p.blocks),
   ...Object.values(s.quests).flatMap(q=>q.trials.map(t=>t.blocks))]
  const points=Object.values(s.breakpoints).reduce((sum,v)=>sum+v.length,0)+trees.reduce((n,list)=>n+countPoints(list),0)
  const lines=[
   '学员　'+(s.cadetName||'未填写'),
   '通关 '+count(s.logs)+' / 10　★ '+stars+' / 30　断点 '+points+' 个',
   '指令草稿 '+count(s.drafts)+' 份 · Python 草稿 '+count(s.pyDrafts)+' 份 · 探索程序 '+(count(s.programNames)+Object.keys(s.scripts).filter(id=>own(programExamples,id)).length)+' 份',
   '自定义星图 '+count(s.maps)+' 张 · 自定义关卡 '+count(s.quests)+' 关',
   '上次位置　'+(s.activeQuest?s.quests[s.activeQuest].trials[0].spec.name:s.exploring?'自由探索':'第 '+(s.current+1)+' 关 · '+tiers[s.selected[s.current]||0]+' · '+(s.pythonMode?'Python':'指令'))
  ]
  target.replaceChildren(...lines.map(text=>{const row=document.createElement('div');row.textContent=text;return row}))
 }
 function cancel(){
  revision++;pending=null;input.value=''
  $('savePreview').hidden=true;status.textContent=''
  try{$('undoSave').hidden=!localStorage.getItem(backupKey)}catch{$('undoSave').hidden=true}
 }
 function preview(text,undo){
  const file=readSave(text)
  pending=file.data
  $('incomingTitle').textContent=(undo?'本机备份':'待导入存档')+' · '+new Date(file.exportedAt).toLocaleString('zh-CN',{hour12:false})
  describe($('incomingStats'),pending)
  $('applySave').textContent=undo?'确认恢复':'确认导入'
  $('savePreview').hidden=false
  $('applySave').scrollIntoView({block:'nearest'})
 }
 $('saves').onclick=()=>{
  if(debugging())return say('请先停止运行或等程序结束，再打开存档。')
  cancel();describe($('currentStats'),data)
  if(!local)status.textContent='当前浏览器未能自动保存，请先导出文件保留进度。'
  dialog.showModal()
 }
 dialog.onclose=cancel
 $('saveClose').onclick=()=>dialog.close()
 $('cancelSave').onclick=cancel
 $('exportSave').onclick=()=>{
  const file=snapshot()
  const url=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url;link.download='starship-academy-'+file.exportedAt.replace(/[:.]/g,'-')+'.json'
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  status.textContent='已请求下载。请在浏览器下载列表中确认 JSON 文件。'
 }
 $('importSave').onclick=()=>{cancel();input.click()}
 input.onchange=async()=>{
  const file=input.files[0],id=++revision
  if(!file)return
  try{
   check(file.size<=16*1024*1024,'文件超过 16 MB，请检查选择的文件。')
   const text=await file.text()
   if(id===revision)preview(text,false)
  }catch(err){if(id===revision)status.textContent=err.message+' 当前存档未改变。'}
 }
 $('undoSave').onclick=()=>{
  cancel()
  try{preview(localStorage.getItem(backupKey),true)}
  catch{status.textContent='无法读取本机备份，当前存档未改变。'}
 }
 $('applySave').onclick=()=>{
  if(!pending)return
  if(cadetTaken(pending.cadetName,key)){status.textContent='已有同名学员，请先切换到该学员再导入。';return}
  try{
   // Do not replace the active save if the browser cannot store the backup.
   const previous=localStorage.getItem(backupKey)
   localStorage.setItem(backupKey,JSON.stringify(snapshot()))
   try{localStorage.setItem(key,JSON.stringify(pending))}
   catch(error){
    if(previous===null)localStorage.removeItem(backupKey)
    else localStorage.setItem(backupKey,previous)
    throw error
   }
  }catch{
   status.textContent='浏览器存储空间不足或不允许保存，未替换当前存档。请先导出当前进度。'
   return
  }
  pending=null
  location.reload()
 }
})()
