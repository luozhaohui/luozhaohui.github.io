// Parse with the same Python grammar as the game, in an isolated worker.
// Only AST data crosses the worker boundary. No player code is executed.
function parseBlockSource(){
 self.onmessage=({data})=>{
  function plain(node){
   if(node==null)return null
   if(Array.isArray(node))return node.map(plain)
   if(typeof node==='function')return node.prototype._astname
   if(node._astname){
    const obj={type:node._astname,line:node.lineno}
    for(const key of Object.keys(node)){
     if(!['ctx','lineno','col_offset'].includes(key))obj[key]=plain(node[key])
    }
    return obj
   }
   if(node.tp$name==='int'||node.tp$name==='str')return node.v
   return null
  }
  try{
   Sk.configure({__future__:Sk.python3})
   const parsed=Sk.parse('program.py',data)
   const tree=Sk.astFromParse(parsed.cst,'program.py',parsed.flags)
   postMessage({body:plain(tree.body)})
  }catch(e){
   postMessage({error:'Python 语法无法解析，请检查括号、冒号和缩进。',line:e.traceback?.[0]?.lineno})
  }
 }
}

// Build a candidate from scratch. Never edit the active block list while parsing.
function convertStatements(body,palette,limit=Infinity){
 const {labels,tests,variables,distance}=palette
 const functions=new Set(),calls=[]
 let count=0,actions=0
 function fail(node,message){
  throw Error((node?.line?'第 '+node.line+' 行：':'')+message)
 }
 function make(node,cmd){
  if(!Object.hasOwn(labels,cmd))fail(node,'当前指令库没有「'+(blockLabels[cmd]||cmd)+'」。')
  if(!freeStatement(cmd)&&!['repeat','if','while','def'].includes(cmd)&&++actions>limit)
   fail(node,'本挑战最多可写 '+limit+' 条动作。')
  return {...newQuestBlock(cmd),pyLine:node.line}
 }
 function name(node,text){
  if(!blockName(text))fail(node,'请使用英文字母开头的变量名或函数名，避免使用保留字。')
  return text
 }
 function value(node){
  if(node.type==='Name'&&variables)return name(node,node.id)
  const neg=node.type==='UnaryOp'&&node.op==='USub'
  const num=neg?node.operand:node
  if(num.type==='Num'&&Number.isSafeInteger(num.n))return neg?-num.n:num.n
  fail(node,variables?'这里只能使用整数或变量。':'这里只能使用整数。')
 }
 function simpleCall(node){
  return node.type==='Call'&&node.func.type==='Name'&&!node.keywords?.length
 }
 function sensor(node){
  if(simpleCall(node)&&!node.args?.length)return node.func.id+'()'
 }
 function expression(node,c){
  if(node.type==='BinOp'){
   const op={Add:'+',Sub:'-',Mult:'*'}[node.op]
   if(!op)fail(node,'请使用加、减或乘法。')
   return {...c,op,left:value(node.left),right:value(node.right)}
  }
  if(simpleCall(node)&&node.args?.length===1){
   const id=name(node,node.func.id)
   calls.push({id,s:node})
   return {...c,op:'call',left:id,right:value(node.args[0])}
  }
  return {...c,op:'value',left:value(node)}
 }
 function light(node){
  if(node.type==='UnaryOp'&&node.op==='Not'&&sensor(node.operand))return 'not '+sensor(node.operand)
  return sensor(node)
 }
 function condition(node,c){
  let test=sensor(node)
  if(node.type==='BoolOp'&&node.values.length===2)test=node.values.map(light).join(node.op==='And'?' and ':' or ')
  if(node.type==='UnaryOp'&&node.op==='Not')test='not '+sensor(node.operand)
  if(node.type==='Compare'&&node.ops.length===1){
   const op={Eq:'==',NotEq:'!=',Lt:'<',LtE:'<=',Gt:'>',GtE:'>='}[node.ops[0]]
   const right=node.comparators[0],left=sensor(node.left)
   if(left&&op==='=='&&(right.type==='Str'||right.type==='Num')){
    test=left+' == '+(right.type==='Str'?"'"+right.s+"'":right.n)
   }else if(op&&tests.compare){
    Object.assign(c,{test:'compare',left:value(node.left),op,right:value(right)})
    return
   }
  }
  if(!test||!Object.hasOwn(tests,test))fail(node,'当前指令库无法表示这个判断条件。')
  c.test=test
 }
 function printArg(node){
  let arg
  if(node.type==='Str')arg={kind:'text',value:node.s}
  else if(node.type==='Name')arg={kind:'variable',value:node.id}
  else if(sensor(node))arg={kind:'read',value:node.func.id}
  else arg={kind:'number',value:value(node)}
  if(!validOutput(arg,palette))fail(node,'请从「输出」的选项中选择可用的内容。')
  return arg
 }
 function statement(s,depth,inLoop){
  if(depth>20||++count>500)fail(s,'最多 500 条指令、20 层嵌套。')
  switch(s.type){
   case 'Break':case 'Continue':
    if(!inLoop)fail(s,'跳出循环和跳过本轮只能写在循环内。')
    return make(s,s.type.toLowerCase())
   case 'Expr':{
    const call=s.value
    if(!simpleCall(call))fail(s,'只支持直接调用指令或自定义函数。')
    const id=call.func.id,args=call.args||[]
    if(id==='print'){
     if(args.length>16)fail(s,'每条输出最多包含 16 项。')
     return {...make(s,'print'),args:args.map(printArg)}
    }
    if(id==='move'){
     const c=make(s,id)
     if(args.length>1)fail(s,'前进最多填写一个格数。')
     c.n=args.length?value(args[0]):1
     if(typeof c.n==='number'&&(c.n<1||c.n>(distance?8:1)))fail(s,distance?'前进格数应为 1 到 8。':'本关每次只能前进 1 格。')
     return c
    }
    if(Object.hasOwn(labels,id)&&!['set','change','call','repeat','def','while','if'].includes(id)){
     if(args.length)fail(s,id+'() 不接受参数。')
     return make(s,id)
    }
    if(!labels.call||!blockName(id))fail(s,'无法将 '+id+'() 转成当前可用的指令。')
    if(args.length>1)fail(s,'函数调用最多可传一个参数。')
    calls.push({id,s})
    return {...make(s,'call'),name:id,arg:args.length?value(args[0]):''}
   }
   case 'Return':if(!s.value)fail(s,'请填写返回值。');return expression(s.value,make(s,'return'))
   case 'Assign':case 'AugAssign':{
    const assign=s.type==='Assign',target=assign?s.targets[0]:s.target
    if(target.type!=='Name'||assign&&s.targets.length!==1)fail(s,'一次只能给一个变量赋值。')
    const id=name(s,target.id)
    let add=!assign,op=s.op,rhs=s.value
    if(assign&&labels.calc&&(rhs.type==='BinOp'||simpleCall(rhs)&&rhs.args?.length))return expression(rhs,{...make(s,'calc'),name:id})
    if(assign&&rhs.type==='BinOp'&&rhs.left.type==='Name'&&rhs.left.id===id){
     add=true;op=rhs.op;rhs=rhs.right
    }
    const c=make(s,add?'change':'set')
    c.name=id;c.n=!add&&['position()','reading()','energy_left()'].includes(sensor(rhs))?sensor(rhs):value(rhs)
    if(add&&op==='Sub'&&typeof c.n==='number')c.n=-c.n
    else if(add&&op!=='Add')fail(s,'增加指令只支持加法或减去整数。')
    return c
   }
   case 'For':{
    const c=make(s,'repeat'),iter=s.iter
    if(s.orelse.length||s.target.type!=='Name'||!simpleCall(iter)||iter.func.id!=='range'||iter.args?.length!==1)
     fail(s,'重复指令需要 for _ in range(次数)，不支持循环的 else 分支。')
    if(!blockIndex(s.target.id))fail(s,'循环计数器名称无法表示。')
    c.index=s.target.id;c.n=value(iter.args[0]);c.body=list(s.body,depth+1,true)
    return c
   }
   case 'If':case 'While':{
    const branch=s.type==='If',c=make(s,branch?'if':'while')
    condition(s.test,c)
    c.body=list(s.body,depth+1,inLoop||!branch)
    if(branch)c.otherwise=list(s.orelse,depth+1,inLoop)
    else if(s.orelse.length)fail(s,'条件循环暂不支持 else。')
    return c
   }
   case 'FunctionDef':{
    const c=make(s,'def'),a=s.args
    if(s.decorator_list.length||s.returns||a.args.length>1||a.args[0]?.annotation||a.defaults.length||a.vararg||a.kwarg||a.kwonlyargs.length)
     fail(s,'只支持无参数或一个普通参数的函数。')
    c.name=name(s,s.name);functions.add(c.name)
    if(a.args.length)c.arg=name(s,a.args[0].arg)
    c.body=list(s.body,depth+1)
    return c
   }
   default:fail(s,'指令模式暂不支持这种 Python 语句。')
  }
 }
 function list(nodes,depth,inLoop=false){
  return nodes.filter(s=>s.type!=='Pass').map(s=>statement(s,depth,inLoop))
 }
 const result=list(body,0)
 for(const {id,s} of calls)if(!functions.has(id))fail(s,'找不到可转换的函数定义 '+id+'()。')
 if(!result.length)fail(null,'没有可转换的指令。')
 if(!validBlockTree(result,palette))fail(null,'程序超出了当前指令库的范围。')
 return result
}

// A newer independent block edit must survive a read-only visit to Python.
data.blockEdits??={}
function draftKey(){
 if(!data.exploring)return taskKey===exampleKey?exampleKey:'mission:'+taskKey
 return questId?questBreakpoint(questId,questEntry().active):'space:'+data.sample
}
function rememberBlockEdit(){
 if(!generatedDraft())data.blockEdits[draftKey()]=true
}
let cancelConversion
function switchToBlocks(){
 if(waiting)return switchPaused(true)
 if(usingBlocks()||!$('practice').hidden)return switchMode(false)
 stop()
 const code=source.value,key=draftKey()
 function finish(message,error=false){
  switchMode(false)
  const note=$('conversionNote')
  note.hidden=false;note.classList.toggle('warning',error)
  note.textContent=message
 }
 function failed(reason){
  finish(reason+' 已保留原指令和 Python 代码。',true)
 }
 if(data.blockEdits[key]){
  applyPythonPoints(blockRoot(),data.breakpoints[key])
  return finish('已保留较新的指令。修改 Python 后再切换，即可重新转换。')
 }
 if(!code.trim()&&!blockRoot()?.length)return switchMode(false)
 if(blockRoot()?.length&&code===blockProgram()){
  const lines=new Map()
  blockProgram(lines)
  bindGeneratedLines(blockRoot(),lines)
  applyPythonPoints(blockRoot(),data.breakpoints[key])
  return switchMode(false)
 }
 parseForSwitch(code,$('blocks'),(blocks,error)=>{
  if(error)return failed(error)
  mergeLegacyPoints(blocks,key)
  installConvertedBlocks(blocks)
  finish('已从 Python 生成指令。手写代码、注释和断点仍保留在 Python 模式。')
 })
}
// Help previews have their own parser lifetime and never change editor state.
function parseBlocks(code,palette,limit,complete){
 const url=URL.createObjectURL(new Blob([skulptSource,'\n;('+parseBlockSource.toString()+')()'],{type:'text/javascript'}))
 let parser
 try{parser=new Worker(url)}catch{return complete(null,'无法启动 Python 解析器。')}
 finally{URL.revokeObjectURL(url)}
 let active=true
 const timeout=setTimeout(()=>done({error:'解析超时，请缩短程序。'}),5000)
 function cancel(){
  active=false
  clearTimeout(timeout)
  parser.terminate()
 }
 function done({body,error,line}){
  if(!active)return
  cancel()
  if(error)return complete(null,(line?'第 '+line+' 行：':'')+error)
  let blocks
  try{blocks=convertStatements(body,palette,limit)}
  catch(e){return complete(null,e.message)}
  complete(blocks)
 }
 parser.onerror=()=>done({error:'无法解析这段程序。'})
 parser.onmessage=event=>done(event.data)
 parser.postMessage(code)
 return cancel
}
function parseForSwitch(code,button,complete){
 const key=draftKey(),label=button.textContent
 button.textContent='转换中…'
 button.disabled=true
 function reset(){
  cancelConversion=null
  button.textContent=label
  button.disabled=false
 }
 const cancel=parseBlocks(code,currentPalette(),data.exploring?Infinity:m[7],(blocks,error)=>{
  reset()
  if(draftKey()===key)complete(blocks,error)
 })
 if(cancel)cancelConversion=()=>{cancel();reset()}
}
$('blocks').onclick=switchToBlocks

function installConvertedBlocks(blocks){
  // Match the original AST lines, not the compact generated program.
  applyPythonPoints(blocks,data.breakpoints[draftKey()])
  // Untouched lesson starters keep following edits to the new blocks.
  if(!data.exploring)data.drafts[taskKey]=missionBlocks=blocks
  else if(questId)questTrial().blocks=blocks
  else{
   data.spacePrograms[data.sample]??={python:true,linked:false}
   spaceProgram().blocks=blocks
  }
  save()
}
