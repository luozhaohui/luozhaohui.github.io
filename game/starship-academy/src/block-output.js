// Output operands are data, never free-form Python expressions.
const readouts={position:'坐标',heading:'朝向'}
const spaceReadouts={...readouts,here:'当前位置类型',ahead:'前方类型',blocked:'前方受阻',signal_here:'这里有信标',scan:'扫描并输出结果',survey:'勘测并输出结果',dock:'停靠并输出结果'}
const loopControl=cmd=>cmd==='break'||cmd==='continue'
const freeStatement=cmd=>loopControl(cmd)||['set','change','print'].includes(cmd)
function validOutput(arg,palette){
 if(!arg||typeof arg!=='object')return false
 const v=arg.value
 switch(arg.kind){
  case 'text':return typeof v==='string'&&v.length<=1000
  case 'number':return Number.isSafeInteger(v)
  case 'variable':return (palette.variables||!!palette.labels.repeat)&&blockIndex(v)
  case 'read':return typeof v==='string'&&Object.hasOwn(palette.readouts,v)
  default:return false
 }
}
function outputSource(arg){
 if(arg.kind==='text')return JSON.stringify(arg.value)
 if(arg.kind==='read')return arg.value+'()'
 return String(arg.value)
}
function outputFields(row,c,palette,indices,changed,persist){
 const box=document.createElement('div')
 box.className='outputFields'
 const kinds={text:'文字',number:'整数'}
 if(palette.variables||palette.labels.repeat)kinds.variable='变量 / 计数'
 for(const [id,title] of Object.entries(palette.readouts))kinds[id]=title
 c.args.forEach((arg,i)=>{
  const line=document.createElement('div'),select=document.createElement('select')
  select.setAttribute('aria-label','输出类型 '+(i+1))
  for(const [key,title] of Object.entries(kinds))select.add(new Option(title,key))
  select.value=arg.kind==='read'?arg.value:arg.kind
  select.onchange=()=>{
   const kind=select.value
   c.args[i]=Object.hasOwn(palette.readouts,kind)?{kind:'read',value:kind}:
    {kind,value:kind==='number'?0:kind==='variable'?indices.at(-1)||'steps':''}
   changed()
  }
  line.append(select)
  if(arg.kind!=='read'){
   const input=document.createElement(arg.kind==='text'?'textarea':'input')
   input.setAttribute('aria-label','输出内容 '+(i+1))
   if(arg.kind==='text'){input.rows=1;input.maxLength=1000;input.placeholder='输入文字，无需引号'}
   else input.maxLength=30
   input.value=arg.value
   input.onchange=()=>{
    const raw=arg.kind==='text'?input.value:input.value.trim()
    const value=arg.kind==='number'&&/^-?\d+$/.test(raw)?Number(raw):raw
    if(!validOutput({kind:arg.kind,value},palette)){
     input.value=arg.value
     return say(arg.kind==='number'?'请填写整数。':'请填写变量名或循环计数器名称。')
    }
    arg.value=value;persist()
   }
   line.append(input)
  }
  const remove=libraryAction('×',()=>{c.args.splice(i,1);changed()})
  remove.title='移除输出项';line.append(remove);box.append(line)
 })
 const add=libraryAction('＋ 输出项',()=>{c.args.push({kind:'text',value:''});changed()})
 add.disabled=c.args.length>=16
 if(!c.args.length)box.append('输出空行 ')
 box.append(add);row.append(box)
}
