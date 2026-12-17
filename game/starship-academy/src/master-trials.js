// Distances below are counted along the route, including after a turn.
const masterTrials={
 1:{
  goal:'给救援艇攒电！初始 5 点，每两格收一枚水晶。读数至少 4 时额外奖励 2 点。逐站报告余额，最后扣 2 点再报一次。',
  rule:'每站先加读数，再判断这枚水晶能否拿奖励。奖励只加一次。第三站也要先报余额，再扣返航费。',
  hint:'用 energy 记余额，gem 记这一枚水晶。哪个盒子该和 4 比？',
  answer:'循环三次，每次飞两格，累加读数，满足条件再加 2，输出余额。循环外扣费并输出。',
  distance:6,readings:{2:3,4:4,6:2},report:[8,14,16,14],
  titles:['给余额加奖励','先算水晶价值'],question:'如果先把奖励装进水晶盒，再交给账本，结果会变吗？',
  code:`energy = 5
for i in range(3):
    move(2)
    gem = reading()
    energy += gem
    if gem >= 4:
        energy += 2
    print(energy)
energy -= 2
print(energy)`,
  other:`energy = 5
while not at_target():
    move(2)
    gem = reading()
    if gem >= 4:
        gem += 2
    energy += gem
    print(energy)
energy -= 2
print(energy)`
 },
 2:{
  goal:'穿过两段收费航道，每段 2 格。起点和中途站显示下一段的每格油价。逐段报费用，再报 20 点预算的余额。余额不足 5，扫描出口求援。',
  rule:'先读单价再出发。每段费用是单价乘 2。只在两段都付完后检查余额，刚好剩 5 点不用求援。',
  hint:'第二段会涨价。把读油价放进循环，别把起点的价格用两次。',
  answer:'每轮读取油价、乘 2、扣款、报费用、飞两格。最后输出余额，若小于 5 就扫描。',
  distance:4,readings:{0:3,2:5},marks:[4],report:[6,10,4],
  titles:['边飞边扣款','到港再结账'],question:'先累计总费用，最后一次扣款，应该在哪一步检查余额？',
  code:`budget = 20
for i in range(2):
    price = reading()
    cost = price * 2
    budget = budget - cost
    print(cost)
    move(2)
print(budget)
if budget < 5:
    scan()`,
  other:`total = 0
while not at_target():
    price = reading()
    cost = price + price
    total += cost
    print(cost)
    move(2)
left = 20 - total
print(left)
if left < 5:
    scan()`
 },
 3:{
  goal:'找出藏在暗处的守卫！只扫描没亮灯且不是出口的格子。每找到一位就记一笔，到出口报告总人数。',
  rule:'从第一步开始检查。金灯旁和出口都不能扫描，即使出口也没亮灯。每个守卫只数一次。',
  hint:'把计数盒先设为 0。让扫描和计数待在同一个判断里。',
  answer:'每轮飞一格，同时检查没亮灯、不是出口。符合才扫描并加 1，循环结束输出总数。',
  distance:6,lights:[1,4],marks:[2,3,5],report:[3],
  titles:['两个条件一起看','先排除出口'],question:'把两个条件拆开，哪一步可以先排除出口？',
  code:`count = 0
for i in range(6):
    move()
    if not signal_here() and not at_target():
        scan()
        count += 1
print(count)`,
  other:`count = 0
while not at_target():
    move()
    if not at_target():
        if not signal_here():
            scan()
            count += 1
print(count)`
 },
 4:{
  goal:'雾里有三盏求救灯！沿途扫描所有亮灯格，把读数相加。出口也有灯，别漏掉最后一艘船。到站报告总人数。',
  rule:'先移动再看灯。暗格直接跳过。出口灯也要扫描并计入总数，完成后再结束循环。',
  hint:'试试用 continue 跳过暗格。出口判断放在下一轮开头，最后一盏灯就不会被跳过。',
  answer:'总数从 0 开始。尚未抵达就前进，遇到暗格跳过本轮，亮灯就扫描并累加读数。最后输出。',
  distance:6,lights:[1,3,6],marks:[1,3,6],readings:{1:2,3:4,6:3},report:[9],
  titles:['跳过暗格','只处理亮灯格'],question:'不用 continue，把哪些动作一起放进亮灯判断？',
  code:`total = 0
while not at_target():
    move()
    if not signal_here():
        continue
    scan()
    crew = reading()
    total += crew
print(total)`,
  other:`total = 0
for i in range(6):
    move()
    if signal_here():
        scan()
        crew = reading()
        total += crew
print(total)`
 },
 5:{
  goal:'带巡逻机器人绕过冰山！向右巡逻两格，左转再巡逻两格。扫描两站，报告读数之和，再右转飞一格靠港。',
  rule:'巡逻卡 patrol() 会前进两格并扫描。每站都要读取仪表。最后一段只有一格，不能再按巡逻卡。',
  hint:'第一站和第二站的读数要分别保存。左转一次再右转一次，船头最后朝哪边？',
  answer:'两次巡逻之间左转。在每次巡逻后读取数字，求和输出。右转，再前进一格。',
  path:[[1,3],[3,3],[3,1],[4,1]],marks:[2,4],readings:{2:3,4:7},report:[10],
  titles:['两次调用巡逻卡','循环巡逻看轮次'],question:'让机器人巡逻两次，怎样只在第一轮结束时左转？',
  code:`patrol()
first = reading()
turn_left()
patrol()
second = reading()
total = first + second
print(total)
turn_right()
move()`,
  other:`total = 0
rounds = 0
for i in range(2):
    patrol()
    gem = reading()
    total += gem
    rounds += 1
    if rounds == 1:
        turn_left()
print(total)
turn_right()
move()`
 },
 6:{
  goal:'修好无人巡逻艇！每两格扫描一站，共三站。只有读数达到 4 才发警报，按顺序输出警报读数。',
  rule:'试写一张无参数任务卡，包含飞行、扫描和判断。三站都要扫描，安全站保持安静，不要输出 0。',
  hint:'把读取和判断放进函数，每次调用都能检查新站。读数刚好是 4 也要报警。',
  answer:'定义巡逻函数，飞两格、扫描、读取，再判断是否至少为 4。重复调用三次。',
  distance:6,marks:[2,4,6],readings:{2:4,4:2,6:6},report:[4,6],
  titles:['任务卡自己报警','舰桥判断警报'],question:'如果巡逻卡只负责飞行和扫描，谁来决定是否报警？',
  code:`def patrol():
    move(2)
    scan()
    heat = reading()
    if heat >= 4:
        print(heat)
for i in range(3):
    patrol()`,
  other:`def patrol():
    move(2)
    scan()
while not at_target():
    patrol()
    heat = reading()
    if heat >= 4:
        print(heat)`
 },
 7:{
  goal:'给引擎装上距离旋钮！依次飞 1、3、2、1 格，逐站扫描。长航段（至少 2 格）才输出本站读数。',
  rule:'看这段飞了几格，不看仪表数字大小。短航段也要扫描，只是不发报告。',
  hint:'让 distance 同时控制航程和报告开关。试着把 1 传给它，哪些动作仍会执行？',
  answer:'定义带距离参数的巡逻函数。飞完并扫描，若距离至少为 2 就输出读数。依次传入四段距离。',
  distance:7,marks:[1,4,6,7],readings:{1:2,4:3,6:4,7:5},report:[3,4],
  titles:['参数控制前进','参数控制循环'],question:'把一段长航程拆成逐格移动，怎样保证只扫描一次？',
  code:`def patrol(distance):
    move(distance)
    scan()
    if distance >= 2:
        print(reading())
patrol(1)
patrol(3)
patrol(2)
patrol(1)`,
  other:`def patrol(distance):
    for i in range(distance):
        move()
    scan()
    if distance > 1:
        print(reading())
patrol(1)
patrol(3)
patrol(2)
patrol(1)`
 },
 8:{
  goal:'帮补给船算折扣！依次飞 1、2、4 格。每格 2 点，每段加收 1 点。单段满 4 格减 2 点。逐段报费用，最后报总价。',
  rule:'每段单独算折扣，不能把三段距离相加后再打折。让函数返回本段费用，主程序负责累加。',
  hint:'先算原价，再看距离是否满 4 格。return 放在判断外，短程也要交回账单。',
  answer:'函数里用距离乘 2 加 1，满 4 格再减 2。接住每次的返回值，逐段输出并累加，最后输出总价。',
  distance:7,report:[3,5,7,15],
  titles:['乘法算原价','逐格累加费用'],question:'如果每格累加一次费用，折扣应该在循环内还是循环外？',
  code:`def cost(distance):
    fee = distance * 2
    fee += 1
    if distance >= 4:
        fee -= 2
    return fee`,
  other:`def cost(distance):
    fee = 1
    for i in range(distance):
        fee += 2
    if distance >= 4:
        fee -= 2
    return fee`
 },
 9:{
  goal:'最后四枚能源环！沿虚线飞 1、3、2、1 格，第二环左转，第三环右转。逐环扫描，读数翻倍，原读数至少 4 再加 1。逐环报能量，最后报总和。',
  rule:'每到一环先扫描再计算。奖励看原读数，只加一次。报告共五项，最后一项是四环能量之和。',
  hint:'把飞行和计算写成任务卡。转弯交给主程序，别让每一环都转。用 total 接住每次返回的能量。',
  answer:'每段调用一次函数，扫描读数并翻倍，满足条件再加 1。输出并累加返回值，第二环后左转，第三环后右转。最后输出总和。',
  path:[[1,3],[5,3],[5,1],[6,1]],marks:[1,4,6,7],readings:{1:3,4:2,6:5,7:4},report:[6,4,11,9,30],
  titles:['巡检卡返回能量','舰桥飞行，计算卡报价'],question:'把飞行交给主程序，函数只接收原读数，怎样计算奖励？',
  code:`def ring(distance):
    move(distance)
    scan()
    gem = reading()
    power = gem * 2
    if gem >= 4:
        power += 1
    return power`,
  other:`def power(gem):
    value = gem + gem
    if gem >= 4:
        value += 1
    return value`
 }
}

function masterTrial(j){
 const spec=masterTrials[j]
 const {path,readings={},marks=[],lights=[]}=spec
 const cells=[[1,3]]
 if(path){
  for(const [x,y] of path.slice(1)){
   let [a,b]=cells.at(-1)
   while(a!==x||b!==y){
    a+=Math.sign(x-a);b+=Math.sign(y-b)
    cells.push([a,b])
   }
  }
 }else for(let d=1;d<=spec.distance;d++)cells.push([1+d,3])
 const end=cells.length
 function program(other){
  const lines=[other?spec.other:spec.code]
  if(j===8||j===9){
   lines.push('total = 0')
   const legs=j===8?[1,2,4]:marks.map((d,i)=>d-(marks[i-1]||0))
   legs.forEach((n,i)=>{
    if(j===8)lines.push('value = cost('+n+')','move('+n+')')
    else if(other)lines.push('move('+n+')','scan()','gem = reading()','value = power(gem)')
    else lines.push('value = ring('+n+')')
    lines.push('print(value)','total += value')
    if(j===9&&i===1)lines.push('turn_left()')
    if(j===9&&i===2)lines.push('turn_right()')
   })
   lines.push('print(total)')
  }
  return lines.join('\n')
 }
 const tools='move scan'+(j===5?' patrol':'')+(path?' left right':'')
 return {...spec,end,cells,readings,tools,marks:marks.map(d=>d+1),lights:lights.map(d=>d+1),
  goal:spec.goal+' 出口 ['+cells.at(-1).join(', ')+']。',
  rule:spec.rule+' 报告只发数字，用空格、逗号或换行分隔。',
  code:program(false),other:program(true),start:'# '+spec.hint+'\n'}
}
