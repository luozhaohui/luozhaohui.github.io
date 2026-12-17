function showHelpTopic(selected){
 if(selected.getAttribute("aria-controls")!=="helpPython")pairRunner.pause()
 for(const button of $('helpTopics').children){
  const active=button===selected
  button.setAttribute('aria-pressed',active)
  $(button.getAttribute('aria-controls')).hidden=!active
 }
 $('helpDialog').classList.toggle('comparing',compareExamples&&!$('helpPython').hidden)
 $('helpPages').scrollTop=0
}
for(const button of $('helpTopics').children)button.onclick=()=>showHelpTopic(button)
$('help').onclick=()=>openHelp()
$('rankGuide').onclick=()=>{
 openHelp()
 $('rankRules').open=true
 $('rankRules').scrollIntoView({block:'start'})
}
function openHelp(way){
 showRankGuide()
 $('rankRules').open=false
 $('advancedHelp').hidden=!data.exploring&&level<10
 const list=$('helpApi')
 list.replaceChildren()
 for(const [code,description] of Object.entries(data.exploring?flightAPI():missionAPI())){
  const term=document.createElement('dt'),meaning=document.createElement('dd')
  term.textContent=code
  meaning.textContent=description
  list.append(term,meaning)
 }
 $('examplePicker').value=data.exploring?'space':String(level)
 compareExamples=false
 exampleIsBlocks=usingBlocks()
 showExample(tier,way)
 showHelpTopic($('helpTopics').children[way===undefined?0:2])
 $('helpDialog').showModal()
}

// Symbol keys keep practice drafts and breakpoints out of JSON saves.
const exampleKey=Symbol('course example')
let originalProgram=null
function closeExampleBar(){
 if(!originalProgram)return
 $('exampleBar').hidden=true
 $('tryIt').hidden=false
 for(const drafts of [data.pyDrafts,data.drafts,data.breakpoints,data.blockEdits])delete drafts[exampleKey]
 originalProgram=null
}
$('squareFlight').onclick=()=>{
 const origin={level,tier,python:data.pythonMode,exploring:false,sample:data.sample}
 const blocks=[{cmd:'repeat',index:'_',n:2,body:[
  {cmd:'repeat',index:'_',n:2,body:[{cmd:'move',n:1}]},
  {cmd:'turn_left'}
 ]}]
 load(level,tier,blockProgram(new Map(),blocks),blocks,squareFlight)
 originalProgram=origin
 $('exampleNote').textContent='正方形练习 · 不计星，离开后不保存修改。'
 $('exampleBar').hidden=false
}
function tryHelpExample(asBlocks){
 const code=$('exampleCode').textContent
 const target=examplePicker.value
 $('helpDialog').close()
 stop()
 const origin=originalProgram||{level,tier:data.selected[level]||0,python:data.pythonMode,
  exploring:data.exploring,questId,sample:data.sample}
 if(target==='space'){
  enterSpace()
  const name=availableName('遇到障碍就转弯')
  createProgram(name,code,!asBlocks,asBlocks?previewBlocks:[])
  $('exampleNote').textContent='自由探索 · 已新建「'+name+'」，可直接运行或单步调试。'
 }else{
  if(data.exploring)leaveSpace()
  load(Number(target),exampleTier,code,asBlocks?previewBlocks:null)
  $('badge').textContent='示例练习'
  $('tryIt').hidden=true
  $('exampleNote').textContent=courseTitle(level)+' · '+tiers[tier]+' · 临时练习，不计星。离开后不保存修改。'
 }
 originalProgram=origin
 $('exampleBar').hidden=false
 $(asBlocks?'questCommands':'studio').scrollIntoView({block:'nearest'})
}
// Suggest the less familiar approach, without using style to grade a solution.
function suggestRoute(program){
 const alt=secondRoute(level,tier)
 const statements=code=>code.split('\n').map(s=>s.split('#')[0].trim()
  .replace(/move\(1\)/g,'move()').replace(/for \w+ in /,'for _ in ')).filter(Boolean)
 const flown=new Set(statements(program))
 const overlap=code=>{
  const lines=statements(code)
  return lines.filter(s=>flown.has(s)).length/lines.length
 }
 const way=overlap(alt.code)>overlap(courseExamples[level][tier].code)?0:1
 const button=$('tryAnother')
 button.textContent='换个方法 · '+alt.titles[way]+' →'
 $('otherWay').onclick=()=>openHelp(way)
 button.onclick=()=>{
  $('win').close()
  openHelp(way)
 }
}
const examplePicker=$('examplePicker')
let exampleTier=0
missions.forEach(([title],i)=>examplePicker.add(new Option(courseTitle(i)+' · '+title,i)))
examplePicker.add(new Option('自由探索 · 遇到障碍就转弯','space'))
tiers.forEach((name,i)=>{
 const button=document.createElement('button')
 button.textContent=name
 button.onclick=()=>showExample(i)
 $('exampleTiers').append(button)
})
const wayButtons=Array.from($('exampleWays').children)
wayButtons.forEach((button,i)=>button.onclick=()=>showExample(exampleTier,i))
function showExample(difficulty,way=0){
 const id=examplePicker.value,space=id==='space'
 $('pairVars').parentElement.hidden=!space&&Number(id)<10
 exampleTier=space?0:difficulty
 $('exampleTiers').hidden=space
 Array.from($('exampleTiers').children).forEach((button,i)=>{
  button.setAttribute('aria-pressed',i===exampleTier)
 })
 $('exampleWays').hidden=space
 const second=space?null:secondRoute(Number(id),exampleTier)
 if(second)wayButtons.forEach((button,i)=>{
  button.textContent=(i?'B · ':'A · ')+second.titles[i]
  button.setAttribute('aria-pressed',i===way)
 })
 const example=space?explorationExample:way?second:courseExamples[id][exampleTier]
 $('exampleGoal').textContent=space?'遇到障碍就转弯':exampleTier?challenges[id][exampleTier-1].goal:missions[id][2]
 $('exampleQuestion').textContent=example.question
 $('exampleCode').textContent=example.code
 displayExample()
}
examplePicker.onchange=()=>showExample(data.selected[examplePicker.value]||0)
$('runExample').onclick=()=>tryHelpExample(compareExamples||exampleIsBlocks)
$('runExamplePython').onclick=()=>tryHelpExample(false)
$('returnOriginal').onclick=()=>{
 const origin=originalProgram
 stop()
 if(data.exploring)leaveSpace()
 data.pythonMode=origin.python
 data.sample=origin.sample
 load(origin.level,origin.tier)
 if(origin.exploring)enterSpace(origin.questId)
}

let exampleIsBlocks=false,compareExamples=false,previewBlocks,cancelPreview
function choosePreview(blocks,compare=false){
 exampleIsBlocks=blocks
 compareExamples=compare
 displayExample()
}
$('exampleBlocks').onclick=()=>choosePreview(true)
$('examplePython').onclick=()=>choosePreview(false)
$('exampleCompare').onclick=()=>choosePreview(false,true)
$('helpDialog').addEventListener('close',()=>{if(!$('helpDialog').open){cancelPreview?.();pairRunner.stop()}})

function displayExample(){
 pairRunner.stop()
 cancelPreview?.()
 const diagram=$('exampleDiagram'),code=$('exampleCode'),run=$('runExample')
 $('exampleBlocks').setAttribute('aria-pressed',exampleIsBlocks)
 $('examplePython').setAttribute('aria-pressed',!exampleIsBlocks&&!compareExamples)
 $('exampleCompare').setAttribute('aria-pressed',compareExamples)
 $('helpDialog').classList.toggle('comparing',compareExamples&&!$('helpPython').hidden)
 $('examplePairs').hidden=$('runExamplePython').hidden=!compareExamples
 run.textContent=compareExamples?'用指令试一试':'▷ 试一试'
 code.hidden=exampleIsBlocks||compareExamples
 diagram.hidden=!exampleIsBlocks
 run.disabled=exampleIsBlocks||compareExamples
 previewBlocks=null
 if(!run.disabled)return
 const id=examplePicker.value,space=id==='space'
 if(compareExamples)pairRunner.reset()
 const palette=space?spacePalette:missionPalette(Number(id),exampleTier,null,true)
 const limit=space?Infinity:challenges[id][exampleTier-1]?.limit||missions[id][7]
 const container=compareExamples?$('pairRows'):diagram
 container.textContent='正在生成指令…'
 cancelPreview=parseBlocks(code.textContent,palette,limit,(blocks,error)=>{
  if(error){container.textContent=error+' 请切换到 Python 查看示例。';return}
  previewBlocks=blocks
  drawExampleBlocks(container,blocks,palette,code.textContent.split('\n'))
  if(compareExamples)pairRunner.ready()
  run.disabled=false
 })
}

function drawExampleBlocks(container,blocks,palette,lines){
 let index=0
 function describe(c){
  const label=palette.labels[c.cmd]
  switch(c.cmd){
   case 'calc':case 'return':return blockProgram(new Map(),[c])
   case 'change':return c.name+' += '+c.n
   case 'move':return label+' '+c.n+' 格'
   case 'repeat':return label+' '+c.n+' 次'+(palette.variables&&c.index?' · 计数 '+c.index:'')
   case 'if':return label+' '+(c.test==='compare'?[c.left,c.op,c.right].join(' '):palette.tests[c.test])
   case 'set':return c.name+' = '+(String(c.n).endsWith('()')?palette.readouts[c.n.slice(0,-2)]:c.n)
   case 'call':case 'def':return label+' '+c.name+'('+c.arg+')'
   case 'print':return '输出 '+c.args.map(a=>a.kind==='read'?palette.readouts[a.value]:outputSource(a)).join('、')
   default:return label
  }
 }
 function row(parent,title,line,depth){
  const note=lines[line-2]?.trim().startsWith('#')?lines[line-2]:null
  if(compareExamples){
   addExamplePair(container,title,depth,line,lines[line-1],note)
   return container
  }
  const box=document.createElement('div'),heading=document.createElement('b')
  box.className='exampleBlock'
  heading.textContent=title
  box.append(heading)
  if(note){
   const text=document.createElement('div')
   text.textContent=note.trim().replace(/^#\s*/,'')
   box.append(text)
  }
  parent.append(box)
  return box
 }
 function draw(list,parent,depth=0){
  for(const c of list){
   const box=row(parent,++index+'　'+describe(c),c.pyLine,depth)
   if(c.body)draw(c.body,box,depth+1)
   if(c.otherwise?.length){
    // The parser gives the first statement in the else branch, not its header.
    let line=c.otherwise[0].pyLine-1
    while(line>c.pyLine&&lines[line-1].trim()!=='else:')line--
    draw(c.otherwise,row(box,'否则',line,depth+1),depth+2)
   }
  }
 }
 container.replaceChildren()
 draw(blocks,container)
}

// Each pair shares a grid row so wrapping comments never shifts the next match.
function addExamplePair(container,title,depth,line,code,note){
 const pair=document.createElement('div')
 pair.className='examplePair'
 pair.dataset.line=line
 pair.style.setProperty('--depth',depth)
 const python=document.createElement('div')
 python.className='pairPython'
 function cell(text,kind,number){
  const button=document.createElement('button')
  button.className=kind
  button.setAttribute('aria-pressed','false')
  if(number){
   const num=document.createElement('span')
   num.textContent=number
   button.append(num)
  }
  button.append(text)
  button.onclick=()=>{pairRunner.pause();selectPair(pair)}
  return button
 }
 if(note)python.append(cell(note,'pairComment',line-1))
 python.append(cell(code,'pairStatement',line))
 pair.append(cell(title,'pairBlock'),python)
 container.append(pair)
}
