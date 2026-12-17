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
 ['能源是会变化的数值。起始能源为 2，每飞一格减 1；在闪电站所在格可以充能，每座站只能充一次。',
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
const storyChapters=[
 ['新星号收到最后一段失联讯号。科研船「晨曦号」在星云深处等待救援，你要沿着它留下的信标找到它。','学会让星舰执行第一条指令，飞到金色信标读取航迹。'],
 ['第一枚信标指向太空港外，但新星号的引擎还在待机。','学会按顺序下达命令，先点火、再飞行、最后扫描。'],
 ['扫描结果显示晨曦号突然改变了航向，下一枚信标藏在拐角上方。','学会用参数决定飞行距离，再按船头方向转弯。'],
 ['航道进入星云，雷达只能看清眼前一格。小星发现连续五格都能沿同一方向飞。','学会用循环重复前进，让星舰穿过星云。'],
 ['星云里散落着三枚记录器，每枚都保存了一小段晨曦号的航行日志。','学会让循环重复一组动作，每到记录器就扫描。'],
 ['记录器指向碎石航道，直接前进会撞上漂浮的小行星。','学会判断前方状况，只在有碎石时开启护盾。'],
 ['穿过碎石后，通讯器收到断续的紫色求救信号。有些格子有回音，有些没有。','学会根据真假判断，只有听到信号才回复。'],
 ['晨曦号的坐标已经确定，新星号却只剩 2 点能源。救援区就在前方，航线上的闪电站能补给，但每座只能使用一次。','学会读取能源仪表，算清每段航程的消耗与补给；试着用变量记下读数。'],
 ['补给完成，自动导航却在最后一个拐点走错了方向。晨曦号还在等待。','学会单步检查程序，找到错误转向并修复航线。'],
 ['新星号终于找到晨曦号。救援前还要巡检中继站，确认联络和通道都安全。','学会定义并调用巡检函数，完成扫描后执行救援。']
]
function showGuide(){
 challengeBar()
 $('story').textContent=storyChapters[level][0]
 $('storySummary').textContent='救援简报 · 第 '+(level+1)+' 站'
 $('storyIntro').open=[0,7].includes(level)&&!data.logs[level]
 $('skill').textContent=storyChapters[level][1]
 $('rule').textContent=(level===7?'起始能源 2 点，每飞一格消耗 1 点。到标有「充能 +N」的站点才能补 N 点；每站只能充一次，本挑战的每座站都要充能。能源为 0 时只能在尚未使用的站点充能。':tier&&level===4?'一轮可以包含不同的动作，找出重复的最小一组。':guides[level][0])+(level===2?' 本次航线长 '+routeLength+' 格；指令模式最多编写 '+m[7]+' 条动作。「前进 3 格」飞三格，只占一条动作。':'')
 $('badge').textContent=data.stars[level]?.[tier]?'✓ 挑战已完成':'正式挑战'
 $('badge').classList.toggle('passed',!!data.stars[level]?.[tier])
}
function hidePractice(){
 $('practice').hidden=true
 $('tryIt').textContent='▷ 侦察试飞'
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
 showBlockCoach(false)
 $('courseTools').hidden=true
 $('practice').hidden=false
 $('tryIt').textContent='返回正式挑战'
 $('badge').textContent='侦察试飞 · 不计星'
 $('objective').textContent='示例使用基础航线，不计星。返回后继续'+tiers[data.selected[level]]+'挑战。'
 $('tryIt').setAttribute('aria-expanded','true')
 $('question').textContent=question
 $('miniBlocks').textContent=blocks
 $('snippet').textContent=code
 $('observation').textContent='先猜星舰会停在哪一格，再运行这段侦察程序。你的正式程序会保留，侦察不计星。'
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
 $('observation').textContent=guides[level][4]+' 回到正式挑战，用这个发现补全救援航线。'
 say('侦察结束！回到起点，把刚发现的规律用在救援航线上。')
}
$('back').onclick=leavePractice
