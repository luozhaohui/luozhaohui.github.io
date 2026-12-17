const $=id=>document.getElementById(id)
function showBlockCoach(visible){
 $('blockHelp').hidden=$('blockConsolePanel').hidden=!visible
 $('pythonConsolePanel').hidden=$('studio').hidden
}
const missions=[
 ['欢迎登舰','认识指令','晨曦号在星云边缘失联！沿虚线飞到第一枚金色信标，寻找它留下的航迹。','领航员小星发现了三格长的航道。每点一次「前进」飞一格，数到信标就停。','一条指令对应一个动作。你已获准离港。',[1,3,4,3],'move',8,'前进三次，再点运行。'],
 ['离开太空港','顺序执行','港口雷达捕捉到晨曦号的求救脉冲！先启动引擎，向右飞两格，到信标处扫描。','引擎还没点火，星舰不能飞。程序从上往下执行，试着单步发出启动、前进和扫描命令。','先启动再飞行，顺序很重要。信标记录了晨曦号的航向。',[2,3,4,3],'scan move start',8,'依次添加启动、前进、前进、扫描。'],
 ['校准导航','方向与参数','求救信号拐进了上方航道。向右飞三格，在拐点向上飞两格，再扫描信标。','小星已经量好两段距离。修改「前进」的数字，并在拐点按船头方向左转。','参数决定一次飞几格。我们找到了通往星云的航线。',[1,4,4,2],'move left right scan',7,'前进 3 格，左转，前进 2 格，扫描。'],
 ['穿越星云','循环','星云太浓，航道被分成五段。把「前进」放进循环，重复穿过去抵达信标。','让星舰记住同一个动作。重复次数要与航道的五格一致。','循环能让一条指令多次执行。前方出现了三枚记录器。',[1,3,6,3],'move',5,'把重复次数改为 5，里面放一次前进。'],
 ['星际寻迹','循环体','晨曦号沿路撒下三枚记录器！每飞一格就扫描，别漏掉它留下的线索。','一轮巡查需要「前进」再「扫描」。把两条指令放进同一轮循环。','循环里的动作会按顺序一起重复。记录显示前方有碎石。',[1,3,4,3],'move scan',6,'重复 3 次，每轮先前进，再扫描。'],
 ['碎石航道','条件判断','前方碎石堵住救援航线！飞过五格航道，探测到碎石才开启护盾。','小星提醒：护盾只保护下一格。每轮先判断前方，再决定是否开盾，最后前进。','条件成立才执行里面的指令。穿过碎石后，收到了断续的呼救声。',[1,3,6,3],'move shield',7,'重复 5 次，如果前方有碎石就开护盾，回上一层添加前进。'],
 ['神秘的回声','如果与否则','紫色求救信号断断续续。沿航线飞五格，只在收到信号的位置回复晨曦号。','先飞到新位置再监听。如果收到信号，就回复。安静的格子继续巡航。','听到呼救就回复，否则继续搜索。晨曦号发来了坐标，但我们的能源不足。',[1,3,6,3],'reply move',7,'重复 5 次，每轮先前进，再用「如果」判断收到信号时回复。'],
 ['能源危机','读取传感器','新星号只剩 2 点能源。向右飞 2 格到闪电站，补充 4 点后再飞 3 格，停在救援区入口。','起点能源为 2。站内即使刚好用尽能源，也能执行「充能」；离站前先看看下一段要飞几格。','能源会随飞行和补给改变。2 − 2 + 4 − 3 = 1，抵达时还剩 1 点。',[1,3,6,3],'move charge',6,'前进 2 格到闪电站，充能一次，再前进 3 格到终点。'],
 ['故障的黑匣子','输出与调试','最后一段航线偏了！单步检查故障导航程序，修好转向后飞到信标扫描。','拐点处的船头指错了方向。用转向下拉框修好它，再单步确认航迹。','预测、单步观察、修正、再运行，这就是调试。晨曦号就在前方！',[1,4,5,2],'move left right scan',8,'第二条要从右转改成左转。修改后重新运行。'],
 ['星际救援','综合巡检','每次前进两格并扫描。巡检中继站和晨曦号，最后救援。','两处目标相隔两格。试着把移动和扫描放进同一个循环。','全员平安！',[1,3,5,3],'move scan rescue',7,'重复两次前进 2 格并扫描，循环结束后救援。']
]
const names={patrol:'巡逻',probe:'探测',decode:'解码',upload:'上传',start:'⚡ 启动',move:'前进',left:'↶ 左转',right:'↷ 右转',scan:'◎ 扫描',shield:'护盾',reply:'回复',charge:'充能',call:'巡检',rescue:'救援'}
const defaultKey='nova-academy-v1',activeKey=defaultKey+'-active'
const profileKey=id=>typeof id==='string'&&/^nova-academy-v1-cadet-[0-9a-f]{24}$/.test(id)
function currentProfile(){
 try{
  const id=localStorage.getItem(activeKey)
  if(profileKey(id)&&localStorage.getItem(id))return id
 }catch{}
 return defaultKey
}
const key=currentProfile()
let data={logs:{},drafts:{}},local=true
try{data=JSON.parse(localStorage.getItem(key))||data}catch{local=false}
function validCadetName(name){
 return typeof name==='string'&&name.length>0&&name===name.trim()&&
  Array.from(name).length<=16&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name)
}
if(!validCadetName(data.cadetName))delete data.cadetName
function congratulate(text){return data.cadetName?data.cadetName+'，'+text:text}
data.sound??=true
function save(){try{localStorage.setItem(key,JSON.stringify(data));local=true}catch{local=false}
 return local}
let audio
function tone(hz){
 if(!audio||!data.sound)return
 const osc=audio.createOscillator(),g=audio.createGain()
 osc.frequency.value=hz;osc.connect(g);g.connect(audio.destination)
 g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.24)
 osc.start();osc.stop(audio.currentTime+.25)
}
function unlock(){if(data.sound&&!audio&&window.AudioContext)audio=new AudioContext()}
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
function soundLabel(){$('sound').setAttribute('aria-pressed',data.sound);$('sound').textContent='音效 '+(data.sound?'开':'关')}
$('sound').onclick=()=>{data.sound=!data.sound;unlock();tone(550);save();soundLabel()}
soundLabel()
let level,m,missionBlocks,state,hints
// Normal execution and lesson previews share a pace. Timeline replay has its own clock.
const paceKey='starship-academy-run-speed'
const paceOptions=[0.5,0.75,1,1.5,2]
let runSpeed=1
try{
 const saved=Number(localStorage.getItem(paceKey))
 if(paceOptions.includes(saved))runSpeed=saved
}catch{}
const runDelay=ms=>Math.round(ms/runSpeed)
function setRunSpeed(rate){
 runSpeed=rate
 for(const id of ['runSpeed','pairSpeed'])$(id).value=String(rate)
 $('ship').style.setProperty('--flight-time',runDelay(340)+'ms')
}
for(const id of ['runSpeed','pairSpeed']){
 const select=$(id)
 for(const rate of paceOptions)select.add(new Option(rate+'×',rate))
 select.onchange=()=>{
  setRunSpeed(Number(select.value))
  try{localStorage.setItem(paceKey,String(runSpeed))}catch{}
 }
}
setRunSpeed(runSpeed)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
function say(s){$('message').textContent=s}
$('stars').innerHTML=Array.from({length:390},(_,i)=>{
 let a=Math.random()*720,b=Math.random()*480
 return i%34?'<circle cx="'+a+'" cy="'+b+'" r="'+(.3+Math.random()*1.1)+'" fill="white" opacity="'+Math.random()+'"/>':'<path transform="translate('+a+' '+b+')" d="M0 -6 1 -1 6 0 1 1 0 6 -1 1 -6 0 -1 -1Z" fill="#c0eaff"/>'
}).join('')
// Inset labels share the zero in the top-left cell.
function makeAxis(id,count,horizontal){
 const axis=$(id)
 const ticks=[]
 for(let i=horizontal?0:1;i<count;i++){
  const tick=document.createElementNS(axis.namespaceURI,'text')
  tick.setAttribute('x',i===0?28:11+(horizontal?80*i:0))
  tick.setAttribute('y',i===0?21:19+(horizontal?0:80*i))
  tick.textContent=i
  axis.append(tick)
  ticks[i]=tick
 }
 return ticks
}
const columnAxis=makeAxis('columns',9,true),rowAxis=makeAxis('rows',6,false)
rowAxis[0]=columnAxis[0]
let currentColumn,currentRow
function showCoordinates(x,y){
 if(currentColumn===columnAxis[x]&&currentRow===rowAxis[y])return
 currentColumn?.classList.remove('current')
 currentRow?.classList.remove('current')
 currentColumn=columnAxis[x]
 currentRow=rowAxis[y]
 currentColumn.classList.add('current')
 currentRow.classList.add('current')
 $('shipCoords').textContent='['+x+', '+y+']'
}
function pos(a,b){return (40+80*a)+' '+(40+80*b)}
const points={4:[2,3,4],5:[3,5],6:[2,5],7:[3],9:[3,5]}
let routeLength=0
function showDistance(moved,total){
 $('distance').textContent='累计前进 '+(total&&moved<=total?moved+' / '+total+' 格':moved+' 格'+(total?' · 航线全长 '+total+' 格':''))
}
function draw(){
 showDistance(state.distance,routeLength)
 const {x,y,dir,engine,energy,visited,shield}=state
 showCoordinates(x,y)
 $('ship').style.transform='translate('+(40+80*x)+'px,'+(40+80*y)+'px) rotate('+(90*dir)+'deg)'
 $('ship').style.filter=shield?'drop-shadow(0 0 12px cyan)':''
 $('fire').style.opacity=engine?1:0
 $('objects').innerHTML=(points[level]||[]).map(a=>{
 const color=visited.has(a)?'#60f4d1':({1:'#ffe08a',3:'#ffe08a',4:'#ffc558',5:'#ff947d',6:'#d597ff',7:'#ffdb71',9:'#72daff'})[level]||'#ffe08a'
 const icon=({1:'✦',3:'✦',4:'◎',5:'',6:'◉',7:'ϟ',9:'◎'})[level]??'✦'
 const label=level>=10?(level===19?(a===variant.end?'':'能源环'):'扫描站'):({1:'站点',3:'信标',4:'记录器',5:'碎石',6:'SOS',7:'充能 +'+fuelAt(a),9:a===m[5][2]?'晨曦号':'中继站'})[level]||'目标'
 return '<g transform="translate('+(variant.cells?pos(...variant.cells[a-1]):pos(a,3))+')" fill="'+color+'">'+
 (level===5?'<path d="M-19 -8 -7 -23 12 -16 22 4 8 21 -15 14Z" stroke="#ffbf92" fill="#a5514b"/><path d="M-19 -8 6 -5 8 21M6 -5 12 -16" fill="none" stroke="#743342"/>':
 level===9&&a===m[5][2]?'<path d="M-32 2 12 -18 26 -12 11 0 28 12 12 18Z" fill="#ddeaff"/><path d="M-20 0H8" stroke="#2f79c9" stroke-width="6"/>':
 ([1,3].includes(level)?'<circle r="31" fill="'+color+'" opacity=".23"/><circle r="22" fill="#423215" stroke="'+color+'" stroke-width="3"/><text y="10" font-size="30" text-anchor="middle">'+icon+'</text>':
 '<circle r="22" fill="#101b39" stroke="'+color+'" stroke-width="2"/><text y="10" font-size="30" text-anchor="middle">'+icon+'</text>'))+
 '<text y="-32" font-size="15" stroke="#08182c" stroke-width="4" paint-order="stroke" text-anchor="middle">'+(label&&visited.has(a)?'✓ ':'')+label+'</text></g>'
 }).join('')
 if(level>=10){
  const a=gateTrials[level-10][tier]
  const tags=a.path&&!a.cells?a.path.map(([x,y],j)=>{
   const lamp=j===1?'<g transform="translate('+pos(x,y)+')" fill="#ffdb71"><circle r="21" opacity=".22"/><circle r="10" stroke="#fff7bf" stroke-width="3"/></g>':''
   const label=j===1?'↰ 左转灯':'◆ '+a.readings[j===0?0:a.end-1]
   return lamp+'<text x="'+(40+80*x+(j===2?76:0))+'" y="'+(100+80*y-(j===2?54:0))+'" text-anchor="middle" fill="#ffdb71" font-size="18">'+label+'</text>'
  }):Array.from({length:a.end},(_,d)=>{
   const lamp=a.lights.includes(d+1),v=a.readings[d]
   if(!lamp&&v==null)return ''
   const [cx,cy]=a.cells?.[d]||[d+1,3]
   const label=lamp&&v==null?'✦ 亮灯':[lamp?'✦':'',v==null?'':'◆ '+v].filter(Boolean).join(' ')
   return '<text x="'+(40+80*cx)+'" y="'+(100+80*cy)+'" text-anchor="middle" fill="#ffdb71" font-size="18">'+label+'</text>'
  })
  if(level===19){
   const active=arrived()&&visited.size===a.marks.length&&!checkReport(missionContext())
   tags.push('<g transform="translate('+pos(m[5][2],m[5][3])+')" stroke="'+(active?'#7affcd':'#c6a3ff')+'" fill="none"><circle r="37" stroke-width="4" stroke-dasharray="12 5"/><circle r="31" stroke-width="2"/><text y="-53" text-anchor="middle" fill="white" stroke="none">'+(active?'星门已唤醒':'星门')+'</text></g>')
  }
  $('objects').insertAdjacentHTML('beforeend',tags.join(''))
 }
 if(variant.square){
  const corners=variant.path.slice(1).map(([a,b],j)=>
   '<g transform="translate('+pos(a,b)+')" fill="'+(state.segment>j?'#60f4d1':'#ffdb71')+'">'+
   '<circle r="9"/><text y="'+(b===1?-34:48)+'" font-size="20" text-anchor="middle">'+
   (state.segment>j?'✓ ':'')+(j===3?'起点 / 终点':'第 '+(j+1)+' 弯')+'</text></g>')
  $('objects').innerHTML=corners.join('')+'<text x="320" y="252" fill="#9affed" font-size="28" text-anchor="middle">↺ 每边 3 格</text>'
 }
 $('status').textContent='船头 '+['→ 右','↓ 下','← 左','↑ 上'][(dir%4+4)%4]+' · '+
 (variant.square?'已飞完 '+state.segment+' / 4 条边':level===7?'能源 = '+energy+'　·　已充能 '+visited.size+' / '+points[level].length+' 站':level===9&&tier===2?'已上传 '+visited.size+' / '+points[level].length+' 站':level>=10?'读数 '+gateSensor('reading',missionContext())+(variant.path&&!variant.cells?' · 出口 ['+m[5].slice(2).join(', ')+']':points[level].length?' · 已扫描 '+visited.size+'/'+points[level].length:' · 出口在第 '+(m[5][2]-1)+' 格'):points[level]?'完成 '+visited.size+'/'+points[level].length:engine?'引擎在线':'引擎关闭')+
 (state.round?'　·　第 '+state.round+' 轮':'')+(state.condition?'　·　'+state.condition:'')
}
// Only earned stars are persisted. A title is derived for every loaded profile.
const rankPlan=[
 [[0,'星舰学员'],[3,'见习学员'],[8,'初级学员'],[15,'高级学员'],[23,'优秀学员'],[30,'见习领航员']],
 [[36,'初级领航员'],[44,'正式领航员'],[52,'高级领航员'],[60,'首席领航员']],
 [[68,'少尉'],[76,'中尉'],[84,'上尉'],[90,'少校']],
 [[100,'大副'],[110,'代理舰长'],[120,'星舰舰长']],
 [[135,'资深舰长'],[150,'旗舰舰长']],
 [[165,'编队指挥官'],[180,'舰队指挥官']]
]
const ranks=rankPlan.flat()
function rankInfo(stars){
 const index=ranks.findIndex(([min])=>min>stars)
 const [threshold,title]=ranks[index<0?ranks.length-1:index-1]
 const next=ranks[index]
 const hint=!next?'最高职称':next[0]>missions.length*3?'已达当前最高职称':'再得 '+(next[0]-stars)+' 星晋升'+next[1]
 return {threshold,title,hint}
}
function showRankGuide(){
 const stars=totalStars(),{title,hint,threshold}=rankInfo(stars)
 $('rankSummary').textContent='当前职称 · '+title+'　★ '+stars+' / '+missions.length*3+'　'+hint
 $('rankList').replaceChildren()
 rankPlan.forEach((group,i)=>{
  const heading=document.createElement('h4')
  heading.textContent=seasonNames[i]||'第'+('一二三四五六'[i])+'季 · 规划中'
  $('rankList').append(heading)
  for(const [min,name] of group){
   const row=document.createElement('div')
   row.textContent=min+' 星　'+name
   if(min===threshold){row.setAttribute('aria-current','true');row.textContent+='　← 当前'}
   else if(min<stars)row.textContent+='　✓'
   $('rankList').append(row)
  }
 })
}
function medals(){
 const n=Object.keys(data.logs).length
 showStars()
 const season=Math.floor(level/10)
 $('season').replaceChildren(...seasonNames.map((name,j)=>new Option(name+' · '+seasonStars(j)+'/30 ★',j,false,j===season)))
 const stars=totalStars(),rank=rankInfo(stars)
 $('rank').textContent=rank.title+'　'+n+' / '+missions.length+' 关　★ '+stars+' / '+missions.length*3
 $('rankNext').textContent=rank.hint+' ›'
 $('levels').replaceChildren()
 missions.forEach(([name],i)=>{
 if(Math.floor(i/10)!==season)return
 let b=document.createElement('button')
 b.innerHTML='<b>'+(data.logs[i]?'✓ ':'')+String(i%10+1).padStart(2,'0')+'</b><span>'+name+'</span><i>'+starsFor(i)+'</i>'
 b.setAttribute('aria-current',i===level);b.setAttribute('aria-label','第'+(i%10+1)+'关 '+name);b.onclick=()=>load(i)
 $('levels').append(b)
 })
}
function load(i,t=data.selected[i]||0,exampleCode,exampleBlocks,practiceVariant){
 stop();hidePractice()
 closeExampleBar()
 configure(i,t,practiceVariant)
 if(exampleCode!==undefined){
  taskKey=exampleKey
  data.pyDrafts[exampleKey]=exampleCode
  if(exampleBlocks)data.drafts[exampleKey]=exampleBlocks
  if(!variant.square)data.pythonMode=!exampleBlocks
 }else data.selected[i]=t
 hints=0;missionBlocks=missionTree(data.drafts[taskKey])
 data.current=i;save();medals()
 $('courseTools').hidden=false
 $('title').innerHTML='<em>'+String(i%10+1).padStart(2,'0')+'</em>　'+m[0]+'　<small>'+m[1]+'</small>'
 $('objective').textContent=m[2]
 const [a,b,c,d]=m[5]
 $('target').style.display=(variant.square||[4,9].includes(i)||points[i]?.includes(variant.cells?variant.end:c))?'none':''
 $('target').setAttribute('transform','translate('+pos(c,d)+')')
 const route=variant.path||[[a,b],[c,b],[c,d]]
 routeLength=0
 for(let j=1;j<route.length;j++){
  routeLength+=Math.abs(route[j][0]-route[j-1][0])+Math.abs(route[j][1]-route[j-1][1])
 }
 $('route').setAttribute('d','M'+route.map(v=>pos(...v)).join(' L'))
 showGuide()
 reset();showMode()
}
function initialShip(level,m){
 return {x:m[5][0],y:m[5][1],dir:0,engine:level!==1,energy:2,distance:0,segment:0,visited:new Set()}
}
function reset(){
 state=initialShip(level,m)
 $('ship').style.transition='none';draw();$('ship').getBoundingClientRect();$('ship').style.transition=''
 $('wave').getAnimations().forEach(a=>a.cancel())
 say(m[3])
}
function missionContext(){return {state,m,level,tier,variant,marks:points[level]}}
function arrived(ship=state,mission=m){return ship.x===mission[5][2]&&ship.y===mission[5][3]}
function rescueRequirement({state:s,m,marks,tier}){
 if(!arrived(s,m))return '还没到晨曦号，抵达终点再救援。'
 const missing=marks.find(x=>!s.visited.has(x))
 if(missing===undefined)return
 if(missing===s.x&&s.scanned&&tier===2)return '晨曦号已扫描，还差上传！先上传，再救援。'
 const station=missing===s.x?'晨曦号':'第 '+(marks.indexOf(missing)+1)+' 座中继站'
 return station+'还没扫描。请在这里扫描'+(tier===2?'并上传':'')+'，完成全部巡检再救援。'
}
function act(k,context=missionContext()){
 const {state:s,level,tier,variant,m,marks}=context
 const station=variant.cells?s.distance+1:s.x
 const here=marks?.includes(station),rock=level===5&&marks.includes(s.x+1)
 switch(k){
 case 'patrol':
  return act('move',context)||act('move',context)||act('scan',context)
 case 'probe':if(!rock)return '只在前方有碎石时探测。';s.probed=true;break
 case 'decode':if(!here)return '这里没有信号。';s.decoded=true;break
 case 'upload':if(!s.scanned)return '先扫描当前站，再上传。';s.visited.add(s.x);break
 case 'start':s.engine=true;break
 case 'left':s.dir--;break
 case 'right':s.dir++;break
 case 'move':{
 if(!s.engine)return '引擎还没启动。先启动，再前进。'
 if(level===7&&!s.energy)return here&&!s.visited.has(s.x)?'能源用完了。星舰就在闪电站，先充能再前进。':'能源用完了，当前格无法充能。请回退并重新规划上一段航程。'
 if(rock&&!s.shield)return '前方有碎石！先判断并开启护盾，再前进。'
 const d=(s.dir%4+4)%4,a=s.x+[1,0,-1,0][d],b=s.y+[0,1,0,-1][d]
 if(a<0||a>8||b<0||b>5)return '已到星图边界。检查转向、格数或循环次数。'
 if(level>=10&&!variant.path&&a>m[5][2])return '已经越过出口。检查最后一次前进或循环条件。'
 if(!routeOK(a,b,s,variant))return variant.cells?'偏离了虚线！检查第 '+(s.segment+1)+' 段的距离和转向。':variant.path&&level>=10?'偏离了虚线！向右飞到金灯，在灯上左转，再向上飞到出口。':variant.square?(s.segment===4?'已经绕完一圈啦！检查外层重复次数。':'第 '+(s.segment+1)+' 条边偏航了。先飞满 3 格，再左转一次。'):'偏离了虚线航道，请检查距离和转向。'
 if(level===9&&tier===2&&s.scanned&&!s.visited.has(s.x))return '离开前请上传扫描数据。'
 s.probed=s.decoded=false
 s.x=a;s.y=b;s.distance++;s.scanned=false;s.shield=false
 if(rock)s.visited.add(a)
 if(level===7)s.energy--
 break}
 case 'shield':if(!rock)return '前方没有碎石，护盾只在条件成立时使用。';if(tier===2&&!s.probed)return '先探测碎石，再开护盾。';s.shield=true;break
 case 'reply':if(!here)return '这里没有信号。先飞行，再判断是否需要回复。';if(tier===2&&!s.decoded)return '先解码再回复。';s.visited.add(s.x);break
 case 'charge':if(!here)return '当前位置不是闪电站。请先飞到标有「充能 +」的格子。';if(s.visited.has(s.x))return '这座闪电站已经充过能，每站只能充一次。';s.energy+=fuelAt(s.x,variant,marks);s.visited.add(s.x);break
 case 'rescue':{
  const missing=rescueRequirement(context)
  if(missing)return missing
  s.rescued=true;break
 }
 case 'scan':{
 if(level===13&&!here)return '守卫摇了摇头。这一格不符合条件，先看灯和终点再扫描。'
 if(level>=10&&s.visited.has(station))return '这座站已经扫描过啦，去下一站吧。'
 if(marks?!here:!arrived(s,m))return '这里没有扫描目标。先飞到标记上。'
 if(level!==9||tier!==2)s.visited.add(station)
 s.scanned=true
 if(context.preview)break
 const wave=$('wave');wave.setAttribute('cx',40+80*s.x);wave.setAttribute('cy',40+80*s.y)
 wave.animate([{r:'5px',opacity:1},{r:'93px',opacity:0}],520);break}
 }
}
function checkGoal(context=missionContext()){
 const {state,m,level,variant,marks}=context
 if(variant.square){
  if(state.segment!==4)return '已飞完 '+state.segment+' 条边。正方形有四条边，再看看外层循环。'
  if(state.dir%4!==0)return '已经回到起点！最后一个角也要左转，让船头重新朝右。'
 }
 if(variant.cells&&!arrived(state,m))return '离出口还有 '+(variant.end-1-state.distance)+' 格，检查下一段航程。'
 if(level>=10&&variant.path&&!arrived(state,m))return '还差 '+(variant.end-1-state.distance)+' 格。'+(state.segment?'检查金灯处的左转和剩余航程。':'先向右飞到金灯。')
 if(level>=10&&!arrived(state,m))return '还差 '+(m[5][2]-state.x)+' 格到出口 ['+m[5][2]+', 3]。先飞到出口再核对报告。'
 if(!arrived(state,m))return level===0?(state.x<m[5][2]?'还差 '+(m[5][2]-state.x)+' 格，再加「前进」。':'飞过头了，点 × 删掉多余的指令。'):'还没停在目标上。检查方向、格数和重复次数。'
 if((level===1&&!marks||[2,8].includes(level)||variant.scan)&&!state.scanned)return '到达信标后，还需要扫描。'
 if(level>=10&&marks.length!==state.visited.size)return '还有 '+(marks.length-state.visited.size)+' 座站没亮。检查第 '+(marks.find(x=>!state.visited.has(x))-1)+' 格的扫描。'
 if(level===9)return rescueRequirement(context)||(!state.rescued?'巡检完成！现在可以在晨曦号执行「救援」。':undefined)
 if(marks&&state.visited.size!==marks.length){
  const missing=marks.find(x=>!state.visited.has(x))
  const action=level===7?'充能':level===6?(context.tier===2?'解码并回复':'回复'):'扫描'
  return '从起点飞 '+(missing-m[5][0])+' 格的位置还需要'+action+'。检查这一站的指令。'
 }
 if(level>=10)return checkReport(context)
}
const nextClues=[
 '第一枚信标亮了！下一站是太空港外的联络点，记得先启动引擎。',
 '求救脉冲指向上方的拐角。船头方向可能决定下一条航线。',
 '导航校准完成。前方是浓雾星云，试试让星舰重复同一段动作。',
 '星云航道已经穿过。雷达发现三枚记录器，下一步要边飞边扫描。',
 '记录器中的坐标指向碎石航道。下次起飞前记得检查前方。',
 '护盾带我们穿过碎石。通讯器里出现了断续的紫色求救信号。',
 '晨曦号收到了回复！但新星号能源不足，先去闪电站补给。',
 '补给完成，最后航线却出现导航故障。用单步找出错误转向。',
 '导航修复了！前方就是晨曦号，救援前还需巡检联络站。',
 '黑匣子忽然响起古老的呼叫：“星门沉睡千年，等待唤醒。”学院邀请你加入星门领航队！'
]
function completeMission(program){
 const before=Object.keys(data.logs).length
 const earned=!data.stars[level]?.[tier]
 data.stars[level]??={};data.stars[level][tier]=program
 data.logs[level]=program;draw();save();medals();showGuide();say('任务完成！');tone(880)
 const all=Object.keys(data.logs).length===20
 $('result').textContent=all&&before<20?'两季通关，星门航线已打通！':level===19?'星门开启！':level===9?'救援成功！':'任务完成！'
 const stars=totalStars(),rank=rankInfo(stars)
 $('promotion').hidden=!earned||stars!==rank.threshold
 $('promotion').textContent=$('promotion').hidden?'':'🎖 累计 '+stars+' 星，晋升为「'+rank.title+'」！'
 $('winStars').textContent=starsFor(level)
 const remaining=tiers.findIndex((_,j)=>j>tier&&!data.stars[level][j])
 const nextChallenge=remaining<0?tiers.findIndex((_,j)=>!data.stars[level][j]):remaining
 $('more').hidden=nextChallenge<0
 $('more').textContent='留在本关 · 挑战'+tiers[nextChallenge]+' →'
 $('more').onclick=()=>{$('win').close();load(level,nextChallenge)}
 if(countStars(level)===3)$('result').textContent=totalStars()===60?'六十星全部集齐！':'本关三星达成！'
 $('result').textContent=congratulate($('result').textContent)
 $('lesson').textContent=tiers[tier]+(earned?'挑战获得一颗星！':'挑战已完成，重复不加星。')+m[4]+' '+nextClues[level]
 $('next').textContent=level===9?'接受新任务 · 开启第二季 →':level===19?(all?'查看航行日志 →':'继续未完成任务 →'):'前往第 '+(level%10+2)+' 关 →'
 const graduated=missions.slice(level<10?0:10,level<10?10:20).every((_,i)=>data.logs[(level<10?0:10)+i])
 $('medal').textContent=graduated?(level<10?'🏅 第一季毕业 · 救援先锋':'🏅 第二季毕业 · 星门领航员'):''
 // Refresh the newly unlocked tools without resetting the successful flight.
 if(earned&&level<5&&usingBlocks())renderBlocks(missionBlocks,true)
 $('win').showModal()
}
function info(code){
 $('heading').textContent=code?'Python 对照 · '+m[0]:(data.cadetName?data.cadetName+'的航行日志':'航行日志')+' · '+$('rank').textContent
 const box=$('records');box.replaceChildren()
 if(code){let pre=document.createElement('pre');pre.textContent=blockProgram();box.append(pre)}
 else missions.forEach(([name,topic],i)=>{
 const d=document.createElement('details'),title=document.createElement('summary'),pre=document.createElement('pre')
 title.textContent=(data.logs[i]?'✓ ':'○ ')+courseTitle(i)+'　'+name+' · '+topic+' '+starsFor(i)
 pre.textContent=data.logs[i]||'尚未完成'
 d.append(title)
 if(!countStars(i))d.append(pre)
 tiers.forEach((name,j)=>{
 const program=data.stars[i]?.[j]
 if(!program)return
 const code=document.createElement('pre');code.textContent=program
 d.append(document.createTextNode('★ '+name),code)
 })
 box.append(d)
 })
 $('note').textContent=code?'这是当前指令的只读示例。星舰动作由游戏提供，pass 表示暂时不做任何事。':local?'点击任务查看最近一次通关程序。进度保存在本浏览器。':'浏览器未允许本地保存，进度仅本次有效。'
 $('info').showModal()
}
$('again').onclick=()=>$('win').close()
$('next').onclick=()=>{
 $('win').close()
 if(level<19)return load(level+1)
 let i=missions.findIndex((_,j)=>!data.logs[j])
 if(i<0)info(false);else load(i)
}
$('hint').onclick=()=>{
 if(variant.square)return say(++hints%2?m[3]+' 再点一次看解法。':m[8])
 if(++hints===3){
  hints=0;$('help').click();showHelpTopic($('helpTopics').children[2]);choosePreview(false,true)
 }else say(hints===1?courseExamples[level][tier].question+' 再点一次看线索。':m[3]+' '+m[8]+' 再点一次看可运行的对照示例。')
}
$('log').onclick=()=>info(false)
$('code').onclick=()=>info(true)
$('close').onclick=()=>$('info').close()
