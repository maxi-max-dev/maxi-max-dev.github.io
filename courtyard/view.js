const $=s=>document.querySelector(s), v=$('video'), seek=$('#seek'), play=$('#play')
const ctx=$('canvas').getContext('2d'), probe=document.createElement('canvas')
probe.width=192;probe.height=108
const reader=probe.getContext('2d',{willReadFrequently:true})
const time=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')
let local='',names,prev,last,until,historyList,latest,started
function historyView(){
 const el=$('#events')
 el.textContent=historyList.length?'':'暂无记录'
 for(const {i,t} of historyList){
  const b=document.createElement('button')
  b.innerHTML='<small>'+time(t)+'</small>'+names[i]+' ↗'
  b.onclick=()=>{v.currentTime=Math.max(0,t-.6);start()}
  el.append(b)
 }
}
function reset(clear=false){
 prev=null;last=-1;until=[-1,-1,-1];started=[]
 names=local?['画面左侧','画面中部','画面右侧']:['前庭','主入口','车道']
 if(clear){historyList=[];latest=[-10,-10,-10];historyView()}
 $('ul').innerHTML=names.map(n=>'<li>'+n+'<span>采样中</span></li>').join('')
 ctx.clearRect(0,0,960,540)
 $('#summary').textContent='正在读取画面'
 $('#detail').textContent='按画面从左到右分为三个区域'
}
function sample(){
 const t=v.currentTime
 if(v.readyState<2||v.seeking||t-last<.105)return
 last=t
 reader.fillStyle='black';reader.fillRect(0,0,192,108)
 const scale=Math.min(192/v.videoWidth,108/v.videoHeight),w=v.videoWidth*scale,h=v.videoHeight*scale
 reader.drawImage(v,(192-w)/2,(108-h)/2,w,h)
 const pixels=reader.getImageData(0,0,192,108).data
 $('time').textContent=(local?'本地视频':'模拟视频')+'  /  '+time(t)
 seek.value=t;$('#clock').textContent=time(v.duration||0)
 if(!prev){prev=pixels;return}
 const count=[0,0,0]
 for(let p=0;p<pixels.length;p+=4){
  if(Math.abs(prev[p]-pixels[p])+Math.abs(prev[p+1]-pixels[p+1])+Math.abs(prev[p+2]-pixels[p+2])>105)count[Math.floor((p/4%192)/64)]++
 }
 prev=pixels
 ctx.clearRect(0,0,960,540)
 const active=[]
 count.forEach((n,i)=>{
  if(n>=Math.max(9,w*h*.00065)){
   if(until[i]<t){
    started[i]=t
    if(t-latest[i]>1){
     latest[i]=t;historyList.unshift({i,t});historyList.length=Math.min(4,historyList.length);historyView()
    }
   }
   until[i]=t+.55
  }
  const on=until[i]>=t,li=$('ul').children[i]
  li.className=on?'on':''
  li.lastChild.textContent=on?'移动 '+(t-started[i]).toFixed(1)+' 秒':'无明显变化'
  if(on){
   active.push(names[i]);ctx.fillStyle='#ffb35e18';ctx.fillRect(i*320,0,320,540)
   ctx.fillStyle='#ffc17d';ctx.fillRect(i*320+2,533,316,7)
  }
  if(i){ctx.fillStyle='#ffffff55';ctx.fillRect(i*320,0,1,540)}
 })
 $('#summary').textContent=active.length?active.join('、')+'有移动':'暂未发现明显移动'
 $('#detail').textContent=active.length?'当前 '+active.length+' 个区域有变化，点记录可回看。':'画面按从左到右分区，点记录可回看。'
}
function tick(){sample();requestAnimationFrame(tick)}
function start(){v.play().catch(()=>{play.textContent='播放'})}
v.onplay=()=>play.textContent='暂停'
v.onpause=()=>play.textContent=v.ended?'重播':'播放'
v.onended=()=>{if(!local){reset(true);v.currentTime=0;start()}}
v.onseeking=()=>reset()
v.onseeked=()=>{if(v.paused)$('#summary').textContent='已暂停，播放后分析'}
v.onloadedmetadata=()=>seek.max=v.duration
v.onerror=()=>{$('#summary').textContent='视频无法播放';$('#detail').textContent='请换一个浏览器支持的视频，如 H.264 MP4。'}
seek.oninput=()=>v.currentTime=+seek.value
play.onclick=()=>v.paused?start():v.pause()
function change(file){
 v.pause()
 if(local)URL.revokeObjectURL(local)
 local=file?URL.createObjectURL(file):''
 $('#demo').hidden=!local
 reset(true);v.src=local||'dusk.mp4';start()
}
$('#demo').onclick=()=>change()
$('#pick').onclick=()=>$('#file').click()
$('#file').onchange=e=>{if(e.target.files[0])change(e.target.files[0]);e.target.value=''}
reset(true);tick()
