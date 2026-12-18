import {it,expect,vi} from 'vitest';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {runInContext} from 'node:vm';
import {seedStudio,parseStudio} from '../src/lib/project-studio';
import {initialStudy} from '../src/lib/types';
function boot(readOnly=false){
 const dom=new JSDOM('<div id="shell"><aside id="side"></aside><div id="workspace"><header id="top"></header><main id="main"></main></div></div><dialog id="modal"></dialog><div id="toast"></div>',{url:'https://test.local/estudio/index.html',runScripts:'outside-only'}),w=dom.window as any;
 w.structuredClone=structuredClone;w.scrollTo=()=>{};w.lucide={createIcons:()=>{}};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};w.eval('window.ArchitecturalScene=class { constructor(el,o){this.o=o;} dispose(){} draw(){} }');
 for(const file of ['design.js','geometry.js','studio.js','app.js','bridge.js'])runInContext(readFileSync(new URL('../../estudio/'+file,import.meta.url),'utf8'),dom.getInternalVMContext());
 const p=seedStudio(initialStudy().scenarios[0],'Teste');w.dispatchEvent(new w.MessageEvent('message',{origin:w.location.origin,source:w.parent,data:{type:'vertice-studio:init',channel:'test',raw:JSON.stringify(p),readOnly}}));
 w.parent.postMessage=(m:any)=>{if(m.type==='vertice-studio:save'){parseStudio(m.raw);queueMicrotask(()=>w.dispatchEvent(new w.MessageEvent('message',{origin:w.location.origin,source:w.parent,data:{type:'vertice-studio:ack',channel:'test',request:m.request}})))}};
 return {w,dom};
}
const click=(w:any,selector:string)=>{const b=w.document.querySelector(selector);expect(b,'missing '+selector).toBeTruthy();b.click()};
const field=(w:any,key:string,value:string)=>{const el=w.document.querySelector('[data-cfg="'+key+'"]');expect(el,'missing '+key).toBeTruthy();el.value=value;el.dispatchEvent(new w.Event('change',{bubbles:true}))};
it('runs copied questionnaire, rooms, furniture and L footprint through host save',async()=>{const {w,dom}=boot();expect(w.document.querySelectorAll('.cell').length).toBe(72);click(w,'[data-do="studio:edit:0"]');field(w,'name','Bloco Ipê');field(w,'shape','L');click(w,'[data-do="studio:next"]');field(w,'beds','3');click(w,'[data-do="studio:generate"]');expect(w.document.querySelectorAll('.roomtabs button').length).toBe(7);click(w,'[data-do="studio:addobj"]');expect(w.document.querySelectorAll('.objectrow').length).toBe(1);click(w,'[data-do="studio:next"]');click(w,'[data-do="studio:save"]');await vi.waitFor(()=>expect(w.document.body.inert).toBe(false));expect(w.document.querySelector('#main')?.textContent).toContain('Bloco Ipê');expect(w.document.querySelectorAll('.cell').length).toBe(72);dom.window.close()});
it('opens a unit plan and condominium operations using stable IDs',()=>{const {w,dom}=boot();click(w,'[data-unit="101"]');click(w,'[data-do="plan:101"]');expect(w.document.querySelector('#modal')?.open).toBe(true);click(w,'[data-do="close"]');click(w,'[data-do="studio:individual:101"]');field(w,'label','101 VIP');click(w,'[data-do="studio:cancel"]');click(w,'[data-nav="Portaria"]');expect(w.document.querySelector('#main')?.textContent).toContain('Portaria');dom.window.close()});
it('blocks editing for viewers and ignores another origin',()=>{const {w,dom}=boot(true);click(w,'[data-do="studio:edit:0"]');expect(w.document.querySelector('.qpanel')).toBeNull();w.dispatchEvent(new w.MessageEvent('message',{origin:'https://other.local',source:w.parent,data:{type:'vertice-studio:init',raw:'{}',channel:'bad'}}));expect(w.document.querySelectorAll('.cell').length).toBe(72);dom.window.close()});
