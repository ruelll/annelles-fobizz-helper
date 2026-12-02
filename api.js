(() => {
 const base='/api/internal/v1/ai/';
 const originalFetch=window.fetch;
 const records=new Map(), names=new Map();
 let enabled=false, context='', generation=0, busy=false, clientId='', observedProject='', retryTimer, attempts=0, pending=false;
 const delays=[400,1000,2500,5000,10000];
 function schedule(delay=400){clearTimeout(retryTimer);if(enabled&&location.pathname.startsWith('/ai/chats'))retryTimer=setTimeout(refresh,delay);}
 function restart(){attempts=0;schedule();}
 const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
 const text=v=>typeof v==='string'?v.trim().slice(0,180):'';
 function project(){return new URL(location.href).searchParams.get('projectId')||observedProject||'';}
 function scope(){const p=project();if(p!==context){context=p;generation++;records.clear();names.clear();send();}return generation;}
 function route(url){try{const u=new URL(url,location.href);if(u.origin===location.origin&&[base+'conversations',base+'assistants'].includes(u.pathname))return u.pathname.split('/').pop();}catch{}return '';}
 function send(){if(enabled)window.dispatchEvent(new CustomEvent('jumbo-api-data',{detail:JSON.stringify({chats:[...records.values()],assistants:[...names.values()]})}));}
 function accept(kind,data){if(!Array.isArray(data?.collection))return;for(const item of data.collection){if(!uuid.test(item?.id||''))continue;if(kind==='conversations'){records.set(item.id,{id:item.id,assistantId:uuid.test(item.aiAssistantId||'')?item.aiAssistantId:'',model:text(item.model||item.llModel),updatedAt:typeof item.updatedAt==='string'&&Number.isFinite(Date.parse(item.updatedAt))?item.updatedAt:''});}else if(text(item.name)){names.set(item.id,{id:item.id,name:text(item.name),model:text(item.model)});}}send();}
 function headers(h){try{const v=new Headers(h);const p=v.get('x-current-project-id');const old=clientId, oldGeneration=generation;if(p&&uuid.test(p)){observedProject=p;scope();}clientId=v.get('x-client-id')||clientId;if(enabled&&(old!==clientId||oldGeneration!==generation))restart();}catch{}}
 window.fetch=function(input,init){const kind=route(typeof input==='string'||input instanceof URL?input:input?.url);const method=init?.method||input?.method||'GET';if(kind&&String(method).toUpperCase()==='GET'){headers(init?.headers||input?.headers);const g=scope();const promise=originalFetch.apply(this,arguments);if(enabled)promise.then(r=>{if(r.ok&&enabled&&g===scope())r.clone().json().then(d=>{if(enabled&&g===scope())accept(kind,d);}).catch(()=>{});}).catch(()=>{});return promise;}return originalFetch.apply(this,arguments);};
 const open=XMLHttpRequest.prototype.open, set=XMLHttpRequest.prototype.setRequestHeader, sendX=XMLHttpRequest.prototype.send;const info=new WeakMap();
 XMLHttpRequest.prototype.open=function(method,url){info.set(this,{kind:method.toUpperCase()==='GET'?route(url):'',headers:{}});return open.apply(this,arguments);};
 XMLHttpRequest.prototype.setRequestHeader=function(k,v){const x=info.get(this);if(x?.kind)x.headers[k]=v;return set.apply(this,arguments);};
 XMLHttpRequest.prototype.send=function(){const x=info.get(this);if(x?.kind){headers(x.headers);const g=scope();if(enabled)this.addEventListener('load',()=>{if(!enabled||g!==scope()||this.status<200||this.status>=300)return;try{accept(x.kind,this.responseType==='json'?this.response:JSON.parse(this.responseText));}catch{}},{once:true});}return sendX.apply(this,arguments);};
 async function refresh(){
  if(!enabled||!/^\/ai\/chats(?:\/|$)/.test(location.pathname))return;
  if(busy){pending=true;return;}
  busy=true;const g=scope();let success=true;
  try{
   for(const kind of ['assistants','conversations']){
    let page=kind==='assistants'?1:0;const limit=kind==='assistants'?10:16;
    for(let i=0;i<100&&enabled&&g===scope();i++){
     const h={accept:'application/json'};
     if(context)h['x-current-project-id']=context;
     if(clientId)h['x-client-id']=clientId;
     try{
      const r=await originalFetch.call(window,base+kind+'?page='+page+'&limit='+limit+'&query=',{headers:h,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw new Error('HTTP '+r.status);
      const d=await r.json();
      if(!enabled||g!==scope())break;
      if(!Array.isArray(d.collection))throw new Error('Invalid collection');
      accept(kind,d);
      if(!d.collection.length||(Number.isFinite(Number(d.totalPages))?i+1>=Number(d.totalPages):d.collection.length<limit))break;
      const next=Number(d.nextPage);page=Number.isInteger(next)&&next>page?next:page+1;
     }catch{success=false;break;}
    }
   }
  }finally{
   busy=false;send();
   if(!enabled)return;
   if(pending||g!==scope()){pending=false;restart();}
   else if(!success&&attempts<delays.length)schedule(delays[attempts++]);
   else if(success)attempts=0;
  }
 }
 window.addEventListener('jumbo-api-control',e=>{
  enabled=e.detail==='on'||e.detail==='refresh';
  if(enabled){send();restart();}
  else{clearTimeout(retryTimer);pending=false;generation++;records.clear();names.clear();}
 });
 window.addEventListener('jumbo-assistant-info-request',async e=>{
  let request;
  try{request=JSON.parse(e.detail);}catch{return;}
  const {id,key}=request||{};
  if(!enabled||typeof id!=='string'||!uuid.test(id)||typeof key!=='number')return;
  const g=scope();
  const pathname=location.pathname;
  const chatId=pathname.match(/^\/ai\/chats\/([^/]+)\/?$/)?.[1];
  const link=document.querySelector('.chat-conversation-layout .tools-navbar__actions a[href="/ai/chats/assistants/'+id+'"], .chat-conversation-layout .tools-navbar__actions a[href="/ai/chats/assistants/'+id+'/"]');
  if(!chatId||!uuid.test(chatId)||(!link&&records.get(chatId)?.assistantId!==id))return;
  const h={accept:'application/json'};
  if(context)h['x-current-project-id']=context;
  if(clientId)h['x-client-id']=clientId;
  let details=null;
  try{
   const response=await originalFetch.call(window,base+'assistants/'+id,{headers:h,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
   if(response.ok){
    const data=await response.json();
    const list=value=>Array.isArray(value)?value:[];
    if(data?.id===id)details={
     name:text(data.name),
     description:typeof data.description==='string'?data.description.trim():'',
     model:text(data.model),
     files:list(data.assistantFiles).map(entry=>text(entry?.file?.filename)).filter(Boolean),
     skills:list(data.skills).map(skill=>({title:text(skill?.title),description:typeof skill?.description==='string'?skill.description.trim():''})).filter(skill=>skill.title),
     tools:list(data.enabledTools).map(text).filter(Boolean)
    };
   }
  }catch{}
  if(enabled&&g===scope()&&pathname===location.pathname)window.dispatchEvent(new CustomEvent('jumbo-assistant-info-result',{detail:JSON.stringify({id,key,details})}));
 });
 window.addEventListener('jumbo-api-snapshot',send);
 window.addEventListener('jumbo-api-probe',()=>window.dispatchEvent(new Event('jumbo-api-ready')));
 window.dispatchEvent(new Event('jumbo-api-ready'));
 document.addEventListener('DOMContentLoaded',()=>{if(enabled)restart();},{once:true});
 let previous=location.href;setInterval(()=>{if(location.href!==previous){const oldUrl=new URL(previous);previous=location.href;const newUrl=new URL(previous);if(oldUrl.searchParams.has('projectId')&&!newUrl.searchParams.has('projectId'))observedProject='';const old=generation;scope();if(enabled&&(old!==generation||!oldUrl.pathname.startsWith('/ai/chats')&&newUrl.pathname.startsWith('/ai/chats'))){send();restart();}}},700);
})();
