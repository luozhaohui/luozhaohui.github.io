// Python and all interpreter state live only for the duration of one run.
function pythonWorker(){
 let pending,output=0
 self.onmessage=({data:msg})=>{
  if(pending){const resolve=pending;pending=null;resolve(msg.value);return}
  const write=text=>{
   output+=text.length
   if(output>8000)throw new Sk.builtin.RuntimeError('输出太多，请减少 print 次数。')
   postMessage({text})
  }
  const tracer=msg.debug?pythonTracer(msg.source):null
  Sk.configure({debugging:!!tracer,breakpoints:file=>file==='<stdin>.py',__future__:Sk.python3,output:write,read:file=>{
   if(!Sk.builtinFiles.files[file])throw new Error('找不到模块 '+file)
   return Sk.builtinFiles.files[file]
  }})
  for(const cmd of msg.commands){
   Sk.builtins[cmd]=new Sk.builtin.func(function(...args){
    const n=args.length?Sk.ffi.remapToJs(args[0]):1
    if(cmd==='move'){
     if(args.length>1||!Number.isInteger(n)||n<1||n>30)throw new Sk.builtin.ValueError('move 需要 1 到 30 的整数格数。')
    }else if(args.length)throw new Sk.builtin.TypeError(cmd+' 不需要参数。')
    return Sk.misceval.promiseToSuspension(new Promise(resolve=>{
     pending=resolve;postMessage({cmd,n})
    }).then(value=>Sk.ffi.remapToPy(value)))
   })
  }
  Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody('<stdin>',false,msg.source,true),tracer?.handlers)
   .then(mod=>postMessage({done:true,vars:tracer?.variables(mod.$d)}),err=>postMessage({error:String(err)}))
 }
}
// IDs are also the keys for saved drafts, map links and breakpoints.
const flightLessons={
 '变量与输出':{
  memory:{title:'起点快照',syntax:'赋值 =',tip:'给起点拍张照！把 move(2) 改成 move(4)，哪一行坐标不会变？',code:`# 把现在的坐标装进叫 origin 的盒子
origin = position()
# 飞船出发了，盒子里的照片还在
move(2)
print("出发时", origin)
print("现在", position())`},
  fuel:{title:'能源单步',syntax:'递减 -=',tip:'在 energy -= 1 上设断点。飞船已经动了，账本上的能源扣了吗？',code:'# 点「单步」，猜猜最后剩几格能源\nenergy = 5\nfor i in range(3):\n    move()\n    energy -= 1\nprint("剩余能源", energy)'},
  countdown:{title:'发射倒计时',syntax:'while 与递减',tip:'小星负责倒数。把起始数字改成 5，星舰会晚几声出发？',code:`# 秒表从 3 开始倒数
seconds = 3
# 每轮先报时，再把数字减一
while seconds > 0:
    print("倒数", seconds)
    seconds -= 1
# 退回左边，倒数结束才点火
print("点火！")
move(2)`},
  harvest:{title:'星光收集瓶',syntax:'累加 +=',tip:'一枚信标送来 3 粒星光。把奖励改成 5，猜猜瓶里最后有多少粒。',code:`# 空瓶出发，沿第一行寻找信标
stars = 0
for _ in range(8):
    move()
    # 只有发现新信标才增加星光
    if signal_here():
        scan()
        stars += 3
        print("收到星光", stars)
print("瓶中共有", stars)`}
 },
 '循环与判断':{
  loop:{title:'巡航',syntax:'for 与 if',tip:'飞八格，每格都听一次。把循环改成 5 次，第二枚信标还听得到吗？',code:`# 在初始星图上收集第一行信标
for i in range(8):
    move()
    if signal_here():
        scan()
print(position())`},
  stairs:{title:'月光阶梯',syntax:'for 循环体',tip:'每一级台阶先向右，再向下。把重复次数改成 4，看看终点坐标。',code:`# 下面四条动作合起来是一阶
for _ in range(3):
    move(2)
    turn_right()
    move()
    # 转回右边，为下一级做准备
    turn_left()
    print("登上新台阶", position())`},
  broadcast:{title:'循环广播',syntax:'continue 与 break',tip:'频道 1 静音，频道 4 停播。猜猜控制台会收到哪些数字？',code:`# 从 0 开始计数。猜猜哪些数字会出现？
for i in range(6):
    if i == 1:
        continue
    if i == 4:
        break
    print("广播", i)
print("广播结束")`},
  spiral:{title:'星云漩涡',syntax:'嵌套循环',tip:'每转两个弯，边长就缩短一格。把 size 和外层次数一起改成 4，漩涡中心会移到哪里？',code:`# 从最长的边开始向里绕
size = 5
for _ in range(5):
    # 连续两条边一样长
    for _ in range(2):
        move(size)
        turn_right()
    print("刚飞完的边长", size)
    # 回到外层，每两条边才缩短一次
    size -= 1
print("漩涡中心", position())`}
 },
 '函数与调用':{
  echo:{title:'小星报到',syntax:'def 与调用',tip:'报到口令写一次就能反复用。删掉最后一次 report()，飞船还会移动吗？',code:`# def 把两条口令装进一张任务卡
def report():
    print("小星在", position())
    print("船头朝", heading())

# 喊出名字，才会照着卡片做
report()
move(2)
turn_right()
report()`},
  courier:{title:'星际快递',syntax:'函数参数',tip:'两封快递要送到第 2 格和第 6 格。第二次传入的是路程，还是目的地坐标？',code:`# distance 每次接住不同的飞行距离
def deliver(distance):
    move(distance)
    if signal_here():
        scan()
        print("签收成功", position())
    else:
        print("门牌不对", position())

# 第一站飞两格，再飞四格到第二站
deliver(2)
deliver(4)`},
  square:{title:'画正方形',syntax:'循环调用',tip:'一张任务卡只负责一条边。把 4 格改成 3 格，四次调用后还能回家吗？',code:`def side():
    move(4)
    turn_right()

for i in range(4):
    side()
print("回到起点", position())`},
  twins:{title:'双子星轨',syntax:'函数嵌套调用',tip:'大任务卡调用小任务卡。把第二个正方形的边长改成 2，共用的那段边有几格长？',code:`# 小卡片负责飞一条边
def edge(length):
    move(length)
    turn_right()

# 大卡片请小卡片工作四次
def orbit(size):
    for _ in range(4):
        edge(size)

# 画完左边的轨道，沿上边飞到右侧
orbit(4)
move(4)
orbit(3)
print("两条星轨的连接点", position())`}
 },
 '综合任务':{
  expedition:{title:'星环考察',syntax:'while 与传感器',map:'outpost',tip:'前哨有一颗小行星。每轮先看路，再飞行。小星会在哪一格刹车？',code:`# 星环前哨：每次前进之前先看路
while not blocked():
    move()
    if signal_here():
        scan()
    if here() == "planet":
        print("勘测星球", survey())
    if here() == "station":
        print("停靠空间站", dock())
print("前方是", ahead())`},
  rescue:{title:'前哨救援队',syntax:'参数与分支',map:'outpost',tip:'三次调用同一张任务卡，为什么第一次扫描、第二次勘测、第三次停靠？',code:`# 飞到下一站，看清地标再行动
def visit(steps):
    move(steps)
    if signal_here():
        scan()
        print("收到求救信号")
    elif here() == "planet":
        survey()
        print("找到失联队员")
    elif here() == "station":
        dock()
        print("全员归队！")

# 第一行的三个目标刚好相隔两格
for _ in range(3):
    visit(2)`},
  search:{title:'自动搜索',syntax:'函数与 while',tip:'每轮扫过两行，去一趟再回来。把 range(3) 改成 range(2)，同时把 row < 2 改成 row < 1，哪枚信标会漏掉？',code:`# 一路飞到边界，听见信号就扫描
def sweep():
    while not blocked():
        move()
        if signal_here():
            scan()

# 蛇形搜索，向右一行，再向左一行
for row in range(3):
    sweep()
    turn_right()
    move()
    if signal_here():
        scan()
    turn_right()
    sweep()
    # 最后一轮已经到底，不再换行
    if row < 2:
        turn_left()
        move()
        if signal_here():
            scan()
        turn_left()`}
 }
}
const lessonsById=Object.assign({},...Object.values(flightLessons))
const programExamples={},examples={own:'# 飞到第一个信标，扫描它\nmove(2)\nprint(position())\nscan()'}
for(const [id,lesson] of Object.entries(lessonsById)){
 programExamples[id]=lesson.title
 examples[id]=lesson.code
}
const api={
 'move(2)':'前进 2 格，move() 前进 1 格',
 'turn_left()':'向左转 90°',
 'turn_right()':'向右转 90°',
 'scan()':'扫描本格，有信标时返回 True',
 'signal_here()':'本格有未扫描的信标吗？',
 'blocked()':'前方是边界或小行星吗？',
 'ahead()':'前方物体类型，边界返回 wall',
 'here()':'当前格类型，空格返回 empty',
 'survey()':'在星球上勘测，成功返回 True',
 'dock()':'在空间站停靠，成功返回 True',
 'position()':'返回 [横坐标, 纵坐标]，左上角为 [0, 0]',
 'heading()':'返回 E、S、W 或 N',
 'print(position())':'在控制台显示坐标'
}
const source=createPythonEditor(),out=$('console'),initialChart=[2,6,21,34,46]
let beacons=new Set(initialChart),found,x,y,direction,path,paint=false,worker,timer,steps
data.scripts??={}
function setEditor(){
 if(!data.exploring)return setMissionEditor()
 source.value=data.scripts[$('sample').value]??examples[$('sample').value]??''
}
$('sample').onchange=()=>openProgram($('sample').value)
$('restore').onclick=()=>{
 if(questId)return importQuestCommands()
 if(!data.exploring)return importBlocks()
 const key=$('sample').value
 if(source.value===examples[key])return say('当前已经是原版示例。')
 if(!confirm('恢复当前示例会替换这个编辑框里的代码。确定恢复吗？'))return
 delete data.blockEdits[draftKey()]
 unlinkPythonLines()
 delete data.scripts[key]
 if(spaceProgram())spaceProgram().linked=false
 save();setEditor();home()
}
$('manual').onclick=()=>{
 $('heading').textContent='Python 指令手册'
 const box=$('records');box.replaceChildren()
 for(const [cmd,desc] of Object.entries(data.exploring?flightAPI():missionAPI())){
  const b=document.createElement('button');b.textContent=cmd
  b.onclick=()=>{$('info').close();source.insert(cmd)}
  box.append(b,desc,document.createElement('br'))
 }
 $('note').textContent=!data.exploring?'点击指令插入光标处。每次运行从本关起点出发。坐标从左上角 [0, 0] 开始。':'点击指令插入光标处。坐标原点在左上角，横坐标向右增大，纵坐标向下增大。here() 和 ahead() 返回 planet、asteroid、station、beacon 或 empty，前方越界返回 wall。'
 $('info').showModal()
}
function enterSpace(id=''){
 showDebugTools(false)
 stop();closeExampleBar();questId=id;data.activeQuest=id
 $('fromSpaceBlocks').hidden=true
 $('questCommands').hidden=true
 showBlockCoach(false)
 document.body.classList.toggle('questMode',!!id)
 $('questProgress').hidden=!id
 hidePractice()
 data.exploring=true;save()
 $('courseTools').hidden=true
 $('sample').hidden=false;$('pyHint').hidden=true;$('restore').textContent='恢复示例'
 document.body.classList.add('space')
 $('title').innerHTML='<em>✦</em>　自由探索'
 $('explore').textContent='返回任务'
 $('chart').hidden=$('studio').hidden=false
 $('target').style.display='none'
 if(id)startQuest()
 else openProgram(data.sample||'own')
}
$('explore').onclick=()=>{
 if(!data.exploring||questId)return enterSpace()
 leaveSpace()
 load(level)
}
function leaveSpace(){
 $('fromSpaceBlocks').hidden=true
 home();data.exploring=false;questId=data.activeQuest=''
 document.body.classList.remove('space','questMode')
 $('questProgress').hidden=true
 $('chart').hidden=$('studio').hidden=true
 $('explore').textContent='✦ 自由探索'
}
function chart(){
 showDistance(flightDistance)
 $('route').setAttribute('d',path)
 drawBodies()
 if(questId)renderQuestProgress()
 $('ship').style.transform='translate('+(40+x*80)+'px,'+(40+y*80)+'px) rotate('+(direction*90)+'deg)'
 $('ship').style.filter=''
 $('fire').style.opacity=1
 showCoordinates(x,y)
 $('status').textContent='朝向 '+'→↓←↑'[dir()]+' · 信标 '+found.size+'/'+beacons.size+locationLabel()
}
function dir(){return (direction%4+4)%4}
function blocked(){return ['wall','asteroid'].includes(aheadType())}
const blockOutput=$('qOutput')
$('clearOutput').onclick=$('clearPythonOutput').onclick=()=>{blockOutput.textContent=out.textContent=''}
function stop(message,keep=!!message){
 endHistory(message,keep)
 cancelConversion?.()
 if(usingBlocks())stopBlocks()
 endTrace();finishDebugView()
 clearTimeout(timer);worker?.terminate();worker=null
 source.readOnly=false;$('programTools').disabled=false;$('halt').disabled=true
 for(const id of ['fly','sample','paint','chart','atlasSelect','manual','restore','fromSpaceBlocks'])$(id).disabled=false
 updateBack()
 if(message){say(message);out.textContent+='\n'+message;out.scrollTop=out.scrollHeight}
}
function home(){
 stop();clearTrace();editing(false);steps=0
 if(!data.exploring){reset();if(data.pythonMode)say(variant.hint||pyTips[level]);out.textContent='准备就绪。print() 的结果会显示在这里。';return}
 found=new Set();visitedBodies.clear();x=y=direction=steps=flightDistance=0;path='M40 40'
 if(questId){
  resetQuestFlight()
  const q=questTrial().spec
  x=q.start%9;y=Math.floor(q.start/9);direction=q.dir;path='M'+pos(x,y)
 }
 $('wave').getAnimations().forEach(a=>a.cancel())
 $('ship').style.transition='none';chart();$('ship').getBoundingClientRect();$('ship').style.transition=''
 const lesson=lessonsById[data.sample]
 if(!questId)$('objective').textContent=lesson?
  lesson.title+' · '+lesson.syntax+'　'+lesson.tip:
  '小星的新线索：试试在「当前程序」里挑一个示例，或自己飞到第一枚信标，用 print(position()) 报告坐标。'
 if(questId)say(questHint())
 else if(lesson){
  const recommended=lesson.map||'initial'
  say(mapId===recommended?'小星建议先猜结果，再点「单步」核对航迹和输出。':'这段示例按「'+builtInMaps[recommended].name+'」设计。当前星图不同，试着调整路线，或切回推荐星图。')
 }
 else if(usingBlocks())say('点击指令搭建程序。用「上一层」退出循环或分支，再点「运行」试飞。')
 else if($('sample').value.startsWith('p-'))say('程序与断点会自动保存。点击行号设置断点，或点「运行」从起点出发。')
 else say('小星建议先找第一枚信标：前进、扫描，再用 print(position()) 报告坐标。也可以打开「自动搜索」观察星舰。')
 out.textContent='准备就绪。print() 的结果会显示在这里。'
}
function guard(){
 clearTimeout(timer)
 timer=setTimeout(()=>stop('计算超时，已停止。检查循环有没有结束条件。'),3500)
}
function lockExecution(one,demo){
 source.readOnly=true;$('programTools').disabled=true;$('halt').disabled=false
 for(const id of ['fly','sample','paint','chart','atlasSelect','manual','restore','fromSpaceBlocks'])$(id).disabled=true
 if(usingBlocks())lockBlocks(one)
 singleStep=one
 $('pyStep').disabled=demo||one
 $('pyStep').textContent=one?'▷ 单步':'Ⅱ 暂停'
}
function createPythonWorker(){
 const url=URL.createObjectURL(new Blob([skulptSource,'\n;'+pythonTracer.toString(),'\n;('+pythonWorker.toString()+')()'],{type:'text/javascript'}))
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
function launch(example,one=false){
 if(waiting)return resumeTrace(false)
 if(debugging())return
 const demo=typeof example==='string'
 const program=demo?example:usingBlocks()?blockProgram():source.value
 if(!program.trim())return say('先输入一条 Python 指令，例如 move(2)。')
 home();out.textContent='';blockOutput.textContent='';say('星舰正在按程序启航…')
 try{worker=createPythonWorker()}catch{stop('无法启动 Python，请用新版 Chrome 打开。');return}
 lockExecution(one,demo)
 const current=worker
 // A practice program can keep demonstrating output after reaching its destination.
 const formal=!data.exploring&&!demo&&taskKey!==exampleKey
 function winMission(){
  if(level===19)draw()
  stop('任务完成！')
  completeMission(program)
 }
 function finishIfReady(){
  if(!formal||!arrived()||checkGoal())return false
  winMission()
  return true
 }
 worker.onerror=e=>{if(worker===current)stop('解释器错误：'+e.message)}
 worker.onmessage=async({data:msg})=>{
  if(current!==worker)return
  if(msg.trace){
   // Check a complete print statement, never a partial number or argument.
   if(level>=10&&finishIfReady())return
   return handleTrace(msg,current)
  }
  if(msg.text!==undefined){
   if(!data.exploring&&level>=10)state.reportText=(state.reportText||'')+msg.text
   for(const box of [blockOutput,out])box.textContent+=msg.text
   const visible=usingBlocks()?blockOutput:out
   visible.scrollTop=visible.scrollHeight
   if(level>=10&&msg.text.endsWith('\n'))finishIfReady()
   return
  }
  clearTimeout(timer)
  autoCount=0
  if(msg.done&&msg.vars){
   recordFrame(0,msg.vars);displayValues(msg.vars);traceLine=0;positionLine();traceStatus('执行结束')
  }
  if(msg.error){
   const hint=msg.error.includes('SyntaxError')?'检查冒号、括号和缩进。':msg.error.includes('NameError')?(!data.exploring&&level<10?'小星听不懂这条口令，检查一下指令的拼写。':'小星找不到这个名字。先给变量盒子放入值，或先定义函数，再检查拼写。'):'请修改后再试。'
   return stop(msg.error+'　'+hint)
  }
  if(!data.exploring){
   if(msg.done){
    if(demo){stop();finishExample();return}
    const error=checkGoal()
    if(error&&!state.distance&&/\bdef\s/.test(program))return stop('任务卡写好了吗？在函数外调用它，星舰才会出发。')
    if(error)return stop(error)
    if(taskKey===exampleKey)return stop(variant.square?'巡航成功！4 条边 × 3 格 = 12 格。四次左转，船头又朝右了！点「返回原程序」继续救援。':'练习完成！可以回放，或点「返回原程序」继续自己的任务。')
    return winMission()
   }
   return runMissionCommand(current,msg,finishIfReady)
  }
  if(msg.done&&questId)return finishQuest()
  if(msg.done)return stop(beacons.size&&beacons.size===found.size?'全部信标已找到！试试随机星图。':'运行结束。已扫描 '+found.size+' / '+beacons.size+' 个信标。')
  const value=await flightAction(msg.cmd,msg.n,()=>worker===current)
  if(current!==worker)return
  if(questId&&questGoalsMet())return finishQuest()
  guard();current.postMessage({value})
 }
 const commands=Object.keys(data.exploring?flightAPI():missionAPI()).map(k=>k.split('(')[0]).filter(k=>k!=='print')
 guard();worker.postMessage({source:program,commands,debug:!demo})
}
$('pyStep').onclick=stepOrPause
$('fly').onclick=launch
$('halt').onclick=()=>stop('航行已停止。修改程序后可以重新出发。',false)
$('home').onclick=home

async function flightAction(cmd,n,alive){
  if(++steps>500)return stop('已达到 500 次指令上限，请检查循环。')
  let value=null
  const i=y*9+x
  const error=questId&&flightActionError(cmd)
  if(error)return stop(error)
  if(questId&&(cmd==='check_systems'||cmd==='transmit')){
   const err=protocolAction(cmd)
   if(err)return stop(err)
   chart();await wait(runDelay(360))
  }else if(cmd==='move'){
   for(let j=0;j<n;j++){
    if(blocked())return stop(aheadType()==='asteroid'?'小行星挡住航线！先用 blocked() 侦察，再转弯绕行。':'前方是星图边界。可以用 if not blocked(): 判断后再前进。')
    if(questId){
     const limit=questTrial().spec.limit
     if(limit&&flightDistance>=limit)return stop('已用完 '+limit+' 格移动额度。请规划更短的航线。')
    }
    flightDistance++
    x+=[1,0,-1,0][dir()];y+=[0,1,0,-1][dir()]
    path+=' L'+pos(x,y);chart();say('向'+'右下左上'[dir()]+'前进');await wait(runDelay(360))
    if(!alive()||questId&&j+1<n&&questGoalsMet())return
   }
  }else if(cmd==='turn_right'||cmd==='turn_left'){
   direction+=cmd==='turn_left'?-1:1;chart();say(cmd==='turn_left'?'左转':'右转');await wait(runDelay(360))
  }else if(cmd==='scan'){
   value=beacons.has(i)
   if(value)found.add(i)
   say(value?'信标数据已收入舰桥！':'这一格静悄悄的，信标还在别处。');tone(value?770:300);chart()
   const wave=$('wave');wave.setAttribute('cx',40+x*80);wave.setAttribute('cy',40+y*80)
   wave.animate([{r:'4px',opacity:1},{r:'90px',opacity:0}],380);await wait(runDelay(480))
  }else if(cmd==='survey'||cmd==='dock'){
   const survey=cmd==='survey'
   value=currentMap.cells[i]===(survey?'planet':'station')
   if(value)visitedBodies.add(i)
   say(value?(survey?'星球勘测完成！':'已停靠空间站。'):(survey?'请先飞到星球所在格。':'请先飞到空间站所在格。'))
   tone(value?720:270);chart();await wait(runDelay(450))
  }else if(cmd==='here')value=currentMap.cells[i]||'empty'
  else if(cmd==='ahead')value=aheadType()
  else if(cmd==='blocked')value=blocked()
  else if(cmd==='heading')value='ESWN'[dir()]
  else if(cmd==='position')value=[x,y]
  else if(cmd==='signal_here')value=beacons.has(i)&&!found.has(i)
  return value
}
