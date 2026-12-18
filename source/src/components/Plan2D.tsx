'use client';
import { useRef, useState, useEffect } from 'react';
import type { Scenario, Point, Drawing } from '@/lib/types';
import { bounds, envelope, footprint, distance, rectangle, units, garagePolygon, validatePolygon } from '@/lib/geometry';
import { snapPoint, openingAt } from '@/lib/drawing';
import { number } from '@/lib/types';
export type PlanMode = 'terrain' | 'implantation' | 'apartments' | 'parking';
export default function Plan2D({ s, mode, draw, onDrawEnd, onPoints, onUnitMove, onParkingMove, selected, onSelect, floor, onMessage, towerIndex = 0, drawingTool = 'select', onDrawing, onDrawingMove, snap=true, roomName='Ambiente' }: {
    s: Scenario;
    mode: PlanMode;
    draw: boolean;
    onDrawEnd: () => void;
    onPoints: (p: Point[]) => void;
    onUnitMove: (id: string, p: Point) => void;
    onParkingMove: (id: string, p: Point) => void;
    selected: string | null;
    onSelect: (id: string) => void;
    floor: number;
    onMessage: (s: string) => void;
    towerIndex?: number;
    drawingTool?: string;
    onDrawing?: (d: Drawing) => void;
    onDrawingMove?:(id:string,p:Point)=>void;
    snap?:boolean;roomName?:string;
}) {
    const [zoom,setZoom]=useState(1),[anchor,setAnchor]=useState<Point|null>(null);
    useEffect(()=>{setAnchor(null);sketch.current=null;setSketchEnd(null)},[drawingTool,floor,towerIndex]);
    useEffect(()=>setZoom(1),[mode,towerIndex]);
    const sketch = useRef<Point | null>(null), [sketchEnd, setSketchEnd] = useState<Point | null>(null);
    const svg = useRef<SVGSVGElement>(null), [draft, setDraft] = useState<Point[]>([]), [preview, setPreview] = useState<Point[] | null>(null), [moving, setMoving] = useState<{
        id: string;
        p: Point;
    } | null>(null), drag = useRef<{
        kind: string;
        index?: number;
        id?: string;
        start: Point;
        base: Point;
    } | null>(null);
    const b = s.building, t = b.towers[towerIndex] ?? b.towers[0];
    const points = preview ?? s.terrain.points, env = envelope(s);
    const frame = mode === 'apartments' ? rectangle(0, 0, t.width + 6, t.depth + b.balcony * 2 + 6) : points;
    const bb = bounds(frame), pad = mode === 'apartments' ? 2 : 9, vb = { x: (bb.minX+bb.maxX)/2-(bb.maxX-bb.minX+pad*2)/zoom/2, y: -(bb.minY+bb.maxY)/2-(bb.maxY-bb.minY+pad*2)/zoom/2, w: (bb.maxX - bb.minX + pad * 2)/zoom, h: (bb.maxY - bb.minY + pad * 2)/zoom };
    const loc = (e: {
        clientX: number;
        clientY: number;
    }) => { const p = svg.current!.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.current!.getScreenCTM()!.inverse()); return { x: Math.round(q.x * 100) / 100, y: Math.round(-q.y * 100) / 100 }; };
    useEffect(()=>{if(!draw)setDraft([])},[draw]);
    const poly = (p: Point[]) => p.map(v => `${v.x},${-v.y}`).join(' ');
    const finish = () => { const e = validatePolygon(draft); if (e) {
        onMessage(e);
        return;
    } onPoints(draft); setDraft([]); onDrawEnd(); };
    const start = (e: React.PointerEvent, kind: string, base: Point, index?: number, id?: string) => { if (draw || drawingTool !== 'select')
        return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { kind, index, id, start: loc(e), base }; };
    const move = (e: React.PointerEvent) => { const d = drag.current; if (!d)
        return; const p = loc(e), next = { x: d.base.x + p.x - d.start.x, y: d.base.y + p.y - d.start.y }; if (d.kind === 'point')
        setPreview(points.map((v, i) => i === d.index ? next : v));
    else
        setMoving({ id: d.id!, p: next }); };
    const end = () => { const d = drag.current; if (!d)
        return; if (d.kind === 'point' && preview)
        onPoints(preview); if (moving) {
        if (d.kind === 'unit')
            onUnitMove(moving.id, moving.p);
        else if(d.kind==='drawing')onDrawingMove?.(moving.id,moving.p);
        else onParkingMove(moving.id, moving.p);
    } setPreview(null); setMoving(null); drag.current = null; };
    return <div className="plan-wrap"><svg id="main-plan" ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} onWheel={e=>setZoom(z=>Math.max(.5,Math.min(6,z*(e.deltaY<0?1.1:.9))))} role="img" aria-label={mode === 'apartments' ? 'Planta conceitual do pavimento' : 'Editor métrico do terreno'} onPointerMove={e => { if (anchor) {const p=loc(e);setSketchEnd(snap?snapPoint(p,b.drawings,anchor):p)}else move(e)}} onPointerUp={end} onPointerCancel={()=>{end();setAnchor(null);sketch.current=null;setSketchEnd(null)}} onClick={e => { if(draw){setDraft([...draft,loc(e)]);return}if(mode!=='apartments'||drawingTool==='select'||!onDrawing)return;const raw=loc(e),p=snap?snapPoint(raw,b.drawings,anchor??undefined):raw;if(drawingTool==='door'||drawingTool==='window'){try{onDrawing(openingAt(raw,drawingTool,b.drawings,floor,t.id))}catch(error){onMessage((error as Error).message)}return}if(drawingTool==='text'){const label=window.prompt('Texto da anotação:','Anotação');if(label)onDrawing({id:crypto.randomUUID(),type:'text',x:p.x,y:p.y,x2:p.x,y2:p.y,floor,towerId:t.id,label});return}if(!anchor){setAnchor(p);sketch.current=p;setSketchEnd(p);return}if(distance(anchor,p)<.2){onMessage('Escolha um segundo ponto a pelo menos 20 cm.');return}if(drawingTool==='room'&&(Math.abs(anchor.x-p.x)<.5||Math.abs(anchor.y-p.y)<.5)){onMessage('O ambiente deve ter largura e profundidade maiores que 50 cm.');return}onDrawing({id:crypto.randomUUID(),type:drawingTool as Drawing['type'],x:anchor.x,y:anchor.y,x2:p.x,y2:p.y,floor,towerId:t.id,label:drawingTool==='room'?roomName:''});setAnchor(null);sketch.current=null;setSketchEnd(null)}} onDoubleClick={e => { if (draw) {
        e.preventDefault();
        if (draft.length >= 3)
            finish();
    } }} style={{ cursor: draw ? 'crosshair' : undefined }}>
 <defs><pattern id="metric-grid" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M 2 0 L 0 0 0 2" fill="none" stroke="var(--grid)" strokeWidth=".035"/></pattern><pattern id="hatch" width=".6" height=".6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" x2="0" y1="0" y2=".6" stroke="#a68158" strokeWidth=".08"/></pattern></defs>
 <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="var(--canvas)"/><rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#metric-grid)"/>
 {mode !== 'apartments' && <><polygon points={poly(points)} fill="var(--land-fill)" stroke="#e18155" strokeWidth=".22"/>{env.points.length > 0 && <polygon points={poly(env.points)} fill="none" stroke="#83997c" strokeWidth=".15" strokeDasharray=".6 .5"/>}{points.map((p, i) => { const q = points[(i + 1) % points.length], type = s.terrain.edgeTypes[i] ?? 'Lateral'; return <g key={i}><line x1={p.x} y1={-p.y} x2={q.x} y2={-q.y} stroke={type === 'Frente' ? '#df713e' : 'transparent'} strokeWidth=".55" onDoubleClick={e => { if (mode === 'terrain' && !draw) {
        e.stopPropagation();
        const next = [...points];
        next.splice(i + 1, 0, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
        onPoints(next);
    } }}/><text x={(p.x + q.x) / 2} y={-(p.y + q.y) / 2 - 1} textAnchor="middle" fill="var(--muted)" fontSize="1.4">{number(distance(p, q), 2)} m</text>{mode === 'terrain' && <g onPointerDown={e => start(e, 'point', p, i)} onContextMenu={e => { e.preventDefault(); if (points.length > 3)
        onPoints(points.filter((_, j) => j !== i));
    else
        onMessage('Mantenha pelo menos 3 vértices.'); }}><circle cx={p.x} cy={-p.y} r=".65" fill="var(--panel)" stroke="#d87544" strokeWidth=".22"/><text x={p.x + 1} y={-p.y + 2} fontSize="1.3" fill="var(--muted)">P{i + 1}</text><title>Arraste para mover · botão direito para excluir</title></g>}</g>; })}</>}
 {['implantation', 'terrain'].includes(mode) && b.towers.map(t => <g key={t.id}><polygon points={poly(footprint(t, b.balcony))} fill="#dabd9d" fillOpacity=".55" stroke="#b58f6a" strokeWidth=".15"/><polygon points={poly(footprint(t))} fill="#ece0d1" stroke="#ba9270" strokeWidth=".16"/><text x={t.x} y={-t.y} textAnchor="middle" fontSize="1.8" fill="#7f6956">{t.name}</text><text x={t.x} y={-t.y + 2.2} textAnchor="middle" fontSize="1.2" fill="#a48a70">{t.width} × {t.depth} m</text></g>)}
 {mode === 'apartments' && <><rect x={-t.width / 2} y={-t.depth / 2} width={t.width} height={t.depth} fill="#e6dbc9" stroke="#756f62" strokeWidth=".2"/><rect x={-t.width / 2} y={-b.corridor / 2} width={t.width} height={b.corridor} fill="#c6bda9"/><rect x={-b.coreWidth / 2} y={-b.coreDepth / 2} width={b.coreWidth} height={b.coreDepth} fill="url(#hatch)" stroke="#998062" strokeWidth=".12"/><text y=".4" textAnchor="middle" fontSize=".65" fill="#7e6a52">NÚCLEO</text>{units(s, t).map((u, i) => { const p = moving?.id === u.id ? moving.p : u; return <g key={u.id} onPointerDown={e => { onSelect(u.id); start(e, 'unit', u, undefined, u.id); }}><rect x={p.x - u.width / 2 + .04} y={-p.y - u.depth / 2 + .04} width={u.width - .08} height={u.depth - .08} fill={selected === u.id ? '#d7aa7d' : i % 2 ? '#bac8b4' : '#c9d6c5'} stroke={selected === u.id ? '#e27642' : '#7d9378'} strokeWidth={selected === u.id ? .2 : .08}/><text x={p.x} y={-p.y - .2} textAnchor="middle" fontSize=".9" fill="#3f5846">{floor}{u.name}</text><text x={p.x} y={-p.y + 1.2} textAnchor="middle" fontSize=".7" fill="#5d7563">{number(u.width * u.depth, 1)} m²</text></g>; })}{b.balcony > 0 && [-1, 1].map(side => <g key={side}><rect x={-t.width / 2} y={side === -1 ? -t.depth / 2 - b.balcony : t.depth / 2} width={t.width} height={b.balcony} fill="#dfc9aa" fillOpacity=".6" stroke="#b79a77" strokeWidth=".1"/><text x="0" y={side === -1 ? -t.depth / 2 - b.balcony / 2 + .2 : t.depth / 2 + b.balcony / 2 + .2} textAnchor="middle" fontSize=".6" fill="#9b7e59">VARANDA · {b.balcony} m</text></g>)}<text x="0" y={-t.depth / 2 - b.balcony - 2} textAnchor="middle" fontSize=".85" fill="var(--muted)">{number(t.width, 2)} m</text><text x={-t.width / 2 - 1.5} y="0" textAnchor="middle" fontSize=".8" fill="var(--muted)" transform={`rotate(-90 ${-t.width / 2 - 1.5} 0)`}>{number(t.depth, 2)} m</text></>}
 {mode === 'parking' && <><polygon points={poly(garagePolygon(s))} fill="#c8c9c6" fillOpacity=".4" stroke="#a3a8a5" strokeWidth=".15"/>{(() => { const gb = bounds(garagePolygon(s)), y = (gb.minY + gb.maxY) / 2; return <><rect x={gb.minX} y={-y - 3} width={gb.maxX - gb.minX} height="6" fill="#b9bdb8" fillOpacity=".3"/><text x={(gb.minX + gb.maxX) / 2} y={-y + .5} textAnchor="middle" fontSize="1.4" fill="#7d8680">CIRCULAÇÃO SUGERIDA · 6 m</text></>; })()}{b.parking.filter(p => p.floor === floor).map((p, i) => { const pos = moving?.id === p.id ? moving.p : p; return <g key={p.id} transform={`translate(${pos.x},${-pos.y}) rotate(${-p.rotation})`} onPointerDown={e => { onSelect(p.id); start(e, 'parking', p, undefined, p.id); }}><rect x={-p.width / 2} y={-p.depth / 2} width={p.width} height={p.depth} fill={selected === p.id ? '#e7c4a2' : p.type === 'Acessível' ? '#b6cadb' : '#e5e5da'} stroke={selected === p.id ? '#dc783d' : '#91a08d'} strokeWidth=".12"/><text textAnchor="middle" y=".35" fontSize=".85" fill="#75816f">{i + 1}</text></g>; })}</>}
 {mode === 'apartments' && b.drawings.filter(d => d.towerId === t.id && d.floor === floor).map(d => <g key={d.id} transform={moving?.id===d.id?`translate(${moving.p.x-d.x},${-(moving.p.y-d.y)})`:undefined} onPointerDown={e => { if (drawingTool === 'select') {
        onSelect(d.id);
        start(e,'drawing',{x:d.x,y:d.y},undefined,d.id);
    } }} stroke={selected === d.id ? '#e9743d' : '#5c6d66'}>{d.type === 'wall' ? <line x1={d.x} y1={-d.y} x2={d.x2} y2={-d.y2} strokeWidth=".2"/> : (d.type === 'rectangle'||d.type==='room') ? <rect x={Math.min(d.x, d.x2)} y={-Math.max(d.y, d.y2)} width={Math.abs(d.x2 - d.x)} height={Math.abs(d.y2 - d.y)} fill={d.type==='room'?'rgba(139,177,167,.25)':'rgba(175,153,121,.3)'} strokeWidth=".15"/> : (d.type==='door'||d.type==='window')?<g stroke={d.type==='door'?'#b58960':'#5a9bb7'}><line x1={d.x} y1={-d.y} x2={d.x2} y2={-d.y2} strokeWidth=".32"/><circle cx={(d.x+d.x2)/2} cy={-(d.y+d.y2)/2} r=".22" fill="white" strokeWidth=".08"/></g>: <text x={d.x} y={-d.y} fill={selected === d.id ? '#d9723e' : '#586760'} stroke="none" fontSize=".8">{d.label}</text>}{d.type==='room'&&<text x={(d.x+d.x2)/2} y={-(d.y+d.y2)/2} textAnchor="middle" fontSize=".65" fill="#536e66" stroke="none">{d.label} · {number(Math.abs((d.x2-d.x)*(d.y2-d.y)),1)} m²</text>}</g>)}
 {sketch.current && sketchEnd && <g><line x1={sketch.current.x} y1={-sketch.current.y} x2={sketchEnd.x} y2={-sketchEnd.y} stroke="#de7d49" strokeWidth=".16" strokeDasharray=".3 .2"/><text x={(sketch.current.x+sketchEnd.x)/2} y={-(sketch.current.y+sketchEnd.y)/2-.5} fontSize=".7" fill="#b56b43">{number(distance(sketch.current,sketchEnd),2)} m</text></g>}
 {draw && <><polyline points={poly(draft)} fill="rgba(232,127,67,.15)" stroke="#ec7d42" strokeWidth=".25"/>{draft.map((p, i) => <circle key={i} cx={p.x} cy={-p.y} r=".6" fill="#e77c45" onClick={e => { e.stopPropagation(); if (i === 0 && draft.length >= 3)
        finish(); }}/>)}</>}
 <g transform={`translate(${vb.x + vb.w - 5},${vb.y + 4})`}><path d="m0 0-1.2 3 1.2-.7 1.2.7Z" fill="#8d9589"/><text x="0" y="-1" fontSize="1.3" textAnchor="middle" fill="#8d9589">N</text></g>
 </svg>{draw && <div className="drawing-bar">Clique para adicionar vértices <button onClick={finish}>Fechar terreno</button><button onClick={() => { setDraft([]); onDrawEnd(); }}>Cancelar</button></div>}<div className="plan-zoom"><button title="Aproximar planta" onClick={()=>setZoom(z=>Math.min(6,z*1.2))}>+</button><button title="Enquadrar planta" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</button><button title="Afastar planta" onClick={()=>setZoom(z=>Math.max(.5,z/1.2))}>−</button></div><div className="plan-note">{mode === 'apartments' ? anchor?'Clique no segundo ponto · grade 25 cm':drawingTool==='wall'?'Parede: clique no início e no fim':drawingTool==='door'||drawingTool==='window'?'Clique em uma parede interna para inserir a abertura':'Planta conceitual · clique para selecionar e arraste para mover' : mode === 'parking' ? 'Editor preliminar · rampas e análise de giro ainda não incluídas' : 'Coordenadas locais em metros · duplo clique no segmento para inserir vértice'}</div></div>;
}
