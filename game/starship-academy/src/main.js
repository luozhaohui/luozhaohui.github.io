updateFirstSeason(data)
load(data.current||0)
if(data.exploring)enterSpace(data.activeQuest||'')

showCadet()

for(const [panelId,outputId] of [['blockConsolePanel','qOutput'],['pythonConsolePanel','console']]){
 const panel=$(panelId),output=$(outputId),summary=panel.querySelector('summary')
 const title=panelId==='blockConsolePanel'?'指令运行输出':'控制台'
 new MutationObserver(()=>{
  const value=output.textContent.trim()
  const hasOutput=!!value&&value!=='准备就绪。print() 的结果会显示在这里。'
  summary.textContent=title+(hasOutput?' · 有新输出':' · 点击查看')
  if(hasOutput)panel.open=true
 }).observe(output,{childList:true,characterData:true,subtree:true})
}

window.bootProgress?.(95,"正在绘制航线…")
startDailyTime()
window.finishBoot?.()
