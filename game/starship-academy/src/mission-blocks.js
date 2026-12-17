// The same palette is used for editing and for validating imported solutions.
const missionCommand=k=>commands[k][0].split('(')[0]
function missionPalette(i,t){
 const tools=challenges[i][t-1]?.tools||missions[i][6]
 const labels={},tests={}
 for(const k of tools.split(' '))if(k!=='call')labels[missionCommand(k)]=names[k]
 labels.print=blockLabels.print
 if(i>=3)for(const k of ['repeat','break','continue'])labels[k]=blockLabels[k]
 if(i>=5){
  labels.if=blockLabels.if;labels.while=blockLabels.while
  if(i===5)tests['rock_ahead()']='前方有碎石'
  if(i===6)tests['signal_here()']='收到信号'
  if(i===7)tests['energy_left() == 0']='能源耗尽'
  tests['not at_target()']='尚未抵达终点'
  tests['at_target()']='已到终点'
 }
 if(i>=7){
  labels.set=blockLabels.set;labels.change=blockLabels.change
  tests.compare=blockTests.compare
 }
 if(i===9){labels.def=blockLabels.def;labels.call=blockLabels.call}
 const sensors={...readouts}
 if(i>=5)sensors.at_target='已到终点'
 if(i===5)sensors.rock_ahead='前方有碎石'
 if(i===6)sensors.signal_here='收到信号'
 if(i===7)sensors.energy_left='剩余能源'
 return {labels,tests,readouts:sensors,variables:i>=7,distance:i===2||i>=7}
}
const blockHelp=[
 '每点一次前进，星舰就飞一格。第 4 关解锁循环。',
 '按从上到下的顺序执行。下一关可以修改格数。',
 '新解锁 · 点击前进旁的数字，设置飞行格数。',
 '新解锁 · 点「重复」后添加前进，点「主程序」退出循环。第 4 至 7 关每次前进一格。',
 '循环内还能嵌套循环。点「上一层」退出一层。',
 '新解锁 · 把判断放进循环。点「上一层」回到循环内，再添加前进。',
 '先前进，再判断信号。「＋ 否则」用于条件不成立时。',
 '新解锁 · 用赋值和增加修改变量。前进格数也能填变量名。',
 '修改转向或格数，再单步验证。点「恢复」找回故障程序。',
 '新解锁 · 定义巡检函数 patrol，回主程序调用，再救援。'
]
function missionTree(saved){
 if(Array.isArray(saved))return saved
 if(!saved){
  if(level!==8)return []
  return (variant.bad||[4,'right',2,'scan']).map(v=>typeof v==='number'?{cmd:'move',n:v}:newQuestBlock(missionCommand(v)))
 }
 // Translate the original two fixed slots without changing their execution order.
 const [a,b]=saved.rows.map(row=>row.map(({k,n})=>k==='call'?newQuestBlock('call'):{cmd:missionCommand(k),n:n||1}))
 if(level===9)return [{...newQuestBlock('def'),body:a},...b]
 if(level<3||level>6)return a
 const loop={cmd:'repeat',n:level>=5&&!variant.rounds?5:saved.times,body:a}
 if(level===5)loop.body=[{...newQuestBlock('if'),test:'rock_ahead()',body:a},...b]
 if(level===6)loop.body=[...a,{...newQuestBlock('if'),body:b}]
 return [loop]
}

// Count written actions once, even when a loop or function runs many times.
function missionActionCount(branch){
 return branch.reduce((n,c)=>{
  if(c.cmd==='if')return n+missionActionCount(c.body)+missionActionCount(c.otherwise)
  if(['repeat','while','def'].includes(c.cmd))return n+missionActionCount(c.body)
  return n+(freeStatement(c.cmd)?0:1)
 },0)
}
