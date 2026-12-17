const tiers=['基础','进阶','高手']
let tier=0,taskKey,variant
data.selected??={}
data.stars??=Object.fromEntries(Object.entries(data.logs).map(([i,program])=>[i,{0:program}]))
const countStars=(i,player=data)=>Object.keys(player.stars?.[i]||{}).length
const totalStars=(player=data)=>missions.reduce((n,_,i)=>n+countStars(i,player),0)
const starsFor=i=>'★'.repeat(countStars(i))+'☆'.repeat(3-countStars(i))
const originalPoints={...points}
const challenges=[
 [
  {goal:'沿虚线前进五格，停在信标上。',end:6,hint:'数格子之间的间隔。',answer:'连续前进五格。'},
  {goal:'飞过六格，抵达后扫描信标。',end:7,tools:'move scan',scan:true,hint:'把扫描放在所有前进动作之后。',answer:'前进六格，再扫描。'}
 ],[
  {goal:'启动后向右飞，在两个金色站点分别扫描。',marks:[4,6],hint:'每到一站就停下扫描，再继续飞行。',answer:'启动，前进两格，扫描，再前进两格，扫描。'},
  {goal:'启动后依次扫描三站，留意站点之间的距离变化。',marks:[3,5,8],limit:10,hint:'从起点开始，分别数出每段的长度。',answer:'启动，分别前进 1、2、3 格，每段结束时扫描。'}
 ],[
  {goal:'沿虚线飞过两个拐点，在终点扫描。',path:[[1,4],[3,4],[3,2],[6,2]],limit:10,hint:'先向上转，再把船头转回右边。',answer:'前进 2，左转，前进 2，右转，前进 3，扫描。'},
  {goal:'沿虚线穿过三个拐点，向下抵达信标后扫描。',path:[[1,4],[3,4],[3,1],[6,1],[6,3]],limit:14,hint:'第二次和第三次转向都要根据此刻的船头判断。',answer:'前进 2，左转，前进 3，右转，前进 3，右转，前进 2，扫描。'}
 ],[
  {goal:'每轮飞两格，穿越六格航道。',end:7,limit:6,hint:'想一想六格里有几个两格。',answer:'重复 3 次，每轮放两个前进。',start:'for _ in range(2):\n    move()\n    move()'},
  {goal:'每轮飞两格并扫描，收集三枚信标。',marks:[3,5,7],tools:'move scan',limit:9,hint:'扫描也要放在循环里。',answer:'重复 3 次，每轮前进两次再扫描。'}
 ],[
  {goal:'记录器之间相隔三格。飞一格扫描，再飞两格，重复到终点。',marks:[2,5],end:7,limit:8,hint:'一轮共飞三格，扫描在第一格。',answer:'重复 2 次，每轮前进、扫描、前进、前进。'},
  {goal:'六格航道有四枚记录器。找出三格一组的规律，扫描全部记录器。',marks:[2,4,5,7],limit:10,hint:'每组三格的第一格和第三格需要扫描。',answer:'重复 2 次，每轮前进、扫描、前进、前进、扫描。'}
 ],[
  {goal:'穿过六格航道，连续两格都有碎石时也要逐格判断。',marks:[2,3,6],end:7,rounds:6,limit:9,hint:'调整重复次数，护盾只能保护一格。',answer:'重复 6 次，有碎石才开护盾，每轮最后前进。'},
  {goal:'飞过七格航道。遇到碎石时先探测，再开启护盾。',marks:[2,4,5,7],end:8,rounds:7,tools:'move probe shield',limit:15,hint:'探测和护盾都放在判断里面，前进放在外面。',answer:'重复 7 次，如果前方有碎石就依次探测、开护盾，然后每轮前进。'}
 ],[
  {goal:'前进六格，回复三处信号，包括相邻的两处。',marks:[3,4,6],end:7,rounds:6,limit:9,hint:'每移动一格就重新判断，不要漏掉连续信号。',answer:'重复 6 次，先前进，再判断是否需要回复。'},
  {goal:'飞七格，收到信号时必须先解码再回复。',marks:[2,4,6,7],end:8,rounds:7,tools:'move decode reply',limit:15,hint:'解码和回复都放进条件框，先解码。',answer:'重复 7 次，先前进，有信号时依次解码、回复。'}
 ],[
  {goal:'能源从 2 点开始。依次飞 2 格到第一站、2 格到第二站，两站各充 2 点；再飞 2 格到终点。两站都要充能，抵达时能源为 0。',marks:[3,5],end:7,limit:8,fuel:2,hint:'三段航程都是 2 格。可以逐段写，也可以用循环；到终点后不要再充能。',answer:'一种方案是前进 2 格、充能、前进 2 格、充能、前进 2 格。也可以重复 3 次「前进 2 格」，并仅在尚未抵达终点时充能。'},
  {goal:'能源从 2 点开始。依次飞 1、2、3 格到三座站，分别补 1、3、1 点；最后飞 1 格到终点。三站都要充能，抵达时能源为 0。',marks:[2,4,7],end:8,limit:10,fuel:[1,3,1],hint:'第一站还剩 1 点，但必须先补 1 点，才能飞 2 格到第二站。',answer:'前进 1 格并充 1 点，前进 2 格并充 3 点，前进 3 格并充 1 点，最后前进 1 格。'}
 ],[
  {goal:'程序中有两处错误。修正距离和方向，沿虚线抵达并扫描。',path:[[1,4],[4,4],[4,2],[6,2]],bad:[4,'left',2,'left',2,'scan'],limit:10,hint:'看第一段飞了几格，再检查第二个弯。',answer:'第一段改为 3 格，第二个弯改成右转。'},
  {goal:'修好三个错误，穿过三处拐点，最后扫描。',path:[[1,4],[3,4],[3,1],[7,1],[7,3]],bad:[2,'right',2,'right',4,'left',2,'scan'],limit:15,hint:'检查第一个转向、第二段距离和最后的转向。',answer:'第 2 条改左转，第 3 条改 3 格，第 6 条改右转。'}
 ],[
  {goal:'每次巡检前进两格并扫描。依次巡检两座中继站和晨曦号，再救援。',marks:[3,5,7],limit:10,hint:'一轮停一站，数数共有几站。',answer:'重复 3 次前进 2 格并扫描，最后救援。'},
  {goal:'两座中继站和晨曦号相隔两格。每站都要扫描、上传，最后在晨曦号救援。',marks:[3,5,7],limit:13,tools:'move scan upload rescue',hint:'把上传放进循环，确保每站都上传。',answer:'重复 3 次前进 2 格、扫描、上传，最后救援。'}
 ]
]
const squareFlight={
 square:true,tools:'move left right',limit:4,marks:[],
 path:[[2,4],[5,4],[5,1],[2,1],[2,4]],
 goal:'从起点向右出发，沿虚线绕正方形一圈。每边 3 格，每到角上左转一次，回到起点时船头朝右。',
 hint:'小星把两个重复次数都设成了 2。里面管一条边飞几格，外面管一共飞几条边。试着改一改！',
 answer:'外层重复 4 次。每轮先让内层重复 3 次「前进」，再在内层外面左转一次。'
}
function configure(i,t,practiceVariant){
 level=i;tier=t;taskKey=t?i+'-'+t:i
 variant=practiceVariant||challenges[i][t-1]||{}
 const v=variant
 points[i]=v.marks||originalPoints[i]
 m=missionFor(i,v)
}
function missionFor(i,v){
 const m=missions[i].slice()
 if(i>=10)return gateMission(i,v)
 if(!v.goal)return m
 const [x,y]=v.path?.[0]||m[5],end=v.path?.at(-1)||[v.end??v.marks.at(-1),y]
 if(v.square)m[0]='星云巡航 · 绕正方形'
 m[5]=[x,y,...end];m[2]=v.goal;m[3]=v.hint;m[8]=v.answer
 m[6]=v.tools||m[6];m[7]=v.limit||m[7]
 m[4]=['每条指令都让星舰离目标更近一步。','你在正确的位置执行了扫描。','你根据船头方向规划了多次转弯。','把重复的动作放进循环，可以缩短程序。','你找到了记录器排列的规律。','你让星舰按前方的情况采取行动。','每次移动后都要重新检查信号。','每段的剩余能源都会影响下一段航程。','你通过对照航线修复了导航程序。','三站数据齐全，晨曦号获救！'][i]
 return m
}
function fuelAt(x,spec=variant,marks=points[7]){
 const fuel=spec.fuel||4
 return Array.isArray(fuel)?fuel[marks.indexOf(x)]:fuel
}
function routeOK(x,y,state,variant){
 if(!variant.path)return true
 const a=variant.path[state.segment],b=variant.path[state.segment+1]
 if(!b||x!==state.x+Math.sign(b[0]-a[0])||y!==state.y+Math.sign(b[1]-a[1]))return false
 if(x===b[0]&&y===b[1])state.segment++
 return true
}
function challengeBar(){
 $('challenges').replaceChildren()
 tiers.forEach((name,j)=>{
 const b=document.createElement('button')
 b.textContent=(data.stars[level]?.[j]?'★ ':'☆ ')+name
 b.setAttribute('aria-pressed',tier===j);b.onclick=()=>load(level,j)
 $('challenges').append(b)
 })
 $('progress').textContent=countStars(level)?'已通关 · '+countStars(level)+' / 3 星':'任选一项通关 · 每项一星'
}
function customStarter(){
 if(variant.start)return variant.start
 if(variant.path)return 'move(2)\n# 按虚线转向'
 if(level===7&&tier)return 'print(energy_left())\n# 先飞到第一站'
 if(level===9&&tier)return 'for _ in range(3):\n    move(2)\n    # 每站扫描'+(tier===2?'，再上传':'')+'\n# 在晨曦号救援'
 return starters[level]
}
