// Filter only; preserve the original chronological DOM and chat menus.
(() => {
 const selector='.main-sidebar .sidebar-content';
 const pattern=/^\/ai\/chats\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
 let enabled=false,filter='all',data=new Map(),names=new Map(),timer;
 const rowsFor=root=>[...root.querySelectorAll('a.link[href]')].filter(a=>pattern.test(a.getAttribute('href')));
 function keyFor(a){const c=data.get(pattern.exec(a.getAttribute('href'))?.[1]);return !c?'unknown':c.assistantId||'normal';}
 function labelFor(k){return k==='normal'?'KI-Chat':k==='unknown'?'Unbekannt':names.get(k)||'Assistent (unbekannt)';}
 function schedule(){clearTimeout(timer);timer=setTimeout(render,60);}
 function setFilter(v){filter=v;chrome.storage.local.set({jumboFilter:v});render();}
 function clean(root){root.querySelectorAll('.jumbo-group-hidden,.jumbo-section-hidden').forEach(x=>x.classList.remove('jumbo-group-hidden','jumbo-section-hidden'));if(root.previousElementSibling?.classList.contains('jumbo-group-controls'))root.previousElementSibling.remove();}
 function create(root){
 const controls=document.createElement('div');controls.className='jumbo-group-controls';controls.title='Vom Addon hinzugefügt';
 const select=document.createElement('select');select.className='jumbo-filter';select.setAttribute('aria-label','Addon: Chats nach Assistent filtern');
 select.addEventListener('change',()=>setFilter(select.value));
 controls.append(select);root.before(controls);return controls;
 }
 function render(){observer.disconnect();try{for(const root of document.querySelectorAll(selector)){
 if(!enabled){clean(root);continue;}const rows=rowsFor(root);if(!rows.length){clean(root);continue;}
 const counts=new Map();for(const a of rows){const k=keyFor(a);counts.set(k,(counts.get(k)||0)+1);}
 const keys=[...counts.keys()].sort((a,b)=>labelFor(a).localeCompare(labelFor(b),'de')||a.localeCompare(b));
 const controls=root.previousElementSibling?.classList.contains('jumbo-group-controls')?root.previousElementSibling:create(root);
 const select=controls.querySelector('select');const opts=[['all','Alle Assistenten'],...keys.map(k=>[k,`${labelFor(k)} (${counts.get(k)})`])];if(filter!=='all'&&!counts.has(filter))opts.push([filter,`${labelFor(filter)} (0)`]);const sig=JSON.stringify(opts);if(select.dataset.options!==sig){select.replaceChildren(...opts.map(([v,t])=>new Option(t,v)));select.dataset.options=sig;}select.value=filter;
 controls.classList.toggle('jumbo-filter-active',filter!=='all');
 select.title='Vom Addon hinzugefügt · '+(select.selectedOptions[0]?.textContent||'Alle Assistenten');
 for(const a of rows)a.classList.toggle('jumbo-group-hidden',filter!=='all'&&keyFor(a)!==filter);
 }}finally{if(enabled)observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});}}
 const observer=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.jumbo-group-controls')))schedule();});
 window.addEventListener('jumbo-api-data',e=>{if(!enabled)return;try{const d=JSON.parse(e.detail);data=new Map(d.chats.map(x=>[x.id,x]));names=new Map(d.assistants.map(x=>[x.id,x.name]));schedule();}catch{}});
 chrome.runtime.onMessage.addListener((m,s,r)=>{if(m.type==='jumbo-filter-options'){const keys=new Set([...document.querySelectorAll(selector)].flatMap(rowsFor).map(keyFor));r({options:[...keys].map(k=>({key:k,name:labelFor(k)})).sort((a,b)=>a.name.localeCompare(b.name,'de'))});}});
 chrome.storage.local.get({enabled:true,jumboFilter:'all'}).then(d=>{enabled=d.enabled===true;filter=d.jumboFilter||'all';if(enabled)window.dispatchEvent(new Event('jumbo-api-snapshot'));render();});
 chrome.storage.onChanged.addListener((c,a)=>{if(a!=='local')return;if(c.enabled){enabled=c.enabled.newValue===true;if(!enabled){data.clear();names.clear();}else window.dispatchEvent(new Event('jumbo-api-snapshot'));}if(c.jumboFilter)filter=c.jumboFilter.newValue||'all';schedule();});
})();
