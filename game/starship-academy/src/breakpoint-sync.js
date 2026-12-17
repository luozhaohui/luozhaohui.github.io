// A block's generated line and its location in a handwritten draft can differ.
// Keep the source location on the statement so it follows edits and reordering.
function* statements(list){
 for(const block of list||[]){
  yield block
  if(['if','while','repeat','def'].includes(block.cmd))yield* statements(block.body)
  if(block.cmd==='if')yield* statements(block.otherwise)
 }
}
function generatedDraft(){
 if(!data.exploring)return data.pyDrafts[taskKey]==null
 return questId?questTrial().code==null:spaceProgram()?.linked
}
function setBlockPoint(block,on){
 if(on)block.breakpoint=true
 else delete block.breakpoint
}
function applyPythonPoints(root,lines){
 const points=new Set(lines)
 for(const c of statements(root))if(c.pyLine)setBlockPoint(c,points.has(c.pyLine))
}
function unlinkPythonLines(){
 // CodeMirror moves the Python markers while editing. Only a successful parse
 // can establish new locations. Keep the old blocks and markers until then.
 for(const c of statements(blockRoot()))c.pyLine=null
}
function storeBlockPoints(root,key,replace){
 const points=new Set(replace?[]:data.breakpoints[key])
 for(const c of statements(root)){
  if(!c.pyLine)continue
  if(c.breakpoint)points.add(c.pyLine)
  else points.delete(c.pyLine)
 }
 data.breakpoints[key]=[...points].sort((a,b)=>a-b)
}
function bindGeneratedLines(root,lines){
 for(const [c,n] of lines)c.pyLine=n
 if(!data.exploring)data.drafts[taskKey]=root
}
function syncBlockPoints(){
 const root=blockRoot()
 if(generatedDraft()){
  const lines=new Map()
  blockProgram(lines,root)
  bindGeneratedLines(root,lines)
  storeBlockPoints(root,draftKey(),true)
 }else{
  // Only touch matched lines. Other Python statements may still have markers.
  storeBlockPoints(root,draftKey(),false)
 }
}
function prepareEditorPoints(doc,key){
 const root=blockRoot()
 if(!root?.length)return
 const lines=new Map()
 if(blockProgram(lines,root)!==doc)return
 // A linked draft may have just been regenerated, e.g. via 导入指令.
 // Earlier saves kept separate sets. Merge them on the first exact match.
 const legacy=[...lines.keys()].every(c=>c.pyLine===undefined)
 if(legacy){
  const old=new Set(data.breakpoints[key])
  for(const [c,n] of lines)if(old.has(n))c.breakpoint=true
 }
 const regenerated=[...lines].some(([c,n])=>c.pyLine!==n)
 bindGeneratedLines(root,lines)
 storeBlockPoints(root,key,regenerated&&!legacy)
}

// Older saves can contain two independent sets of points and no line map.
// Only merge them if both drafts describe the exact same statement tree.
function legacyPoints(root){
 return [...statements(root)].some(c=>c.breakpoint&&c.pyLine===undefined)
}
function mergeLegacyPoints(parsed,key){
 const root=blockRoot()
 if(!legacyPoints(root)||blockProgram()!==blockProgram(new Map(),parsed))return
 const old=[...statements(root)],points=new Set(data.breakpoints[key])
 let i=0
 for(const c of statements(parsed)){
  const block=old[i++]
  if(block.breakpoint)points.add(c.pyLine)
  block.pyLine=c.pyLine
 }
 data.breakpoints[key]=[...points].sort((a,b)=>a-b)
 applyPythonPoints(root,points)
}
$('py').onclick=()=>{
 if(waiting)return switchPaused(false)
 if(!usingBlocks()||generatedDraft()||!legacyPoints(blockRoot()))return switchMode(true)
 const code=!data.exploring?data.pyDrafts[taskKey]:questId?questTrial().code:data.scripts[data.sample]??examples[data.sample]
 if(!code||code===blockProgram())return switchMode(true)
 stop()
 parseForSwitch(code,$('py'),blocks=>{
  if(blocks)mergeLegacyPoints(blocks,draftKey())
  switchMode(true)
 })
}
