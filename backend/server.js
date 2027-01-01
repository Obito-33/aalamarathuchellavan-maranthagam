import http from "node:http";
import { URL } from "node:url";

const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/auto";
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "https://obito-33.github.io";
const MAX_BODY = 12 * 1024 * 1024;
const WINDOW_MS = 60_000, MAX_REQUESTS = 20;
const hits = new Map();

const safety = `You are Aalamara Selvan Marunthagam, an educational care-information assistant. Reply in natural spoken Tamil unless the user asks otherwise. Clearly distinguish general information from diagnosis. Never claim a certain diagnosis from text or media alone. Never prescribe medicines or invent doses. For human, animal, plant, and microorganism topics, keep advice specific to the relevant domain. Flag emergency warning signs and advise prompt help from an appropriately qualified doctor, veterinarian, or agricultural specialist. Separate established evidence from traditional or preliminary evidence. Do not invent citations, sources, medicine approvals, or clinical facts. If the information is uncertain, say so.`;

function send(res,status,data,origin) {
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":origin,"Vary":"Origin","X-Content-Type-Options":"nosniff"});
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve,reject)=>{
    let size=0, chunks=[];
    req.on("data",chunk=>{size+=chunk.length;if(size>MAX_BODY){reject(new Error("Request too large"));req.destroy();return;}chunks.push(chunk);});
    req.on("end",()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")||"{}"));}catch{reject(new Error("Invalid JSON"));}});
    req.on("error",reject);
  });
}
function allowedOrigin(origin) {
  if(!origin) return false;
  try { const u=new URL(origin); return u.origin===FRONTEND_ORIGIN || u.hostname==="obito-33.github.io"; } catch { return false; }
}
async function callOpenRouter(messages) {
  if(!API_KEY) throw new Error("Server is missing OPENROUTER_API_KEY");
  const response=await fetch("https://openrouter.ai/api/v1/chat/completions",{
    method:"POST",
    headers:{"Authorization":`Bearer ${API_KEY}`,"Content-Type":"application/json","HTTP-Referer":"https://obito-33.github.io/aalamarathuchellavan-maranthagam/","X-Title":"Aalamara Selvan Marunthagam"},
    body:JSON.stringify({model:MODEL,messages:[{role:"system",content:safety},...messages],temperature:0.2,max_tokens:900})
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data?.error?.message || `OpenRouter request failed (${response.status})`);
  return data?.choices?.[0]?.message?.content || "மன்னிக்கவும், இப்போது பதில் கிடைக்கவில்லை.";
}
const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin || "";
  if(req.method==="OPTIONS"){
    if(!allowedOrigin(origin)) return send(res,403,{error:"Origin not allowed"},origin||"null");
    res.writeHead(204,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"});return res.end();
  }
  if(origin && !allowedOrigin(origin)) return send(res,403,{error:"Origin not allowed"}, "null");
  const corsOrigin=origin || FRONTEND_ORIGIN;
  const url=new URL(req.url,"http://localhost");
  if(req.method==="GET" && url.pathname==="/health") return send(res,200,{ok:true,service:"aalamara-selvan-api"},corsOrigin);
  if(req.method!=="POST" || !["/api/chat","/api/analyze"].includes(url.pathname)) return send(res,404,{error:"Not found"},corsOrigin);
  const ip=(req.headers["x-forwarded-for"]||"unknown").split(",")[0].trim();
  const now=Date.now(), entry=hits.get(ip)||{start:now,count:0};
  if(now-entry.start>WINDOW_MS){entry.start=now;entry.count=0;}
  entry.count++;hits.set(ip,entry);
  if(entry.count>MAX_REQUESTS) return send(res,429,{error:"Too many requests. Please wait one minute."},corsOrigin);
  try {
    const body=await readBody(req);
    let messages;
    if(url.pathname==="/api/chat"){
      const text=String(body.message||"").trim();
      if(!text || text.length>6000) return send(res,400,{error:"Message must contain 1–6000 characters."},corsOrigin);
      messages=[{role:"user",content:text}];
    } else {
      const text=String(body.message||"Describe what you observe and provide general educational information.").slice(0,4000);
      const image=String(body.image||"");
      if(!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image)) return send(res,400,{error:"Provide one JPEG, PNG, WEBP or GIF image as a base64 data URL."},corsOrigin);
      if(image.length>10*1024*1024) return send(res,413,{error:"Image is too large (maximum 7.5 MB before encoding)."},corsOrigin);
      messages=[{role:"user",content:[{type:"text",text},{type:"image_url",image_url:{url:image}}]}];
    }
    const answer=await callOpenRouter(messages);
    return send(res,200,{ok:true,answer,model:MODEL,disclaimer:"Educational information only; not a diagnosis or prescription."},corsOrigin);
  } catch(error) {
    const message=error.message==="Request too large"?"Request too large.":error.message==="Invalid JSON"?"Invalid request format.":"AI service temporarily unavailable.";
    console.error("API error:",error.message);
    return send(res,error.message==="Request too large"?413:503,{error:message},corsOrigin);
  }
});
server.listen(PORT,"0.0.0.0",()=>console.log(`Aalamara API listening on ${PORT}`));
