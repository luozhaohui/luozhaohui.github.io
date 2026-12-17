// The same palette is used for editing and for validating imported solutions.
const missionCommand=k=>commands[k][0].split('(')[0]
function missionPalette(i,t,practiceVariant,bonus=!!data.stars[i]?.[t]){
 const tools=practiceVariant?.tools||challenges[i][t-1]?.tools||missions[i][6]
 const labels={},tests={}
 for(const k of tools.split(' '))if(k!=='call')labels[missionCommand(k)]=names[k]
 labels.print=blockLabels.print
 if(i>=3)for(const k of ['repeat','break','continue'])labels[k]=blockLabels[k]
 if(bonus&&i===2)labels.repeat=blockLabels.repeat
 if(bonus&&(i===3||i===4)&&!practiceVariant?.square){
  labels.while=blockLabels.while
  tests['not at_target()']='尚未抵达终点'
 }
 if(i>=5){
  labels.if=blockLabels.if;labels.while=blockLabels.while
  if(i===5)tests['rock_ahead()']='前方有碎石'
  if(i===6)tests['signal_here()']='收到信号'
  if(i===7)tests['energy_left() == 0']='能源耗尽'
  tests['not at_target()']='尚未抵达终点'
  tests['at_target()']='已到终点'
 }
 if(i>=10){
  labels.set=blockLabels.set;labels.change=blockLabels.change
  tests.compare=blockTests.compare
 }
 if(i>=16){labels.def=blockLabels.def;labels.call=blockLabels.call}
 if(i>=11)labels.calc='计算'
 if(i>=18)labels.return='返回结果'
 if(i===13||i===14)Object.assign(tests,{
  'signal_here()':'本站亮灯','not signal_here()':'本站没亮灯',
  'signal_here() and not at_target()':'亮灯且不是终点',
  'signal_here() or at_target()':'亮灯或是终点',
  'not signal_here() and not at_target()':'没亮灯且不是终点'
 })
 const sensors={...readouts}
 if(i>=10)sensors.reading='仪表读数'
 if(i===13||i===14)sensors.signal_here='本站亮灯'
 if(i>=5)sensors.at_target='已到终点'
 if(i===5)sensors.rock_ahead='前方有碎石'
 if(i===10&&t===2)tests['signal_here()']=sensors.signal_here='转向灯亮'
 if(i===6)sensors.signal_here='收到信号'
 if(i===7)sensors.energy_left='剩余能源'
 return {labels,tests,readouts:sensors,variables:i>=10,distance:i===2||i>=7||bonus&&i<2}
}
const blockHelp=[
 '小星正在标记第一枚信标。每点一次「前进」飞一格，试试点「输出 print」，选文字，向学院报平安。',
 '港口规定先点火再启航。把启动、前进、扫描按顺序排好。',
 '航道出现拐点。修改「前进」旁的数字，一次飞到下一个转弯处。',
 '点「重复」，在里面放「前进」和「输出」位置。飞过星云时，每一轮都会留下一条航迹。',
 '记录器不止一枚。循环内还能放多条指令，也能再嵌套循环。',
 '碎石出现在不同格子。把判断放进循环，回上一层后添加每轮的前进。',
 '求救声只有在部分格子清晰。先前进，再判断信号，必要时用「＋ 否则」。',
 '先数到下一座闪电站要飞几格；到站后充能，再规划下一段。进阶的等长航程还可以用循环和「尚未抵达终点」判断；还可以用「输出」查看剩余能源。',
 '故障导航留下了错误航迹。修改转向或格数，单步验证，「恢复」可找回原程序。',
 '救援就在眼前！重复巡检每一站，点「加到程序末尾」再添加救援。'
]
// Run once per profile, including old profiles imported from JSON.
function updateFirstSeason(player){
 if(player.basicCourse===true)return
 const retired=text=>typeof text==='string'&&/^\s*(?:def\s|[a-zA-Z_]\w*\s*[+*-]?=(?!=)|print\(\s*[a-zA-Z_]\w*\s*[,)]|for\s+(?!_\s)\w+\s+in\b)/m.test(text)
 for(let i=0;i<10;i++){
  for(let t=0;t<3;t++){
   const id=t?i+'-'+t:String(i),slot='mission:'+id
   const tree=player.drafts?.[id]
   if(retired(player.pyDrafts?.[id])||tree!==undefined&&(!Array.isArray(tree)||!validBlockTree(tree,missionPalette(i,t,null,!!player.stars?.[i]?.[t])))){
    delete player.drafts?.[id]
    delete player.pyDrafts?.[id]
    delete player.breakpoints?.[slot]
    delete player.blockEdits?.[slot]
   }
   if(retired(player.stars?.[i]?.[t]))player.stars[i][t]='旧版任务已完成'
  }
  if(retired(player.logs?.[i]))player.logs[i]='旧版任务已完成'
 }
 player.basicCourse=true
}
function missionTree(saved){
 if(Array.isArray(saved))return saved
 if(level!==8)return []
 return (variant.bad||[4,'right',2,'scan']).map(v=>typeof v==='number'?{cmd:'move',n:v}:newQuestBlock(missionCommand(v)))
}

// Count written actions once, even when a loop or function runs many times.
function missionActionCount(branch){
 return branch.reduce((n,c)=>{
  if(c.cmd==='if')return n+missionActionCount(c.body)+missionActionCount(c.otherwise)
  if(['repeat','while','def'].includes(c.cmd))return n+missionActionCount(c.body)
  return n+(freeStatement(c.cmd)?0:1)
 },0)
}
