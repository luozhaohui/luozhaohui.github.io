const questEntry=()=>data.quests[questId]
const questTrial=()=>questEntry().trials[questEntry().active]
const questBreakpoint=(id,t)=>'quest:'+id+(t?':'+t:'')
const questEarned=entry=>entry.trials.filter(t=>t.passed).length
const questStars=entry=>'★'.repeat(questEarned(entry))+'☆'.repeat(3-questEarned(entry))
const questOps={move:'前进',turn_left:'↶ 左转',turn_right:'↷ 右转',scan:'扫描',survey:'勘测',dock:'停靠',check_systems:'自检',transmit:'回传'}
function questRules(q){
 return JSON.stringify([q.map.cells,q.start,q.dir,q.end,q.face,q.limit,q.beacon,q.planet,q.station,q.protocol])
}
function questSpecs(q){
 return tiers.map((_,i)=>({...q,protocol:i}))
}
function makeQuest(specs,old,active=0){
 return {active,python:old?.python??false,trials:specs.map((spec,i)=>{
  const prior=old?.trials[i]
  return {spec,code:prior?.code??null,blocks:prior?.blocks||[],passed:!!prior?.passed&&questRules(prior.spec)===questRules(spec)}
 })}
}
function upgradeQuest(old){
 const entry=makeQuest(questSpecs(old.spec))
 entry.python=true
 entry.trials[0].code=old.code;entry.trials[0].passed=old.passed
 return entry
}
for(const [id,q] of Object.entries(data.quests))if(!q.trials)data.quests[id]=upgradeQuest(q)
function validQuestTrials(trials){
 return Array.isArray(trials)&&trials.length===3&&trials.every(t=>
  t&&typeof t==='object'&&typeof t.passed==='boolean'&&(t.code===null||typeof t.code==='string')&&
  !questProblem(t.spec)&&t.spec.name===trials[0].spec.name&&
  validBlockTree(t.blocks)
 )&&new Set(trials.map(t=>questRules(t.spec))).size===3
}
function flightAPI(){
 return !questId?api:{...api,'check_systems()':'出发前执行系统自检','transmit()':'达到目标后回传报告'}
}
let checked=false,reported=false
function resetQuestFlight(){
 checked=reported=false
}
function questHint(){
 return ['完成全部目标就会立即通关。','先执行自检 check_systems()，再开始行动。','先执行自检 check_systems()，满足其他条件后执行回传 transmit()。'][questTrial().spec.protocol]
}
function flightActionError(cmd){
 if(['here','ahead','position','heading','blocked','signal_here'].includes(cmd))return ''
 if(reported)return '回传应是最后一个动作。请在所有动作结束后再回传。'
 if(questTrial().spec.protocol&&!checked&&cmd!=='check_systems')return '请先执行自检 check_systems()。'
 return ''
}
function protocolAction(cmd){
 if(cmd==='check_systems'){checked=true;say('自检完成，准备启航。');return}
 const missing=goalList(questTrial().spec,true).filter(g=>!g.met&&!g.report)
 if(missing.length)return '回传前还需完成：'+missing.map(g=>g.label).join('、')
 reported=true;say('任务报告已回传。')
}
function importQuestCommands(){
 const t=questTrial()
 if(!t.blocks.length)return say('先在指令模式添加动作。')
 if(t.code!==null&&t.code!==blockProgram()&&!confirm('用当前挑战的指令覆盖手写代码？'))return
 delete data.blockEdits[draftKey()]
 t.code=null;source.value=blockProgram();save();home()
}
function questMode(py){
 if(questEntry().python===py)return
 stop();questEntry().python=py;startQuest()
}
function questHeader(){
 const entry=questEntry(),n=questEarned(entry)
 $('title').textContent=entry.trials[0].spec.name
 $('progress').textContent=n?'已通关 · '+n+' / 3 星':'任选一项通关 · 每项一星'
 $('challenges').replaceChildren(...entry.trials.map((t,i)=>{
  const b=libraryAction((t.passed?'★ ':'☆ ')+tiers[i],()=>{stop();entry.active=i;startQuest()})
  b.setAttribute('aria-pressed',i===entry.active)
  return b
 }))
}
function startQuest(){
 const entry=questEntry(),t=questTrial()
 currentMap=t.spec.map;updateBeacons();questHeader()
 $('objective').textContent=t.spec.brief||'完成星图上方的全部目标。'
 $('explore').textContent='自由探索'
 $('blocks').setAttribute('aria-pressed',!entry.python)
 $('py').setAttribute('aria-pressed',entry.python)
 $('questCommands').hidden=entry.python
 $('studio').hidden=!entry.python
 showBlockCoach(!entry.python)
 $('restore').hidden=false;$('restore').textContent='导入指令'
 if(entry.python)source.value=t.code??blockProgram()
 else renderBlocks()
 home();save()
 if(entry.python&&t.code!==null&&t.blocks.length&&t.code!==blockProgram())say('正在显示手写草稿。点「导入指令」可换成积木生成的代码。')
}
function questGoalsMet(){
 return goalList(questTrial().spec,true).every(g=>g.met)
}
function finishQuest(){
 const entry=questEntry(),trial=questTrial()
 const missing=goalList(trial.spec,true).filter(g=>!g.met)
 if(missing.length)return stop('尚未完成：'+missing.map(g=>g.label).join('、')+'。')
 const fresh=!trial.passed
 stop('全部条件已满足！');trial.passed=true;save();tone(880);questHeader()
 $('questResult').textContent=congratulate(questEarned(entry)===3?'三星达成！':'关卡已通关！')
 $('questStars').textContent=questStars(entry)
 $('questScore').textContent=tiers[entry.active]+(fresh?'挑战获得一星！':'挑战已完成，重复不加星。')+'本次移动 '+flightDistance+' 格。'
 const next=entry.trials.findIndex(t=>!t.passed)
 $('nextQuest').hidden=next<0
 if(next>=0){
  $('nextQuest').textContent='继续挑战 · '+tiers[next]
  $('nextQuest').onclick=()=>{$('questVictory').close();entry.active=next;startQuest()}
 }
 $('questVictory').showModal()
}
