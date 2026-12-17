// Shared by all cadets, separate from exportable progress.
function startDailyTime(){
 const storageKey=defaultKey+'-daily-time'
 const minute=60000,limit=60*minute
 const counter=$('dailyTime'),notice=$('timeReminder'),rest=$('restDialog')
 let last=Date.now(),visible=!document.hidden,record,timeout,hideNotice,locked=false
 function read(day){
  let value=record
  try{
   const saved=JSON.parse(localStorage.getItem(storageKey))
   if(saved?.day===day&&Number.isFinite(saved.used)&&Number.isFinite(saved.through)&&
      (value?.day!==day||saved.used>=value.used))value=saved
  }catch{}
  return value?.day===day?value:{day,used:0,through:day}
 }
 function remind(n){
  notice.textContent='小星提醒你，今天还剩 '+n+' 分钟。'+(n===1?'准备收好航行记录，明天再出发！':'记得给眼睛放个假！')
  const dialog=document.querySelector('dialog[open]')
  ;(dialog||document.body).append(notice)
  notice.hidden=false
  clearTimeout(hideNotice)
  hideNotice=setTimeout(()=>notice.hidden=true,6500)
 }
 function lock(){
  if(locked)return
  locked=true
  notice.hidden=true
  pairRunner.stop()
  stop()
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
  document.querySelector('main').inert=true
  $('restSave').textContent=local?'学员进度和已保存的程序会留在舰桥里。':'浏览器无法保存进度，请保留此页面。'
  rest.showModal()
 }
 function update(active=!document.hidden){
  clearTimeout(timeout)
  const now=Date.now(),date=new Date(now)
  const day=date.setHours(0,0,0,0)
  const tomorrow=date.setDate(date.getDate()+1)
  const before=record?.day===day?limit-record.used:limit
  record=read(day)
  // Merge overlapping visible intervals instead of summing simultaneous tabs.
  const elapsed=visible?Math.max(0,now-Math.max(last,record.through,day)):0
  last=now
  visible=active
  if(elapsed&&record.used<limit){
   record.used=Math.min(limit,record.used+elapsed)
   record.through=now
   try{localStorage.setItem(storageKey,JSON.stringify(record))}catch{}
  }
  const left=limit-record.used
  const label='今日剩余 '+(left<minute?Math.ceil(left/1000)+' 秒':Math.ceil(left/minute)+' 分钟')
  if(counter.textContent!==label)counter.textContent=label
  counter.classList.toggle('short',left<=10*minute)
  if(!left)lock()
  else{
   if(locked){
    locked=false
    rest.close()
    document.querySelector('main').inert=false
    home()
   }
   const threshold=[1,5,10].find(n=>before>n*minute&&left<=n*minute)
   if(active&&threshold)remind(threshold)
  }
  if(active)timeout=setTimeout(update,Math.min(tomorrow-now,left?Math.min(1000,left):Infinity))
 }
 rest.oncancel=e=>e.preventDefault()
 rest.onclose=()=>{if(locked&&!rest.open)rest.showModal()}
 document.addEventListener('visibilitychange',()=>update())
 window.addEventListener('pagehide',()=>update(false))
 window.addEventListener('pageshow',()=>update())
 window.addEventListener('storage',e=>{
  if(e.key===storageKey&&document.hidden)update(false)
 })
 update()
}
