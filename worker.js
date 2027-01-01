const CORS_ORIGIN = "https://obito-33.github.io";
const SAFETY = `You are Aalamara Selvan Marunthagam. Reply in natural, clear Tamil. This is educational information, not diagnosis or prescription. Never claim certainty from media. Never prescribe medicine or invent doses. Keep human, animal, plant and microorganism advice separate. Identify visible observations, uncertainty, possible explanations only as possibilities, safe next steps and urgent warning signs. Do not invent sources or claim laboratory confirmation. For emergencies advise immediate qualified professional help.`;
function response(data,status=200,origin=CORS_ORIGIN){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"}})}
function allowed(origin){return origin===CORS_ORIGIN || origin==="https://obito-33.github.io"}
export default {
 async fetch(request,env){
  const origin=request.headers.get("Origin")||CORS_ORIGIN;
  if(request.method==="OPTIONS") return allowed(origin)?new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"}}):response({error:"Origin not allowed"},403,"null");
  if(!allowed(origin)) return response({error:"Origin not allowed"},403,"null");
  const url=new URL(request.url);
  if(request.method==="GET"&&url.pathname==="/health") return response({ok:true,service:"AALAMARA SELVAN MARUNTHAGAM",media:true},200,origin);
  if(request.method!=="POST"||!["/api/chat","/api/analyze"].includes(url.pathname)) return response({error:"Not found"},404,origin);
  if(!env.OPENROUTER_API_KEY) return response({error:"AI service key is not configured"},503,origin);
  try{
   const body=await request.json();
   let content;
   if(url.pathname==="/api/chat"){
    const message=String(body.message||"").trim();
    if(!message||message.length>6000) return response({error:"Message must contain 1–6000 characters."},400,origin);
    content=message;
   }else{
    const message=String(body.message||"இந்த ஊடகத்தில் தெரியும் விஷயங்களை மட்டும் கவனமாக விளக்கவும். உறுதியான நோயறிதல் அல்லது மருந்தளவு கூற வேண்டாம்.").slice(0,5000);
    const images=Array.isArray(body.images)?body.images:[];
    const audio=body.audio&&typeof body.audio.data==="string"?body.audio:null;
    if(images.length>4) return response({error:"ஒரு ஆய்வுக்கு அதிகபட்சம் 4 படங்கள்/வீடியோ frames மட்டுமே."},400,origin);
    const parts=[{type:"text",text:message}];
    for(const item of images){
     if(typeof item!=="string"||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(item)||item.length>7*1024*1024) return response({error:"படம் JPEG, PNG அல்லது WEBP ஆகவும் 5 MB-க்குள் இருக்கவும் வேண்டும்."},413,origin);
     parts.push({type:"image_url",image_url:{url:item}});
    }
    if(audio){
     const format=String(audio.format||"").toLowerCase();
     if(!["wav","mp3"].includes(format)||audio.data.length>9*1024*1024||!/^[A-Za-z0-9+/=]+$/.test(audio.data)) return response({error:"Audio upload-க்கு MP3 அல்லது WAV format (6 MB வரை) தேவை."},413,origin);
     parts.push({type:"input_audio",input_audio:{data:audio.data,format}});
    }
    if(!images.length&&!audio) return response({error:"ஆய்வுக்கு படம், வீடியோ அல்லது MP3/WAV audio சேர்க்கவும்."},400,origin);
    content=parts;
   }
   const model=env.OPENROUTER_MODEL||"~google/gemini-flash-latest";
   const upstream=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENROUTER_API_KEY,"Content-Type":"application/json","HTTP-Referer":"https://obito-33.github.io/aalamarathuchellavan-maranthagam/","X-Title":"Aalamara Selvan Marunthagam"},body:JSON.stringify({model,messages:[{role:"system",content:SAFETY},{role:"user",content}],temperature:0.2,max_tokens:1100})});
   const data=await upstream.json().catch(()=>({}));
   if(!upstream.ok) return response({error:data?.error?.message||"AI media service request failed."},502,origin);
   const answer=data?.choices?.[0]?.message?.content;
   return response({ok:true,answer:typeof answer==="string"?answer:JSON.stringify(answer||"பதில் கிடைக்கவில்லை."),model},200,origin);
  }catch(error){return response({error:error instanceof SyntaxError?"Invalid JSON request.":"AI service temporarily unavailable."},500,origin)}
 }
};