// The worker always reports lines in the source it started with. Switching
// views changes only the translation of those lines and the visible controls.
let debugView=null
function viewLine(line){
 if(!line||!debugView||debugView.raw||debugView.blocks===debugView.origin)return line
 return debugView.lines.get(line)??0
}
function debugPanels(blocks){
 $('blocks').setAttribute('aria-pressed',blocks)
 $('py').setAttribute('aria-pressed',!blocks)
 $('questCommands').hidden=!blocks
 $('studio').hidden=blocks
 showBlockCoach(blocks)
 if(data.exploring&&!questId){
  $(blocks?'blockPrograms':'pythonPrograms').append($('programPanel'))
  $('fromSpaceBlocks').hidden=!spaceProgram()?.blocks.length
 }else{
  $('sample').hidden=true
  $('pyHint').hidden=!!questId
  $('restore').hidden=false;$('restore').textContent='导入指令'
 }
}
function copyWatch(fromBlocks){
 const from=$(fromBlocks?'qValues':'values'),to=$(fromBlocks?'values':'qValues')
 to.replaceChildren(...Array.from(from.childNodes,n=>n.cloneNode(true)))
}
function finishDebugView(){
 const view=debugView
 if(!view)return
 if(view.temporary&&view.blocks!==view.origin){
  copyWatch(view.blocks)
  $(view.origin?'qTrace':'traceLabel').textContent='调试结束'
 }
 debugView=null
 $('courseTools').hidden=!!data.exploring
 markBlockLine(0);source.highlight(0)
 if(view.origin!==view.blocks&&!view.temporary){
  if(questId)questEntry().python=!view.blocks
  else if(data.exploring)spaceProgram().python=!view.blocks
  else data.pythonMode=!view.blocks
  save()
 }
 debugPanels(usingBlocks())
 $('debugNotice').hidden=true
 $('qList').classList.remove('rawTrace')
 stopBlocks()
}
function switchPaused(blocks){
 if(replayTimer!==null)toggleReplay()
 if(!waiting||!debugging()||blocks===usingBlocks())return
 if(debugView){
  if(blocks&&!debugView.raw&&!debugView.origin&&!debugView.lines.has(traceLine)){
   debugView.raw='本行没有对应的积木。'
   debugView.temporary=true
  }
  return displayPausedView(blocks)
 }
 const root=blockRoot(),lines=new Map()
 const generated=root?.length?blockProgram(lines,root):''
 if(!blocks){
  // The generated program is always a faithful read-only fallback when a
  // separate handwritten draft exists and no longer matches the blocks.
  const draft=!data.exploring?data.pyDrafts[taskKey]:questId?questTrial().code:data.scripts[data.sample]??examples[data.sample]
  const matched=draft&&draft!==generated&&!data.blockEdits[draftKey()]&&[...lines.keys()].every(c=>c.pyLine)
  const temporary=!!(!generatedDraft()&&draft!==generated&&!matched)
  const mapping=new Map()
  for(const [c,n] of lines)mapping.set(n,matched?c.pyLine:n)
  debugView={origin:true,blocks:true,root,lines:mapping,temporary}
  if(temporary)source.preview(generated,[...blockPoints],points=>{
   for(const [c,n] of lines)setBlockPoint(c,points.includes(n))
   syncBlockPoints();save()
  })
  else source.value=matched?draft:generated
  source.readOnly=true
  return displayPausedView(false)
 }
 function ready(candidate,error){
  if(!waiting||!debugging())return
  if(!candidate){
   debugView={origin:false,blocks:false,temporary:true,raw:error||'本行没有对应的积木。'}
  }else{
   const mapping=new Map(),locations=new Map()
   blockProgram(locations,candidate)
   for(const [c,n] of locations){
    if(candidate===root)c.pyLine=n
    if(mapping.has(c.pyLine))return ready(null,'同一行中有多条指令。')
    mapping.set(c.pyLine,n)
   }
   if(!mapping.has(traceLine))return ready(null)
   const temporary=candidate!==root&&!!data.blockEdits[draftKey()]
   if(!temporary&&candidate!==root)installConvertedBlocks(candidate)
   debugView={origin:false,blocks:false,root:candidate,lines:mapping,temporary}
  }
  displayPausedView(true)
 }
 if(generated===source.value)return ready(root)
 parseForSwitch(source.value,$('blocks'),ready)
}
function displayPausedView(blocks){
 const v=debugView
 copyWatch(usingBlocks())
 v.blocks=blocks
 debugPanels(blocks)
 if(blocks){
  if(v.raw)renderRawTrace()
  else{
   if(!v.origin)applyPythonPoints(v.root,data.breakpoints[draftKey()])
   renderBlocks(v.root)
  }
  if(v.temporary)$('courseTools').hidden=true
  lockBlocks(true)
 }else{
  source.refreshPoints()
  source.readOnly=true
 }
 const notice=$('debugNotice')
 notice.hidden=!v.temporary||v.blocks===v.origin
 notice.textContent=v.raw?v.raw+' 正在逐行显示 Python，原指令保持不变。':'正在调试本次运行的程序，独立草稿保持不变。'
 const output=blocks?blockOutput:out
 output.scrollTop=output.scrollHeight
 pauseTrace(pausedAtPoint)
}
// Unsupported Python must never be executed a second time or overwrite a draft.
function showRawTrace(reason){
 debugView.raw=reason
 debugView.temporary=true
 renderRawTrace()
 $('debugNotice').hidden=false
 $('debugNotice').textContent=reason+'正在逐行显示 Python。'
}
function renderRawTrace(){
 const list=$('qList')
 list.replaceChildren();list.classList.add('rawTrace')
 $('conversionNote').hidden=true
 $('courseTools').hidden=true
 showBlockCoach(false)
 const rows=source.value.split('\n')
 const buttons=new Map()
 function refresh(){
  blockPoints.clear()
  for(const [line,b] of buttons){
   const on=source.hasPoint(line)
   if(on)blockPoints.add(line)
   b.setAttribute('aria-pressed',on)
  }
  $('qPointStatus').textContent='Python 调试 · '+blockPoints.size+' 断点'
  $('qClearPoints').hidden=!blockPoints.size
 }
 rows.forEach((text,i)=>{
  if(!text.trim()||text.trimStart().startsWith('#'))return
  const line=i+1,row=document.createElement('li'),code=document.createElement('code')
  const b=libraryAction(String(line),()=>{source.togglePoint(line);refresh()})
  b.className='qLine';b.setAttribute('aria-label','第 '+line+' 行断点')
  buttons.set(line,b);row.dataset.line=line
  code.textContent=text;row.append(b,code);list.append(row)
 })
 $('qClearPoints').onclick=()=>{$('clearPoints').click();refresh()}
 refresh()
}
