// The interpreter stays suspended at the newest live frame. Older frames are
// immutable observations, so traversing them never repeats an action or print.
const traceFrames=[]
let cursor=-1,reviewing=false,pendingSeek=null
const debugging=()=>!!worker||reviewing
const backButtons=['qBack','pyBack','winBack','questBack'].map($)
function previousFrame(){
 let i=cursor-1
 while(i>=0&&!viewLine(traceFrames[i].line))i--
 return i
}
function updateBack(){
 const available=(waiting||!debugging())&&previousFrame()>=0
 for(const b of backButtons){
  b.disabled=!available
  b.title=available?'恢复上一步的变量、星舰和输出':'暂无可回退的步骤'
 }
 updateTimeline()
 $('winBack').hidden=$('questBack').hidden=!available
}
// Playback moves only through snapshots. The worker remains suspended.
let replayTimer=null,replayDirection=0,replaySpeed=1
function stopReplay(){
 clearTimeout(replayTimer)
 replayTimer=null
 replayDirection=0
}
function scheduleReplay(){
 clearTimeout(replayTimer)
 replayTimer=setTimeout(()=>{
  const next=cursor+replayDirection
  if(next===0||next===traceFrames.length-1)stopReplay()
  seekFrame(next)
  if(replayDirection)scheduleReplay()
 },1000/replaySpeed)
}
function startReplay(direction){
 stopReplay()
 if(traceFrames.length<2||debugging()&&!waiting)return
 replayDirection=direction
 if(direction===1&&cursor===traceFrames.length-1)seekFrame(0)
 updateTimeline()
 scheduleReplay()
}
function toggleReplay(){
 if(replayTimer!==null){
  clearTimeout(replayTimer)
  replayTimer=null
 }else if(replayDirection)scheduleReplay()
 updateTimeline()
}
const timelines=['q','py'].map(prefix=>{
 const slider=$(prefix+'Timeline'),first=$(prefix+'First'),latest=$(prefix+'Latest')
 slider.oninput=()=>requestSeek(slider.valueAsNumber)
 first.onclick=()=>requestSeek(0)
 latest.onclick=()=>requestSeek(traceFrames.length-1)
 const reverse=$(prefix+'Reverse'),pause=$(prefix+'PauseReplay'),play=$(prefix+'Replay'),speed=$(prefix+'Speed')
 reverse.onclick=()=>startReplay(-1)
 play.onclick=()=>startReplay(1)
 pause.onclick=toggleReplay
 speed.onchange=()=>{
  replaySpeed=Number(speed.value)
  for(const t of timelines)t.speed.value=speed.value
  if(replayTimer!==null)scheduleReplay()
  updateTimeline()
 }
 return {slider,first,latest,reverse,pause,play,speed,label:$(prefix+'History')}
})
function updateTimeline(){
 const max=Math.max(0,traceFrames.length-1)
 const index=Math.max(0,pendingSeek??cursor)
 const text='第 '+index+' / '+max+' 步'
 const ready=max>0&&(waiting||!debugging())
 const playing=replayTimer!==null
 if(replayDirection){
  const direction=replayDirection===1?'正放':'倒放'
  say((playing?'正在'+direction:'已暂停'+direction)+' · 第 '+index+' 步 · '+replaySpeed+'×')
 }
 for(const {slider,first,latest,label,reverse,pause,play} of timelines){
  reverse.disabled=!ready||!index
  play.disabled=!ready
  pause.disabled=!replayDirection
  pause.textContent=replayDirection&&!playing?'▷ 继续':'Ⅱ 暂停'
  reverse.setAttribute('aria-pressed',playing&&replayDirection===-1)
  play.setAttribute('aria-pressed',playing&&replayDirection===1)
  slider.disabled=!max
  first.disabled=!index
  latest.disabled=index===max
  slider.max=max
  slider.value=index
  slider.style.setProperty('--played',(max?100*index/max:0)+'%')
  slider.setAttribute('aria-valuetext',text)
  label.textContent=text
 }
}
function requestSeek(index){
 stopReplay()
 if(!traceFrames[index])return
 // If a flight command is still changing the map, wait for its next
 // statement boundary. Only the most recent drag destination matters.
 if(worker&&!waiting&&autoTimer===null){
  pendingSeek=index
  updateTimeline()
  return
 }
 seekFrame(index)
}
function discardFrames(){
 stopReplay()
 pendingSeek=null
 traceFrames.length=0;cursor=-1;reviewing=false
 updateBack()
}
function recordFrame(line,vars,calls=[]){
 // Only ship API calls advance steps. Share unchanged snapshots between
 // statements, including repeated loop tests and prints.
 const prior=traceFrames.at(-1)
 let ship=prior?.ship
 if(!prior||prior.steps!==steps||(!data.exploring&&ship.reportText!==state.reportText)){
  ship=data.exploring?
   {x,y,direction,path,found:[...found],bodies:[...visitedBodies],flightDistance,checked,reported}:
   {...state,visited:new Set(state.visited)}
 }
 const output=blockOutput.textContent
 traceFrames.push({line,vars,calls,ship,steps,output:prior?.output===output?prior.output:output})
 cursor=traceFrames.length-1
 updateTimeline()
}
function restoreFrame(index){
 cursor=index
 const f=traceFrames[index],s=f.ship
 traceLine=f.line;steps=f.steps
 $('wave').getAnimations().forEach(a=>a.cancel())
 $('ship').style.transition='none'
 if(data.exploring){
  ;({x,y,direction,path,flightDistance,checked,reported}=s)
  found=new Set(s.found)
  visitedBodies.clear()
  for(const i of s.bodies)visitedBodies.add(i)
  chart()
 }else{
  state={...s,visited:new Set(s.visited)}
  draw()
 }
 $('ship').getBoundingClientRect();$('ship').style.transition=''
 for(const box of [out,blockOutput]){
  box.textContent=f.output;box.scrollTop=box.scrollHeight
 }
 previousValues=new Map((traceFrames[index-1]?.vars||[]).map(v=>[v.local+':'+v.name,v.text]))
 displayValues(f.vars,f.calls)
}
function seekFrame(index){
 pendingSeek=null
 if(!traceFrames[index])return
 cancelConversion?.()
 for(const dialog of [$('win'),$('questVictory')])if(dialog.open)dialog.close()
 if(!worker&&!reviewing){
  if(index===cursor)return
  reviewing=true
  lockExecution(true,false)
 }
 if(traceFrames[index].line&&!viewLine(traceFrames[index].line))showRawTrace('这一步没有对应的积木。')
 restoreFrame(index)
 if(!traceLine)return finishReview()
 const line=viewLine(traceLine)
 pauseTrace(atBreakpoint(line))
 if(!replayDirection)say('第 '+index+' 步 · 停在第 '+line+' 行执行前。可以单步或继续运行。')
}
function stepBack(){
 const index=previousFrame()
 if(index>=0&&(waiting||!debugging()))requestSeek(index)
}
for(const button of backButtons)button.onclick=stepBack
function finishReview(){
 positionLine();traceStatus('执行结束')
 stop(traceFrames[cursor].message)
}

// When the original run has ended, review the recorded result without
// submitting the mission again. Normalize line numbers to the final editor.
function endHistory(message,keep){
 stopReplay()
 if(!keep||!traceFrames.length)return discardFrames()
 // A runtime error has no final variables message. Keep a terminal frame so
 // the first back click lands on the statement that failed, before its action.
 if(traceFrames[cursor].line)recordFrame(0,traceFrames[cursor].vars)
 if(debugView&&!debugView.temporary&&debugView.origin!==debugView.blocks){
  // Keep the original source if translating would lose a recorded step.
  if(traceFrames.some(f=>f.line&&!viewLine(f.line)))debugView.temporary=true
  else for(const f of traceFrames)f.line=viewLine(f.line)
 }
 if(pendingSeek!==null){
  const target=traceFrames[pendingSeek]
  pendingSeek=null
  // Finish normal completion/award handling before entering review.
  queueMicrotask(()=>{if(target)seekFrame(traceFrames.indexOf(target))})
 }
 traceFrames[cursor].message=message
 reviewing=false
}
function advanceTrace(one){
 autoTimer=null
 let next=cursor+1
 while(next<traceFrames.length&&traceFrames[next].line&&!viewLine(traceFrames[next].line))next++
 if(next>=traceFrames.length){
  // The worker has not advanced during review. Resume it exactly once.
  if(cursor<traceFrames.length-1)restoreFrame(traceFrames.length-1)
  guard();worker.postMessage({resume:true})
  return
 }
 restoreFrame(next)
 if(!traceLine)return finishReview()
 updateTimeline()
 const line=viewLine(traceLine),hit=atBreakpoint(line)
 if(one||hit)return pauseTrace(hit)
 positionLine()
 traceStatus('执行第 '+line+' 行')
 autoTimer=setTimeout(()=>advanceTrace(false),traceFrames.length-next>12?0:runDelay(130))
}
