// Each demonstration stops short of the mission goal and runs outside the draft.
const guides=[
 ['船头指向飞行方向。每执行一次「前进」，星舰就飞一格。',
 '两次前进后，星舰还差几格才能碰到金色信标？',
 '前进 → 前进','move()\nmove()',
 '飞了两格，还差一格。轮到你从起点规划完整航线了。'],
 ['引擎启动后才能飞行。程序从上往下执行，扫描时必须停在信标上。',
 '先启动引擎，再飞一格。哪一条指令让星舰的位置发生了变化？',
 '启动 → 前进','start_engine()\nmove()',
 '启动只点亮引擎，前进才会移动。想想还要飞多远才能扫描。'],
 ['前进的数字叫参数，表示飞几格。左转或右转只改变朝向。',
 '先朝右飞两格，再左转。猜猜船头最后朝哪边？',
 '前进 2 格 → 左转','move(2)\nturn_left()',
 '船头向上，转弯时位置没变。正式飞行时要找准虚线的拐点。'],
 ['循环让同一组动作重复执行。重复次数决定一共执行几轮。',
 '每轮前进一格，重复三次。星舰能飞到终点吗？',
 '重复 3 次〔前进〕','for i in range(3):\n    move()',
 '三轮飞了三格。数一数起点到终点的格数，再调整次数。'],
 ['同一轮里可以先飞行再扫描。缩进相同的两行动作会一起重复。',
 '重复两轮，观察有几枚记录器出现了对勾。',
 '重复 2 次〔前进 → 扫描〕','for i in range(2):\n    move()\n    scan()',
 '每一轮都记录一枚。如果把扫描移到循环外，就只会扫描最后一枚。'],
 ['每轮先看前方。只有前方有碎石时才开护盾，无论如何都要前进。',
 '前两格里只有一格有碎石。观察哪一轮出现「真」。',
 '重复 2 次〔如果前方有碎石就开护盾 → 前进〕','for i in range(2):\n    if rock_ahead():\n        shield()\n    move()',
 '第二轮才开护盾。前进和 if 对齐，所以两轮都能移动。'],
 ['收到信号时条件为真，才能回复。先移动，再检查当前格。',
 '经过一个有信号的格子和一个空格，星舰会回复几次？',
 '重复 2 次〔前进 → 如果收到信号就回复〕','for i in range(2):\n    move()\n    if signal_here():\n        reply()',
 '只回复了一次。条件为假时会跳过回复，下一轮仍然继续。'],
 ['能源是会变化的数值。每飞一格减 1，只能在闪电站充能一次。',
 '初始能源为 2。飞到闪电站，再充能，看看能源如何变化。',
 '前进 2 格 → 充能','move(2)\ncharge()\nenergy = energy_left()\nprint(energy)',
 '能源从 2 变成 0，再变成 4。剩下的能源够飞到终点吗？'],
 ['调试时先预测结果，再对照实际航向找出出错的步骤。',
 '在拐点右转，船头朝上还是朝下？对照虚线找出错误。',
 '前进 4 格 → 右转','move(4)\nturn_right()',
 '船头朝下，虚线却通向上方。回去修正故障程序，别忘了最后扫描。'],
 ['函数把几个动作合成一条新指令。定义后要调用它，星舰才会行动。',
 '定义一次巡检并调用一次，星舰会停在中继站还是晨曦号？',
 '定义巡检〔前进 2 格 → 扫描〕，主程序调用一次巡检',
 'def patrol():\n    move(2)\n    scan()\n\npatrol()',
 '一次巡检只到中继站。想想怎样复用这个函数，最后再执行救援。']
]
function showGuide(){
 challengeBar()
 $('rule').textContent=tier&&[4,7].includes(level)?(level===7?'每飞一格消耗 1 点能源。闪电站旁的数字表示可补充的能源。':'一轮可以包含不同的动作，找出重复的最小一组。'):guides[level][0]
 $('badge').textContent=data.stars[level]?.[tier]?'✓ 挑战已完成':'正式挑战'
 $('badge').classList.toggle('passed',!!data.stars[level]?.[tier])
}
function hidePractice(){
 $('practice').hidden=true
 $('tryIt').textContent='▷ 试一试'
 $('tryIt').setAttribute('aria-expanded','false')
}
function leavePractice(){
 load(level)
}
$('tryIt').onclick=()=>{
 if(!$('practice').hidden)return leavePractice()
 stop()
 if(tier){
  const saved=tier
  load(level,0);data.selected[level]=saved;save()
  $('badge').textContent='基础演示'
 }
 reset()
 const [,question,blocks,code]=guides[level]
 $('questCommands').hidden=$('studio').hidden=true
 $('practice').hidden=false
 $('tryIt').textContent='返回挑战'
 $('badge').textContent='练习星图'
 $('objective').textContent='示例使用基础航线，不计星。返回后继续'+tiers[data.selected[level]]+'挑战。'
 $('tryIt').setAttribute('aria-expanded','true')
 $('question').textContent=question
 $('miniBlocks').textContent=blocks
 $('snippet').textContent=code
 $('observation').textContent='先猜一猜，再运行示例。你的程序会保留，完成正式挑战后才能通关。'
 $('demo').textContent='▶ 运行示例'
 say('先看看小星给出的航线，再驾驶星舰追上晨曦号。')
}
$('demo').onclick=()=>{
 if(worker){stop();reset();$('demo').textContent='▶ 运行示例';$('observation').textContent='示例已停止。';return}
 $('observation').textContent='观察星舰和星图下方的状态变化。'
 $('demo').textContent='■ 停止示例'
 launch(guides[level][3])
}
function finishExample(){
 $('demo').textContent='▶ 再试一次'
 $('observation').textContent=guides[level][4]
 say('侦察结束！回到起点，把刚发现的规律用在救援航线上。')
}
$('back').onclick=leavePractice
