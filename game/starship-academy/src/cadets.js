// Reuse the same star count as the mission board for every profile.
function showStars(){
 $('scores').textContent='🏆 星星榜 · '+totalStars()+' ★'
}
function showCadet(){
 $('cadet').textContent=data.cadetName?'✎ 学员 · '+data.cadetName:'✎ 填写学员名字'
}
function cadets(){
 const players=[{id:key,name:data.cadetName,score:totalStars()}]
 try{
  for(const id of Object.keys(localStorage)){
   if(id===key||!(id===defaultKey||profileKey(id)))continue
   let entry
   try{entry=JSON.parse(localStorage.getItem(id))}catch{continue}
   if(entry?.logs)players.push({id,name:entry.cadetName,score:totalStars(entry)})
  }
 }catch{} // The current player can still play without browser storage.
 return players
}
function cadetTaken(name,except){
 return !!name&&cadets().some(p=>p.id!==except&&p.name===name)
}
function switchCadet(id){
 try{
  if(!localStorage.getItem(id))throw Error()
  localStorage.setItem(activeKey,id)
 }catch{
  alert('无法切换学员，请检查浏览器存储设置。')
  return
 }
 location.reload()
}
$('scores').onclick=()=>{
 const rows=$('scoreRows')
 rows.replaceChildren()
 let rank=0,last
 cadets().sort((a,b)=>b.score-a.score).forEach(({id,name,score},i)=>{
  if(score!==last)rank=i+1
  last=score
  const row=document.createElement('div'),label=document.createElement('span')
  const points=document.createElement('b'),action=document.createElement('button')
  row.className='scoreRow'
  label.textContent=rank+'　'+(name||(id===defaultKey?'未命名学员':'学员 '+id.slice(-4)))
  points.textContent='★ '+score
  action.textContent=id===key?'改名':'切换'
  if(id===key)row.classList.add('current')
  action.onclick=()=>{
   if(id===key){$('scoreDialog').close();editCadet(false)}
   else if(save())switchCadet(id)
   else alert('当前进度保存失败，请先导出存档。')
  }
  row.append(label,points,action)
  rows.append(row)
 })
 $('scoreDialog').showModal()
}
let creatingCadet=false
function editCadet(create){
 creatingCadet=create
 const input=$('cadetName')
 $('cadetTitle').textContent=create?'新建学员':'学员名字'
 $('cadetForm').querySelector('input + p').textContent=create?
  '新学员从零开始，原学员的进度和程序会保留。':'留空保存可清除名字。改名不会改变游戏进度。'
 input.required=create
 input.setCustomValidity('')
 input.value=create?'':data.cadetName||''
 $('cadetDialog').showModal()
 input.select()
}
$('cadet').onclick=()=>editCadet(false)
$('newCadet').onclick=()=>editCadet(true)
$('cadetCancel').onclick=()=>$('cadetDialog').close()
$('cadetName').oninput=event=>event.target.setCustomValidity('')
$('cadetForm').onsubmit=event=>{
 event.preventDefault()
 const input=$('cadetName'),name=input.value.trim().normalize('NFC')
 function error(message){
  input.setCustomValidity(message)
  input.reportValidity()
 }
 if((creatingCadet||name)&&!validCadetName(name))return error('请填写 1 到 16 个字符的昵称。')
 if(cadetTaken(name,creatingCadet?null:key))return error('已有同名学员，请换一个昵称。')
 if(creatingCadet){
  if(!save())return error('当前进度保存失败，请先导出存档。')
  const id=defaultKey+'-cadet-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
  try{localStorage.setItem(id,JSON.stringify({cadetName:name,logs:{},drafts:{},sound:data.sound}))}
  catch{return error('新建失败，请检查浏览器存储空间。')}
  return switchCadet(id)
 }
 if(name)data.cadetName=name
 else delete data.cadetName
 showCadet()
 $('cadetDialog').close()
 if(!save())say('浏览器无法保存名字，本次仍可使用。请导出存档保留修改。')
}
