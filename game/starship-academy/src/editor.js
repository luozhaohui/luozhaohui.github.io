// CodeMirror 6 runs entirely from vendor/codemirror.js, including the Python parser.
function createPythonEditor(){
 const {EditorView,EditorState,StateEffect,StateField,Decoration,tags:t}=CM
 const lock=new CM.Compartment(),setPoints=StateEffect.define(),markLine=StateEffect.define()
 const dot=new class extends CM.GutterMarker{elementClass='hasBreak'}()
 const key=()=>questId?questBreakpoint(questId,questEntry().active):data.exploring?'space:'+ $('sample').value:draftKey()
 data.breakpoints??={}
 let file='',preview=null
 const pointsField=StateField.define({
  create:()=>[],
  update(lines,tr){
   for(const effect of tr.effects)if(effect.is(setPoints))return effect.value
   if(!tr.docChanged||!lines.length)return lines
   // Attach each marker to its statement, including when lines are inserted above it.
   const next=new Set()
   for(const n of lines){
    const old=tr.startState.doc.line(n)
    const pos=old.from+Math.max(0,old.text.search(/\S/))
    const mapped=tr.newDoc.lineAt(tr.changes.mapPos(pos,1))
    if(mapped.text.trim())next.add(mapped.number)
   }
   return [...next]
  },
  provide:field=>CM.lineNumberMarkers.compute([field,'doc'],state=>
   CM.RangeSet.of(state.field(field).map(n=>dot.range(state.doc.line(n).from)),true))
 })
 const highlight=StateField.define({
  create:()=>Decoration.none,
  update(old,tr){
   for(const e of tr.effects)if(e.is(markLine)){
    const {line,paused}=e.value
    if(!line||line>tr.newDoc.lines)return Decoration.none
    return Decoration.set([Decoration.line({class:paused?'nextLine':'runningLine'}).range(tr.newDoc.line(line).from)])
   }
   return tr.docChanged?Decoration.none:old
  },
  provide:field=>EditorView.decorations.from(field)
 })
 const colors=CM.HighlightStyle.define([
  {tag:[t.keyword,t.operatorKeyword,t.controlKeyword],color:'#d3a1ff'},
  {tag:[t.number,t.bool,t.null],color:'#ffbb76'},
  {tag:[t.string,t.special(t.string)],color:'#a6e58d'},
  {tag:t.comment,color:'#849fc1',fontStyle:'italic'},
  {tag:[t.function(t.variableName),t.function(t.propertyName),t.definition(t.variableName)],color:'#62e6d2'},
  {tag:[t.operator,t.punctuation],color:'#a7c8ff'},
  {tag:[t.className,t.typeName,t.standard(t.variableName)],color:'#ffdd8e'}
 ])
 const templates=[
  ['for','for _ in range(${1:3}):\n\t${pass}','重复执行'],
  ['if','if ${条件}:\n\t${pass}','条件判断'],
  ['while','while ${条件}:\n\t${pass}','条件循环'],
  ['def','def ${patrol}():\n\t${pass}','定义函数'],
  ['return','return ${value}','返回结果'],
  ['print','print(${})','显示内容'],['range','range(${1:5})','生成数字序列']
 ].map(([label,template,detail])=>CM.snippetCompletion(template,{label,detail,type:'keyword',boost:10}))
 function complete(ctx){
  const node=CM.syntaxTree(ctx.state).resolveInner(ctx.pos,-1)
  if(/Comment|String/.test(node.name))return null
  const word=ctx.matchBefore(/[\w\u4e00-\u9fff]+/)
  if(!word&&!ctx.explicit)return null
  const from=word?.from??ctx.pos
  if(ctx.state.sliceDoc(Math.max(0,from-1),from)==='.')return null
  const options=[],seen=new Set()
  const add=o=>{if(!seen.has(o.label)){options.push(o);seen.add(o.label)}}
  for(const [call,detail] of Object.entries(data.exploring?flightAPI():missionAPI())){
   if(call.startsWith('print('))continue
   const label=call.split('(')[0]
   const apply=(v,c,a,b)=>{
    const parens=v.state.sliceDoc(b,b+1)==='('
    const insert=parens?label:call,start=a+insert.length
    const selection=label==='move'&&!parens?{anchor:a+5,head:start-1}:{anchor:start}
    v.dispatch({changes:{from:a,to:b,insert},selection,userEvent:'input.complete'})
   }
   add({label,displayLabel:call,detail,type:'function',boost:85,apply})
  }
  const locals=CM.localCompletionSource(ctx)
  for(const item of locals?.options||[])add({...item,boost:45,detail:'我的程序'})
  const basic=!data.exploring&&level<10
  templates.filter(item=>!basic||!['def','return'].includes(item.label)).forEach(add)
  for(const label of (basic?'else elif in not break continue pass True False':'else elif in not and or return break continue pass True False None len int str list sum min max abs enumerate').split(' '))add({label,type:'keyword'})
  return {from,options,validFor:/^[\w\u4e00-\u9fff]*$/}
 }
 function locked(value){return [EditorState.readOnly.of(value),EditorView.editable.of(!value)]}
 function changePoints(lines){
  view.dispatch({effects:setPoints.of(lines)})
 }
 function toggle(v,block){
  const row=v.state.doc.lineAt(block.from)
  const lines=v.state.field(pointsField),n=row.number
  if(lines.includes(n))changePoints(lines.filter(i=>i!==n))
  else if(!row.text.trim()||/^\s*(#|else\s*:|finally\s*:)/.test(row.text))say('请点击包含可执行语句的行号。空行、注释和单独的分支标记不能暂停。')
  else changePoints([...lines,n].sort((a,b)=>a-b))
  return true
 }
 function status(lines){
  $('bpStatus').textContent=lines.length?'断点 · 第 '+lines.join('、')+' 行':'点击行号设置断点'
  $('clearPoints').hidden=!lines.length
 }
 const extensions=[
  CM.python(),CM.syntaxHighlighting(colors),CM.history(),CM.indentUnit.of('    '),
  CM.bracketMatching(),CM.closeBrackets(),lock.of(locked(false)),
  CM.lineNumbers({domEventHandlers:{click:toggle}}),pointsField,highlight,
  CM.tooltips({parent:document.body}),
  CM.autocompletion({override:[complete],activateOnTypingDelay:75,interactionDelay:0,icons:false,maxRenderedOptions:20}),
  CM.Prec.high(CM.keymap.of([
   {key:'Mod-Enter',run:()=>{launch();return true}},
   {key:'Tab',run:CM.acceptCompletion},
   {key:'Ctrl-Space',run:CM.startCompletion}
  ])),
  CM.keymap.of([...CM.closeBracketsKeymap,...CM.defaultKeymap,...CM.historyKeymap,CM.indentWithTab]),
  EditorView.contentAttributes.of({'aria-label':'Python 代码',spellcheck:'false',autocapitalize:'off',autocorrect:'off'}),
  EditorView.updateListener.of(u=>{
   const lines=u.state.field(pointsField)
   if(u.docChanged){
    cancelConversion?.()
    unlinkPythonLines()
    delete data.blockEdits[file]
    const code=u.state.doc.toString()
    if(questId)questTrial().code=code
    else if(data.exploring){
     data.scripts[data.sample]=code
     if(spaceProgram())spaceProgram().linked=false
    }
    else data.pyDrafts[taskKey]=code
    clearTrace()
   }
   if(lines!==u.startState.field(pointsField)||u.docChanged){
    if(preview){preview(lines);status(lines);return}
    if(!u.docChanged)applyPythonPoints(blockRoot(),lines)
    data.breakpoints[file]=lines;save();status(lines)
    if(!local)$('saved').textContent='未存入浏览器，请导出备份'
   }
  })
 ]
 const view=new EditorView({parent:$('source'),extensions})
 $('clearPoints').onclick=()=>changePoints([])
 $('suggest').onclick=()=>{view.focus();CM.startCompletion(view)}
 return {
  get value(){return view.state.doc.toString()},
  preview(doc,lines,update){
   preview=update
   view.setState(EditorState.create({doc,extensions}))
   changePoints(lines)
  },
  togglePoint(n){toggle(view,view.state.doc.line(n))},
  refreshPoints(){
   if(preview)return changePoints([...blockPoints])
   changePoints((data.breakpoints[file]||[]).filter(n=>n<=view.state.doc.lines))
  },
  set value(doc){
   preview=null
   file=key()
   prepareEditorPoints(doc,file)
   view.setState(EditorState.create({doc,extensions}))
   const lines=(data.breakpoints[file]||[]).filter(n=>n>0&&n<=view.state.doc.lines)
   changePoints(lines)
   view.scrollDOM.scrollTop=view.scrollDOM.scrollLeft=0
   if(!waiting)clearTrace()
   $('saved').textContent=file===exampleKey?'临时练习 · 不自动保存':local?'自动保存 · Ctrl / ⌘ Enter 运行':'仅本次有效'
  },
  set readOnly(value){
   if(view.state.readOnly===value)return
   CM.closeCompletion(view)
   view.dispatch({effects:lock.reconfigure(locked(value))})
   $('suggest').disabled=value
  },
  insert(text){view.focus();view.dispatch(view.state.replaceSelection(text))},
  hasPoint(line){return view.state.field(pointsField).includes(line)},
  highlight(line,paused=false){
   const effects=[markLine.of({line,paused})]
   if(line&&line<=view.state.doc.lines)effects.push(EditorView.scrollIntoView(view.state.doc.line(line).from,{y:'nearest'}))
   view.dispatch({effects})
  }
 }
}
