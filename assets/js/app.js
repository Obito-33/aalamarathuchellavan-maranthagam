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
$('#analyzeBtn').addEventListener('click',()=>{
 const subject=$('#subject').value.trim(),desc=$('#description').value.trim();
 if(!subject&&!desc&&!files.length){toast('Add a subject, observation or media first');return}
 showModal('Your enquiry is ready — AI backend needed','This is currently a front-end experience. Live analysis requires a secure backend, a multimodal AI model, vetted knowledge retrieval and safety checks. '+files.length+' file(s) are selected locally only; nothing has been uploaded or transmitted.');
});
function addBubble(text,kind='user'){const b=document.createElement('div');b.className='bubble '+kind;b.textContent=text;$('#chatArea').append(b);$('#chatArea').scrollTop=$('#chatArea').scrollHeight}
$('#chatForm').addEventListener('submit',async e=>{
 e.preventDefault();const q=$('#chatInput').value.trim();if(!q)return;
 addBubble(q,'user');$('#chatInput').value='';const base=window.AALAMARA_API_BASE||'https://aalamara-selvan-ai.naanoruwaste.workers.dev';
 if(!base){addBubble('AI backend உருவாக்கப்பட்டுள்ளது. Render-ல் deploy செய்து API URL இணைத்த பிறகுதான் live Tamil AI பதில் கிடைக்கும்.','');return}
 const wait=document.createElement('div');wait.className='bubble';wait.textContent='பதில் தயாராகிறது…';$('#chatArea').append(wait);
 try{const r=await fetch(base.replace(/\/$/,'')+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q})});const d=await r.json();if(!r.ok)throw new Error(d.error||'AI request failed');wait.textContent=d.answer||'பதில் கிடைக்கவில்லை.'}
 catch(err){wait.textContent='இப்போது AI பதில் கிடைக்கவில்லை. '+err.message}
 $('#chatArea').scrollTop=$('#chatArea').scrollHeight;
});
$$('[data-prompt]').forEach(b=>b.addEventListener('click',()=>{$('#chatInput').value=b.dataset.prompt;$('#chatInput').focus()}));
$('#langBtn').addEventListener('click',()=>toast('AI responses are planned in natural Tamil; interface language is English.'));
window.addEventListener('pagehide',clearPreviews);
})();