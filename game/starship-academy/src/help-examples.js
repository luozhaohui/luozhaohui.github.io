// Same level and difficulty order as missions and challenges.
const courseExamples=[
 // 1
 [
  {question:'先数一数金色信标离你几格。试着删掉最后一行，会停在哪里？',code:`# 向学院发一条消息。print 只负责报信，星舰还在原地。
print("新星号，出发！")
# 船头朝右。空括号表示用默认距离，前进一格。
move()
# 再执行一次同样的指令，现在共飞了两格。
move()
# 飞完最后一格，正好停在金色信标上。
move()`},
  {question:'五格比基础航线多几格？用单步看领航员怎样计数。',code:`# 从起点出发，向右飞第一格。
move()
# 第二次前进后，还剩三格。
move()
# 飞过第三格，已经走了一大半。
move()
# 再飞一格，信标就在正前方。
move()
# 第五次前进，停在信标上。
move()`},
  {question:'数一数，为什么有七条指令却只飞了六格？',code:`# 离开起点，向右飞一格。
move()
# 飞完第二格，还有四格。
move()
# 第三格是这条航线的中点。
move()
# 继续直飞，累计四格。
move()
# 飞完第五格，离信标只差一格。
move()
# 第六格正好是信标的位置。
move()
# 扫描当前格，读取消息，星舰不会移动。
scan()`},
 ],
 // 2
 [
  {question:'计算机会从上到下读程序。把启动引擎和第一次前进交换一下，看看领航员怎么说。',code:`# 停在港口时引擎是关闭的，先启动才能飞。
start_engine()
# 离开太空港，向右飞第一格。
move()
# 再飞一格，停在信标所在的位置。
move()
# 扫描脚下这一格，读取信标里的消息。
scan()`},
  {question:'两座站点相隔几格？看看哪三行代码重复出现了。',code:`# 先启动引擎，整个航程只需启动一次。
start_engine()
# 离开太空港，向第一站前进一格。
move()
# 再飞一格，到达第一站。
move()
# 离站前先收集第一站的数据。
scan()
# 向第二站飞一格。
move()
# 飞完两站之间的第二格。
move()
# 扫描第二站，这样两站都有记录了。
scan()`},
  {question:'每两次扫描之间有几次前进？站点间距会变吗？',code:`# 启动停在太空港的星舰。
start_engine()
# 第一站最近，只飞一格。
move()
# 到站就扫描，记下第一份数据。
scan()
# 第二段路长两格，先飞第一格。
move()
# 再飞一格，停在第二站。
move()
# 读取第二站的数据。
scan()
# 最后一段有三格，先离开第二站。
move()
# 继续前进一格，还差一格。
move()
# 飞完第三格，抵达最后一站。
move()
# 扫描第三站，集齐三份数据。
scan()`},
 ],
 // 3
 [
  {question:'括号里的数字叫参数。观察转弯时星舰的位置和船头，哪个发生了变化？',code:`# 把 3 传给 move，一次向右飞三格到拐角。
move(3)
# 以船头为准左转 90 度，朝上，位置不变。
turn_left()
# 现在前方是上面，沿新方向飞两格。
move(2)
# 到达信标后再扫描，完成导航任务。
scan()`},
  {question:'两次转向后，船头和出发时的方向一样吗？',code:`# 从起点向右飞两格，停在第一个弯。
move(2)
# 船头向右，左转后就朝上了。
turn_left()
# 向上飞两格，到达第二个弯。
move(2)
# 现在朝上，右转后重新朝右。
turn_right()
# 沿最后一段直线飞三格。
move(3)
# 停在信标上读取数据。
scan()`},
  {question:'两次右转前船头各朝哪里？为什么转完会朝不同方向？',code:`# 向右飞两格，找到第一个拐点。
move(2)
# 从朝右转为朝上。
turn_left()
# 向上飞三格，到航线最上方。
move(3)
# 第一次右转，从朝上变成朝右。
turn_right()
# 沿上面的横线向右飞三格。
move(3)
# 第二次右转，从朝右变成朝下。
turn_right()
# 向下两格，正好落在信标上。
move(2)
# 扫描终点，确认走完三处弯道。
scan()`},
 ],
 // 4
 [
  {question:'每次报出的位置相差几格？试着给 print 这一行设断点。',code:`# 把缩进的两条指令一起重复五次。
for _ in range(5):
    # 每轮先前进一格。
    move()
    # 把当前位置写入飞行日志。
    print(position())`},
  {question:'每轮飞两格，三轮结束时一共飞了几格？',code:`# 把下面两步一起重复三轮。
for _ in range(3):
    # 每轮的第一个动作，前进一格。
    move()
    # 再飞一格，两行一起重复，三轮共六格。
    move()`},
  {question:'如果把扫描放在两次前进中间，会扫到信标吗？',code:`# 三枚信标对应三轮，每轮负责一枚。
for _ in range(3):
    # 先经过两枚信标之间的空格。
    move()
    # 第二格才是本轮要找的信标。
    move()
    # 缩进和前进相同，每到一枚信标就扫描。
    scan()`},
 ],
 // 5
 [
  {question:'每轮都要完成两个动作。如果把扫描移到循环外，会漏掉几枚记录器？',code:`# 三枚记录器排成一行，每轮寻找一枚。
for _ in range(3):
    # 先飞到下一格，那里有一枚记录器。
    move()
    # 和前进对齐，所以每次前进后都会扫描。
    scan()`},
  {question:'记录器在第几格？试着说出第二次扫描时的累计距离。',code:`# 六格分成两组，每组三格，做两轮。
for _ in range(2):
    # 每组第一格有记录器，先飞到那里。
    move()
    # 扫描本组的记录器，分别在第 1 和第 4 格。
    scan()
    # 第二格是空的，只需前进。
    move()
    # 飞完第三格，准备下一轮或结束航行。
    move()`},
  {question:'每组三格有两枚记录器。哪一格只飞过、不扫描？',code:`# 两组的布局相同，只需写一次组内动作。
for _ in range(2):
    # 到达本组第一格。
    move()
    # 读取第一枚记录器。
    scan()
    # 飞过中间的空格，不在这里扫描。
    move()
    # 到达本组第三格。
    move()
    # 读取第二枚记录器，两轮一共读取四枚。
    scan()`},
 ],
 // 6
 [
  {question:'先观察前方，再决定是否开启护盾。注意最后一行和 if 对齐。',code:`# 航道长五格，每轮负责安全穿过一格。
for _ in range(5):
    # 查看前方一格。只有发现碎石才执行下一行。
    if rock_ahead():
        # 多缩进四格，表示有碎石时才开启护盾。
        shield()
    # 无论有没有碎石都要前进，护盾只保护这一格。
    move()`},
  {question:'前两格都有碎石。穿过第一格以后，护盾还有效吗？',code:`# 航道有六格，前进前要做六次检查。
for _ in range(6):
    # 每轮重新观察前方，连续的碎石也能发现。
    if rock_ahead():
        # 护盾只管一格，遇到下一块碎石要重新开启。
        shield()
    # 这一行与 if 对齐，空格和碎石格都要经过。
    move()`},
  {question:'为什么探测和护盾缩进一样，而前进少缩进一层？',code:`# 飞过七格，每轮只处理正前方的一格。
for _ in range(7):
    # 只有发现碎石，才需要下面两个动作。
    if rock_ahead():
        # 先探测这块碎石，取得它的信息。
        probe()
        # 探测完成后才能开启护盾。
        shield()
    # 前方安全了，飞过这一格再检查下一格。
    move()`},
 ],
 // 7
 [
  {question:'和上一关比较一下。这次要检查的是星舰所在的位置，应该先移动还是先判断？',code:`# 一共飞五格，每到一格就检查一次。
for _ in range(5):
    # 先移动，才能接收到新位置的信号。
    move()
    # 如果本格有求救信号，结果就是 True（真）。
    if signal_here():
        # 听见呼救，立刻应答。
        reply()
    else:
        # 没有信号，给日志留下一条记录。
        print("静默")`},
  {question:'如果连续两格都有信号，这个程序会回复几次？',code:`# 沿六格航线逐格搜索，不跳过任何一格。
for _ in range(6):
    # 先飞到新的位置。
    move()
    # 每次移动后都重新判断本格是否有信号。
    if signal_here():
        # 在本格回复，相邻的下一格会在下一轮检查。
        reply()`},
  {question:'把断点放在解码行。没有信号的格子会停下来吗？',code:`# 一共七格，每轮检查一个新位置。
for _ in range(7):
    # 飞到下一格，准备接收消息。
    move()
    # 如果这里有求救信号，就执行两条缩进指令。
    if signal_here():
        # 先解码，读懂这条求救消息。
        decode()
        # 回复刚刚解码的信号，再开始下一轮。
        reply()`},
 ],
 // 8
 [
  {question:'出发和抵达时各看一眼能源表。充过电，为什么抵达时反而少了一点？',code:`# 出发前，向学院报告剩余能源。
print(energy_left())
# 两点能源刚好够飞到两格外的充能站。
move(2)
# 此时能源为零，在站里补充四点。
charge()
# 从充能站到终点还有三格，飞完用掉三点。
move(3)
# 把剩余能源显示在控制台。算算看，是 1 吗？
print(energy_left())`},
  {question:'三段航程都长两格。为什么第三轮不需要充能？单步看看每轮的能源报告。',code:`# 每一轮飞两格，共飞三轮。
for _ in range(3):
    # 第一轮到第一站，第二轮到第二站，第三轮到终点。
    move(2)
    # 终点不是充能站；只在还没到终点时补给。
    if not at_target():
        charge()
    # 控制台依次输出 2、2、0，方便核对补给与消耗。
    print(energy_left())`},
  {question:'第一站还有余电。跳过这次补给，够飞到第二站吗？',code:`# 从两点能源中用掉一点，抵达第一站。
move(1)
# 还剩一点，再补一点，合起来有两点。
charge()
# 用完这两点，抵达第二站。
move(2)
# 第二站能补三点，正好够下一段。
charge()
# 看看仪表，够飞三格吗？
print(energy_left())
# 抵达第三站。
move(3)
# 最后一站补一点，够飞最后一格。
charge()
# 飞到终点，剩余能源为零。
move(1)`},
 ],
 // 9
 [
  {question:'这是修好后的程序。试着把左转改成右转，再单步观察哪一步偏离了航线。',code:`# 向右飞四格，来到虚线转弯的地方。
move(4)
# 修复关键在这里！船头朝右，左转才会朝上。
turn_left()
# 把转弯后的朝向写进黑匣子。
print(heading())
# 顺着修正后的方向飞两格，到达信标。
move(2)
# 扫描当前位置，确认航线修复成功。
scan()`},
  {question:'原程序第一段飞得太远，第二个弯也转反了。看看修好的两行。',code:`# 第一处修复，把四格改为三格，停在拐点。
move(3)
# 从朝右转为朝上，准备走竖线。
turn_left()
# 向上两格，到第二个拐点。
move(2)
# 第二处修复，从朝上向右转，不能再左转。
turn_right()
# 沿横线向右飞两格，到达目标。
move(2)
# 扫描信标，检查修复后的终点。
scan()`},
  {question:'依次检查方向、距离、方向。能找出三处修复吗？',code:`# 第一段没有错，向右飞两格。
move(2)
# 修复一，左转朝上，右转会朝下。
turn_left()
# 修复二，向上要飞三格，两格还没到弯道。
move(3)
# 到达拐角后右转，让船头向右。
turn_right()
# 横向飞四格，停在最后一个拐点。
move(4)
# 修复三，右转朝下，左转就会飞出航线。
turn_right()
# 向下飞两格，停在信标上。
move(2)
# 扫描终点，验证三处修复。
scan()`},
 ],
 [2,3,3].map((n,t)=>({question:'哪一步只需要在所有站点巡检完毕后做一次？',code:`# 每站一轮，最后一站是晨曦号。
${t===2?'while not at_target()':'for _ in range('+n+')'}:
    # 相邻两站隔两格。
    move(2)
    # 停下读取本站数据。
    scan()${t===2?'\n    # 离站前把数据传回学院。\n    upload()':''}
# 退回左边，只救援一次。
rescue()`}))
]
const explorationExample={question:'每轮观察一次前方。对照控制台，找一找哪两轮的坐标相同。',code:`# 做十次决定，i 从 0 数到 9。
for i in range(10):
    # 判断前面有没有小行星或星图边界。
    if blocked():
        # 前方不能走，向右转，留在原地。
        turn_right()
    # 否则，说明前方可以通行。
    else:
        # 沿着船头方向安全地前进一格。
        move()
    # 每轮都打印轮次编号和当前位置，方便比较。
    print(i, position())`}

// Two ways to solve the same challenge. Keep the original annotated lessons intact.
function secondRoute(i,t){
 const v=challenges[i][t-1]||{}
 const m=missionFor(i,v),distance=m[5][2]-m[5][0]
 const repeat=n=>'for _ in range('+n+'):'
 const until='while not at_target():'
 const move=n=>'move('+n+')'
 const lines=(...parts)=>parts.flat().filter(Boolean).join('\n')
 const repeatMove=n=>repeat(n)+'\n    move()'
 const choice=(first,second,question,code)=>({titles:[first,second],question,code:annotated(code)})
 const trial=gateTrials[i-10]?.[t]
 if(trial?.other)return choice(...trial.titles,trial.question,trial.other)
 const legs=trial?.marks.map((x,j)=>x-(trial.marks[j-1]??1))
 switch(i){
 case 0:
  return choice('一格一格飞','一次飞到信标','把连续的前进合成一条。指令变少了，实际飞过的格数会变吗？',
   lines(move(distance),t===2&&'scan()'))
 case 1:{
  const stops=v.marks||[m[5][2]]
  return choice('逐格出港','按站分段','把相邻两站之间的路程写进括号。哪两条口令不能合在一起？',
   lines('start_engine()',stops.map((x,j)=>move(x-(stops[j-1]??m[5][0]))+'\nscan()')))
 }
 case 2:case 8:{
  const path=v.path||[[1,4],[m[5][2],4],[m[5][2],m[5][3]]]
  const steps=[]
  let dir=0
  for(let j=1;j<path.length;j++){
   const dx=path[j][0]-path[j-1][0],dy=path[j][1]-path[j-1][1]
   const next=dx>0?0:dy>0?1:dx<0?2:3
   if(next!==dir)steps.push((next-dir+4)%4===1?'turn_right()':'turn_left()')
   const n=Math.abs(dx||dy)
   steps.push(i===2?repeatMove(n):move(n))
   dir=next
  }
  if(i===2)return choice('按距离前进','重复飞一格','把每段直线拆成重复前进。转弯应该放在循环里面还是外面？',lines(steps,'scan()'))
  // Three turns in the opposite direction give the same heading.
  return choice('直接修正转向','反向转三次','导航仪的左转键坏了！连按三次右转能代替一次左转吗？用朝向报告验证。',
   lines(steps.map(s=>s==='turn_left()'?repeat(3)+'\n    turn_right()\nprint(heading())':s),'scan()'))
 }
 case 3:case 4:{
  const body=i===3?['move()',t>0&&'move()',t===2&&'scan()']:
   ['move()','scan()',t>0&&'move()',t>0&&'move()',t===2&&'scan()']
  return choice('数好轮次','看终点灯','让星舰自己看终点灯。每轮结束时，它刚好停在哪里？',
   lines(until,body.filter(Boolean).map(s=>'    '+s)))
 }
 case 5:
  return choice('按格数巡航','一路侦察','航道变长也不用改轮数。护盾为什么必须在前进之前打开？',
   lines(until,'    if rock_ahead():',t===2&&'        probe()','        shield()','    move()'))
 case 6:
  return choice('逐格数信号','听到终点','把收听器一直开到终点。没听到呼救时，小星会留下什么记录？',
   lines(until,'    move()','    if signal_here():',t===2&&'        decode()','        reply()','    else:','        print("静默")'))
 case 7:
  return choice(t===1?'每站飞两格':'分段补给','看能源表',t===2?'第一站还有余电，为什么要先补一次，再让能源表接手？':'如果起飞前能源恰好为零，该先做什么？',
   lines(t===2&&['move()','charge()'],until,'    if energy_left() == 0:','        charge()','    move()'))
 case 9:
  return choice(t===2?'看终点灯':'按站数巡检',t===2?'按站数巡检':'看终点灯','巡检要做很多次，救援只做一次。哪条指令应该退回最左边？',
   lines(t===2?repeat(3):until,'    move(2)','    scan()',t===2&&'    upload()','rescue()'))
 case 10:
  if(t===2)return choice('循环看灯','分段转弯','金灯在第几格？如果不用判断，怎样把两段航程写出来？',
   lines('start = reading()',move(2),'turn_left()',move(2),'print(start, reading())'))
  return choice('分段直飞','逐格护送','把起点读数带过每一格。到达时，哪些数字来自旧记录，哪些来自现在？',
   lines('start = reading()',t===1&&['move()','second = reading()'],until,'    move()',
    'print(start)',t===1&&'print(second)'))
 case 11:
  return choice('按水晶数循环','到站就记账',t===2?'最后一次扣款应该在循环里还是外面？':'不数水晶，只看出口灯。哪一次检查会让循环停下？',
   lines('energy = 5',until,'    move(2)','    gem = reading()','    energy += gem',t===2&&['    print(energy)','energy -= 2'],'print(energy)'))
 case 12:
  return choice('乘法报价','逐格累加','每飞一格就在账单上加一次单价。总费用和直接相乘一样吗？',
   lines('price = reading()','cost = 0',until,'    move()','    cost += price','print(cost)',
    t===1&&['if cost >= 9:','    print(1)','else:','    print(0)'],
    t===2&&['left = 20 - cost','print(left)','if left < 5:','    scan()']))
 case 13:
  return choice('组合条件','分开判断','把两盏灯分开检查。怎样避免同一格被扫描两次？',
   lines(until,'    move()',t===1?['    if signal_here():','        scan()','    else:','        if at_target():','            scan()']:
    ['    if not at_target():',t===0?'        if signal_here():':'        if not signal_here():','            scan()']))
 case 14:
  return choice('看出口灯','数格子','用已知的航程设定轮数。如果出口移动了，需要改哪一个数字？',
   lines(repeat(distance),'    move()',t>0&&['    if signal_here():','        scan()']))
 case 15:case 16:
  return choice(t===0?'逐站调用':'按次数调用',t===2?'逐站调用':'巡逻到终点',
   t===2?'最后一段只有一格，还能直接调用巡逻卡吗？':'让终点灯决定何时收起巡逻卡。一次调用实际飞几格？',
   lines(i===16&&['def patrol():','    move(2)','    scan()'],
    t===2?['patrol()','patrol()','print(reading())','move()']:[until,'    patrol()']))
 case 17:
  return choice('参数决定距离','参数决定轮数','把传入的数字用作循环次数。想让小星每飞一格报一次位置，该把输出放在哪里？',
   lines('def patrol(distance):','    for _ in range(distance):','        move()','    scan()',t===2&&'    print(reading())',legs.map(n=>'patrol('+n+')')))
 case 18:{
  const spans=[[3],[2,3],[1,2,4]][t]
  return choice('乘法算费用','循环算费用','每飞一格就加 2 点。如果每格涨到 3 点，要改哪一行？',
   lines('def cost(distance):','    fee = '+(t===2?1:0),'    for _ in range(distance):','        fee += 2','    return fee',
    spans.map(n=>'bill = cost('+n+')\nprint(bill)\n'+move(n))))
 }
 case 19:
  return choice('巡检卡返回能量','计算卡只算数字','让领航员负责飞行，把水晶读数交给计算卡。现在卡片收到的是路程还是读数？',
   lines('def power(gem):','    value = gem + gem',t===2&&'    value += 1','    return value',t>0&&'total = 0',
    legs.map(n=>lines(move(n),'scan()','gem = reading()','amount = power(gem)','print(amount)',t>0&&'total += amount')),t>0&&'print(total)'))
 }
}
