// Keep the example interpreter isolated from the editor, its worker and saves.
function selectPair(pair){
 const previous=$('pairRows').querySelector('.matched')
 for(const row of [previous,pair]){
  if(!row)continue
  row.classList.toggle('matched',row===pair)
  for(const item of row.querySelectorAll('button'))item.setAttribute('aria-pressed',row===pair)
 }
 if(!pair)return
 const pages=$('helpPages'),rect=pair.getBoundingClientRect()
 const top=pages.getBoundingClientRect().top+$('pairDock').offsetHeight
 const bottom=pages.getBoundingClientRect().bottom
 if(rect.top<top||rect.bottom>bottom)pages.scrollTop+=rect.top-top-8
}

const pairRunner=(()=>{
 const run=$('pairRun'),step=$('pairStep'),status=$('pairStatus'),output=$('pairOutput')
 let vm,flight,tick,line,paused,atTrace,first
 function stop(){
  clearTimeout(tick)
  vm?.terminate()
  vm=null
  run.textContent='▶ 运行'
  run.disabled=step.disabled=true
 }
 function ready(){
  run.disabled=step.disabled=false
 }
 function showShip(){
  const {state:s,level,marks}=flight
  const fields=['['+s.x+', '+s.y+'] '+ '→↓←↑'[(s.dir%4+4)%4],'前进 '+s.distance+' 格']
  if(level===1)fields.push(s.engine?'引擎已启动':'引擎关闭')
  if(level===7)fields.push('能源 '+s.energy)
  if(level===5)fields.push(s.shield?'护盾开启':s.probed?'已探测':'护盾关闭')
  if(s.decoded)fields.push('已解码')
  if(s.scanned)fields.push('已扫描')
  if(marks)fields.push('完成 '+s.visited.size+'/'+marks.length)
  if(s.rescued)fields.push('救援成功')
  $('pairShip').textContent=fields.join(' · ')
 }
 function reset(){
  stop()
  const id=examplePicker.value,space=id==='space',level=space?-1:Number(id)
  const variant=challenges[level]?.[exampleTier-1]||{}
  const m=space?{5:[0,0]}:missionFor(level,variant)
  flight={level,tier:exampleTier,variant,m,marks:variant.marks||originalPoints[level],state:initialShip(level,m),preview:true}
  output.textContent=''
  $('pairVars').textContent='暂无变量'
  status.textContent='准备就绪'
  selectPair(null)
  showShip()
 }
 function finish(message){
  stop();ready()
  status.textContent=message
 }
 function showVars(vars){
  $('pairVars').textContent=vars.map(v=>(v.local?'局部 ':'')+v.name+' = '+v.text).join(' · ')||'暂无变量'
 }
 function highlight(){
  selectPair($('pairRows').querySelector('[data-line="'+line+'"]'))
  status.textContent=(paused?'下一步':'执行')+' · 第 '+line+' 行'
 }
 function pause(){
  if(!vm)return
  clearTimeout(tick)
  paused=true
  run.textContent='▶ 继续'
  step.disabled=!atTrace
  status.textContent=atTrace?'下一步 · 第 '+line+' 行':'正在暂停…'
 }
 function resume(){
  clearTimeout(tick)
  highlight()
  atTrace=false
  step.disabled=true
  vm.postMessage({resume:true})
 }
 function trace(msg){
  line=msg.line
  atTrace=true
  showVars(msg.vars)
  highlight()
  if(paused){
   if(first)resume()
   else pause()
  }else tick=setTimeout(resume,runDelay(750))
  first=false
 }
 function command({cmd,n}){
  const {state:s,marks}=flight
  let value=null
  if(flight.level>=10&&['reading','signal_here','at_target'].includes(cmd))value=gateSensor(cmd,flight)
  else if(cmd==='at_target')value=arrived(s,flight.m)
  else if(cmd==='position')value=[s.x,s.y]
  else if(cmd==='heading')value='ESWN'[(s.dir%4+4)%4]
  else if(cmd==='energy_left')value=s.energy
  else if(cmd==='rock_ahead')value=marks.includes(s.x+1)
  else if(cmd==='signal_here')value=marks.includes(s.x)
  else if(cmd==='blocked'){
   // The built-in exploration example uses the unobstructed initial chart.
   const d=(s.dir%4+4)%4
   value=[s.x===8,s.y===5,s.x===0,s.y===0][d]
  }else{
   const action=Object.keys(commands).find(k=>commands[k][0].startsWith(cmd+'('))
   for(let j=0;j<n;j++){
    const error=act(action,flight)
    if(error)return finish(error)
   }
  }
  showShip()
  vm.postMessage({value})
 }
 function start(one){
  reset();ready()
  paused=one;atTrace=false;first=true
  step.disabled=true
  run.textContent=one?'▶ 继续':'Ⅱ 暂停'
  status.textContent='正在启动…'
  try{vm=createPythonWorker()}catch{return finish('无法启动 Python。')}
  const active=vm
  active.onerror=()=>{if(active===vm)finish('示例运行出错，请重试。')}
  active.onmessage=({data:msg})=>{
   if(active!==vm)return
   if(msg.error)return finish(msg.error)
   if(msg.done){
    showVars(msg.vars)
    return finish((flight.level>=0&&checkGoal(flight))||'运行完成')
   }
   if(msg.trace)return trace(msg)
   if(msg.text!==undefined){
    output.textContent+=msg.text;flight.output=output.textContent
    output.scrollTop=output.scrollHeight
    return
   }
   command(msg)
  }
  const actions=Object.values(commands).map(([call])=>call.split('(')[0])
  vm.postMessage({source:$('exampleCode').textContent,commands:[...actions,'energy_left','position','heading','rock_ahead','signal_here','blocked','reading','at_target'],debug:true})
 }
 run.onclick=()=>{
  if(!vm)return start(false)
  if(!paused)return pause()
  paused=false
  run.textContent='Ⅱ 暂停'
  if(atTrace)resume()
 }
 step.onclick=()=>vm?resume():start(true)
 $('pairReset').onclick=()=>{reset();if(previewBlocks)ready()}
 return {stop,reset,ready,pause}
})()
