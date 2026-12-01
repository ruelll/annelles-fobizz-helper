document.getElementById('version').textContent = `Version ${chrome.runtime.getManifest().version}`;
const toggle = document.getElementById('toggle');
let enabled = false;
function render(){
 toggle.setAttribute('aria-checked', String(enabled));
 document.getElementById('status').textContent = enabled ? 'Aktiviert' : 'Deaktiviert';
 document.getElementById('description').textContent = enabled ? 'Assistentenlabels werden angezeigt.' : 'Assistentenlabels sind ausgeblendet.';
 document.getElementById('scan').disabled = !enabled;
}
toggle.disabled = true;
chrome.storage.local.get({enabled:true}).then(data=>{enabled=data.enabled===true;render();}).finally(()=>{toggle.disabled=false;});
toggle.addEventListener('click', async ()=>{
 toggle.disabled=true;
 try { await chrome.storage.local.set({enabled:!enabled}); enabled=!enabled;render(); }
 catch(error){console.error(error);}
 finally{toggle.disabled=false;}
});
const scanButton=document.getElementById('scan');
let feedbackTimer;
scanButton.addEventListener('click',async()=>{
 if(!enabled || scanButton.dataset.state==='busy')return;
 clearTimeout(feedbackTimer);
 scanButton.dataset.state='busy';
 scanButton.setAttribute('aria-busy','true');
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const result=await chrome.tabs.sendMessage(tab.id,{type:'jumbo-refresh'});
  if(!result?.enabled)throw new Error('inactive');
  scanButton.dataset.state='sent';
  scanButton.title='Aktualisierung angefordert';
 }catch{
  scanButton.dataset.state='error';
  scanButton.title='Fobizz öffnen und neu laden';
 }finally{
  scanButton.removeAttribute('aria-busy');
  scanButton.setAttribute('aria-label',scanButton.title);
  feedbackTimer=setTimeout(()=>{delete scanButton.dataset.state;scanButton.title='Listen aktualisieren';scanButton.setAttribute('aria-label',scanButton.title);},1800);
 }
});

const filterSelect=document.getElementById('assistant-filter'), filterHint=document.getElementById('filter-hint');
function filterSummary(){document.getElementById('filter-summary').textContent=filterSelect.value==='all'?'Assistenten filtern':filterSelect.selectedOptions[0]?.textContent||'Assistenten filtern';}
async function loadFilter(){const p=await chrome.storage.local.get({jumboFilter:'all'});try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const response=await chrome.tabs.sendMessage(tab.id,{type:'jumbo-filter-options'});filterSelect.replaceChildren(new Option('Alle Assistenten','all'),...(response.options||[]).map(o=>new Option(o.name,o.key)));filterHint.textContent='Gilt für die geladenen Chats.';}catch{filterHint.textContent='Fobizz öffnen und neu laden.';}if(![...filterSelect.options].some(o=>o.value===p.jumboFilter))filterSelect.add(new Option('Aktueller Filter',p.jumboFilter));filterSelect.value=p.jumboFilter;filterSummary();}
filterSelect.addEventListener('change',()=>{chrome.storage.local.set({jumboFilter:filterSelect.value});filterSummary();});loadFilter();
document.querySelector('.jumbo-popup-filter').addEventListener('toggle',e=>{if(e.target.open)loadFilter();});

const hideDeleted=document.getElementById('hide-deleted');
chrome.storage.local.get({hideDeleted:true}).then(d=>{hideDeleted.checked=d.hideDeleted!==false;hideDeleted.disabled=false;});
hideDeleted.addEventListener('change',async()=>{try{await chrome.storage.local.set({hideDeleted:hideDeleted.checked});}catch{hideDeleted.checked=!hideDeleted.checked;}});
