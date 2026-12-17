// 9 columns × 6 rows. Index 0 is always the ship's launch cell.
const bodyTypes={beacon:'信标',planet:'星球',asteroid:'小行星',station:'空间站'}
const beaconCells=list=>Object.fromEntries(list.map(i=>[i,'beacon']))
const builtInMaps={
 initial:{name:'初始星图',cells:beaconCells(initialChart)},
 outpost:{name:'星环前哨',cells:{2:'beacon',4:'planet',6:'station',8:'asteroid',12:'asteroid',16:'planet',19:'station',24:'beacon',29:'planet',31:'asteroid',37:'beacon',43:'station',48:'asteroid',50:'planet',53:'beacon'}}
}
const visitedBodies=new Set()
let currentMap,mapId,brush='beacon',undoCells=[]
function validMap(map){
 if(!map||typeof map!=='object'||!validProgramName(map.name)||!map.cells||typeof map.cells!=='object'||Array.isArray(map.cells))return false
 return Object.keys(map).every(k=>k==='name'||k==='cells')&&
  Object.entries(map.cells).every(([i,type])=>/^[1-9]\d?$/.test(i)&&+i<54&&typeof type==='string'&&Object.hasOwn(bodyTypes,type))
}
function migrateCharts(s){
 s.maps??={};s.mapLinks??={}
 if(s.chart){
  s.maps['map-legacy']={name:'旧版星图',cells:beaconCells(s.chart)}
  for(const id of [...Object.keys(s.programNames),'fuel','broadcast','loop','search','square'])s.mapLinks[id]='map-legacy'
  delete s.chart
 }
}
migrateCharts(data)
function mapNameUsed(name,except){
 return Object.entries({...builtInMaps,...data.maps}).some(([id,m])=>id!==except&&nameKey(m.name)===nameKey(name))
}
function mapName(base){
 let title=base
 for(let i=2;mapNameUsed(title);i++){
  const suffix=' ('+i+')'
  title=base.slice(0,60-suffix.length).trimEnd()+suffix
 }
 return title
}
const sharedCount=()=>Object.values(data.mapLinks).filter(id=>id===mapId).length
function menu(){
 const select=$('atlasSelect')
 select.replaceChildren()
 for(const [title,collection] of [['内置星图',builtInMaps],['我的星图',data.maps]]){
  if(!Object.keys(collection).length)continue
  const group=document.createElement('optgroup')
  group.label=title
  for(const [id,m] of Object.entries(collection))group.append(new Option(m.name,id))
  select.append(group)
 }
 select.value=mapId
 $('renameChart').disabled=$('deleteChart').disabled=!data.maps[mapId]
}
function openLinkedChart(){
 mapId=data.mapLinks[data.sample]||lessonsById[data.sample]?.map||'initial'
 currentMap=data.maps[mapId]||builtInMaps[mapId]
 undoCells=[]
 menu();updateBeacons()
}
function updateBeacons(){
 beacons=new Set(Object.keys(currentMap.cells).filter(i=>currentMap.cells[i]==='beacon').map(Number))
}
function persistMap(message){
 $('mapNotice').textContent=save()?message:'未能保存到浏览器。请先导出这张星图。'
}
function linkMap(id){
 data.mapLinks[data.sample]=id
 openLinkedChart();home()
 persistMap('已为当前程序关联「'+currentMap.name+'」。')
}
function addMap(name,cells){
 const id='map-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
 data.maps[id]={name:mapName(name),cells:{...cells}}
 linkMap(id)
}
$('atlasSelect').onchange=()=>linkMap($('atlasSelect').value)
function aheadType(){
 if([x===8,y===5,x===0,y===0][dir()])return 'wall'
 return currentMap.cells[9*y+x+[1,9,-1,-9][dir()]]||'empty'
}
function locationLabel(){
 const type=currentMap.cells[9*y+x]
 return type?'　·　'+bodyTypes[type]+(visitedBodies.has(9*y+x)?' ✓':''):''
}
const artwork={
 beacon:'<circle r="24" fill="#162445" stroke="#ffcb69" stroke-width="2"/><path d="M0 -16 12 0 0 16 -12 0Z" fill="#ffcb69"/><circle r="4" fill="#fff"/>',
 planet:'<g transform="rotate(-24)"><ellipse rx="34" ry="9" fill="none" stroke="#a590ec" stroke-width="4"/><circle r="23" fill="url(#planet)" stroke="#ffbdc1"/><path d="M-34 0a34 9 0 0 0 68 0" stroke="#ffe0b8" stroke-width="4" fill="none"/></g>',
 asteroid:'<path d="M-27 -8 -16 -23 6 -26 25 -11 21 11 6 24 -15 20 -26 8Z" fill="#745463" stroke="#f3a081" stroke-width="2"/><path d="M-26 -8 -9 1 5 -25 25 -11 10 0 6 24 -9 1 -15 20" fill="#ad746d" stroke="#da927b"/><circle cx="-12" cy="-11" r="5" fill="#563949"/><circle cx="13" cy="6" r="4" fill="#533649"/>',
 station:'<g transform="rotate(-18)"><path d="M-24 0H24M0 -25V25" stroke="#e2edff" stroke-width="6"/><path d="M-32 -14h14v28h-14zM18 -14h14v28h-14z" fill="#295dac" stroke="#75d7ff" stroke-width="2"/><path d="M-32 -5h14m-14 10h14M18 -5h14M18 5h14" stroke="#75d7ff"/><circle r="13" fill="#193655" stroke="#d8efff" stroke-width="5"/><circle r="6" fill="#6cf8dc"/></g>'
}
function drawBodies(){
 $('objects').innerHTML=Object.entries(currentMap.cells).map(([i,type])=>{
  const done=found.has(+i)||visitedBodies.has(+i)
  return '<g data-cell="'+i+'" data-kind="'+type+'" transform="translate('+pos(i%9,Math.floor(i/9))+')"><title>'+bodyTypes[type]+'</title>'+artwork[type]+(done?'<circle cx="22" cy="-20" r="12" fill="#60f4d1"/><path d="M15 -20l5 5 9 -11" fill="none" stroke="#09283a" stroke-width="3"/>':'')+'</g>'
 }).join('')
}
function editing(value){
 paint=value
 $('brushes').hidden=!value
 $('paint').textContent=value?'完成编辑':'编辑星图'
 $('paint').setAttribute('aria-pressed',value)
 $('map').style.cursor=value?'crosshair':''
 if(data.exploring&&currentMap)$('mapNotice').textContent=value?'先看上边的列号，再看左边的行号。左上角 [0, 0] 留给星舰。':'当前程序会记住这张星图。编辑内置图或共享图时自动创建副本。'
 $('undoCell').disabled=!undoCells.length
}
function selectBrush(type){
 brush=type
 for(const button of $('brushes').querySelectorAll('[data-brush]'))button.setAttribute('aria-pressed',button.dataset.brush===type)
}
for(const [type,name] of Object.entries({...bodyTypes,erase:'擦除'})){
 const button=document.createElement('button')
 button.dataset.brush=type
 button.innerHTML=(artwork[type]?'<svg viewBox="-36 -36 72 72" aria-hidden="true">'+artwork[type]+'</svg>':'× ')+name
 button.onclick=()=>selectBrush(type)
 $('brushes').append(button)
}
selectBrush(brush)
const undoCell=document.createElement('button')
undoCell.id='undoCell';undoCell.textContent='↶ 撤销'
$('brushes').append(undoCell)
function changedMap(){
 updateBeacons();chart();$('undoCell').disabled=!undoCells.length
 persistMap('已自动保存「'+currentMap.name+'」 · '+Object.keys(currentMap.cells).length+' 个物体')
}
undoCell.onclick=()=>{if(undoCells.length){currentMap.cells=undoCells.pop();changedMap()}}
$('paint').onclick=()=>{
 if(paint){editing(false);persistMap('星图已保存。点击运行，从左上角启航。');return}
 home();editing(true)
 say('小行星挡路。可以飞到星球上勘测、在空间站停靠，或在信标处扫描。')
}
$('map').addEventListener('click',e=>{
 if(!paint||debugging()||!data.exploring)return
 const point=new DOMPoint(e.clientX,e.clientY).matrixTransform($('map').getScreenCTM().inverse())
 if(point.x<0||point.y<0||point.x>=720||point.y>=480)return
 const i=Math.floor(point.x/80)+9*Math.floor(point.y/80)
 if(!i)return say('这里是新星号的起点，请选其他格子。')
 if(currentMap.cells[i]===(brush==='erase'?undefined:brush))return
 if(!data.maps[mapId]||sharedCount()>1){
  addMap(currentMap.name.slice(0,52)+' 副本',currentMap.cells)
  editing(true)
 }
 undoCells.push({...currentMap.cells})
 if(undoCells.length>80)undoCells.shift()
 if(brush==='erase')delete currentMap.cells[i]
 else currentMap.cells[i]=brush
 changedMap()
 say(coords(i)+(brush==='erase'?' 已清空。':' 已放置'+bodyTypes[brush]+'。')+'可以继续编辑，或点「运行」测试航线。')
})
$('saveChart').onclick=()=>persistMap('已保存「'+currentMap.name+'」及与当前程序的关联。')
$('shuffle').onclick=()=>{
 const cells={}
 while(Object.keys(cells).length<7)cells[1+Math.floor(Math.random()*53)]='beacon'
 addMap('随机星图',cells)
}
const atlasDialog=$('atlasDialog')
function mapDialog(action){
 const removing=action==='delete'
 atlasDialog.dataset.action=action
 $('atlasTitle').textContent={new:'新建空白星图',rename:'重命名星图',delete:'删除星图？'}[action]
 $('atlasLabel').hidden=$('atlasName').disabled=removing
 $('atlasName').value=action==='new'?mapName('未命名星图'):currentMap.name
 $('atlasInfo').textContent=removing?'删除「'+currentMap.name+'」后，关联它的 '+sharedCount()+' 个程序会改用初始星图。代码和断点会保留。此操作不能撤销。':action==='new'?'新星图会自动关联到当前程序。':'重命名会同步到所有关联程序。'
 $('atlasError').textContent=''
 $('atlasConfirm').textContent=removing?'确认删除':'保存'
 $('atlasConfirm').classList.toggle('danger',removing)
 atlasDialog.showModal()
 if(removing)$('atlasCancel').focus()
 else $('atlasName').select()
}
$('newChart').onclick=()=>mapDialog('new')
$('renameChart').onclick=()=>mapDialog('rename')
$('deleteChart').onclick=()=>mapDialog('delete')
$('atlasCancel').onclick=()=>atlasDialog.close()
$('atlasForm').onsubmit=e=>{
 e.preventDefault()
 const action=atlasDialog.dataset.action
 if(action==='delete'){
  delete data.maps[mapId]
  for(const [id,link] of Object.entries(data.mapLinks))if(link===mapId)data.mapLinks[id]='initial'
  linkMap('initial')
 }else{
  const name=$('atlasName').value.trim().normalize('NFC')
  if(!validProgramName(name))return $('atlasError').textContent='请输入有效的星图名称，避免特殊符号或系统保留名称。'
  if(mapNameUsed(name,action==='rename'?mapId:null))return $('atlasError').textContent='已有同名星图，请换个名称。'
  if(action==='new'){addMap(name,{});selectBrush('beacon');editing(true)}
  else{currentMap.name=name;menu();persistMap('已重命名为「'+name+'」。')}
 }
 atlasDialog.close()
}
$('exportChart').onclick=()=>{
 const text=JSON.stringify({format:'starship-academy-map',version:1,map:currentMap},null,2)
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 const link=document.createElement('a')
 link.download=currentMap.name+'.star.json';link.href=url
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
 $('mapNotice').textContent='已请求下载星图文件。程序和断点请用完整存档迁移。'
}
$('importChart').onclick=()=>{ $('chartFile').value='';$('chartFile').click() }
$('chartFile').onchange=async()=>{
 const file=$('chartFile').files[0],sample=data.sample,previous=mapId
 if(!file)return
 try{
  if(file.size>65536)throw Error()
  const doc=JSON.parse(await file.text())
  if(doc?.format!=='starship-academy-map'||doc.version!==1||!validMap(doc.map))throw Error()
  if(debugging()||!data.exploring||sample!==data.sample||previous!==mapId)return say('当前场景已切换，请重新导入。')
  addMap(doc.map.name,doc.map.cells)
 }catch{$('mapNotice').textContent='导入失败。请选择有效的 .star.json 星图文件，当前星图未改变。'}
}
