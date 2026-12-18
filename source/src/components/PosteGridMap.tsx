'use client';
import { useEffect, useRef, useState } from 'react';
import { Maximize, Ruler, Download } from 'lucide-react';
import { xaximLayers } from '@/lib/municipal';
import type { Scenario, Point } from '@/lib/types';
import { number } from '@/lib/types';
import { projection, validatePolygon } from '@/lib/geometry';
import { rasterUrl, publicMapUrl } from '@/lib/map-sources';
import { downloadDataURL } from '@/lib/exports';
import { mapGeometry } from '@/lib/map-geometry';
import {detailedMapLayer} from '@/lib/detailed-map';
import { syncStudyLayers, studyLayersReady, frameStudyInitially } from '@/lib/map-study-layers';
// The original PosteGrid libraries are local UMD assets; this is their integration boundary.
declare global { interface Window { maplibregl: any; pmtiles: any; basemaps: any; PosteGridRangeSource: any; } }
let libraries: Promise<void> | null = null;
function load() {
  if (libraries) return libraries;
  libraries = (async () => {
    const cssReady = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLLinkElement>('[data-postegrid-css]');
      if (existing?.sheet) return resolve();
      const css = existing ?? document.createElement('link');
      css.addEventListener('load', () => resolve(), { once: true });
      css.addEventListener('error', () => reject(Error('Não foi possível carregar os estilos do mapa.')), { once: true });
      if (!existing) { css.rel = 'stylesheet'; css.href = './vendor/postegrid/maplibre-gl.css'; css.dataset.postegridCss = '1'; document.head.appendChild(css); }
    });
    for (const [file, global] of [['maplibre-gl.js', 'maplibregl'], ['pmtiles.js', 'pmtiles'], ['basemaps.js', 'basemaps'], ['range-source.js', 'PosteGridRangeSource']]) {
      if ((window as unknown as Record<string, unknown>)[global]) continue;
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script'); script.src = './vendor/postegrid/' + file;
        script.onload = () => resolve(); script.onerror = () => { script.remove(); reject(Error('Não foi possível carregar o motor do mapa.')); };
        document.head.appendChild(script);
      });
    }
    await cssReady;
  })().catch(error => { libraries = null; throw error; });
  return libraries;
}
export default function PosteGridMap({ s, onPoints, onMessage, draw, onDrawEnd, context=false, extrude=false, onTowerMove, municipalView, modelPoints=[], onModelPoint, onModelMove }: {
  modelPoints?:Point[]; onModelPoint?:(point:Point)=>void; onModelMove?:(id:string,point:Point)=>void;
  s: Scenario; onPoints: (p: Point[]) => void; onMessage: (s: string) => void; draw: boolean; onDrawEnd: () => void; context?:boolean;extrude?:boolean;onTowerMove?:(id:string,p:Point)=>void;municipalView?:{id:string;name?:string;publicBoundary?:string|Record<string,unknown>;extent?:[[number,number],[number,number]];center:[number,number];layers:string[];orthophoto:boolean;opacity:number;onPoint:(lon:number,lat:number)=>void;selection?:{type:'FeatureCollection';features:{type:'Feature';properties:Record<string,unknown>;geometry:{type:'Polygon';coordinates:number[][][]}}[]}|null};
}) {
  const [detailed,setDetailed]=useState(true),[approvedMap,setApprovedMap]=useState('');
  const savedCamera=useRef<{origin:string;center:[number,number];zoom:number;pitch:number;bearing:number}|null>(null);
  const detailedRuntime=useRef<ReturnType<typeof detailedMapLayer>|null>(null);
  const host = useRef<HTMLDivElement>(null), map = useRef<any>(null), markers = useRef<any[]>([]);
  const [status, setStatus] = useState('Carregando mapa…'), [attempt, setAttempt] = useState(0), [localBase, setBase] = useState('postegrid');
  const base=municipalView?'osm':context?s.mapContext?.base??'postegrid':localBase,config=municipalView?undefined:s.mapContext;const sourceSignature=JSON.stringify(municipalView?{id:municipalView.id,boundary:!!municipalView.publicBoundary}:context?config:null);
  const approvalKey=JSON.stringify({base,url:config?.url,enabled:config?.enabled,layer:config?.layer,satellite:config?.satelliteUrl,city:municipalView?.id});
  const approved=base==='neutral'&&!config?.enabled||approvedMap===approvalKey;
  const [queryInfo,setQueryInfo]=useState('');
  const [draft, setDraft] = useState<Point[]>([]), [dimensions, setDimensions] = useState(true), [expanded,setExpanded] = useState(false);
  useEffect(()=>{if(!expanded)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[expanded]);
  const latest = useRef({ s, onPoints, onMessage, draw, onDrawEnd, draft, dimensions, extrude, detailed, onTowerMove,municipalView,modelPoints,onModelPoint,onModelMove });
  latest.current = { s, onPoints, onMessage, draw, onDrawEnd, draft, dimensions, extrude, detailed, onTowerMove,municipalView,modelPoints,onModelPoint,onModelMove };
  const synchronize = useRef<() => void>(() => {}),queryController=useRef<AbortController|null>(null);
  useEffect(() => { if (!draw) setDraft([]); }, [draw]);
  function finish() {
    const state = latest.current, error = validatePolygon(state.draft);
    if (error) return state.onMessage(error);
    state.onPoints(state.draft); setDraft([]); state.onDrawEnd();
  }
  function fitStudy(animate = true) {
    const m = map.current; if (!m || !host.current) return;
    m.resize();
    const height = host.current.clientHeight;
    const top = Math.min(95, height * .23), bottom = Math.min(115, height * .27);
    m.fitBounds(mapGeometry(latest.current.s).extent, { padding: { top, bottom, left: 45, right: 45 }, maxZoom: 20, duration: animate ? 450 : 0 });
  }
  synchronize.current = () => {
    const m = map.current; if (!m) return;
    const state = latest.current, geometry = mapGeometry(state.s), project = projection(state.s.terrain.origin);
    // Install after style.load, and retry on idle if tile loading postponed style readiness.
    try {
      syncStudyLayers(m, geometry.data, state.extrude&&!state.detailed);
      if(state.extrude&&!m.getLayer('vertice-detailed-model')){const runtime=detailedMapLayer(state.s,window.maplibregl.MercatorCoordinate,message=>{setDetailed(false);state.onMessage(message)});detailedRuntime.current=runtime;m.addLayer(runtime.layer)}
      detailedRuntime.current?.update(state.s,state.detailed,state.extrude);
    } catch { /* Retry incomplete study installation on idle or style.load. */ }
    try {
      const city=state.municipalView;if(city?.publicBoundary){const id='regional-boundary';if(!m.getSource(id)){m.addSource(id,{type:'geojson',data:city.publicBoundary,attribution:'© IBGE · referência territorial simplificada'});m.addLayer({id,type:'line',source:id,paint:{'line-color':'#b56bd9','line-width':2}},'study-fill')}m.setLayoutProperty(id,'visibility',city.layers.includes('boundary')?'visible':'none');m.setPaintProperty(id,'line-opacity',city.opacity)}if(city?.id==='chapeco'){for(const key of ['limite','macrozona']){const id='chapeco-'+key;if(!m.getSource(id)){m.addSource(id,{type:'geojson',data:'./data/chapeco/'+key+'.geojson',attribution:'© Prefeitura de Chapecó · arquivos públicos KMZ · consulta 16/10/2026'});m.addLayer({id,type:'line',source:id,paint:{'line-color':key==='limite'?'#b56bd9':'#3ba89a','line-width':2}},'study-fill')}m.setLayoutProperty(id,'visibility',city.layers.includes(key)?'visible':'none');m.setPaintProperty(id,'line-opacity',city.opacity)}}if(city?.id==='xaxim'){const ids=city.orthophoto?['ortho',...city.layers]:city.layers;for(const layer of xaximLayers){const id='city-'+layer.id;if(m.getLayer(id)){m.setLayoutProperty(id,'visibility',ids.includes(layer.id)?'visible':'none');m.setPaintProperty(id,'raster-opacity',layer.id==='ortho'?1:city.opacity)}else if(ids.includes(layer.id)){m.addSource(id,{type:'raster',tiles:[new URL('.',location.href).href+'api/municipal?city=xaxim&action=tile&layer='+layer.id+'&z={z}&x={x}&y={y}'],tileSize:256,maxzoom:21,attribution:'© Prefeitura de Xaxim · CTMGEO · ortofoto 2021'});m.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':layer.id==='ortho'?1:city.opacity}},m.getLayer('study-fill')?'study-fill':undefined)}}for(const layerId of ['ortho','urban','municipal','zoning','contours','blocks','lots']){if(m.getLayer('city-'+layerId))m.moveLayer('city-'+layerId,'study-fill')}const data=city.selection??{type:'FeatureCollection',features:[]};if(m.getSource('city-selection'))m.getSource('city-selection').setData(data);else{m.addSource('city-selection',{type:'geojson',data});m.addLayer({id:'city-selected-fill',type:'fill',source:'city-selection',paint:{'fill-color':'#ef924a','fill-opacity':.3}});m.addLayer({id:'city-selected-line',type:'line',source:'city-selection',paint:{'line-color':'#ffb152','line-width':4}})}}
      const extraDraft={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:state.modelPoints.map(project.toGeo)}};
      if(m.getSource('model-draft'))m.getSource('model-draft').setData(extraDraft);else{m.addSource('model-draft',{type:'geojson',data:extraDraft});m.addLayer({id:'model-draft-line',type:'line',source:'model-draft',paint:{'line-color':'#459bed','line-width':3,'line-dasharray':[2,1]}})}
      const draftData = { type: 'FeatureCollection', features: state.draw && state.draft.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: state.draft.map(project.toGeo) } }] : [] };
      if (m.getSource('draft')) m.getSource('draft').setData(draftData);
      else { m.addSource('draft', { type: 'geojson', data: draftData }); m.addLayer({ id: 'draft-line', type: 'line', source: 'draft', paint: { 'line-color': '#e57d42', 'line-width': 3 } }); }
    } catch { /* A style transition retries installation on the next style.load/idle. */ }
    // HTML labels do not depend on the provider's glyph server.
    markers.current.forEach(marker => marker.remove()); markers.current = [];
    if (state.dimensions && !state.draw) {
      for (const label of geometry.labels) {
        const el = document.createElement('div'); el.className = 'map-dimension ' + label.kind;
        const title = document.createElement('strong'); title.textContent = label.title; el.appendChild(title);
        if (label.detail) { const detail = document.createElement('span'); detail.textContent = label.detail; el.appendChild(detail); }
        const tower=label.kind==='tower'?state.s.building.towers.find(t=>t.name===label.title):null;const marker=new window.maplibregl.Marker({element:el,anchor:'center',draggable:!!(tower&&(context||state.municipalView)&&state.onTowerMove&&!state.onModelPoint)}).setLngLat(label.position).addTo(m);if(tower)marker.on('dragend',()=>{const ll=marker.getLngLat();latest.current.onTowerMove?.(tower.id,projection(latest.current.s.terrain.origin).toLocal(ll.lng,ll.lat))});markers.current.push(marker);
      }
    }
    for(const model of state.s.mapModels??[]){if(!model.visible)continue;const el=document.createElement('div');el.className='map-dimension map-model-label';el.textContent=model.name;const marker=new window.maplibregl.Marker({element:el,anchor:'center',draggable:!!state.onModelMove&&!state.onModelPoint}).setLngLat(project.toGeo(model)).addTo(m);marker.on('dragend',()=>{const ll=marker.getLngLat();latest.current.onModelMove?.(model.id,projection(latest.current.s.terrain.origin).toLocal(ll.lng,ll.lat))});markers.current.push(marker)}
    const points = state.draw ? state.draft : state.s.terrain.points;
    points.forEach((point, i) => {
      const el = document.createElement('button'); el.className = 'map-vertex'; el.textContent = String(i + 1);
      el.title = state.draw && i === 0 ? 'Clique para fechar o terreno' : 'Arraste para mover · botão direito para excluir';
      const marker = new window.maplibregl.Marker({ element: el, draggable: !state.draw&&!state.onModelPoint }).setLngLat(project.toGeo(point)).addTo(m);
      el.addEventListener('click', e => { e.stopPropagation(); if (latest.current.draw && i === 0) finish(); });
      el.addEventListener('contextmenu', e => { e.preventDefault(); const next = latest.current; if (!next.draw && next.s.terrain.points.length > 3) next.onPoints(next.s.terrain.points.filter((_, index) => index !== i)); });
      marker.on('dragend', () => { const ll = marker.getLngLat(), next = latest.current, points = [...next.s.terrain.points]; points[i] = projection(next.s.terrain.origin).toLocal(ll.lng, ll.lat); next.onPoints(points); });
      markers.current.push(marker);
    });
  };
  useEffect(() => {
    if(!approved)return;
    let cancelled = false, instance: any, observer: ResizeObserver | undefined, fitted = false, failed=false;
    setStatus('Carregando mapa…');
    (async () => {
      await load(); if (cancelled || !host.current) return;
      const M = window.maplibregl, P = window.pmtiles;
      const originKey=JSON.stringify(s.terrain.origin),camera=savedCamera.current?.origin===originKey?savedCamera.current:null;
      instance = new M.Map({interactive:true,dragPan:true,dragRotate:true,touchZoomRotate:true,keyboard:true, container: host.current, style: { version: 8, sources: {}, layers: [{ id: 'empty', type: 'background', paint: { 'background-color': '#e9e8df' } }] }, center: frameStudyInitially(municipalView)?[s.terrain.origin.lon, s.terrain.origin.lat]:municipalView!.center, zoom:municipalView?(municipalView.id.startsWith('br-')?12:16):17, maxZoom: 21, pitch:extrude?55:0, bearing:extrude?-25:0, maxPitch:75, preserveDrawingBuffer:true, attributionControl: true, ...(camera?{center:camera.center,zoom:camera.zoom,pitch:camera.pitch,bearing:camera.bearing}:{}) });
      map.current = instance;
      instance.dragPan.enable();instance.touchZoomRotate.enable();
      instance.on('movestart',()=>host.current?.classList.add('map-moving'));instance.on('moveend',()=>host.current?.classList.remove('map-moving'));
      instance.addControl(new M.NavigationControl({ visualizePitch: true }), 'top-right');
      instance.addControl(new M.ScaleControl({ unit: 'metric', maxWidth: 100 }), 'bottom-left');
      const install = () => { if (!cancelled) synchronize.current(); };
      instance.on('style.load', install);
      instance.on('load', () => { install();if(!camera&&municipalView?.extent)instance.fitBounds(municipalView.extent,{padding:45,duration:0});else if(!camera&&frameStudyInitially(municipalView))fitStudy(false);fitted = true; });
      instance.on('idle', () => {
        if (cancelled) return;
        if (!studyLayersReady(instance)) install();
        const node = host.current;
        if (!failed && node && node.clientWidth > 0 && node.clientHeight > 0 && instance.getSource('study'))
          setStatus((base === 'postegrid'||base === 'osm') ? (municipalView?(municipalView.name?municipalView.name+' · mapa de referência':municipalView.id==='chapeco'?'Chapecó · referências públicas da prefeitura':'Mapa de Xaxim · clique para consultar lote'):'Mapa carregado · terreno e torres em escala') : base==='satellite'?'Satélite · volumetria conceitual em escala':'Base neutra · terreno e torres em escala');
      });
      instance.on('click', (e: any) => {if(latest.current.onModelPoint){latest.current.onModelPoint(projection(latest.current.s.terrain.origin).toLocal(e.lngLat.lng,e.lngLat.lat));return;}if(latest.current.municipalView&&!latest.current.draw){latest.current.municipalView.onPoint(e.lngLat.lng,e.lngLat.lat);return;} if(!latest.current.draw){if(context){const coordinate='Ponto: '+e.lngLat.lat.toFixed(6)+', '+e.lngLat.lng.toFixed(6);setQueryInfo(coordinate);if(config?.enabled&&config.kind==='wms'&&config.layer){if(!confirm('Consultar atributos WMS na fonte '+config.url+' para o ponto selecionado? Serviço público ou conforme contrato do provedor; nenhum envio de mensagem.'))return;try{publicMapUrl(config.url);const u=new URL(config.url);for(const k of [...u.searchParams.keys()])if(['service','version','request','layers','query_layers','srs','crs','bbox','width','height','x','y','info_format','feature_count'].includes(k.toLowerCase()))u.searchParams.delete(k);const x=e.lngLat.lng*20037508.342789244/180,y=Math.log(Math.tan((90+e.lngLat.lat)*Math.PI/360))*20037508.342789244/Math.PI;for(const [k,v] of Object.entries({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetFeatureInfo',LAYERS:config.layer,QUERY_LAYERS:config.layer,SRS:'EPSG:3857',BBOX:[x-50,y-50,x+50,y+50].join(','),WIDTH:'101',HEIGHT:'101',X:'50',Y:'50',INFO_FORMAT:'application/json',FEATURE_COUNT:'3'}))u.searchParams.set(k,v);queryController.current?.abort();const controller=new AbortController();queryController.current=controller;fetch(u,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]),credentials:'omit',referrerPolicy:'no-referrer'}).then(async r=>{if(!r.ok)throw Error('HTTP '+r.status);const text=await r.text();if(text.length>100000)throw Error('Resposta muito grande');const data=JSON.parse(text),features=data.features??[];if(!cancelled)setQueryInfo(coordinate+'\n'+(features.length?JSON.stringify(features.map((f:any)=>f.properties),null,2):'Nenhum lote retornado neste ponto.'))}).catch(()=>{if(!cancelled&&!controller.signal.aborted)setQueryInfo(coordinate+'\nA fonte não oferece GetFeatureInfo JSON ou bloqueou CORS. Consulte o geoportal oficial.')})}catch{setQueryInfo(coordinate+' · fonte inválida.')}}}return;} const p = projection(latest.current.s.terrain.origin).toLocal(e.lngLat.lng, e.lngLat.lat); setDraft(points => [...points, p]); });
      instance.on('error', (event: { error?: Error }) => { if (!cancelled){failed=true;setStatus('Falha na base: ' + (event.error?.message ?? 'tente recarregar o mapa.'));} });
      observer = new ResizeObserver(() => { if (!cancelled) { instance.resize(); if (!fitted && host.current?.clientHeight) {if(!camera&&frameStudyInitially(municipalView))fitStudy(false);fitted = true; } } });
      observer.observe(host.current);
      if(!camera&&frameStudyInitially(municipalView))fitStudy(false);
      function municipal(){if(!context||!config?.enabled||!config.url||instance.getSource('municipal'))return;const tiles=rasterUrl(config.url,config.kind,config.layer);instance.addSource('municipal',{type:'raster',tiles:[tiles],tileSize:256,attribution:(config.attribution||config.municipality||'Fonte municipal informada pelo usuário').replace(/[<>&"]/g,'')});instance.addLayer({id:'municipal-overlay',type:'raster',source:'municipal',paint:{'raster-opacity':config.opacity}},instance.getLayer('study-fill')?'study-fill':undefined);}
      instance.on('style.load',()=>{try{municipal()}catch(error){setStatus((error as Error).message)}});
      if(base==='osm'){instance.setStyle({version:8,sources:{'brasil-osm':{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}},layers:[{id:'brasil-base',type:'raster',source:'brasil-osm'}]});setStatus('Brasil · OpenStreetMap');return;}
      if(base==='satellite'){if(!config?.satelliteUrl)throw Error('Configure uma fonte de satélite no painel.');const tiles=rasterUrl(config.satelliteUrl,'xyz');instance.setStyle({version:8,sources:{satellite:{type:'raster',tiles:[tiles],tileSize:256,maxzoom:19,attribution:(config.satelliteAttribution||'Fonte informada pelo usuário').replace(/[<>&"]/g,'')}},layers:[{id:'satellite-base',type:'raster',source:'satellite'}]});return;}
      if (base === 'neutral') { municipal();setStatus('Base neutra · sem cartografia'); return; }
      const url = 'https://mapa.alexandrepicinato.com.br/pmtiles.php', protocol = new P.Protocol({ metadata: true });
      M.addProtocol('pmtiles', protocol.tile);
      const source = new window.PosteGridRangeSource(url, { proxyUrl: './api/map-tiles', transport: 'proxy' }), archive = new P.PMTiles(source);
      protocol.add(archive);
      const header = await archive.getHeader(); if (cancelled) return;
      const vector = header.tileType === P.TileType.Mvt || header.tileType === P.TileType.Mlt;
      instance.setStyle(vector ? { version: 8, glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf', sprite: 'https://protomaps.github.io/basemaps-assets/sprites/v4/light', sources: { protomaps: { type: 'vector', url: 'pmtiles://' + url, attribution: '© OpenStreetMap contributors · Protomaps' } }, layers: window.basemaps.layers('protomaps', window.basemaps.LIGHT, { lang: 'pt' }) } : { version: 8, sources: { tiles: { type: 'raster', url: 'pmtiles://' + url, tileSize: 256, attribution: '© OpenStreetMap contributors · Protomaps' } }, layers: [{ id: 'base', type: 'raster', source: 'tiles' }] });
      setStatus('Carregando cartografia…');
    })().catch(error => { if (!cancelled) setStatus(error.message + ' O desenho continua disponível na grade.'); });
    return () => { if(instance){const c=instance.getCenter();savedCamera.current={origin:JSON.stringify(s.terrain.origin),center:[c.lng,c.lat],zoom:instance.getZoom(),pitch:instance.getPitch(),bearing:instance.getBearing()};}cancelled = true; queryController.current?.abort();observer?.disconnect(); markers.current.forEach(marker => marker.remove()); markers.current = []; instance?.remove(); map.current = null;detailedRuntime.current=null; };
    // Origin changes create a new map; ordinary geometry edits preserve its camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.terrain.origin.lat, s.terrain.origin.lon, attempt, base, sourceSignature,approved]);
  useEffect(() => { synchronize.current(); }, [s, draw, draft, dimensions, onPoints, extrude,detailed,municipalView,modelPoints,onModelPoint,onModelMove]);
  useEffect(()=>{map.current?.easeTo({pitch:extrude?55:0,duration:500})},[extrude]);
  const geometry = mapGeometry(s);
  return <div className={"map-wrap"+(expanded?" map-expanded":"")+(onModelPoint?" model-drawing":"")} role={expanded?"region":undefined} aria-label={expanded?"Mapa em tela cheia":undefined}>
    {!approved&&<div className="map-consent"><section><h2>Ativar mapa externo</h2><p>Serão solicitados mapas da área visível e das áreas para as quais você navegar nesta visualização.</p><p>Fonte: {base==='osm'||municipalView?'OpenStreetMap':base==='satellite'?(config?.satelliteUrl||'Satélite configurado'):base==='postegrid'?'PosteGrid / Protomaps':'Base neutra'}{config?.enabled?' + camada '+config.url:''}{municipalView?.id==='xaxim'?' + camadas públicas CTMGEO / Xaxim':''}</p><p>Dados: posição e área consultada, endereço IP e cabeçalhos do navegador. Custo: fontes públicas sem tarifa configurada no Vértice; serviços próprios seguem seu contrato.</p><button className="button primary" onClick={()=>setApprovedMap(approvalKey)}>Autorizar esta visualização</button></section></div>}
    {/* Inline dimensions outrank MapLibre's late-loaded position:relative rule. */}
    <div ref={host} className="map-host" data-map-container style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    {!context&&!municipalView&&<select aria-label="Camada de mapa" className="map-layer" value={base} onChange={e => setBase(e.target.value)}><option value="postegrid">PosteGrid · padrão</option><option value="osm">OpenStreetMap · alternativa</option><option value="neutral">Base neutra</option></select>}
    <div className="map-view-actions">{extrude&&<button aria-pressed={detailed} onClick={()=>setDetailed(v=>!v)}>{detailed?'Modelo detalhado':'Volumetria simples'}</button>}<button aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}><Maximize size={13}/>{expanded?'Sair da tela cheia':'Tela cheia'}</button>{municipalView&&<button onClick={()=>municipalView.extent?map.current?.fitBounds(municipalView.extent,{padding:45,duration:450}):map.current?.flyTo({center:municipalView.center,zoom:17})}>{municipalView.name?'Ver '+municipalView.name:'Centro de '+(municipalView.id==='chapeco'?'Chapecó':'Xaxim')}</button>}<button title="Baixar mapa e simulação em PNG" onClick={()=>{try{const m=map.current;if(!m)throw Error("Mapa ainda não carregou.");m.triggerRepaint();const canvas=document.createElement("canvas"),source=m.getCanvas();canvas.width=source.width;canvas.height=source.height;const ctx=canvas.getContext("2d")!;ctx.drawImage(source,0,0);ctx.fillStyle="#fff";ctx.fillRect(0,canvas.height-45,canvas.width,45);ctx.fillStyle="#333";ctx.font="13px Arial";ctx.fillText("Vértice · simulação conceitual · "+(municipalView?(municipalView.publicBoundary?'© IBGE · limite municipal simplificado':municipalView.id==='chapeco'?'© Prefeitura de Chapecó · limites públicos':'© Prefeitura de Xaxim / CTMGEO · ortofoto 2021'):config?.satelliteAttribution||"© OpenStreetMap / base selecionada")+" · "+(config?.enabled?config.attribution:""),12,canvas.height-17);downloadDataURL(canvas.toDataURL("image/png"),"vertice-contexto.png")}catch{onMessage("Não foi possível capturar. A fonte externa precisa autorizar CORS e exportação.")}}}><Download size={13}/>PNG</button><button onClick={() => fitStudy()} title="Enquadrar terreno e empreendimento"><Maximize size={13} />{municipalView?'Ver empreendimento':'Enquadrar'}</button><button onClick={() => setDimensions(value => !value)} aria-pressed={dimensions} className={dimensions ? 'active' : ''}><Ruler size={13} />Cotas</button></div>
    <div className="map-area-summary"><span>TERRENO<strong>{number(geometry.terrainArea, 1)} m²</strong></span><span>PROJEÇÃO COM VARANDAS<strong>{number(geometry.projectionArea, 1)} m²</strong></span><span>CONJUNTO<strong>{s.building.towers.length} torres · {s.building.floors} pav.</strong></span></div>
    {queryInfo&&<div className="map-coordinate-info">{queryInfo}<button aria-label="Fechar consulta" onClick={()=>setQueryInfo('')}>×</button></div>}
    {(context||municipalView)&&<div className="map-simulation-label">{extrude&&detailed?'MODELO DO ESTUDO · mesma geometria do estúdio':'VISTA CONCEITUAL'} · terreno plano · sem fotogrametria do entorno</div>}
    <div className="map-status"><span className="status-light" />{status}<button title="Recarregar base cartográfica" onClick={() => setAttempt(value => value + 1)}>↻</button></div>
    {draw && <div className="drawing-bar">{draft.length} vértices <button onClick={finish}>Fechar terreno</button><button onClick={() => { setDraft([]); onDrawEnd(); }}>Cancelar</button></div>}
  </div>;
}
