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
 '小星正在标记第一枚信标。每点一次「前进」飞一格，第 4 关会解锁循环。',
 '港口规定先点火再启航。把启动、前进、扫描按顺序排好。',
 '航道出现拐点。修改「前进」旁的数字，一次飞到下一个转弯处。',
 '星云里同一段航线要重复。点「重复」加入前进，回「主程序」继续规划。',
 '记录器不止一枚。循环内还能放多条指令，也能再嵌套循环。',
 '碎石出现在不同格子。把判断放进循环，回上一层后添加每轮的前进。',
 '求救声只有在部分格子清晰。先前进，再判断信号，必要时用「＋ 否则」。',
 '先数到下一座闪电站要飞几格；到站后充能，再规划下一段。进阶的等长航程还可以用循环和「尚未抵达终点」判断；也可以用变量记录能源。',
 '故障导航留下了错误航迹。修改转向或格数，单步验证，「恢复」可找回原程序。',
 '救援就在眼前！定义巡检函数 patrol，回主程序调用，再执行救援。'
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
