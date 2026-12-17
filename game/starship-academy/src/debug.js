// Serialized into the Python worker. Skulpt puts fast function locals in $tmps.
function pythonTracer(program){
 const lines=program.split('\n')
 // The worker reports Python line numbers, even when viewing blocks.
 function functionName(line){
  let indent=lines[line-1]?.search(/\S/)||0
  for(let i=line-2;i>=0&&indent>0;i--){
   if(!lines[i].trim()||lines[i].trimStart().startsWith('#'))continue
   const depth=lines[i].search(/\S/)
   if(depth>=indent)continue
   const match=lines[i].match(/^\s*def\s+(\w+)/)
   if(match)return match[1]
   indent=depth
  }
 }
 const readable=name=>!name.startsWith('$')&&!name.startsWith('__')
 function variables(globals,locals){
  const entries=[]
  function collect(scope,local){
   for(const name of Object.keys(scope||{})){
    if(!readable(name))continue
    const value=scope[name]
    if(value===undefined||value instanceof Sk.builtin.func)continue
    let text
    try{
     const type=value?.tp$name
     if(['module','function','type','builtin_function_or_method'].includes(type))continue
     if(['str','int','float','bool','NoneType','tuple','list','dict','set','range'].includes(type)){
      text=Sk.misceval.objectRepr(value)
     }else text='<'+(type||'对象')+'>'
    }catch{text='…'}
    entries.push({name:name.replace(/_\$rw\$$/,''),local,text:text.length>120?text.slice(0,117)+'…':text})
    if(entries.length>=60)break
   }
  }
  collect(locals,true);collect(globals,false)
  return entries
 }
 let previous
 function trace(root){
  let frame
  const calls=[]
  for(let s=root;s;s=s.child)if(s.$filename==='<stdin>.py'&&s.$lineno){
   frame=s
   const name=functionName(s.$lineno)
   if(name&&calls.at(-1)!==name)calls.push(name)
  }
  if(!frame)return null
  const line=frame.$lineno
  // A loop emits a statement breakpoint followed immediately by its first iteration.
  if(root.data.type==='Sk.delay'&&previous===line){
   previous=null
   return Promise.resolve().then(()=>root.resume())
  }
  previous=root.data.type==='Sk.debug'?line:null
  const local=frame.$loc===frame.$gbl?null:{...frame.$loc,...frame.$cell,...frame.$tmps}
  return new Promise(resolve=>{
   self.onmessage=()=>{self.onmessage=receive;resolve()}
   postMessage({trace:true,line,calls,vars:variables(frame.$gbl,local)})
  }).then(()=>root.resume())
 }
 const receive=self.onmessage
 return {handlers:{'Sk.debug':trace,'Sk.delay':trace},variables}
}

let traceLine=0,previousValues=new Map(),singleStep=false,waiting=false,firstTrace=true
let autoTimer,autoCount=0,pausedAtPoint=false
function traceStatus(text){
 $(usingBlocks()?'qTrace':'traceLabel').textContent=text
}
function positionLine(paused=false){
 if(usingBlocks())return markBlockLine(viewLine(traceLine),paused)
 source.highlight(viewLine(traceLine),paused)
}
function displayValues(entries,calls=[]){
 const box=usingBlocks()?$('qValues'):$('values'),next=new Map()
 box.replaceChildren()
 for(const {name,local,text} of entries){
  const id=local+':'+name,chip=document.createElement('code')
  if(local){
   const tag=document.createElement('em');tag.textContent='局部';chip.append(tag)
  }
  chip.append(name+' = '+text)
  const before=previousValues.get(id)
  if(before!==text){
   chip.className='changed'
   if(before!==undefined&&before.length<16){
    const prior=document.createElement('span')
    prior.textContent='原值 '+before;chip.append(prior)
   }
  }
  next.set(id,text);box.append(chip)
 }
 if(!entries.length)box.textContent='暂无变量'
 if(calls.length){
  const path=document.createElement('strong')
  path.className='callPath'
  path.textContent='主程序 → '+calls.join(' → ')
  box.prepend(path)
 }
 previousValues=next
}
function clearTrace(){
 discardFrames()
 if(traceLine){traceLine=0;positionLine()}
 displayValues([])
 traceStatus('单步观察每行的变化')
}
function endTrace(){
 clearTimeout(autoTimer);autoTimer=null
 if(traceLine)traceStatus('已停止 · 第 '+viewLine(traceLine)+' 行')
 traceLine=0;positionLine()
 waiting=singleStep=false;firstTrace=true;autoCount=0
 $('pyStep').disabled=false;$('pyStep').textContent='▷ 单步'
 $('fly').textContent='▶ 运行'
}
function resumeTrace(one){
 stopReplay()
 if(!waiting)return
 cancelConversion?.()
 if(usingBlocks())lockBlocks(one)
 singleStep=one;waiting=false;updateBack()
 say(one?'正在执行下一步…':'正在继续运行…')
 positionLine()
 traceStatus('执行第 '+viewLine(traceLine)+' 行')
 $('fly').disabled=true
 $('pyStep').disabled=one;$('pyStep').textContent=one?'▷ 单步':'Ⅱ 暂停'
 advanceTrace(one)
}
function pauseTrace(hit=false){
 pausedAtPoint=hit
 clearTimeout(timer);clearTimeout(autoTimer);autoTimer=null
 waiting=singleStep=true;updateBack()
 $(usingBlocks()?'blockDebugPanel':'pythonDebugPanel').open=true
 if(usingBlocks()){
  $('qRun').disabled=$('qStep').disabled=false
  $('qRun').textContent='▶ 继续';$('qStep').textContent='▷ 单步'
 }
 positionLine(true)
 if(hit||debugView)say('在第 '+viewLine(traceLine)+' 行执行前暂停。可以核对航迹和输出，再点「单步」或「继续」。')
 traceStatus((hit?'断点 · 第 ':'下一步 · 第 ')+viewLine(traceLine)+' 行')
 $('fly').disabled=false;$('fly').textContent='▶ 继续'
 $('pyStep').textContent='▷ 单步';$('pyStep').disabled=false
}
function atBreakpoint(line){return usingBlocks()?blockPoints.has(line):source.hasPoint(line)}
function handleTrace(msg,current){
 // Empty branches generate a Python pass, but there is no block to step onto.
 // A handwritten pass can have its own Python breakpoint, even without a block.
 if(debugView?.blocks&&!debugView.origin&&!debugView.raw&&!debugView.lines.has(msg.line)&&source.hasPoint(msg.line)){
  showRawTrace('断点行没有对应的积木。')
 }
 const line=viewLine(msg.line)
 if(!line||usingBlocks()&&!$('qList').querySelector('[data-line="'+line+'"]')){
  current.postMessage({resume:true})
  return
 }
 recordFrame(msg.line,msg.vars,msg.calls)
 traceLine=msg.line;displayValues(msg.vars,msg.calls)
 const hit=atBreakpoint(line)
 const pause=singleStep?!firstTrace:hit
 firstTrace=false
 if(pendingSeek!==null)return seekFrame(pendingSeek)
 if(pause)return pauseTrace(hit)
 traceStatus('执行第 '+viewLine(msg.line)+' 行')
 positionLine()
 // Never refresh the compute watchdog on an automatic line advance.
 autoTimer=setTimeout(()=>{
  autoTimer=null
  if(current!==worker||waiting)return
  current.postMessage({resume:true})
 },singleStep?0:++autoCount<=9?runDelay(160):0)
}
function stepOrPause(){
 if(!debugging())return launch(undefined,true)
 if(waiting)return resumeTrace(true)
 if(autoTimer && traceLine)return pauseTrace()
 singleStep=true
 const step=$(usingBlocks()?'qStep':'pyStep')
 step.disabled=true;step.textContent='暂停中'
}
