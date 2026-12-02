// Enhance the general activity table without changing server data.
(() => {
 const rows='.table-container[role="table"] .table-row[role="row"]';
 const uuid='([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})';
 const assistantPath=new RegExp('^/ai/assistants/'+uuid+'/?$','i');
 const publicPath=new RegExp('^/ai/chats/public_assistants/'+uuid+'/?$','i');
 const chatPath=new RegExp('^/ai/chats/'+uuid+'/?$','i');
 let enabled=false,hideDeleted=true,timer, chats=new Map(),names=new Map();
 function urlFor(row){const a=row.querySelector('.table-cell--name a[href]');if(!a)return null;try{const u=new URL(a.href,location.href);return u.origin===location.origin?u:null;}catch{return null;}}
 function titleFor(row){return row.querySelector('.table-cell--name .name-cell__text');}
 function hue(id){let h=0;for(const c of id)h=(Math.imul(31,h)+c.charCodeAt(0))>>>0;return h%360;}
 function render(){
  const all=[...document.querySelectorAll(rows)];const local=new Map();
  for(const row of all){const id=assistantPath.exec(urlFor(row)?.pathname||'')?.[1];const name=titleFor(row)?.textContent.trim();if(id&&name)local.set(id,name);}
  for(const row of all){const title=titleFor(row),u=urlFor(row);const deleted=title?.textContent.trim()==='Gelöschter Inhalt'&&!u;
   row.classList.toggle('jumbo-deleted-hidden',enabled&&hideDeleted&&deleted);
   const stack=title?.closest('.name-cell__stack');if(!stack)continue;
   let meta=stack.querySelector(':scope > .jumbo-chat-meta');
   const conversationId=chatPath.exec(u?.pathname||'')?.[1]||(publicPath.test(u?.pathname||'')?u.searchParams.get('conversationId'):null);
   const chat=chats.get(conversationId);
   const id=publicPath.exec(u?.pathname||'')?.[1]||chat?.assistantId;
   const name=id&&(local.get(id)||names.get(id));
   if(!enabled||(!name&&!chat?.updatedAt)){meta?.remove();continue;}
   meta=jumboChatMeta.container(stack);
   let badge=meta.querySelector(':scope > .jumbo-activity-label');
   if(name){
   if(!badge){badge=document.createElement('span');badge.className='jumbo-activity-label';}
   if(meta.firstElementChild!==badge)meta.prepend(badge);
   if(badge.textContent!==name)badge.textContent=name;
   badge.style.setProperty('--jumbo-hue',hue(id));
   }else badge?.remove();
   jumboChatMeta.timestamp(meta,chat?.updatedAt);
  }
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(render,80);}
 const observer=new MutationObserver(schedule);
 observer.observe(document,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href']});
 window.addEventListener('jumbo-api-data',e=>{if(!enabled)return;try{const d=JSON.parse(e.detail);chats=new Map(d.chats.map(c=>[c.id,c]));names=new Map(d.assistants.map(a=>[a.id,a.name]));schedule();}catch{}});
 chrome.storage.local.get({enabled:true,hideDeleted:true}).then(d=>{enabled=d.enabled===true;hideDeleted=d.hideDeleted!==false;if(enabled)window.dispatchEvent(new Event('jumbo-api-snapshot'));schedule();});
 chrome.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;if(c.enabled){enabled=c.enabled.newValue===true;if(!enabled){chats.clear();names.clear();}else window.dispatchEvent(new Event('jumbo-api-snapshot'));}if(c.hideDeleted)hideDeleted=c.hideDeleted.newValue!==false;schedule();});
})();
