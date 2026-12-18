'use strict';
window.VERTICE_EMBED=true;
let hostBaseline=null,hostRequest=0,pendingCommit=null;
window.verticeCommit=async function(msg){
 if(!hostBaseline)return;
 if(window.VERTICE_READONLY){db=structuredClone(hostBaseline);closeDialog();render();notify('Seu perfil permite apenas leitura.');return;}
 if(pendingCommit)return;
 const request=++hostRequest;document.body.inert=true;
 const result=await new Promise(resolve=>{const timer=setTimeout(()=>{pendingCommit=null;resolve('Não foi possível comunicar com o estudo. Repita a alteração.')},10000);pendingCommit={request,resolve,timer};parent.postMessage({type:'vertice-studio:save',channel:window.VERTICE_CHANNEL,request,raw:JSON.stringify(db)},location.origin)});
 if(result)db=structuredClone(hostBaseline);else hostBaseline=structuredClone(db);
 document.body.inert=false;closeDialog();render();notify(result||msg);
};
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent)return;const m=e.data;
 if(m?.type==='vertice-studio:init'){
  try{const next=JSON.parse(m.raw);if(!Array.isArray(next.units)||!Array.isArray(next.design?.towers))return;
   if(pendingCommit){clearTimeout(pendingCommit.timer);pendingCommit.resolve('O estudo foi atualizado. Confira os dados.');pendingCommit=null;}
   window.VERTICE_CHANNEL=m.channel;window.VERTICE_READONLY=!!m.readOnly;db=next;hostBaseline=structuredClone(db);draft=null;closeDialog();render();
  }catch{notify('Não foi possível ler o projeto.');}
 }
 if(m?.channel!==window.VERTICE_CHANNEL)return;
 if(m.type==='vertice-studio:ack'&&pendingCommit?.request===m.request){clearTimeout(pendingCommit.timer);pendingCommit.resolve(m.error||'');pendingCommit=null;}
});
for(const name of ['submit','change','drop'])document.addEventListener(name,e=>{
 if(window.VERTICE_READONLY&&!['towerSelect','typ','tabfilter','residentSelect'].includes(e.target.id)){e.preventDefault();e.stopImmediatePropagation();notify('Seu perfil permite apenas leitura.');}
},true);
// Host history also works while focus is inside this frame.
window.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,[contenteditable]'))return;if((e.ctrlKey||e.metaKey)&&['z','y','s'].includes(e.key.toLowerCase())){e.preventDefault();parent.postMessage({type:'vertice-studio:key',channel:window.VERTICE_CHANNEL,key:e.key,shift:e.shiftKey},location.origin)}});
// Keep the Vértice sidebar as the only sidebar; module sections become tabs.
const baseNav=nav;nav=function(){baseNav();$('#side .brand span').innerHTML='Vértice<small>ESTÚDIO</small>';$('#side .brand img').hidden=true;$('.navfoot').remove();$('.mobilebar')?.remove();};
parent.postMessage({type:'vertice-studio:ready'},location.origin);
