(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let domain='human',files=[],previewUrls=[],recognition=null,isRecording=false;
const MAX_FILE=25*1024*1024,MAX_TOTAL=40*1024*1024,MAX_FILES=8;
const labels={human:'Human health · General information',animal:'Animal wellbeing · Veterinary context',plant:'Plants & agriculture · Botanical context',micro:'Microorganisms · Microbiology context'};
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
function showModal(title,msg){$('#modalTitle').textContent=title;$('#modalText').textContent=msg;$('#modal').classList.add('open');$('#modalClose').focus()}
function closeModal(){$('#modal').classList.remove('open')}
$('#modalClose').addEventListener('click',closeModal);
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();$('#nav').classList.remove('open')}});
$('#menuBtn').addEventListener('click',()=>{const open=$('#nav').classList.toggle('open');$('#menuBtn').setAttribute('aria-expanded',String(open))});
$$('.nav a').forEach(a=>a.addEventListener('click',()=>{$('#nav').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded','false')}));
$$('.life-card').forEach(card=>card.addEventListener('click',()=>{domain=card.dataset.domain;$$('.life-card').forEach(c=>c.classList.toggle('active',c===card));$('#domainSubtitle').textContent=labels[domain];toast('Care context changed: '+domain)}));
const input=$('#mediaInput'),dz=$('#dropzone');
function clearPreviews(){previewUrls.forEach(url=>URL.revokeObjectURL(url));previewUrls=[]}
function addFiles(list){
 let added=0;
 for(const f of [...list]){
  if(!/^(image|video|audio)\//.test(f.type)){toast('Unsupported file type: '+f.name);continue}
  if(f.size>MAX_FILE){toast(f.name+' is over 25 MB');continue}
  if(files.length>=MAX_FILES){toast('Maximum 8 files per enquiry');break}
  if(files.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))continue;
  const total=files.reduce((n,x)=>n+x.size,0);
  if(total+f.size>MAX_TOTAL){toast('Total attachment limit is 40 MB');break}
  files.push(f);added++;
 }
 if(added)renderFiles();
}
function renderFiles(){
 clearPreviews();$('#fileList').replaceChildren();$('#preview').replaceChildren();
 files.forEach((f,i)=>{
  const chip=document.createElement('span');chip.className='file-chip';
  chip.append(document.createTextNode((f.type.startsWith('image/')?'▧ ':f.type.startsWith('video/')?'▶ ':'♫ ')+f.name));
  const rm=document.createElement('button');rm.type='button';rm.textContent='×';rm.setAttribute('aria-label','Remove '+f.name);
  rm.addEventListener('click',()=>{files.splice(i,1);renderFiles()});chip.append(rm);$('#fileList').append(chip);
  if(f.type.startsWith('image/')||f.type.startsWith('video/')){
   const url=URL.createObjectURL(f);previewUrls.push(url);let el;
   if(f.type.startsWith('image/')){el=document.createElement('img');el.alt=f.name;el.loading='lazy';el.decoding='async';el.src=url}
   else{el=document.createElement('video');el.src=url;el.controls=true;el.preload='metadata';el.playsInline=true}
   $('#preview').append(el);
  }
 });
}
function pick(accept){input.accept=accept;input.click()}
$('#imagePick').addEventListener('click',()=>pick('image/*'));
$('#videoPick').addEventListener('click',()=>pick('video/*'));
$('#audioPick').addEventListener('click',()=>pick('audio/*'));
input.addEventListener('change',e=>{addFiles(e.target.files);input.value=''});
['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('drag')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('drag')}));
dz.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
$('#recordBtn').addEventListener('click',()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){toast('Speech recognition is not supported in this browser');return}
 if(isRecording){recognition.stop();return}
 recognition=new SR();recognition.lang='ta-IN';recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{isRecording=true;$('#recordBtn').classList.add('recording');$('#voiceStatus').textContent='Listening in Tamil… tap the mic to stop.'};
 recognition.onresult=e=>{$('#description').value=($('#description').value+' '+e.results[0][0].transcript).trim();$('#voiceStatus').textContent='Voice note added to your description.'};
 recognition.onerror=()=>toast('Could not capture speech. Try again.');
 recognition.onend=()=>{isRecording=false;$('#recordBtn').classList.remove('recording');if($('#voiceStatus').textContent.includes('Listening'))$('#voiceStatus').textContent='Voice capture ended.'};
 try{recognition.start()}catch{toast('Microphone is busy. Try again.')}
});
async function fileDataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('File could not be read'));reader.readAsDataURL(file)})}
async function imageForAI(file){
 const url=URL.createObjectURL(file);
 try{return await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',0.78))};img.onerror=()=>reject(new Error('Image could not be processed'));img.src=url})}finally{URL.revokeObjectURL(url)}
}
async function videoFrames(file){
 const url=URL.createObjectURL(file);
 try{return await new Promise((resolve,reject)=>{const video=document.createElement('video');video.preload='metadata';video.muted=true;video.playsInline=true;video.src=url;video.onerror=()=>reject(new Error('Video could not be opened'));video.onloadedmetadata=async()=>{try{const duration=video.duration;if(!Number.isFinite(duration)||duration<=0)throw new Error('Invalid video duration');const times=[Math.min(0.5,duration/4),duration/2,Math.max(0,duration-0.5)];const frames=[];for(const t of [...new Set(times)]){video.currentTime=t;await new Promise((res,rej)=>{video.onseeked=()=>res();video.onerror=()=>rej(new Error('Could not read video frame'))});const canvas=document.createElement('canvas');const scale=Math.min(1,960/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);frames.push(canvas.toDataURL('image/jpeg',0.7))}resolve(frames)}catch(err){reject(err)}}})}finally{URL.revokeObjectURL(url)}
}
$('#analyzeBtn').addEventListener('click',async()=>{
 const subject=$('#subject').value.trim(),desc=$('#description').value.trim();
 if(!subject&&!desc&&!files.length){toast('Add a subject, observation or media first');return}
 const button=$('#analyzeBtn');button.disabled=true;button.textContent='Analysing…';
 const wait=document.createElement('div');wait.className='bubble';wait.textContent='உங்கள் தகவல்களையும் media-வையும் ஆய்வு செய்கிறேன்…';$('#chatArea').append(wait);
 try{
  const images=[];let audio=null;
  for(const file of files){
   if(file.type.startsWith('image/'))images.push(await imageForAI(file));
   else if(file.type.startsWith('video/'))images.push(...await videoFrames(file));
   else if(file.type.startsWith('audio/')){
    const isMp3=file.type==='audio/mpeg'||/\.mp3$/i.test(file.name),isWav=file.type==='audio/wav'||file.type==='audio/x-wav'||/\.wav$/i.test(file.name);
    if(!isMp3&&!isWav)throw new Error('Audio file must be MP3 or WAV. Use the mic for live Tamil voice input.');
    if(file.size>6*1024*1024)throw new Error('Audio file must be under 6 MB.');
    const dataUrl=await fileDataURL(file);audio={format:isMp3?'mp3':'wav',data:dataUrl.split(',')[1]};
   }
  }
  if(images.length>4)images.length=4;
  const base=window.AALAMARA_API_BASE||'https://aalamara-selvan-ai.naanoruwaste.workers.dev';
  const message=['Domain: '+domain,'Subject: '+(subject||'Not specified'),'Age/stage: '+($('#age').value.trim()||'Not specified'),'Location: '+($('#location').value.trim()||'Not specified'),'Observations: '+(desc||'Please describe only what can be observed in the attached media.'),'Analyse visible evidence carefully. State uncertainty. Give safe next steps and emergency warning signs. Do not diagnose or prescribe.'].join('\n');
  const r=await fetch(base.replace(/\/$/,'')+'/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,images,audio})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||'Media analysis request failed');
  wait.textContent=data.answer||'பதில் கிடைக்கவில்லை.';
 }catch(err){wait.textContent='Media analysis இப்போது முடியவில்லை: '+err.message}
 finally{button.disabled=false;button.textContent='Prepare care assessment ↗';$('#chatArea').scrollTop=$('#chatArea').scrollHeight}
});
function addBubble(text,kind='user'){const b=document.createElement('div');b.className='bubble '+kind;b.textContent=text;$('#chatArea').append(b);$('#chatArea').scrollTop=$('#chatArea').scrollHeight}
$('#chatForm').addEventListener('submit',async e=>{
 e.preventDefault();const q=$('#chatInput').value.trim();if(!q)return;
 addBubble(q,'user');$('#chatInput').value='';const base=window.AALAMARA_API_BASE||'https://aalamara-selvan-ai.naanoruwaste.workers.dev';

 const wait=document.createElement('div');wait.className='bubble';wait.textContent='பதில் தயாராகிறது…';$('#chatArea').append(wait);
 try{const r=await fetch(base.replace(/\/$/,'')+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q})});const d=await r.json();if(!r.ok)throw new Error(d.error||'AI request failed');wait.textContent=d.answer||'பதில் கிடைக்கவில்லை.'}
 catch(err){wait.textContent='இப்போது AI பதில் கிடைக்கவில்லை. '+err.message}
 $('#chatArea').scrollTop=$('#chatArea').scrollHeight;
});
$$('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('#chatInput').value=b.dataset.prompt;$('#chatInput').focus()}));
$('#langBtn').addEventListener('click',()=>toast('AI responses are planned in natural Tamil; interface language is English.'));
window.addEventListener('pagehide',clearPreviews);
})();