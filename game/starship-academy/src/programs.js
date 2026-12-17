// Keep legacy IDs so existing code and space:... breakpoint keys stay paired.
data.programNames??={own:'我的程序'}
data.spacePrograms??={}
const spaceProgram=()=>data.spacePrograms[data.sample]
function syncSpaceBlocks(){
 if(spaceProgram().linked)data.scripts[data.sample]=blockProgram()
 $('blockSave').textContent=''
}
function showSpaceMode(){
 const py=!usingBlocks()
 $(py?'pythonPrograms':'blockPrograms').append($('programPanel'))
 $('studio').hidden=!py;$('questCommands').hidden=py
 showBlockCoach(!py)
 $('blocks').setAttribute('aria-pressed',!py);$('py').setAttribute('aria-pressed',py)
 $('blockSave').textContent=''
 const hasBlocks=!!spaceProgram()?.blocks.length
 $('fromSpaceBlocks').hidden=!hasBlocks
 if(py)setEditor()
 else renderBlocks()
 home();save()
 if(py&&hasBlocks&&!spaceProgram().linked&&source.value!==blockProgram())say('已保留独立的 Python 代码。点「导入指令」可换成积木生成的代码。')
}
function spaceMode(py){
 if(py===!usingBlocks())return
 stop()
 const id=data.sample
 data.spacePrograms[id]??={blocks:[],linked:!data.scripts[id],python:true}
 spaceProgram().python=py
 showSpaceMode()
}
$('fromSpaceBlocks').onclick=()=>{
 if(!spaceProgram()?.blocks.length)return
 const code=blockProgram()
 if(source.value!==code&&!confirm('用当前程序的指令替换 Python 代码？之后修改指令会自动更新代码，直到你再次手写。'))return
 delete data.blockEdits[draftKey()]
 spaceProgram().linked=true
 data.scripts[data.sample]=code
 showSpaceMode()
}
const programDialog=$('programDialog')
const normalizeName=text=>text.trim().replace(/\.py$/i,'').trim().normalize('NFC')
const nameKey=text=>text.normalize('NFC').toLowerCase()
const validProgramName=text=>typeof text==='string'&&text.length>0&&text.length<=60&&
 text.trim()===text&&!/[<>:"/\\|?*\x00-\x1f]|\.$/.test(text)&&
 !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(text)
function nameTaken(name,except){
 return Object.entries(data.programNames).some(([id,title])=>id!==except&&nameKey(name)===nameKey(title))
}
function availableName(base){
 let name=base
 for(let n=2;nameTaken(name);n++){
  const suffix=' ('+n+')'
  name=base.slice(0,60-suffix.length).trimEnd()+suffix
 }
 return name
}
function openProgram(id){
 closeExampleBar()
 const select=$('sample')
 select.replaceChildren()
 for(const [label,items] of [['我的程序',data.programNames],...Object.entries(flightLessons)]){
  if(!Object.keys(items).length)continue
  const group=document.createElement('optgroup')
  const custom=items===data.programNames
  group.label=custom?label:'示例 · '+label
  for(const [value,item] of Object.entries(items)){
   group.append(new Option(custom?item:item.title+' · '+item.syntax,value))
  }
  select.append(group)
 }
 select.value=id
 if(!select.value)select.selectedIndex=0
 data.sample=select.value
 const custom=!!data.programNames[data.sample]
 $('renameProgram').disabled=$('deleteProgram').disabled=!custom
 $('restore').hidden=!Object.hasOwn(examples,data.sample)
 openLinkedChart();showSpaceMode()
}
function saveProgram(){
 $(usingBlocks()?'blockSave':'saved').textContent=save()?'已保存 · '+new Date().toLocaleTimeString('zh-CN'):'保存失败，请导出 .py 或存档'
}
function createProgram(name,code,python,blocks=[]){
 const id='p-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
 data.programNames[id]=name
 data.scripts[id]=code
 data.spacePrograms[id]={blocks,python,linked:!code}
 openProgram(id)
}
function editProgram(action){
 const name=data.programNames[data.sample],removing=action==='delete'
 programDialog.dataset.action=action
 $('programTitle').textContent={new:'新建程序',rename:'重命名程序',delete:'删除程序？'}[action]
 $('nameLabel').hidden=$('programName').disabled=removing
 $('programName').value=action==='new'?availableName('未命名程序'):name
 $('programNote').textContent=removing?'将删除「'+name+'」的指令、Python 代码和全部断点。此操作不能撤销。':'名称无需带 .py 后缀。指令、代码和断点会按程序保存。'
 $('programError').textContent=''
 $('confirmProgram').classList.toggle('danger',removing)
 $('confirmProgram').textContent={new:'新建',rename:'保存名称',delete:'确认删除'}[action]
 programDialog.showModal()
 if(removing)$('cancelProgram').focus()
 else $('programName').select()
}
$('newProgram').onclick=()=>editProgram('new')
$('renameProgram').onclick=()=>editProgram('rename')
$('deleteProgram').onclick=()=>editProgram('delete')
$('cancelProgram').onclick=()=>programDialog.close()
$('programForm').onsubmit=e=>{
 e.preventDefault()
 const action=programDialog.dataset.action,id=data.sample
 if(action==='delete'){
  delete data.blockEdits['space:'+id];delete data.spacePrograms[id];delete data.mapLinks[id];delete data.programNames[id];delete data.scripts[id];delete data.breakpoints['space:'+id]
  openProgram(Object.keys(data.programNames)[0]||'fuel')
 }else{
  const name=normalizeName($('programName').value)
  if(!validProgramName(name))return $('programError').textContent='请使用有效的文件名，避免特殊符号、末尾的点或系统保留名称。'
  if(nameTaken(name,action==='rename'?id:null))return $('programError').textContent='已有同名程序，请换一个名称。'
  if(action==='new')createProgram(name,'',!usingBlocks())
  else{
   data.programNames[id]=name
   $('sample').selectedOptions[0].textContent=name
  }
 }
 programDialog.close()
 if(action==='rename')saveProgram()
}
$('saveProgram').onclick=saveProgram
document.addEventListener('keydown',e=>{
 if(data.exploring&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){
  e.preventDefault()
  if(!debugging()&&!document.querySelector('dialog[open]')){
   if(questId)$('saved').textContent=save()?'关卡代码已保存':'未能存入浏览器'
   else saveProgram()
  }
 }
})
$('importPy').onclick=()=>{ $('pyFile').value='';$('pyFile').click() }
$('pyFile').onchange=async()=>{
 const file=$('pyFile').files[0]
 if(!file)return
 if(!/\.py$/i.test(file.name)||file.size>1024*1024)return say('请选择不超过 1 MB 的 .py 源码文件。')
 const previous=data.sample
 let text
 try{
  text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
  if(text.includes('\0'))throw new Error()
 }catch{return say('无法读取源码。请将文件保存为 UTF-8 编码的 .py 文件。')}
 if(!data.exploring||questId||debugging()||previous!==data.sample)return say('当前程序已切换或正在运行，请稍后重新导入。')
 const base=normalizeName(file.name).slice(0,60)
 const name=availableName(validProgramName(base)?base:'导入的程序')
 createProgram(name,text.replace(/\r\n?/g,'\n'),true)
 say('已导入「'+name+'」。请先阅读代码，确认后再运行。')
}
$('exportPy').onclick=()=>{
 const name=data.programNames[data.sample]||programExamples[data.sample]
 const url=URL.createObjectURL(new Blob([usingBlocks()?blockProgram():source.value],{type:'text/plain;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url;link.download=name+'.py'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
 say('已请求下载「'+name+'.py」。要同时迁移指令和断点，请导出完整存档。')
}
