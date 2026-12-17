load(data.current||0)
if(data.exploring)enterSpace(data.activeQuest||'')

if(location.protocol==='https:'||location.protocol==='http:'){
 $('editionName').textContent='在线试玩'
 const zip=document.body.dataset.offlineZip
 if(zip){
  $('offlineZip').href=zip
  $('offlineZip').hidden=false
 }
}
$('editionHelp').onclick=()=>$('saves').click()
showCadet()

window.bootProgress?.(95,"正在绘制航线…")
window.finishBoot?.()
