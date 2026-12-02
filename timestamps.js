// Shared metadata helpers, available only in the extension's isolated world.
const jumboChatMeta = (() => {
 const day = new Intl.DateTimeFormat('de-DE',{year:'numeric',month:'2-digit',day:'2-digit'});
 const relative = new Intl.RelativeTimeFormat('de-DE',{numeric:'always'});
 const clock = new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function format(value,now=new Date()) {
  if(typeof value!=='string'||!value)return null;
  const d=new Date(value);if(!Number.isFinite(d.getTime()))return null;
  const seconds=Math.max(0,Math.floor((now.getTime()-d.getTime())/1000));
  const label=seconds<60?'Gerade eben':seconds<3600?relative.format(-Math.floor(seconds/60),'minute'):seconds<86400?relative.format(-Math.floor(seconds/3600),'hour'):relative.format(-Math.floor(seconds/86400),'day');
  return {label,title:'Zuletzt aktualisiert: '+day.format(d)+', '+clock.format(d),iso:d.toISOString()};
 }
 function container(parent){let node=parent.querySelector(':scope > .jumbo-chat-meta');if(!node){node=document.createElement('span');node.className='jumbo-chat-meta';node.title='Vom Addon hinzugefügt';parent.prepend(node);}return node;}
 function timestamp(parent,value){let node=parent.querySelector(':scope > .jumbo-updated');const f=format(value);if(!f){node?.remove();return;}if(!node){node=document.createElement('time');node.className='jumbo-updated';parent.append(node);}if(node.textContent!==f.label)node.textContent=f.label;if(node.title!==f.title)node.title=f.title;if(node.dateTime!==f.iso)node.dateTime=f.iso;}
 // Refresh existing labels without API requests or re-rendering the lists.
 setInterval(()=>{
  if(document.hidden)return;
  for(const node of document.querySelectorAll('.jumbo-chat-meta > .jumbo-updated')){
   const f=format(node.dateTime);if(f&&node.textContent!==f.label)node.textContent=f.label;
  }
 },15000);
 return {container,timestamp,format};
})();
