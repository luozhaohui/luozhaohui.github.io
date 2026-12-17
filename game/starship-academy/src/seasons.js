// Keep ids 0–9 and their draft keys stable across seasons.
const seasonNames=['第一季 · 失落的科研船','第二季 · 沉睡的星门']
const courseTitle=i=>(i<10?'第一季':'第二季')+' 第 '+(i%10+1)+' 关'
const seasonStars=j=>missions.slice(j*10,j*10+10).reduce((n,_,i)=>n+countStars(j*10+i),0)
$('season').onchange=()=>{
 const start=Number($('season').value)*10
 const first=missions.slice(start,start+10).findIndex((_,i)=>!data.logs[start+i])
 load(start+Math.max(0,first))
}

// Each lesson supplies its story, rule, experiment, prediction and debrief.
const lessons=[
 ['领航员的储物箱','变量与赋值','晨曦号留下的坐标把我们带到水晶带。仪表一移动就刷新，小星急得拿出了照相机。','把读数放进贴着名字的盒子。energy = reading() 会保存此刻的数字。','energy = 8\nenergy = 5\nprint(energy)','第二次放入数字后，盒子里还剩什么？',['8','5','13'],1,'同名盒子里的旧数字被替换了。','读数拼成了一张水晶矿区地图。'],
 ['能源水晶','累加与扣除','采矿无人机一趟只能运一枚水晶。小星要把每次送来的能源记在同一本账上。','先读旧值，再计算，最后放回。energy += 2 就是 energy = energy + 2。','energy = 5\nenergy += 2\nprint(energy)','原有 5 点，又收到 2 点，现在有多少？',['5','7','2'],1,'先取出 5，加 2，把 7 放回盒子。','仓库有了储备，加油站却还在闪红灯。'],
 ['星际加油站','乘法与比较','加油站把油价藏在水晶里。算对航程费用，才能领到星门通行证。','用 * 计算总价。>= 像一条身高线，刚好够高也能通过。','cost = 3 * 2\nif cost >= 6:\n    print(cost)','每格 2 点，飞 3 格会打印什么？',['3','6','没有输出'],1,'6 正好达到门槛。','通行证亮了，门后有一排真假守卫。'],
 ['星门守卫','逻辑判断','守卫们戴着相同的面具。巡逻灯和终点灯组合起来，才能辨认友军。','signal_here() 看巡逻灯，at_target() 看终点灯。and 要两盏都亮，or 只要一盏，not 表示反过来。','if not at_target():\n    print(1)','起点的终点灯没亮，会输出 1 吗？',['会','不会'],0,'not 把假变成了真。','守卫放行了，雾里却看不清出口。'],
 ['无尽的航道','条件循环','浓雾吞没了里程牌。小星只看得见出口灯，数不清要飞几格。','while 像每轮问一次“还要继续吗？”循环里记得移动，给条件改变的机会。','while not at_target():\n    move()\nprint(position())','抵达出口时，还会再飞一格吗？',['会','不会'],1,'下一轮出发前会重新检查终点灯。','出口处飘来一台睡着的机器人。'],
 ['巡逻机器人','调用函数','机器人醒了！它只记得一张任务卡，按一次按钮就会照着做完两件事。','patrol() 是工程师装好的本领，每次前进两格并扫描。像 move() 一样，写出名字和括号就能调用。','patrol()','按一次巡逻按钮，飞了几格？',['1','2','3'],1,'一条调用可以带出好几个动作。','机器人的记忆芯片松了。下一站得靠我们重写任务卡。'],
 ['自动驾驶实验室','定义函数','芯片上的任务卡消失了！小星找到了空白卡片，等你写上巡逻步骤。','def 教会机器人新本领。缩进的动作写在卡片里，回到左边调用才会出发。','def patrol():\n    move(2)\n    scan()\nprint(position())','只定义，没有调用。星舰在哪里？',['起点','第一站'],0,'写好卡片以后，还得喊它的名字。','前方的轨道伸缩了，站间距离不再一样。'],
 ['可调节的引擎','函数参数','机器人每次都飞两格，差点冲过小站。给它装一个能调距离的旋钮吧！','distance 是旋钮的名字。调用 patrol(2) 就把这一次的距离调成 2。','def patrol(distance):\n    move(distance)\n    scan()\npatrol(1)','这次旋钮传进了几格？',['1','2'],0,'下一次调用可以传入另一个数字。','航道接通，星门计算机发来了计费表。'],
 ['星舰计算机','返回值','计算机只顾自己算，忘了把结果交给领航员。小星在机箱上开了个取件口。','return 把结果送回调用的位置。函数里的参数是临时盒子，外面用新盒子接住答案。','def cost(distance):\n    return distance * 2\nbill = cost(3)\nprint(bill)','取件口送出了什么数字？',['2','3','6'],2,'return 交出 6，print 才让你看到它。','三座能源环依次亮起，只差最后一道启动口令。'],
 ['唤醒星门','自动驾驶','千年前的星门就在眼前。晨曦号和学院全体学员都在等新星号的最后一份报告。','把巡检、读取和计算串起来。先让一座能源环亮起，再让整条航线运转。','def power(n):\n    return n * 2\nprint(power(4))','一枚读数为 4 的核心，翻倍后是多少？',['4','8','16'],1,'计算机已经就绪，轮到你点亮能源环了。','星门展开，第一缕星光穿过舰桥。晨曦号发来贺电：“新星号，欢迎来到新星域！”']
]

// Distances are measured from the launch pad. Only the listed rings may be scanned.
function gateTrial(j,t){
 if(t===2&&j>0)return masterTrial(j)
 let end=2+t,marks=[],lights=[],report=[],readings={},goal,hint,code
 const move=n=>'move('+n+')'
 const route=steps=>{
  let d=0
  marks=steps.map(n=>d+=n);end=d
 }
 switch(j){
 case 0:
  readings={0:8,[end]:5}
  if(t===1)readings[1]=3
  goal=['保存起点读数，抵达后输出原读数。','保存起点和第 1 格读数，抵达后依次输出。','用变量保存起点读数。试试循环前进，每飞一格就检查金灯，亮了就左转。到站后依次向小星报告起点、终点读数。'][t]
  report=[[8],[8,3],[8,5]][t]
  hint=t===2?'起飞前先把读数装进盒子。当尚未抵达时，每轮前进一格，如果脚下亮灯就左转。出循环后再读终点仪表。':'在移动前把 reading() 放进变量。输出多项时点「＋ 输出项」。'
  code=['start = reading()\nmove(2)\nprint(start)','start = reading()\nmove()\nsecond = reading()\nmove(2)\nprint(start, second)','start = reading()\nwhile not at_target():\n    move()\n    if signal_here():\n        turn_left()\nnow = reading()\nprint(start, now)'][t]
  break
 case 1:
  end=[2,4,6][t]
  readings={2:3,4:4,6:2}
  for(const d of Object.keys(readings))if(d>end)delete readings[d]
  goal='初始 5 点。每两格收下一枚水晶，把读数加到账上。'+(t===2?'每次收完输出余额，最后再扣 2 点并输出。':'抵达后输出总量。')
  hint='用变量记账。每轮前进两格，把读数放入另一个盒子再相加。'
  report=[[8],[12],[8,12,14,12]][t]
  code='energy = 5\nfor i in range('+(t+1)+'):\n    move(2)\n    gem = reading()\n    energy += gem\n'+(t===2?'    print(energy)\nenergy += -2\n':'')+'print(energy)'
  break
 case 2:{
  readings={0:2+t}
  const bill=end*(2+t)
  goal='起点读数是每格油价。输出全程费用'+['。','，若费用达到 9，再输出 1，否则输出 0。','，再输出 20 点预算扣款后的余额。余额不足 5 时扫描终点。'][t]
  hint='把单价乘以格数。比较用 >= 或 <，等号 = 用来保存结果。'
  report=[[bill],[bill,1],[bill,20-bill]][t]
  if(t===2)marks=[end]
  code='price = reading()\ncost = price * '+end+'\nprint(cost)\n'+move(end)+['','\nif cost >= 9:\n    print(1)\nelse:\n    print(0)','\nleft = 20 - cost\nprint(left)\nif left < 5:\n    scan()'][t]
  break}
 case 3:{
  end=4+t;lights=[[1,4],[2,3],[1,4,6]][t]
  marks=[[1],[2,3,5],[2,3,5]][t]
  goal='只扫描'+['亮灯且不是终点的格子。','亮灯或是终点的格子。','没亮灯且不是终点的格子。'][t]
  hint='先移动，再看这一格的灯。选中「如果」的组合条件。'
  const test=['signal_here() and not at_target()','signal_here() or at_target()','not signal_here() and not at_target()'][t]
  code='for i in range('+end+'):\n    move()\n    if '+test+':\n        scan()'
  break}
 case 4:
  end=4+t
  lights=marks=[[],[2,4],[1,3,6]][t]
  goal=['飞到出口。试试不用数格子的 while。','沿途扫描所有亮灯处，抵达出口。','扫描所有亮灯处，包括出口。试试跳过暗格。'][t]
  hint='当尚未抵达时，每轮先飞一格。continue 会跳过本轮余下动作。'
  code='while not at_target():\n    move()'+['','\n    if signal_here():\n        scan()','\n    if not signal_here():\n        continue\n    scan()'][t]
  break
 case 5:case 6:{
  const count=t===1?3:2
  route(Array(count).fill(2))
  if(t===2){end++;readings[4]=7;report=[7]}
  goal=(j===5?'试用内置巡逻卡。':'试写自己的巡逻函数。')+'每两格扫描一站。'+(t===2?'最后一站输出读数，再飞一格靠港。':'')
  hint=j===5?'按一次巡逻会自动飞两格再扫描。':'定义 patrol，在函数内放前进两格和扫描，回到程序末尾调用它。'
  code=(j===6?'def patrol():\n    move(2)\n    scan()\n':'')+(t===0?'patrol()\npatrol()':'for i in range('+count+'):\n    patrol()')+(t===2?'\nprint(reading())\nmove()':'')
  break}
 case 7:{
  const steps=[[1,2],[2,1,3],[1,3,2,1]][t]
  route(steps)
  goal='依次飞 '+steps.join('、')+' 格，每到一站都扫描。'+(t===2?'每次扫描后输出本站读数。':'')
  hint='给 patrol 填参数名 distance，前进格数也填 distance。调用时填每段的距离。'
  if(t===2)marks.forEach((d,i)=>{readings[d]=i+2;report.push(i+2)})
  code='def patrol(distance):\n    move(distance)\n    scan()\n'+(t===2?'    print(reading())\n':'')+steps.map(n=>'patrol('+n+')').join('\n')
  break}
 case 8:{
  const steps=[[3],[2,3],[1,2,4]][t]
  route(steps);marks=[]
  goal='为 '+steps.join('、')+' 格的各段航程报价。每格 2 点，'+(t===2?'每段另收 1 点。':'')+'按顺序输出每段费用。'
  hint='定义 cost，参数填 distance。把计算结果 return 给外面的 bill，再输出 bill。'
  report=steps.map(n=>n*2+(t===2?1:0))
  code='def cost(distance):\n    fee = distance * 2\n'+(t===2?'    fee += 1\n':'')+'    return fee\n'+steps.map(n=>'bill = cost('+n+')\nprint(bill)\n'+move(n)).join('\n')
  break}
 case 9:{
  const steps=[[2,2],[1,2,3],[1,3,2,1]][t]
  route(steps)
  marks.forEach((d,i)=>readings[d]=[3,2,5,4][i])
  goal='依次飞 '+steps.join('、')+' 格，逐站扫描能源环。'+['输出每站读数的两倍。','输出每站读数的两倍，最后输出这些结果之和。','每站把读数翻倍再加 1，输出每站结果，最后输出结果之和。'][t]
  hint='把巡检写成函数，返回本站能量。在外面接住它，输出并累加。'
  report=marks.map(d=>readings[d]*2+(t===2?1:0))
  if(t)report.push(report.reduce((a,b)=>a+b,0))
  code='def ring(distance):\n    move(distance)\n    scan()\n    gem = reading()\n    power = gem * 2\n'+(t===2?'    power += 1\n':'')+'    return power\n'+(t?'total = 0\n':'')+steps.map(n=>'value = ring('+n+')\nprint(value)'+(t?'\ntotal += value':'')).join('\n')+(t?'\nprint(total)':'')
 }
 }
 if(j===0&&t===2){
  const path=[[1,3],[3,3],[3,1]]
  return {goal:goal+' 出口 [3, 1]，共 4 格。',hint,code,report,readings,path,marks:[],lights:[2],
   end:end+1,tools:'move left right',start:'start = reading()\n# 试试循环前进，每走一格就检查转向灯\n',
   rule:'仪表只在起点和终点有读数。金灯是左转信号，不是仪表。每次前进后，用「转向灯亮」或 signal_here() 检查当前格。报告按起点、终点的顺序，用空格或换行分隔。',
   answer:'先保存起点读数。向右飞 2 格，左转，再飞 2 格。把起点读数和当前仪表读数一起输出。'}
 }
 const readingsAt=Object.entries(readings).map(([d,v])=>(+d?'第'+d+'格':'起点')+'='+v)
 goal+=' 向右飞 '+end+' 格到 ['+(end+1)+', 3]。'+(readingsAt.length?' 读数表 '+readingsAt.join('，')+'。':'')
 if(report.length)goal+=' 报告只输出数字，可用空格、逗号或换行分隔。'
 return {goal,hint,answer:lessons[j][3],end:end+1,marks:marks.map(d=>d+1),lights:lights.map(d=>d+1),readings,report,code}
}

function annotated(code){
 return code.split('\n').map(line=>{
  const s=line.trim(),indent=line.slice(0,line.length-s.length)
  const note=s.startsWith('def ')?'把缩进的步骤写在任务卡上，先不执行。':
   s.startsWith('for ')&&s.includes('range(distance)')?'让距离决定次数，一次只飞一格。':
   s.startsWith('return ')?'把答案送回调用处，结束这一次任务。':
   s.startsWith('move(')?'沿船头飞行，空括号代表一格。':
   s==='scan()'?'扫描所在格，星舰停在原地。':
   s==='start_engine()'?'先点火，星舰才可以出发。':
   s==='turn_right()'?'船头向右转四分之一圈，位置不变。':
   s==='turn_left()'?'船头向左转四分之一圈，位置不变。':
   s==='charge()'?'在闪电站补充能源，每站只能补一次。':
   s==='probe()'?'先探测前方的碎石。':
   s==='shield()'?'打开护盾，只保护下一格。':
   s==='reply()'?'向这一格的求救信号发送应答。':
   s==='decode()'?'先读懂加密的求救信号。':
   s==='upload()'?'把刚扫描的数据发回学院。':
   s==='rescue()'?'巡检完成，救出晨曦号上的队员。':
   s==='if energy_left() == 0:'?'出发前看一眼能源表，没电了才补给。':
   s==='if gem >= 4:'?'检查原读数，达到 4 才能领取一次奖励。':
   s==='if heat >= 4:'?'达到警戒线才发报告，安全站不出声。':
   s==='if distance >= 4:'?'长途满四格，给这一段打折。':
   s==='if distance >= 2:'||s==='if distance > 1:'?'按航段长度判断是否发报告。':
   s==='if rounds == 1:'?'第一站才左转，第二站保持航向。':
   s==='if not signal_here() and not at_target():'?'只有没亮灯、又不是出口才有守卫。':
   s.includes('-=')?'从左边的账本扣掉右边的数，存回原来的盒子。':
   s==='if rock_ahead():'?'前方有碎石才需要防护。':
   s==='if signal_here():'?'检查当前格有没有信号。':
   s==='if not at_target():'?'只有还没到终点才执行下面的指令。':
   s==='if not signal_here():'?'只在巡逻灯没亮时执行下面的指令。':
   s==='energy -= 2'?'从总能源里扣除两点。':
   s.startsWith('for ')?'按括号中的次数重复下方缩进的动作。':
   s.startsWith('while ')?'每轮开始前看一眼终点灯，亮了就停。':
   s.startsWith('if ')?'条件成立才执行下面缩进的步骤。':
   s==='else:'?'条件没有成立，就走这一支。':
   s==='continue'?'跳过这次扫描，回到循环开头。':
   s.startsWith('print(')?'向小星报告括号里的值。':
   s.startsWith('patrol(')?'调用巡逻卡，前进并扫描。':
   s.includes('+=')?'先取出旧值，加上右边的数，再放回去。':
   s.endsWith('reading()')?'把当前格的仪表读数装进 '+s.split(' ')[0]+'。':
   s.includes('(')?'用左边的盒子接住函数送回的答案。':'算出右边的值，放进 '+s.split(' ')[0]+'。'
  return indent+'# '+note+'\n'+line
 }).join('\n')
}
const gateTrials=lessons.map((_,j)=>tiers.map((_,t)=>gateTrial(j,t)))
function gateMission(i,v){
 const [title,topic]=lessons[i-10],a=v.goal?v:gateTrials[i-10][0]
 return [title,topic,a.goal,a.hint,'航线确认。',a.path?[...a.path[0],...a.path.at(-1)]:[1,3,a.end,3],a.tools||'move scan'+(i===15?' patrol':''),40,a.answer]
}
lessons.forEach(([title,topic,story,rule,demo,question,choices,correct,why,clue],j)=>{
 const trials=gateTrials[j],i=j+10
 missions.push(gateMission(i,{}))
 challenges.push(trials.slice(1))
 originalPoints[i]=trials[0].marks
 storyChapters.push([story,rule])
 guides.push([rule,question,topic+' · '+why,demo,why])
 nextClues.push(clue)
 pyTips.push(trials[0].hint)
 blockHelp.push([
  '点「赋值」，给盒子取名，来源选「仪表读数」。点「输出」，类型选「变量 / 计数」，填同一个名字。',
  '先赋值，再用「增加」更新余额。要扣掉两点，可以增加 -2。',
  '点「计算」，选乘号，把结果取名 cost。在「如果」中选「比较数值」。',
  '用「如果」选一条灯光规则，把「扫描」放到成立时。亮灯格下方有金色标记。',
  '试试「当…重复」配「尚未抵达终点」。前进要在循环内，别让星舰原地打转！',
  '试试金色任务卡 patrol()。和 move() 一样，写出名字和括号就能让机器人行动。',
  '点「定义函数」写入动作。点「加到程序末尾」离开卡片，再点「调用函数」。',
  '定义时在括号里写 distance，前进格数也填 distance。调用时在括号里填数字。',
  '在函数内点「返回结果」。回到程序末尾，点「计算」选「调用函数」，填函数名和传入值。',
  '先让一座环亮起。在函数里读取水晶、计算并返回能量，再用「计算」接住答案。'
 ][j])
 starters.push('# '+topic+'\n# '+trials[0].hint+'\n')
 courseExamples.push(trials.map(a=>({question:a.hint,code:annotated(a.code)})))
})

function gateSensor(cmd,context){
 const {state:s,level:i,tier:t}=context
 const trial=gateTrials[i-10][t]
 if(trial.path){
  if(cmd==='reading')return trial.readings[s.distance]??0
  if(cmd==='signal_here')return trial.lights.includes(s.distance+(trial.cells?1:0))
 }
 if(cmd==='reading')return trial.readings[s.x-1]??0
 if(cmd==='signal_here')return trial.lights.includes(s.x)
 if(cmd==='at_target')return arrived(s,context.m)
}
function checkReport(context){
 const trial=gateTrials[context.level-10][context.tier]
 if(!trial.report.length)return
 const values=(context.output??context.state.reportText??'').trim().split(/[\s,，]+/).filter(Boolean)
 const mismatch=trial.report.findIndex((n,i)=>Number(values[i])!==n)
 if(context.level===10&&context.tier===2&&(mismatch>=0||values.length!==trial.report.length)){
  // Previously saved solutions reported the destination both before and after the start.
  const [start,end]=trial.report
  if(values.length===3&&Number(values[0])===end&&Number(values[1])===start&&Number(values[2])===end)return
  const received=values.length?values.join(' ').slice(0,48):'还没有数字'
  return '小星收到「'+received+'」。需要 2 个数：起点 → 终点（'+trial.report.join(' ')+'）。'+(mismatch<0?'多报了数字。':'请检查第 '+(mismatch+1)+' 个数。')
 }
 if(mismatch>=0)return '小星等着第 '+(mismatch+1)+' 个数字。'+(values[mismatch]===undefined?'用「输出」或 print() 发来读数吧！':'收到的是 '+values[mismatch].slice(0,20)+'，再核对一下读数和顺序。')
 if(values.length!==trial.report.length)return '报告多了几项。请只输出任务要求的 '+trial.report.length+' 个数字。'
}
const skillBox=$('skillBox')
function showSkill(){
 const experiment=lessons[level-10]
 const [,question,,demo,why]=guides[level]
 const summary=document.createElement('b')
 summary.textContent='💡 小星实验室 · '+m[1]+'　猜一猜'
 const text=document.createElement('p'),snippet=document.createElement('pre'),feedback=document.createElement('p')
 text.textContent='基础航线 · '+question
 snippet.textContent=demo
 const map=document.createElement('div')
 map.className='skillMap'
 map.textContent=guides[level][2]
 const diagrams={
  10:'📦 energy　←　8　　→　　📦 energy　←　5',
  11:'📦 取出 5　→　加 2　→　放回 energy',
  15:'🤖 patrol()　→　前进 2 格　→　扫描',
  16:'📝 写任务卡　→　等候调用　→　执行卡片',
  17:'🎛 patrol(1)　→　distance = 1　→　前进并扫描',
  18:'📥 cost(3)　→　3 × 2　→　📦 bill',
  19:'💎 水晶读数　→　计算能量　→　发回报告'
 }
 if(experiment)map.textContent=diagrams[level]||experiment[1]
 skillBox.replaceChildren(summary,map,snippet,text)
 const firstSeason=[
  [['一格','两格'],0],[['启动引擎','前进'],1],[['位置','朝向'],1],[['两个','三个'],1],
  [['两枚','三枚'],0],[['第一轮','第二轮'],1],[['一次','两次'],0],[['2 点','4 点'],1],
  [['[1, 4]','[3, 4]'],1],[['够了','还差晨曦号'],1]
 ]
 const [options,answer]=experiment?[experiment[6],experiment[7]]:firstSeason[level]
 options.forEach((label,i)=>{
  const button=libraryAction(label,()=>{
   feedback.textContent=(i===answer?'猜对了！':'再想一想。')+why+' 点「运行验证」试试看。'
  })
  skillBox.append(button)
 })
 feedback.setAttribute('role','status')
 const verify=libraryAction('运行验证 →',()=>{
  if($('practice').hidden)$('tryIt').click()
  if(!worker)$('demo').click()
  $('practice').scrollIntoView({block:'nearest'})
 })
 verify.hidden=taskKey===exampleKey
 skillBox.append(feedback,verify)
}
