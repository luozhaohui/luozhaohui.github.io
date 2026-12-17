// Each demonstration stops short of the mission goal and runs outside the draft.
const guides=[
 ['船头指向飞行方向，「前进」默认飞一格。编程时常从 0 开始编号。看看星图，左上角是 [0, 0]，新星号从 [1, 3] 出发。',
 '两次前进后，星舰还差几格才能碰到金色信标？',
 '前进 → 前进','move()\nmove()',
 '飞了两格，还差一格。轮到你从起点规划完整航线了。'],
 ['引擎启动后才能飞行。程序从上往下执行，扫描时必须停在信标上。',
 '先启动引擎，再飞一格。哪一条指令让星舰的位置发生了变化？',
 '启动 → 前进','start_engine()\nmove()',
 '启动只点亮引擎，前进才会移动。想想还要飞多远才能扫描。'],
 ['「前进」旁的数字表示飞几格。左转或右转只改变朝向。',
 '先朝右飞两格，再左转。猜猜船头最后朝哪边？',
 '前进 2 格 → 左转','move(2)\nturn_left()',
 '船头向上，转弯时位置没变。正式飞行时要找准虚线的拐点。'],
 ['星云里看不清航迹。让小星每飞一格就写一个「滴」，数数它飞了多远。','重复三轮，控制台会收到几个「滴」？','重复 3 次〔前进 → 输出「滴」〕','for _ in range(3):\n    move()\n    print("滴")','三个「滴」，飞了三格！缩进的两条指令每轮都会执行。'],
 ['同一轮里可以先飞行再扫描。缩进相同的两行动作会一起重复。',
 '重复两轮，观察有几枚记录器出现了对勾。',
 '重复 2 次〔前进 → 扫描〕','for _ in range(2):\n    move()\n    scan()',
 '每一轮都记录一枚。如果把扫描移到循环外，就只会扫描最后一枚。'],
 ['每轮先看前方。只有前方有碎石时才开护盾，无论如何都要前进。',
 '前两格里只有一格有碎石。观察哪一轮出现「真」。',
 '重复 2 次〔如果前方有碎石就开护盾 → 前进〕','for _ in range(2):\n    if rock_ahead():\n        shield()\n    move()',
 '第二轮才开护盾。前进和 if 对齐，所以两轮都能移动。'],
 ['收到信号时条件为真，才能回复。先移动，再检查当前格。',
 '经过一个有信号的格子和一个空格，星舰会回复几次？',
 '重复 2 次〔前进 → 如果收到信号就回复，否则输出「静默」〕','for _ in range(2):\n    move()\n    if signal_here():\n        reply()\n    else:\n        print("静默")',
 '只回复了一次。没有信号时，走「否则」这条路，输出「静默」。'],
 ['能源是会变化的数值。起始能源为 2，每飞一格减 1；在闪电站所在格可以充能，每座站只能充一次。',
 '初始能源为 2。飞两格到闪电站，再充能，最后剩几点？',
 '前进 2 格 → 充能 → 输出剩余能源','move(2)\ncharge()\nprint(energy_left())',
 '能源从 2 变成 0，再变成 4。剩下的能源够飞到终点吗？'],
 ['黑匣子能把每次输出留在屏幕上。请小星在出发和停船时各报一次位置。','向右飞两格，第二条记录在哪里？','输出位置 → 前进两格 → 输出位置','print(position())\nmove(2)\nprint(position())','从 [1, 4] 到 [3, 4]。试试在转弯后输出朝向，抓住走错路的那一步！'],
 ['到站后扫描。所有站点都完成任务后，在晨曦号旁救援。','只巡检一站够吗？','前进两格 → 扫描','move(2)\nscan()','中继站已接通，下一站才是晨曦号。']
]
const storyChapters=[
 ['新星号收到最后一段失联讯号。科研船「晨曦号」在星云深处等待救援，你要沿着它留下的信标找到它。','学会让星舰执行第一条指令，飞到金色信标读取航迹。'],
 ['第一枚信标指向太空港外，但新星号的引擎还在待机。','学会按顺序下达命令，先点火、再飞行、最后扫描。'],
 ['扫描结果显示晨曦号突然改变了航向，下一枚信标藏在拐角上方。','学会用数字决定飞行距离，再按船头方向转弯。'],
 ['航道进入星云，雷达只能看清眼前一格。小星发现连续五格都能沿同一方向飞。','学会用循环重复前进，让星舰穿过星云。'],
 ['星云里散落着三枚记录器，每枚都保存了一小段晨曦号的航行日志。','学会让循环重复一组动作，每到记录器就扫描。'],
 ['记录器指向碎石航道，直接前进会撞上漂浮的小行星。','学会判断前方状况，只在有碎石时开启护盾。'],
 ['穿过碎石后，通讯器收到断续的紫色求救信号。有些格子有回音，有些没有。','学会根据真假判断，只有听到信号才回复。'],
 ['晨曦号的坐标已经确定，新星号却只剩 2 点能源。救援区就在前方，航线上的闪电站能补给，但每座只能使用一次。','学会读取能源仪表，算清每段航程的消耗与补给。'],
 ['黑匣子的导航记录有误。小星想知道船头在哪个弯转错了。','用「输出」记录转弯前后的朝向，单步对照航线。正式任务只需修好程序并扫描。'],
 ['通讯器里响起了晨曦号舰长的声音：“我们看见你们了！”','巡检每一站，在晨曦号旁发出救援指令。']
]
function showDebugTools(basic){
 for(const id of ['qValues','values']){
  const values=$(id),panel=values.closest('details')
  values.hidden=basic
  panel.querySelector('summary').textContent=basic?'调试 · 时间轴':'调试 · 变量与时间轴'
  panel.querySelector('.watch b').textContent=basic?'执行位置':'变量'
 }
}
const noteButtons=$('noteBar').querySelectorAll('button:not(#tryIt)')
function openNote(id){
 for(const button of noteButtons){
  const panel=button.getAttribute('aria-controls')
  const expanded=panel===id&&!button.hidden
  button.setAttribute('aria-expanded',expanded)
  $(panel).hidden=!expanded
 }
}
for(const button of noteButtons)button.onclick=()=>{
 openNote(button.getAttribute('aria-expanded')==='true'?null:button.getAttribute('aria-controls'))
}
function showGuide(){
 showDebugTools(level<10&&!data.exploring)
 const solved=data.stars[level]?.[tier]
 $('otherWay').hidden=taskKey===exampleKey||!solved
 if(!$('otherWay').hidden)suggestRoute(solved)
 $('squareFlight').hidden=taskKey===exampleKey||![3,4].includes(level)
 $('difficulty').hidden=noteButtons[2].hidden=!!variant.square
 openNote(level===0&&!tier&&!solved&&taskKey!==exampleKey?'storyIntro':null)
 if(variant.square){
  $('tryIt').hidden=true
  $('storySummary').textContent='支线任务 · 星云巡航'
  $('story').textContent='星云里亮起四盏导航灯。小星想沿着它们画一个正方形，可它写的程序才飞了两格就拐弯了。'
  $('skill').textContent='用一层循环飞完一条边，再用另一层循环把「飞一条边、转一次弯」重复四次。'
  $('rule').textContent='沿虚线逆时针飞行。检查两处重复次数，单步看看星舰在哪里转弯。'
  $('badge').textContent='支线练习'
  $('badge').classList.remove('passed')
  return
 }
 challengeBar()
 $('story').textContent=storyChapters[level][0]
 $('storySummary').textContent=(level>=10?'星门简报 · 第 ':'救援简报 · 第 ')+(level%10+1)+' 站'
 showSkill()
 $('skill').hidden=level>=10
 $('skill').textContent=storyChapters[level][1]
 $('rule').textContent=variant.rule||(level===9&&tier===2?'每站扫描后用「上传」把数据发回学院，看到 ✓ 才算完成。三处都打勾后，在晨曦号执行一次「救援」。可以在循环里判断是否到达终点，也可以在循环后救援。':level===7?'起始能源 2 点，每飞一格消耗 1 点。到标有「充能 +N」的站点才能补 N 点；每站只能充一次，本挑战的每座站都要充能。能源为 0 时只能在尚未使用的站点充能。':tier&&level===4?'一轮可以包含不同的动作，找出重复的最小一组。':guides[level][0])+(level===2?' 本次航线长 '+routeLength+' 格；指令模式最多编写 '+m[7]+' 条动作。「前进 3 格」飞三格，只占一条动作。':'')
 if(level<5&&(taskKey===exampleKey||data.stars[level]?.[tier])){
  $('rule').textContent+=level<2?' 也能用「＋」把连续前进合成一条。':level===2?' 直线段也能用「重复」来飞。':' 还可以用「当…重复」，让终点灯决定何时停下。'
 }
 $('badge').textContent=data.stars[level]?.[tier]?'✓ 挑战已完成':'正式挑战'
 $('badge').classList.toggle('passed',!!data.stars[level]?.[tier])
}
function hidePractice(){
 $('practice').hidden=true
 $('tryIt').textContent='▷ 试飞'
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
 openNote(null)
 $('tryIt').textContent='↩ 返回'
 $('badge').textContent='侦察试飞 · 不计星'
 $('objective').textContent='示例使用基础航线，不计星。返回后继续'+tiers[data.selected[level]]+'挑战。'
 $('tryIt').setAttribute('aria-expanded','true')
 $('question').textContent=question
 $('miniBlocks').textContent=level>=10?lessons[level-10][1]:blocks
 $('snippet').textContent=code
 $('observation').textContent='先猜猜结果，再运行这段侦察程序。你的正式程序会保留，侦察不计星。'
 $('demo').textContent='▶ 运行示例'
 say('看看小星给出的程序，猜猜执行后会发生什么。')
}
$('demo').onclick=()=>{
 if(worker){stop();reset();$('demo').textContent='▶ 运行示例';$('observation').textContent='示例已停止。';return}
 $('observation').textContent='观察星舰和星图下方的状态变化。'
 $('demo').textContent='■ 停止示例'
 launch(guides[level][3])
}
function finishExample(){
 $('demo').textContent='▶ 再试一次'
 $('observation').textContent=guides[level][4]+(blockOutput.textContent?' 输出 '+blockOutput.textContent.trim()+'。':'')+' 回到正式挑战，用这个发现补全任务航线。'
 say('侦察结束！回到起点，把刚发现的规律用在救援航线上。')
}
$('back').onclick=leavePractice
