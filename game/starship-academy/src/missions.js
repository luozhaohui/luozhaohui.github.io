// Untouched Python views follow the blocks. Editing creates an independent draft.
data.pyDrafts??={}
const pyTips=[
 '第一枚信标在右边三格。用 move() 追踪航迹。试试 print("出发！")，向学院报信。',
 '港口引擎还没启动。先写 start_engine()，再飞到信标，用 scan() 读取求救脉冲。',
 '信号在拐点转向上方。move(格数) 决定航程，turn_left() 让船头朝上。',
 '星云航道长五格。把 move() 放进 for 循环，调整 range 里的次数。再把 print(position()) 放到每轮末尾，看看飞到了哪里。',
 '三枚记录器正等待回收。让 move() 和 scan() 一起缩进到循环里。',
 '碎石会划伤船体。用 rock_ahead() 侦察，只有发现碎石才执行 shield()。',
 '紫色信号藏在某些格子。先 move()，再用 signal_here() 判断是否 reply()。',
 '起始能源只有 2 点。energy_left() 可以读取当前能源；先飞到两格外的闪电站，充能后再规划余下三格。',
 '导航程序在拐点走偏了。单步观察船头，找到需要 turn_left() 的那一行。',
 '晨曦号需要连续巡检。循环中前进并扫描，离开循环再 rescue()。'
]
const starters=[
 'move()',
 'start_engine()\n# 接下来飞向信标',
 'move(3)\n# 转向，再前进和扫描',
 'for _ in range(2):\n    move()',
 'for _ in range(3):\n    move()\n    # 在这里扫描',
 'for _ in range(5):\n    if rock_ahead():\n        pass  # 替换成护盾指令\n    move()',
 'for _ in range(5):\n    move()\n    if signal_here():\n        pass  # 回复信号',
 'print(energy_left())\nmove(2)\n# 充能后继续飞行',
 'move(4)\nturn_right()\nmove(2)\nscan()',
 'for _ in range(2):\n    move(2)\n    # 每站扫描\n# 循环结束后救援'
]
const commands={
 patrol:['patrol()','前进两格并扫描'],
 probe:['probe()','探测前方碎石'],decode:['decode()','解码当前信号'],upload:['upload()','上传扫描数据'],
 move:['move(1)','前进指定格数，默认一格'],
 left:['turn_left()','左转 90°'],right:['turn_right()','右转 90°'],
 scan:['scan()','扫描当前位置'],start:['start_engine()','启动引擎'],
 shield:['shield()','穿过下一格碎石'],reply:['reply()','回复本格信号'],
 charge:['charge()','按站点标注增加能源'],rescue:['rescue()','救援晨曦号']
}
function missionAPI(){
 const list=m[6].split(' ').filter(k=>k!=='call').map(k=>commands[k])
 if(level>=5||level>=3&&currentPalette().labels.while)list.push(['at_target()','已抵达终点吗？'])
 if(level>=10)list.push(['reading()','返回当前格的读数，空格为 0'])
 if(level===10&&tier===2)list.push(['signal_here()','脚下的左转灯亮了吗？'])
 if(level===13||level===14)list.push(['signal_here()','本站的巡逻灯亮了吗？'])
 if(level===5)list.push(['rock_ahead()','前方有碎石吗？'])
 if(level===6)list.push(['signal_here()','本格有求救信号吗？'])
 if(level===7)list.push(['energy_left()','读取剩余能源'])
 list.push(['position()','返回当前坐标'],['heading()','返回 E、S、W 或 N'])
 return Object.fromEntries(list)
}
function showMode(){
 const py=!!data.pythonMode
 $('blocks').setAttribute('aria-pressed',!py);$('py').setAttribute('aria-pressed',py)
 $('questCommands').hidden=py;$('studio').hidden=!py
 showBlockCoach(!py)
 if(data.exploring)return
 if(!py){renderBlocks();clearTrace();return}
 $('sample').hidden=true;$('pyHint').hidden=false;$('restore').hidden=false;$('restore').textContent='导入指令'
 setMissionEditor();home()
 if(data.pyDrafts[taskKey]!=null&&missionBlocks.length&&source.value!==blockProgram())say('已保留手写草稿。点「导入指令」可换成积木生成的代码。')
}
function setMissionEditor(){
 source.value=data.pyDrafts[taskKey]??(missionBlocks.length?blockProgram():customStarter())

}
function importBlocks(){
 if(!missionBlocks.length)return say('本关还没有指令。切换到指令模式，添加动作后再导入。')
 if(source.value!==blockProgram()&&!confirm('用本关指令生成的代码替换当前 Python 草稿？'))return
 delete data.blockEdits[draftKey()];delete data.pyDrafts[taskKey];save();setMissionEditor();home()
}
function switchMode(py){
 if(questId)return questMode(py)
 if(data.exploring)return spaceMode(py)
 if(!!data.pythonMode===py&&$('practice').hidden)return
 if(!$('practice').hidden){data.pythonMode=py;return leavePractice()}
 stop();data.pythonMode=py;save();reset();showMode()
}

$('pyHint').onclick=()=>say(variant.hint||pyTips[level])
async function runMissionCommand(current,{cmd,n},finishIfReady){
 if(++steps>500)return stop('已达到 500 次指令上限，请检查循环。')
 let value=null
 if(level>=10&&['reading','signal_here','at_target'].includes(cmd))value=gateSensor(cmd,missionContext())
 else if(cmd==='at_target')value=arrived()
 else if(cmd==='position')value=[state.x,state.y]
 else if(cmd==='heading')value='ESWN'[(state.dir%4+4)%4]
 else if(cmd==='energy_left')value=state.energy
 else if(cmd==='rock_ahead'||cmd==='signal_here'){
  value=points[level].includes(state.x+(cmd==='rock_ahead'?1:0))
  state.condition=value?'真':'假';draw()
 }else{
  const k=Object.keys(commands).find(k=>commands[k][0].startsWith(cmd+'('))
  if(!k||!m[6].split(' ').includes(k))return stop('本关没有这个动作，请查看指令手册。')
  for(let i=0;i<n;i++){
   const err=act(k)
   if(err)return stop(err)
   say(k==='move'?'向'+'右下左上'[(state.dir%4+4)%4]+'前进':names[k]);tone(520);draw()
   await wait(runDelay(k==='scan'?650:550))
   if(worker!==current||finishIfReady())return
  }
 }
 guard();current.postMessage({value})
}
