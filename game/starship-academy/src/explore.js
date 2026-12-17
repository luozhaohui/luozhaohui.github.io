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
  const tracer=msg.debug?pythonTracer():null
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
const examples={
 broadcast:`# 从 0 开始计数。猜猜哪些数字会出现？
for i in range(6):
    if i == 1:
        continue
    if i == 4:
        break
    print("广播", i)
print("广播结束")`,
 expedition:`# 星环前哨：每次前进之前先看路
while not blocked():
    move()
    if signal_here():
        scan()
    if here() == "planet":
        print("勘测星球", survey())
    if here() == "station":
        print("停靠空间站", dock())
print("前方是", ahead())`,
 fuel:'# 点「单步」，猜猜最后剩几格能源\nenergy = 5\nfor i in range(3):\n    move()\n    energy -= 1\nprint("剩余能源", energy)',
 own:'# 飞到第一个信标，扫描它\nmove(2)\nprint(position())\nscan()',
 loop:'# 在初始星图上收集第一行信标\nfor i in range(8):\n    move()\n    if signal_here():\n        scan()\nprint(position())',
 search:'# 蛇形搜索整个星区\ndef sweep():\n    while not blocked():\n        move()\n        if signal_here():\n            scan()\n\nfor row in range(6):\n    sweep()\n    if row < 5:\n        turn = turn_right if row % 2 == 0 else turn_left\n        turn()\n        move()\n        if signal_here():\n            scan()\n        turn()',
 square:'def side():\n    move(4)\n    turn_right()\n\nfor i in range(4):\n    side()\nprint("回到起点", position())'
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
 $('objective').textContent='自由探索 · 小星的新线索：先试着扫描第一枚信标，再用 print(position()) 把坐标写进控制台。也可以自己绘制星图，勘测星球或停靠空间站。'
 $('explore').textContent='返回任务'
 $('chart').hidden=$('studio').hidden=false
 $('target').style.display='none'
 $('map').querySelector('g[letter-spacing]').style.display='none'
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
 $('map').querySelector('g[letter-spacing]').style.display=''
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
 $('status').textContent='坐标 ['+x+', '+y+']　·　朝向 '+'→↓←↑'[dir()]+'　·　信标 '+found.size+' / '+beacons.size+locationLabel()
}
function dir(){return (direction%4+4)%4}
function blocked(){return ['wall','asteroid'].includes(aheadType())}
const blockOutput=$('qOutput')
$('clearOutput').onclick=()=>{blockOutput.textContent=out.textContent=''}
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
 if(!data.exploring){reset();if(data.pythonMode)say(tier?variant.hint:pyTips[level]);out.textContent='准备就绪。print() 的结果会显示在这里。';return}
 found=new Set();visitedBodies.clear();x=y=direction=steps=flightDistance=0;path='M40 40'
 if(questId){
  resetQuestFlight()
  const q=questTrial().spec
  x=q.start%9;y=Math.floor(q.start/9);direction=q.dir;path='M'+pos(x,y)
 }
 $('wave').getAnimations().forEach(a=>a.cancel())
 $('ship').style.transition='none';chart();$('ship').getBoundingClientRect();$('ship').style.transition=''
 if(questId)say(questHint())
 else if(usingBlocks())say('点击指令搭建程序。用「上一层」退出循环或分支，再点「运行」试飞。')
 else if(data.sample==='broadcast')say('猜猜哪些数字会出现在控制台？点「单步」观察跳过本轮和跳出循环的区别。')
 else if(data.sample==='expedition')say('在「星环前哨」上运行程序。观察星舰在哪一格停下，再把小行星换个位置试试。')
 else if($('sample').value.startsWith('p-'))say('程序与断点会自动保存。点击行号设置断点，或点「运行」从起点出发。')
 else if($('sample').value==='fuel')say('按「单步」看每次飞行后 energy 怎么变。黄色高亮表示下一步将执行的代码。')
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
 worker.onerror=e=>{if(worker===current)stop('解释器错误：'+e.message)}
 worker.onmessage=async({data:msg})=>{
  if(current!==worker)return
  if(msg.trace)return handleTrace(msg,current)
  if(msg.text!==undefined){
   for(const box of [blockOutput,out])box.textContent+=msg.text
   const visible=usingBlocks()?blockOutput:out
   visible.scrollTop=visible.scrollHeight
   return
  }
  clearTimeout(timer)
  autoCount=0
  if(msg.done&&msg.vars){
   recordFrame(0,msg.vars);displayValues(msg.vars);traceLine=0;positionLine();traceStatus('执行结束')
  }
  if(msg.error){
   const hint=msg.error.includes('SyntaxError')?'检查冒号、括号和缩进。':msg.error.includes('NameError')?'检查指令名或变量名。':'请修改后再试。'
   return stop(msg.error+'　'+hint)
  }
  if(!data.exploring){
   if(msg.done){
    if(demo){stop();finishExample();return}
    const error=checkGoal()
    if(error)return stop(error)
    if(taskKey===exampleKey)return stop('练习完成！可以回放，或点「返回原程序」继续自己的任务。')
    stop('任务完成！');completeMission(program);return
   }
   return runMissionCommand(current,msg)
  }
  if(msg.done&&questId)return finishQuest()
  if(msg.done)return stop(beacons.size&&beacons.size===found.size?'全部信标已找到！试试随机星图。':'运行结束。已扫描 '+found.size+' / '+beacons.size+' 个信标。')
  const value=await flightAction(msg.cmd,msg.n,()=>worker===current)
  if(current===worker){guard();current.postMessage({value})}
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
   chart();await wait(240)
  }else if(cmd==='move'){
   for(let j=0;j<n;j++){
    if(blocked())return stop(aheadType()==='asteroid'?'小行星挡住航线！先用 blocked() 侦察，再转弯绕行。':'前方是星图边界。可以用 if not blocked(): 判断后再前进。')
    if(questId){
     const limit=questTrial().spec.limit
     if(limit&&flightDistance>=limit)return stop('已用完 '+limit+' 格移动额度。请规划更短的航线。')
    }
    flightDistance++
    x+=[1,0,-1,0][dir()];y+=[0,1,0,-1][dir()]
    path+=' L'+pos(x,y);chart();say('向'+'右下左上'[dir()]+'前进');await wait(230)
    if(!alive())return
   }
  }else if(cmd==='turn_right'||cmd==='turn_left'){
   direction+=cmd==='turn_left'?-1:1;chart();say(cmd==='turn_left'?'左转':'右转');await wait(230)
  }else if(cmd==='scan'){
   value=beacons.has(i)
   if(value)found.add(i)
   say(value?'信标数据已收入舰桥！':'这一格静悄悄的，信标还在别处。');tone(value?770:300);chart()
   const wave=$('wave');wave.setAttribute('cx',40+x*80);wave.setAttribute('cy',40+y*80)
   wave.animate([{r:'4px',opacity:1},{r:'90px',opacity:0}],380);await wait(390)
  }else if(cmd==='survey'||cmd==='dock'){
   const survey=cmd==='survey'
   value=currentMap.cells[i]===(survey?'planet':'station')
   if(value)visitedBodies.add(i)
   say(value?(survey?'星球勘测完成！':'已停靠空间站。'):(survey?'请先飞到星球所在格。':'请先飞到空间站所在格。'))
   tone(value?720:270);chart();await wait(350)
  }else if(cmd==='here')value=currentMap.cells[i]||'empty'
  else if(cmd==='ahead')value=aheadType()
  else if(cmd==='blocked')value=blocked()
  else if(cmd==='heading')value='ESWN'[dir()]
  else if(cmd==='position')value=[x,y]
  else if(cmd==='signal_here')value=beacons.has(i)&&!found.has(i)
  return value
}
