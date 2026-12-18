let activeTower=0, draft=null, draftingUnit=0, studioStep=1, studioView='tower', previewScene=null;
const currentDesign=()=>ensureDesign(db);
const currentTower=()=>currentDesign().towers.find(t=>t.key===activeTower)||currentDesign().towers[0];
const towerUnits=()=>db.units.filter(u=>towerNumber(u)===currentTower()?.key);
const towerOf=u=>currentDesign().towers.find(t=>t.key===towerNumber(u));
const unitLabel=u=>u?.label||String(u?.id%10000||'');
const unitAddress=u=>esc(towerOf(u)?.name||'')+' · '+esc(unitLabel(u));
const titleProject=()=>esc(currentDesign().name);
function discardPreview(){previewScene?.dispose();previewScene=null;}
function startDesign(id=null,forUnit=null){
 if(window.VERTICE_READONLY)return notify('Seu perfil permite apenas leitura.');
 const design=currentDesign(),t=design.towers.find(t=>t.key===id);draftingUnit=forUnit?.id||0;
 const nextKey=Math.max(-1,...design.towers.map(t=>t.key))+1;
 const cfg=structuredClone(t||newTower(nextKey));
 if(forUnit){cfg.rooms=structuredClone(forUnit.rooms||((forUnit.legacyPlan||t.legacy)?legacyToRooms(forUnit):t.rooms));}
 draft={t:cfg,outlineText:(cfg.outline||footprints.retangular).map(p=>p.join(',')).join('; '),project:design.name==='Meu empreendimento'?'':design.name,apply:false,existing:!!t,copies:1,beds:2,baths:1,balcony:true,roomIndex:0,label:forUnit?unitLabel(forUnit):'',error:''};
 studioStep=forUnit?2:1;studioView=forUnit?'plan':'tower';view='Configurar projeto';chosen=null;closeDialog();render();window.scrollTo(0,0);
}
function legacyToRooms(u){return roomsForLegacy(u).map(r=>({name:r.name,kind:r.kind,x:round2(r.geom[0]+5.5),z:round2(r.geom[1]+4.15),w:r.geom[2],d:r.geom[3],color:r.floor,door:'sul'}));}
const sf=(key,title,value,type='text',attrs='')=>'<label class="field">'+title+'<input data-cfg="'+key+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
function selectCfg(key,title,opts,value){return '<label class="field">'+title+'<select data-cfg="'+key+'">'+opts.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';}
const yesno=v=>v?'sim':'não';
function draftMarkup(){
 let t=draft.t,step=studioStep,isUnit=!!draftingUnit;
 let body='';let action=(a,title,ic,primary=false)=>btn('studio:'+a,title,ic,primary);
 if(step===1){body='<h2>Como é o seu prédio?</h2><p class="muted">Defina a estrutura que vai aparecer no espelho de vendas.</p><div class="qfields">'+sf('project','Nome do empreendimento',draft.project,'text','maxlength="80" placeholder="Ex.: Residencial Araucária"')+sf('name','Nome do prédio ou bloco',t.name,'text','maxlength="64"')+(!draft.existing?sf('copies','Quantos prédios com esta estrutura?',draft.copies,'number','min="1" max="32"'):'')+sf('floors','Quantos pavimentos?',t.levels.length,'number','min="1" max="60"')+sf('perFloor','Unidades por pavimento',t.levels[0],'number','min="1" max="24"')+sf('width','Largura da torre (m)',t.width,'number','min="3" max="150" step=".1"')+sf('depth','Profundidade (m)',t.depth,'number','min="3" max="150" step=".1"')+sf('pitch','Altura entre pisos (m)',t.pitch,'number','min="2" max="8" step=".05"')+sf('rate','Preço inicial por m² (R$)',t.rate,'number','min="1" max="1000000" step=".01"')+'</div><details><summary>Personalizar cada pavimento</summary><div class="qfields compact">'+t.levels.map((n,i)=>sf('level-'+i,(i+1)+'º pavimento',n,'number','min="1" max="24"')).join('')+'</div></details>';}
 if(step===1){body+='<details '+(t.shape==='livre'?'open':'')+'><summary>Formato da implantação</summary><div class="qfields">'+selectCfg('shape','Contorno da torre',[['retangular','Retangular'],['L','Em L'],['U','Em U'],['livre','Personalizado']],t.shape||'retangular')+'</div>'+(t.shape==='livre'?'<label class="field">Vértices X,Y em % da largura e profundidade<textarea data-cfg="outlineText">'+esc(draft.outlineText)+'</textarea></label><small>Separe os vértices por ponto e vírgula. O último se liga ao primeiro.</small>':'')+'</details>';}
 if(step===2){const r=t.rooms[draft.roomIndex]||t.rooms[0];body='<h2>Quais ambientes compõem '+(isUnit?'esta unidade':'a planta padrão')+'?</h2><p class="muted">A planta usa metros. Posições X e Y definem onde cada ambiente se encaixa.</p>';
 if(isUnit)body+=sf('label','Identificação da unidade',draft.label,'text','maxlength="32"');
 body+='<details '+(!isUnit&&!draft.existing?'open':'')+'><summary>Gerar distribuição por perguntas</summary><div class="qfields compact">'+sf('beds','Quantos quartos?',draft.beds,'number','min="0" max="12"')+sf('baths','Quantos banheiros?',draft.baths,'number','min="0" max="8"')+selectCfg('balcony','Incluir varanda?',[['sim','Sim'],['não','Não']],yesno(draft.balcony))+'</div>'+action('generate','Gerar distribuição','wand-sparkles')+'</details>';
 body+='<div class="roomtabs">'+t.rooms.map((r,i)=>'<button class="'+(i===draft.roomIndex?'on':'')+'" data-do="studio:room:'+i+'">'+esc(r.name||'Sem nome')+'</button>').join('')+'</div><div class="qfields">'+sf('r-name','Nome do ambiente',r.name,'text','maxlength="64"')+selectCfg('r-kind','Uso e mobiliário',Object.entries(ROOM_TYPES),r.kind)+sf('r-w','Largura (m)',r.w,'number','min="1" max="80" step=".01"')+sf('r-d','Comprimento (m)',r.d,'number','min="1" max="80" step=".01"')+sf('r-x','Posição X (m)',r.x,'number','min="-500" max="500" step=".01"')+sf('r-z','Posição Y (m)',r.z,'number','min="-500" max="500" step=".01"')+sf('r-color','Cor do piso',r.color,'color')+selectCfg('r-door','Parede com porta',['norte','sul','leste','oeste'].map(a=>[a,a]),r.door)+'</div><div class="rowactions">'+action('addroom','Adicionar ambiente','plus')+action('delroom','Remover','minus')+action('arrange','Organizar ambientes','layout-grid')+'</div>';}
 if(step===2){const r=t.rooms[draft.roomIndex],pieces=r.objects||[];body+='<details '+(draft.furnitureOpen?'open':'')+'><summary>Móveis e objetos personalizados ('+pieces.length+')</summary><p class="muted">Posicione cada peça pelas medidas a partir do canto do ambiente. Para mobiliar do zero, escolha Ambiente livre no campo Uso e mobiliário.</p>'+pieces.map((obj,i)=>'<section class="objectrow"><div class="qfields">'+sf('obj-'+i+'-name','Peça',obj.name,'text','maxlength="48"')+sf('obj-'+i+'-color','Acabamento',obj.color,'color')+['w','d','h','x','z'].map((f,j)=>sf('obj-'+i+'-'+f,['Largura (m)','Profundidade (m)','Altura (m)','X local (m)','Y local (m)'][j],obj[f],'number','min="'+(j<3?'.05':'0')+'" max="80" step=".01"')).join('')+'</div>'+action('delobj:'+i,'Remover peça','minus')+'</section>').join('')+'<div class="rowactions">'+action('addobj','Adicionar peça','plus')+'</div></details>';}
 if(step===3){body='<h2>'+(isUnit?'Conferir a unidade':'Qual será o acabamento?')+'</h2>';
 if(!isUnit)body+='<div class="qfields">'+sf('facade','Cor da fachada',t.facade,'color')+sf('trim','Cor dos detalhes',t.trim,'color')+selectCfg('roof','Cobertura',[['pergolado','Terraço com pergolado'],['laje','Laje plana'],['técnica','Casa de máquinas']],t.roof)+selectCfg('balconies','Sacadas na fachada?',[['sim','Sim'],['não','Não']],yesno(t.balconies))+'</div>';
 let m=roomMetrics(t.rooms);body+='<div class="review">'+itemLine('Empreendimento',esc(draft.project))+itemLine('Torre',esc(t.name))+(!isUnit&&!draft.existing?itemLine('Prédios a criar',draft.copies)+itemLine('Total de unidades a criar',draft.copies*t.levels.reduce((a,b)=>a+b,0)):'')+(isUnit?itemLine('Unidade',esc(draft.label)):itemLine('Pavimentos / unidades',t.levels.length+' / '+t.levels.reduce((a,b)=>a+b,0)))+itemLine('Ambientes da planta',t.rooms.length)+itemLine('Área dos ambientes',number(m.area)+' m²')+'</div>';
 if(!isUnit&&draft.existing)body+='<label class="checkline"><input type="checkbox" data-cfg="apply" '+(draft.apply?'checked':'')+'> Aplicar também às unidades com planta individual ou da versão anterior</label>';
 }
 let back=step>(isUnit?2:1)?action('back','Voltar','arrow-left'):currentDesign().towers.length?action('cancel','Cancelar','x'):'';
 return head(isUnit?'Personalizar unidade':'Configurar empreendimento',isUnit?unitAddress(unit(draftingUnit)):'Monte a torre e a planta a partir das suas respostas.')+
 '<div class="studio-grid"><section class="panel qpanel"><div class="steps">'+(isUnit?['Ambientes','Revisão']:['Estrutura','Ambientes','Acabamentos']).map((l,i)=>'<span class="'+((isUnit?i+2:i+1)===step?'on':'')+'">'+(i+1)+' · '+l+'</span>').join('')+'</div>'+body+'<div id="draftError" role="alert">'+esc(draft.error)+'</div><div class="spread qactions">'+back+action(step===3?'save':'next',step===3?(isUnit?'Salvar unidade':'Salvar empreendimento'):'Continuar',step===3?'check':'arrow-right',true)+'</div></section><section class="viewport studio-preview"><div class="spread previewbar"><strong>Prévia em 3D</strong>'+seg([['Torre','building-2'],['Planta','armchair']],studioView==='tower'?'Torre':'Planta','preview:')+'</div><div class="previewstage"><canvas id="draftCanvas" tabindex="0" aria-label="Prévia interativa do projeto"></canvas></div><div id="draftCaption" class="legend"></div></section></div>';
}
function configuration(){
 if(draft)return draftMarkup();
 const design=currentDesign();
 return head('Configurar empreendimento',titleProject(),'<div class="rowactions">'+(!shared?btn('studio:backup','Backup JSON do estudo','download'):'')+(!window.VERTICE_EMBED&&!shared&&!window.PRISMA_OFFLINE?'<a class="btn" href="privado.html">Abrir edição portátil</a>':'')+btn('studio:new','Adicionar prédio','plus',true)+'</div>')+
 '<div class="grid">'+design.towers.map(t=>'<section class="panel"><div class="product-icon">'+icon('building-2')+'</div><h2>'+esc(t.name)+'</h2><p class="location">'+t.levels.length+' pavimentos · '+t.levels.reduce((a,b)=>a+b,0)+' unidades</p><div class="rowactions">'+btn('studio:edit:'+t.key,'Personalizar prédio','sliders-horizontal')+btn('studio:open:'+t.key,'Abrir espelho','box')+'</div></section>').join('')+'</div>';
}
function previewDraft(){
 discardPreview();let el=$('#draftCanvas');if(!el||!draft)return;
 const t=draft.t,plan=studioView==='plan';let cfg={...t,legacy:false};
 previewScene=new ArchitecturalScene(el,plan?{plan:true,rooms:planGeometry(t.rooms),room:t.rooms[draft.roomIndex]?.name,select:n=>{let i=t.rooms.findIndex(r=>r.name===n);if(i>=0){draft.roomIndex=i;render();}}}:{tower:cfg,unit:id=>({id}),tint:()=> '#85b9b5'});
 $('#draftCaption').textContent=plan? t.rooms.length+' ambientes · '+number(roomMetrics(t.rooms).area)+' m²':t.levels.length+' pavimentos · '+t.levels.reduce((a,b)=>a+b,0)+' unidades · '+number(t.pitch*t.levels.length)+' m entre pisos acumulados';
}
function draftAction(act,arg){
 if(residentLogin)return;
 if(act==='backup')return backupPrivate();if(act==='new')return startDesign();if(act==='edit')return startDesign(Number(arg));if(act==='individual'){const u=unit(arg);return startDesign(towerNumber(u),u);}
 if(act==='open'){activeTower=Number(arg);draft=null;return go('Espelho 3D');}
 if(!draft)return;
 // Commit visible inputs even when a browser autofills a value without dispatching change.
 for(const el of document.querySelectorAll('.qpanel [data-cfg]')){
   if(el.type==='number'&&!el.validity.valid){if(act!=='cancel'&&act!=='back'){el.reportValidity();return;}continue;}
   const initial=el.type==='checkbox'?el.defaultChecked:el.tagName==='SELECT'?[...el.options].find(o=>o.defaultSelected)?.value:el.defaultValue;
   if((el.type==='checkbox'?el.checked:el.value)!==initial)draftField(el,false);
 }
 let t=draft.t;draft.error='';
 if(act==='cancel'){draft=null;return go('Espelho 3D');}
 if(act==='addobj'){let r=t.rooms[draft.roomIndex];r.objects??=[];if(r.objects.length>=25)return notify('Limite de 25 peças por ambiente.');r.objects.push({name:'Móvel '+(r.objects.length+1),w:.8,d:.5,h:.7,x:0,z:0,color:'#a57e5a'});draft.furnitureOpen=true;studioView='plan';}
 if(act==='delobj'){t.rooms[draft.roomIndex].objects.splice(Number(arg),1);draft.furnitureOpen=true;}
 if(act==='room')draft.roomIndex=Number(arg);
 if(act==='generate'){t.rooms=autoRooms(draft.beds,draft.baths,draft.balcony);draft.roomIndex=0;studioView='plan';}
 if(act==='arrange')t.rooms=arrangeRooms(t.rooms);
 if(act==='addroom'){if(t.rooms.length>=60)return notify('Limite de 60 ambientes.');let i=t.rooms.length+1;while(t.rooms.some(r=>r.name==='Ambiente '+i))i++;const z=Math.max(...t.rooms.map(r=>r.z+r.d));t.rooms.push({name:'Ambiente '+i,kind:'empty',w:3,d:3,x:0,z:round2(z),color:FINISH.empty,door:'sul'});draft.roomIndex=t.rooms.length-1;}
 if(act==='delroom'){if(t.rooms.length===1)return notify('Mantenha ao menos um ambiente.');t.rooms.splice(draft.roomIndex,1);draft.roomIndex=Math.min(draft.roomIndex,t.rooms.length-1);}
 if(act==='next'||act==='save'){let invalid=$('.qpanel input:invalid');if(invalid){invalid.reportValidity();return;}if(!draft.project.trim()||!t.name.trim())draft.error='Preencha o nome do empreendimento e da torre.';
 if(t.shape==='livre'&&!outlineValid(parseOutline(draft.outlineText)))draft.error='Use entre 3 e 24 vértices de 0 a 100%, sem cruzamentos.';
 if(studioStep>=2)draft.error=draft.error||roomError(t.rooms);if(draftingUnit&&!draft.label.trim())draft.error='Informe a identificação da unidade.';
 if(draft.error){$('#draftError').textContent=draft.error;return;}
 if(act==='next'){studioStep++;studioView=studioStep===2||draftingUnit?'plan':'tower';}
 else{try{if(draftingUnit){const u=unit(draftingUnit);if(db.units.some(v=>v.id!==u.id&&towerNumber(v)===towerNumber(u)&&unitLabel(v)===draft.label.trim()))throw Error('A identificação já existe nesta torre.');
 u.rooms=structuredClone(t.rooms);u.label=draft.label.trim();u.legacyPlan=false;Object.assign(u,roomMetrics(t.rooms));}
 else{let next=db;const copies=draft.existing?1:draft.copies;for(let i=0;i<copies;i++){const spec=structuredClone(t);spec.key=t.key+i;if(i)delete spec.verticeId;if(i)spec.name=t.name+' '+(i+1);next=buildTower(next,spec,draft.project,draft.apply);}db=next;}
 activeTower=t.key;chosen=draftingUnit||null;draft=null;view='Espelho 3D';filter=typ='';return finish('Projeto salvo. O espelho e a planta foram atualizados.');
 }catch(e){$('#draftError').textContent=e.message;return;}}}
 if(act==='back'){studioStep--;studioView=studioStep===2?'plan':'tower';}
 render();
}
function draftField(el,repaint=true){
 if(!draft)return;const k=el.dataset.cfg,t=draft.t,r=t.rooms[draft.roomIndex],v=el.value;
 if(el.type==='number'&&(!v||!el.validity.valid))return;
 if(k==='shape'){t.shape=v;if(v!=='livre'){t.outline=structuredClone(footprints[v]);draft.outlineText=t.outline.map(p=>p.join(',')).join('; ');}else t.outline=parseOutline(draft.outlineText);if(repaint){render();return;}}
 else if(k==='outlineText'){draft.outlineText=v;const points=parseOutline(v);if(outlineValid(points))t.outline=points;}
 else if(k.startsWith('obj-')){let [,i,f]=k.split('-');r.objects[i][f]=['w','d','h','x','z'].includes(f)?Number(v):v;}
 else if(k.startsWith('r-')){const f=k.slice(2);r[f]=['w','d','x','z'].includes(f)?Number(v):v;}
 else if(k.startsWith('level-'))t.levels[Number(k.slice(6))]=Number(v);
 else if(k==='floors'){t.levels=Array.from({length:Number(v)},(_,i)=>t.levels[i]??t.levels[0]);}
 else if(k==='perFloor')t.levels=t.levels.map(()=>Number(v));
 else if(k==='project'||k==='label')draft[k]=v;
 else if(k==='beds'||k==='baths'||k==='copies')draft[k]=Number(v);
 else if(k==='balcony')draft.balcony=v==='sim';
 else if(k==='apply')draft.apply=el.checked;
 else if(k==='balconies')t.balconies=v==='sim';
 else t[k]=['width','depth','pitch','rate'].includes(k)?Number(v):v;
 if(!repaint)return;
 if(k==='floors'||k==='perFloor'){const detail=el.closest('.qpanel').querySelector('details .qfields');if(detail)detail.innerHTML=t.levels.map((n,i)=>sf('level-'+i,(i+1)+'º pavimento',n,'number','min="1" max="24"')).join('');}previewDraft();
}
document.addEventListener('change',e=>{if(e.target.dataset.cfg)draftField(e.target);});

document.addEventListener('input',e=>{if(e.target.dataset.cfg&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox')draftField(e.target);});
async function backupPrivate(){if(window.VERTICE_EMBED){parent.postMessage({type:'vertice-studio:export',channel:window.VERTICE_CHANNEL},location.origin);return;}
 try{
 let html;
 if(window.PRISMA_OFFLINE){
 const clone=document.documentElement.cloneNode(true);clone.querySelectorAll('[data-backup]').forEach(n=>n.remove());
 const body=clone.querySelector('body');const engine=body.querySelectorAll('script');const scripts=Array.from(engine,n=>n.outerHTML).join('');
 body.removeAttribute('class');body.innerHTML='<div id="shell"><aside id="side"></aside><div id="workspace"><header id="top"></header><main id="main"></main></div></div><dialog id="modal"></dialog><div id="toast" role="status"></div>'+scripts;
 html='<!DOCTYPE html>'+clone.outerHTML;
 }else{const res=await fetch('privado.html',{cache:'no-store'});if(!res.ok)throw Error();html=await res.text();}
 const payload=JSON.stringify(db).replace(/</g,'\\u003c'),id='prisma.copia.'+key();
 const header='<script data-backup>window.PRISMA_STORE_KEY='+JSON.stringify(id)+';window.PRISMA_BACKUP='+payload+';<\/script>';
 html=html.replace('</head>',()=>header+'</head>');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.href=url;a.download='Prisma-Privado-'+new Date().toISOString().slice(0,10)+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Cópia com o projeto e seus registros preparada.');
 }catch{notify('Não foi possível gerar a cópia privada.');}
}
