import {it,expect,vi} from 'vitest';
import {TextEncoder,TextDecoder} from 'node:util';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
import {initialStudy} from '../src/lib/types';
import {seedStudio} from '../src/lib/project-studio';
async function boot(reader=false){
 const study=initialStudy();study.scenarios[0].studio=JSON.stringify(seedStudio(study.scenarios[0],study.name));
 const dom=new JSDOM('<select id="company"></select><select id="study"></select><select id="scenario"></select><button id="reload"></button><button id="backup"></button><button id="apply"></button><button id="undo"></button><button id="redo"></button><input id="import" type="file"><div id="status"></div><div id="error"></div><iframe id="engine"></iframe>',{url:'https://test.local/motor.php',runScripts:'outside-only'}),w=dom.window as any;let fail=false,rev=2,download:any=null;const calls:any[]=[],messages:any[]=[];
 w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.structuredClone=structuredClone;w.confirm=()=>true;w.URL.createObjectURL=(b:any)=>{download=b;return 'blob:test'};w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
 w.fetch=async(url:string,opts:any)=>{const route=url.split('route=')[1].split('&')[0];calls.push({route,opts});let body:any;
  if(route==='auth')body={user:{id:'u'},csrf:'test-csrf'};
  if(route==='workspaces')body={workspaces:[{id:'tenant',name:'Empresa'}]};
  if(route==='studies')body=[{id:study.id,name:study.name}];
  if(route==='studio'){if(opts){if(fail)return{ok:false,json:async()=>({error:'Conflito de revisão'})};const d=JSON.parse(opts.body);study.scenarios[0].studio=d.raw;rev++;}body={study:structuredClone(study),revision:rev,readOnly:reader};}
  return{ok:true,json:async()=>body};
 };
 const frame=w.document.querySelector('#engine');frame.contentWindow.postMessage=(m:any)=>messages.push(m);
 runInContext(readFileSync('../motor/host.js','utf8'),dom.getInternalVMContext());
 await vi.waitFor(()=>expect(w.document.querySelector('#status').textContent).toContain('Revisão 2'));
 const send=(data:any,origin=w.location.origin)=>w.dispatchEvent(new w.MessageEvent('message',{source:frame.contentWindow,origin,data}));send({type:'vertice-studio:ready'});const channel=messages.find(m=>m.type==='vertice-studio:init').channel;
 return{w,dom,calls,messages,study,send,channel,fail:()=>{fail=true},getDownload:()=>download};
}
it('acknowledges only after persistence and supports persisted undo',async()=>{const b=await boot();const p=JSON.parse(b.study.scenarios[0].studio!);p.design.name='Novo prédio';b.send({type:'vertice-studio:save',channel:b.channel,request:1,raw:JSON.stringify(p)});await vi.waitFor(()=>expect(b.messages.some(m=>m.type==='vertice-studio:ack'&&!m.error)).toBe(true));const post=b.calls.find(x=>x.opts);expect(post.opts.headers['X-CSRF-Token']).toBe('test-csrf');expect(JSON.parse(post.opts.body).revision).toBe(2);b.w.document.querySelector('#undo').click();await vi.waitFor(()=>expect(b.calls.filter(x=>x.opts).length).toBe(2));await vi.waitFor(()=>expect(b.w.document.querySelector('#status').textContent).toContain('revisão 4'));b.dom.window.close()});
it('preserves rejected edits for backup and reports the failure',async()=>{const b=await boot();b.fail();const p=JSON.parse(b.study.scenarios[0].studio!);p.design.name='Alteração recusada';b.send({type:'vertice-studio:save',channel:b.channel,request:4,raw:JSON.stringify(p)});await vi.waitFor(()=>expect(b.w.document.querySelector('#error').textContent).toBe('Conflito de revisão'));expect(b.messages.find(m=>m.request===4).error).toBeTruthy();b.w.document.querySelector('#backup').click();expect(b.getDownload()).toBeTruthy();expect(b.w.document.querySelector('#status').textContent).toContain('não salvas');b.dom.window.close()});
it('rejects viewer edits and messages from other origins',async()=>{const b=await boot(true);const data={type:'vertice-studio:save',channel:b.channel,request:7,raw:b.study.scenarios[0].studio};b.send(data,'https://attacker.test');b.send(data);await vi.waitFor(()=>expect(b.messages.some(m=>m.error==='Perfil de leitura.')).toBe(true));expect(b.calls.filter(x=>x.opts)).toHaveLength(0);expect(b.w.document.querySelector('#apply').disabled).toBe(true);b.dom.window.close()});
