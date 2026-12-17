// Each branch is an ordered list. Only validated operands enter Python source.
const blockLabels={...questOps,print:'输出 print',repeat:'重复',break:'跳出循环',continue:'跳过本轮',while:'当…重复',if:'如果',set:'赋值',change:'增加',def:'定义函数',call:'调用函数'}
const blockTests={
 'signal_here()':'这里有信标',"here() == 'planet'":'这里有星球',"here() == 'station'":'这里有空间站',
 'blocked()':'前方受阻','not blocked()':'前方畅通',"ahead() == 'beacon'":'前方有信标',compare:'比较数值'
}
const blockComparisons=['==','!=','<','<=','>','>=']
const blockReserved=new Set(('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield print exec range here ahead position heading blocked signal_here rock_ahead energy_left at_target').split(' ').concat(Object.keys(questOps)))
const blockName=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,29}$/.test(v)&&!blockReserved.has(v)
const blockIndex=v=>blockName(v)||typeof v==='string'&&/^_(step[0-9]{1,2})?$/.test(v)
const blockValue=v=>blockName(v)||Number.isSafeInteger(v)||typeof v==='string'&&/^-?(0|[1-9]\d{0,8})$/.test(v)
const customPalette={readouts:spaceReadouts,labels:blockLabels,tests:blockTests,variables:true,distance:true}
const spacePalette={...customPalette,labels:Object.fromEntries(Object.entries(blockLabels).filter(([cmd])=>!['check_systems','transmit'].includes(cmd)))}
function validExpression(c,palette){
 if(c.op==='call')return !!palette.labels.return&&blockName(c.left)&&blockValue(c.right)
 return blockValue(c.left)&&(['+','-','*'].includes(c.op)&&blockValue(c.right)||c.op==='value')
}
function expressionCode(c){
 if(c.op==='call')return c.left+'('+c.right+')'
 return c.op==='value'?String(c.left):[c.left,c.op,c.right].join(' ')
}
function validBlockTree(root,palette=customPalette){
 const {labels,tests,variables,distance}=palette
 let count=0
 function valid(list,depth,inLoop=false,inFunction=false){
  return depth<=20&&Array.isArray(list)&&list.every(c=>{
   if(++count>500||!c||typeof c.cmd!=='string'||!Object.hasOwn(labels,c.cmd))return false
   if(c.pyLine!=null&&(!Number.isSafeInteger(c.pyLine)||c.pyLine<1))return false
   if(c.breakpoint!==undefined&&typeof c.breakpoint!=='boolean')return false
   const body=()=>valid(c.body,depth+1,c.cmd==='def'?false:inLoop||c.cmd==='repeat'||c.cmd==='while',inFunction||c.cmd==='def')
   switch(c.cmd){
    case 'calc':return blockName(c.name)&&validExpression(c,palette)
    case 'return':return inFunction&&validExpression(c,palette)
    case 'break':case 'continue':return inLoop
    case 'print':return Array.isArray(c.args)&&c.args.length<=16&&c.args.every(a=>validOutput(a,palette))
    case 'move':return variables&&blockName(c.n)||Number.isInteger(c.n)&&c.n>=1&&c.n<=(distance?8:1)
    case 'repeat':return (c.index===undefined||blockIndex(c.index))&&blockValue(c.n)&&(variables||!blockName(c.n))&&body()
    case 'if':case 'while':
     return typeof c.test==='string'&&Object.hasOwn(tests,c.test)&&
      blockValue(c.left)&&blockComparisons.includes(c.op)&&blockValue(c.right)&&
      body()&&(c.cmd!=='if'||valid(c.otherwise,depth+1,inLoop,inFunction))
    case 'set':case 'change':
     return blockName(c.name)&&(blockValue(c.n)||c.cmd==='set'&&['energy_left()','position()','reading()'].includes(c.n)&&Object.hasOwn(palette.readouts,c.n.slice(0,-2)))
    case 'def':return blockName(c.name)&&(c.arg===''||blockName(c.arg))&&body()
    case 'call':return blockName(c.name)&&(c.arg===''||blockValue(c.arg))
    default:return true
   }
  })
 }
 return valid(root,0)
}
function newQuestBlock(cmd){
 switch(cmd){
  case 'calc':case 'return':return {cmd,name:'bill',left:'distance',op:cmd==='calc'?'*':'value',right:2}
  case 'print':return {cmd,args:[{kind:'text',value:'你好，星舰！'}]}
  case 'repeat':return {cmd,n:3,body:[]}
  case 'while':case 'if':return {cmd,test:cmd==='if'?'signal_here()':'not blocked()',left:'steps',op:'>',right:0,body:[],...(cmd==='if'?{otherwise:[]}:{})}
  case 'set':case 'change':return {cmd,name:'steps',n:cmd==='set'?3:1}
  case 'def':case 'call':return {cmd,name:'patrol',arg:'',...(cmd==='def'?{body:[]}:{})}
  default:return {cmd,n:1}
 }
}
function blockProgram(lines=new Map(),root=blockRoot()){
 const code=[]
 function visit(list,depth){
  const indent='    '.repeat(depth)
  for(const c of list){
   lines.set(c,code.length+1)
   let line
   switch(c.cmd){
    case 'calc':case 'return':line=(c.cmd==='return'?'return ':c.name+' = ')+expressionCode(c);break
    case 'print':line='print('+c.args.map(outputSource).join(', ')+')';break
    case 'break':case 'continue':line=c.cmd;break
    case 'repeat':line='for '+(c.index||'_step'+(depth+1))+' in range('+c.n+'):';break
    case 'if':case 'while':
     line=c.cmd+' '+(c.test==='compare'?[c.left,c.op,c.right].join(' '):c.test)+':';break
    case 'set':case 'change':line=c.name+(c.cmd==='set'?' = ':' += ')+c.n;break
    case 'def':line='def '+c.name+'('+c.arg+'):';break
    case 'call':line=c.name+'('+c.arg+')';break
    default:line=c.cmd+'('+(c.cmd==='move'?c.n:'')+')'
   }
   code.push(indent+line)
   if(['repeat','while','if','def'].includes(c.cmd)){
    if(c.body.length)visit(c.body,depth+1)
    else code.push(indent+'    pass')
    if(c.cmd==='if'&&c.otherwise.length){
     code.push(indent+'else:')
     visit(c.otherwise,depth+1)
    }
   }
  }
 }
 visit(root,0)
 return code.join('\n')
}
function blockRoot(){
 if(!data.exploring)return missionBlocks
 return questId?questTrial().blocks:spaceProgram()?.blocks
}
function usingBlocks(){
 if(debugView)return debugView.blocks
 if(!data.exploring)return !data.pythonMode&&$('practice').hidden
 return questId?questEntry()?.python===false:spaceProgram()?.python===false
}
// Breakpoints belong to statements. Rebuild the line lookup after each edit.
const blockPoints=new Set()
function lockBlocks(one){
 $('conversionNote').hidden=true
 for(const el of $('qList').querySelectorAll('input:enabled,select:enabled,textarea:enabled,button:enabled:not(.qLine)')){
  el.dataset.locked='';el.disabled=true
 }
 $('questBuild').disabled=$('qRun').disabled=true
 $('qStep').disabled=one;$('qStep').textContent=one?'▷ 单步':'Ⅱ 暂停'
}
function stopBlocks(){
 for(const el of $('qList').querySelectorAll('[data-locked]')){
  el.disabled=false;delete el.dataset.locked
 }
 $('questBuild').disabled=false
 $('qRun').disabled=$('qStep').disabled=!blockRoot()?.length
 $('qRun').textContent='▶ 运行';$('qStep').textContent='▷ 单步'
}
function markBlockLine(line,paused){
 const list=$('qList')
 list.querySelector('.active')?.classList.remove('active','paused')
 if(!line)return
 const row=list.querySelector('[data-line="'+line+'"]')
 if(row){
  row.classList.add('active');row.classList.toggle('paused',paused)
  const offset=row.getBoundingClientRect().top-list.getBoundingClientRect().top
  if(offset<0||offset+row.offsetHeight>list.clientHeight)list.scrollTop+=offset-50
 }
}
$('qRun').onclick=()=>launch()
$('qStep').onclick=stepOrPause
$('qReset').onclick=home
function currentPalette(){
 if(!data.exploring)return missionPalette(level,tier,variant,taskKey===exampleKey||!!data.stars[level]?.[tier])
 if(!questId)return spacePalette
 const labels={...blockLabels},protocol=questTrial().spec.protocol
 if(!protocol)delete labels.check_systems
 if(protocol<2)delete labels.transmit
 return {...customPalette,labels}
}
function renderBlocks(root=blockRoot(),keepOutput=false){
 if(!waiting&&!keepOutput)blockOutput.textContent=''
 $('conversionNote').hidden=true
 const list=$('qList'),tools=$('questTools')
 const course=!data.exploring
 function updatePoints(){
  blockPoints.clear()
  for(const [line,{block,button}] of markers){
   if(block.breakpoint)blockPoints.add(line)
   button.setAttribute('aria-pressed',!!block.breakpoint)
   button.title=(block.breakpoint?'取消':'设置')+'第 '+line+' 行断点'+(block.pyLine&&block.pyLine!==line?'（Python 第 '+block.pyLine+' 行）':'')
  }
  $('qClearPoints').hidden=!blockPoints.size
  $('qPointStatus').textContent=blockPoints.size?'● '+blockPoints.size+' 个断点':'点行号设断点'
  $('qPointStatus').title=blockPoints.size?'再点行号可取消断点。':'点击行号可设置断点。'
 }
 function savePoints(){
  if(root!==blockRoot())storeBlockPoints(root,draftKey(),false)
  else{
   if(course)data.drafts[taskKey]=root
   syncBlockPoints()
  }
  updatePoints()
  if(!save())say('断点未能保存到浏览器，请导出存档。')
 }
 const markers=new Map()
 $('qClearPoints').onclick=()=>{
  for(const {block} of markers.values())delete block.breakpoint
  savePoints()
 }
 const palette=currentPalette()
 const {labels,tests}=palette
 $('courseTools').hidden=!course
 $('blockHelp').textContent=!course?'点「＋」选择添加位置，再点指令。切换到 Python 查看对应代码。':variant.square?variant.hint:blockHelp[level]
 showBlockCoach(!$('questCommands').hidden)
 $('qUp').hidden=$('qRoot').hidden=!labels.repeat
 $('qClear').textContent=course&&level===8?'恢复':'清空'
 let target=root,targetFunction=false,targetLoop=false,targetIndices=[]
 function persist(){
  cancelConversion?.()
  $('conversionNote').hidden=true
  rememberBlockEdit()
  if(course)data.drafts[taskKey]=root
  else if(!questId)syncSpaceBlocks()
  if(generatedDraft())syncBlockPoints()
  save();home()
 }
 function changed(){persist();draw()}
 function selectTarget(branch){target=branch;draw()}
 function add(cmd){
  if(loopControl(cmd)&&!targetLoop)return say('请先选择循环内部，或循环中的条件分支。')
  const c=newQuestBlock(cmd)
  if(cmd==='return'&&!targetFunction)return say('先点「＋ 函数内」，再添加返回结果。')
  if(cmd==='repeat')c.index=!palette.variables?'_':['i','j','k'].find(v=>!targetIndices.includes(v))||'i'+targetIndices.length
  if(course&&cmd==='if')c.test=Object.keys(tests)[0]
  if(course&&cmd==='while')c.test='not at_target()'
  target.push(c)
  if(!validBlockTree(root,palette)){target.pop();return say('每个挑战最多 500 条指令，最多嵌套 20 层。')}
  if(course&&missionActionCount(root)>m[7]){
   target.pop()
   return say('本挑战最多写 '+m[7]+' 条动作。'+(labels.repeat?'试试把重复的动作放进循环。':'点 × 删除多余的动作。'))
  }
  if(c.body)target=c.body
  changed()
  const row=list.querySelector('[data-new]')
  if(row)list.scrollTop+=row.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom+6
 }
 tools.replaceChildren()
 for(const [cmd,label] of Object.entries(labels)){
  const b=libraryAction(label,()=>add(cmd))
  b.dataset.action=cmd
  if(cmd.startsWith('turn')||['repeat','if','while','break','continue'].includes(cmd))b.className='turn'
  if(['check_systems','transmit','def','call'].includes(cmd))b.className='gold'
  if(['set','change','print'].includes(cmd))b.className='variable'
  if(loopControl(cmd))b.title=cmd==='break'?'break · 退出最近一层循环':'continue · 跳过本轮剩余指令'
  tools.append(b)
 }
 $('qRoot').onclick=()=>selectTarget(root)
 $('qClear').onclick=()=>{root.length=0;if(course&&level===8)root.push(...missionTree());target=root;changed()}
 function draw(){
  const lines=new Map()
  blockProgram(lines,root)
  const scroll=list.scrollTop
  markers.clear();list.replaceChildren()
  $('actionCount').textContent=!course?'点击添加 ↓':'编写动作 '+missionActionCount(root)+' / '+m[7]+' 条'
  $('qUp').disabled=target===root
  $('qRoot').setAttribute('aria-pressed',target===root)
  $('qWhere').textContent='添加→程序末尾'
  $('qWhere').title='接下来选择的指令会添加到整个程序的末尾。'
  if(!root.length){
   const empty=document.createElement('div');empty.className='empty'
   empty.textContent=!course?'试试「重复」→「前进」':'点击上方指令，编写飞行程序'
   list.append(empty)
  }
  function visit(branch,depth,inLoop=false,indices=[],inFunction=false){
   if(branch===target){targetFunction=inFunction;targetLoop=inLoop;targetIndices=indices}
   branch.forEach((c,i)=>{
    const row=document.createElement('li'),num=lines.get(c)
    row.dataset.line=num
    row.style.marginLeft=Math.min(depth,6)*12+'px'
    if(branch===target&&i===branch.length-1)row.dataset.new=''
    const label=document.createElement('strong')
    const button=libraryAction(String(num),()=>{
     const on=!c.breakpoint
     // Statements written on the same Python line share its single gutter dot.
     for(const {block} of markers.values()){
      if(block===c||c.pyLine&&block.pyLine===c.pyLine)setBlockPoint(block,on)
     }
     savePoints()
    })
    button.className='qLine'
    button.setAttribute('aria-label','第 '+num+' 行断点')
    markers.set(num,{block:c,button})
    label.textContent=c.cmd.startsWith('turn_')&&course?'转向':labels[c.cmd]
    row.append(button,label)
    function field(key,title,placeholder=''){
     const input=document.createElement('input')
     input.value=c[key];input.placeholder=placeholder;input.maxLength=30
     input.title=title;input.setAttribute('aria-label',title)
     input.onchange=()=>{
      const old=c[key],v=input.value.trim()
      c[key]=c.cmd==='move'&&/^\d+$/.test(v)?Number(v):v
      if(!validBlockTree(root,palette)){
       c[key]=old;input.value=old
       return say(!palette.variables?'请填整数，前进格数为 1 到 8。':'名称用英文字母开头，可加数字和下划线。前进可填 1 到 8 或变量。数值请填整数或变量。')
      }
      input.value=c[key]
      if(c.cmd==='move'||['calc','return'].includes(c.cmd))changed();else persist()
     }
     row.append(input)
     return input
    }
    function choice(key,options,title){
     const sel=document.createElement('select')
     sel.setAttribute('aria-label',title)
     for(const [value,text] of Object.entries(options))sel.add(new Option(text,value,false,value===c[key]))
     sel.onchange=()=>{
      const old=c[key]
      c[key]=sel.value
      if(!validBlockTree(root,palette)){
       c[key]=sel.value=old
       return say('调用函数时，第一个框要填函数名。')
      }
      changed()
     }
     row.append(sel)
    }
    if(course&&c.cmd.startsWith('turn_'))choice('cmd',{turn_left:'左转',turn_right:'右转'},'方向')
    if(c.cmd==='move'&&!palette.distance)row.append('1 格')
    else if(c.cmd==='move'||c.cmd==='repeat'){
     if(c.cmd==='move'){
      const input=field('n','前进格数')
      input.inputMode=palette.variables?'text':'numeric'
      const stepper=document.createElement('span')
      stepper.className='moveStepper'
      const adjust=(delta,label)=>{
       const button=libraryAction(label,()=>{c.n+=delta;changed()})
       button.type='button'
       button.setAttribute('aria-label','前进格数'+(delta<0?'减一':'加一'))
       button.disabled=!Number.isInteger(c.n)||c.n+delta<1||c.n+delta>8
       return button
      }
      stepper.append(adjust(-1,'−'),input,adjust(1,'＋'))
      row.append(stepper,'格')
     }else{field('n','重复次数');row.append('次')}
    }
    if(c.cmd==='repeat'&&palette.variables){
     row.append('计数')
     if(c.index)field('index','循环计数器')
     else row.append('_step'+(depth+1))
    }
    if(c.cmd==='print')outputFields(row,c,palette,indices,changed,persist)
    if(loopControl(c.cmd))row.append(c.cmd)
    if(c.cmd==='calc'||c.cmd==='return'){
     if(c.cmd==='calc'){field('name','结果变量');row.append('=')}
     const ops={value:'直接取值','+':'+','-':'−','*':'×'}
     if(labels.return)ops.call='调用函数'
     choice('op',ops,'计算方式')
     field('left',c.op==='call'?'函数名':'第一个值')
     if(c.op!=='value'){
      row.append(c.op==='call'?'(':ops[c.op])
      field('right',c.op==='call'?'传入值':'第二个值')
      if(c.op==='call')row.append(')')
     }
    }
    if(c.cmd==='set'||c.cmd==='change'){
     field('name','变量名');row.append(c.cmd==='set'?'=':'+=')
     if(c.cmd==='set'){
      const read=document.createElement('select')
      read.setAttribute('aria-label','赋值来源')
      read.add(new Option('整数或变量','value'))
      for(const k of ['energy_left','reading','position'])if(palette.readouts[k])read.add(new Option(palette.readouts[k],k+'()'))
      read.value=String(c.n).endsWith('()')?c.n:'value'
      read.onchange=()=>{c.n=read.value==='value'?0:read.value;changed()}
      row.append(read)
     }
     if(!String(c.n).endsWith('()'))field('n','整数或变量')
    }
    if(c.cmd==='def'||c.cmd==='call'){
     field('name','函数名');row.append('(');field('arg',c.cmd==='def'?'参数名':'传入值','可空');row.append(')')
    }
    if(c.cmd==='while'||c.cmd==='if'){
     choice('test',tests,'判断条件')
     if(c.test==='compare'){
      field('left','左值');choice('op',Object.fromEntries(blockComparisons.map(x=>[x,x])),'比较符');field('right','右值')
     }
    }
    const actions=document.createElement('div');actions.className='qActions';row.append(actions)
    for(const delta of [-1,1]){
     const j=i+delta,b=libraryAction(delta<0?'↑':'↓',()=>{[branch[i],branch[j]]=[branch[j],branch[i]];changed()})
     b.disabled=!branch[j];b.title=delta<0?'上移':'下移';actions.append(b)
    }
    const del=libraryAction('×',()=>{branch.splice(i,1);target=branch;changed()})
    del.title='删除';actions.append(del);list.append(row)
    function slot(children,text){
     const b=libraryAction('＋ '+text,()=>selectTarget(children))
     b.className='qSlot';b.style.marginLeft=Math.min(depth+1,6)*12+'px'
     b.setAttribute('aria-pressed',target===children)
     if(target===children){
      $('qUp').onclick=()=>selectTarget(branch)
      $('qWhere').textContent='添加→第 '+num+' 行'+text
      $('qWhere').title='接下来选择的指令会添加到第 '+num+' 行的'+text+'，排在已有指令之后。'
      if(!children.length)b.dataset.new=''
     }
     list.append(b)
     const nested=c.cmd==='def'?false:inLoop||c.cmd==='repeat'||c.cmd==='while'
     const counters=c.cmd==='def'?[]:c.cmd==='repeat'?[...indices,c.index||'_step'+(depth+1)]:indices
     visit(children,depth+1,nested,counters,inFunction||c.cmd==='def')
    }
    if(['repeat','while','if','def'].includes(c.cmd))slot(c.body,c.cmd==='if'?'成立时':c.cmd==='def'?'函数内':'循环内')
    if(c.cmd==='if')slot(c.otherwise,'否则')
    if(['repeat','while','if','def'].includes(c.cmd)){
     const end=document.createElement('small')
     end.className='qEnd';end.style.marginLeft=row.style.marginLeft
     end.textContent='└ '+({repeat:'循环',while:'循环',if:'判断',def:'函数'})[c.cmd]+'结束'
     list.append(end)
    }
   })
  }
  visit(root,0);updatePoints();list.scrollTop=scroll
 }
 draw();stopBlocks()
}
