'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Box, MapPinned, Layers3, PanelsTopLeft, CarFront, ChevronDown, ChevronRight, ChevronLeft, Plus, Minus, Undo2, Redo2, Download, Save, Check, Move, Rotate3D, Maximize, Eye, EyeOff, Sun, Moon, Settings2, FolderOpen, Copy, History, ArrowUpRight, Info, AlertTriangle, X, MousePointer2, PenLine, Square, Type, Trash2, Ruler, Search, Map, Grid2X2, Building2, SlidersHorizontal, ExternalLink, PanelRightClose, PanelLeftClose, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import type { Study, Scenario, Point, Drawing } from '@/lib/types';
import { initialStudy, number } from '@/lib/types';
import { area, bounds, distance, envelope, projection, validatePolygon, units, autoParking } from '@/lib/geometry';
import { calculate } from '@/lib/engine';
import { studySchema } from '@/lib/types';
import { useCalculations } from '@/lib/useCalculations';
import MunicipalWorkspace from './MunicipalWorkspace';
import RegionalCityWorkspace from './RegionalCityWorkspace';
import expandedCities from '@/data/municipalities-expanded.json';
import { useParcel } from '@/lib/municipal';
import ContextMaps from './ContextMaps';
import ProjectMapDialog from './ProjectMapDialog';
import StudyAssistant from './StudyAssistant';
import Prospecting from './Prospecting';
import BrazilWorkspace from './BrazilWorkspace';
import DecisionWorkspace from './DecisionWorkspace';
import WorkflowNavigation from './WorkflowNavigation';
import CashflowWorkspace from './CashflowWorkspace';
import RegulationWorkspace from './RegulationWorkspace';
import MarketWorkspace from './MarketWorkspace';
import ModelMapWorkspace from './ModelMapWorkspace';
import {type BrazilCity} from '@/lib/brasil';
import GuidedDrawing from './GuidedDrawing';
import Feasibility from './Feasibility';
import AccountManager from './AccountManager';
import { resizeTowers } from '@/lib/setup';
import { removeDrawing, translateDrawing } from '@/lib/drawing';
import SetupWizard from './SetupWizard';
import CadCraftEditor from './CadCraftEditor';
import SalesSimulation from './SalesSimulation';
import ProjectStudio from './ProjectStudio';
import BuildWorkspace from './BuildWorkspace';
import {parseStudio} from '@/lib/project-studio';
import Scene3D, { type SceneHandle } from './Scene3D';
import Plan2D from './Plan2D';
import PosteGridMap from './PosteGridMap';
import { defaultLayers, type Layers } from '@/lib/model';
import { download, exportJSON, exportGeo, exportCSV, exportUnitsCSV, svgPNG, downloadDataURL } from '@/lib/exports';
type Company = {
    id: string;
    name: string;
    role: string;
};
type RecordRow = {
    id: string;
    name: string;
    revision: number;
    updated_at: string;
};
const stages = [{ name: 'Terreno', sub: 'Localização e perímetro', icon: MapPinned }, { name: 'Implantação', sub: 'Recuos e volumetria', icon: PanelsTopLeft }, { name: 'Modelo 3D', sub: 'Torres e pavimentos', icon: Box }, { name: 'Plantas e desenho', sub: 'Unidades e elementos', icon: Layers3 }, { name: 'Garagens', sub: 'Distribuição preliminar', icon: CarFront }, {name:'CadCraft',sub:'Editor CAD / DXF',icon:PenLine},{name:'Mapas e satélite',sub:'Município e implantação 3D',icon:Map},{name:'Desenho guiado',sub:'Paredes e ambientes por clique',icon:MousePointer2},{name:'Viabilidade',sub:'Custos e comparação',icon:Building2},{name:'Usuários',sub:'Cadastro e equipe',icon:Settings2},{name:'Chapecó',sub:'Integração municipal GeoMais',icon:MapPinned},{name:'Xaxim',sub:'Cadastro CTMGEO e ortofoto',icon:MapPinned},{name:'Cidades da região',sub:'Acervo municipal AMOSC',icon:Map}];
const layerLabels: Record<keyof Layers, string> = { terrain: 'Terreno', envelope: 'Envelope edificável', building: 'Edifícios e desenhos', garage: 'Subsolos e vagas', landscape: 'Vegetação conceitual' };
async function api<T = unknown>(url: string, options?: RequestInit): Promise<T> { const r = await fetch(url, options); const d = await r.json() as T & {
    error?: string;
}; if (!r.ok)
    throw Error(d.error ?? 'Não foi possível concluir a operação.'); return d; }
const post = <T = unknown,>(url: string, data: unknown) => api<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
function Field({ label, value, onChange, min = 0, max = 10000, step = 1, unit = '', range = false }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    range?: boolean;
}) { const [draft, setDraft] = useState(String(value)); useEffect(() => setDraft(String(value)), [value]); return <label className={'field ' + (range ? 'range-field' : '')}><span>{label}</span><div className="number-box"><input type="number" min={min} max={max} step={step} value={draft} onChange={e => setDraft(e.target.value)} onBlur={() => { const v = Number(draft); if (draft !== '' && Number.isFinite(v) && v >= min && v <= max && (step!==1||Number.isInteger(v)))
    onChange(v);
else
    setDraft(String(value)); }} onKeyDown={e => { if (e.key === 'Enter')
    e.currentTarget.blur(); }}/><small>{unit}</small></div>{range && <input className="slider" aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}/>}</label>; }
function Section({ title, children, initial = true, badge }: {
    title: string;
    children: React.ReactNode;
    initial?: boolean;
    badge?: string;
}) { return <details className="section" open={initial}><summary>{title}{badge && <span className="section-badge">{badge}</span>}<ChevronDown size={13}/></summary><div className="section-body">{children}</div></details>; }
function MiniModel({ s }: {
    s: Scenario;
}) { return <svg viewBox="0 0 240 140" className="mini-model" aria-label="Miniatura conceitual"><path d="m20 105 110-45 90 38-110 39Z" fill="#dce0cf"/>{s.building.towers.map((t, i) => { const x = 60 + i * 65, h = Math.min(90, s.building.floors * 3); return <g key={t.id}><path d={`m${x} ${112 - h} 32-14 24 12-31 15Z`} fill="#ece2cd"/><path d={`m${x} ${112 - h} 25 13v${h}l-25-13Z`} fill="#c6b89b"/><path d={`m${x + 25} ${125 - h} 31-15v${h}l-31 15Z`} fill="#a8beb2"/>{Array.from({ length: Math.min(24, s.building.floors) }, (_, j) => <path key={j} d={`m${x} ${112 - h + j * h / s.building.floors} 25 13 31-15`} fill="none" stroke="#f0e8d9" strokeWidth="1"/>)}</g>; })}</svg>; }
export default function Studio({ user, initial }: {
    user: {
        name: string;
        email: string;
    } | null;
    initial?: Study;
}) {
    const [study, setStudy] = useState<Study>(() => initial ?? initialStudy()), [stage, setStage] = useState(26), [dark, setDark] = useState(false), [company, setCompany] = useState(''), [companies, setCompanies] = useState<Company[]>([]), [ready, setReady] = useState(!user), [revision, setRevision] = useState(0), [saveState, setSaveState] = useState(user ? 'Conectando…' : 'Demonstração · sem salvamento'), [toast, setToast] = useState(''), [modal, setModal] = useState<string | null>(null), [projects, setProjects] = useState<RecordRow[]>([]), [versions, setVersions] = useState<{
        revision: number;
        created_at: string;
    }[]>([]), [leftOpen, setLeftOpen] = useState(true), [rightOpen, setRightOpen] = useState(true), [layers, setLayers] = useState<Layers>(defaultLayers), [showLayers, setShowLayers] = useState(false), [view, setView] = useState('3d'), [mapMode, setMapMode] = useState(true), [draw, setDraw] = useState(false), [floor, setFloor] = useState(8), [cut, setCut] = useState(false), [cutHeight, setCutHeight] = useState(35), [selected, setSelected] = useState<string | null>(null), [towerIndex, setTowerIndex] = useState(0), [address, setAddress] = useState(''), [searchResults, setSearchResults] = useState<{
        lat: string;
        lon: string;
        display_name: string;
    }[]>([]), [searching, setSearching] = useState(false), [undo, setUndo] = useState<Study[]>([]), [redo, setRedo] = useState<Study[]>([]), [drawingTool, setDrawingTool] = useState('select'), [members, setMembers] = useState<{
        email: string;
        role: string;
    }[]>([]), [inviteEmail, setInviteEmail] = useState(''), [inviteRole, setInviteRole] = useState('editor'), [companyName, setCompanyName] = useState('');
    const [navOpen,setNavOpen]=useState(true);
    const [opportunityCity,setOpportunityCity]=useState<BrazilCity|null>(null);
    const [mapPreview,setMapPreview]=useState(false),[assistantOpen,setAssistantOpen]=useState(false),[municipalMenuOpen,setMunicipalMenuOpen]=useState(false),[massing,setMassing]=useState(false),[presentation,setPresentation]=useState(false),[renderCapture,setRenderCapture]=useState<string|null>(null);
    const closeMap=useCallback(()=>setMapPreview(false),[]);
    useEffect(()=>{if(!presentation)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setPresentation(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[presentation]);
    const [cadMounted,setCadMounted]=useState(false),[cadDirty,setCadDirty]=useState(false);
    const wizardSeen=useRef(new Set<string>());
    const scene = useRef<SceneHandle>(null), jsonInput = useRef<HTMLInputElement>(null), geoInput = useRef<HTMLInputElement>(null), saved = useRef(''), saving = useRef<Promise<void> | null>(null), revRef = useRef(0), latest = useRef({ study, company });
    latest.current = { study, company };
    const s = study.scenarios.find(v => v.id === study.activeId) ?? study.scenarios[0], c = useCalculations(s), b = s.building, t = b.towers[towerIndex] ?? b.towers[0], activeCompany = companies.find(v => v.id === company), readOnly = activeCompany?.role === 'viewer';
    const notify = useCallback((v: string) => setToast(v), []);
    useEffect(()=>{if(stage===5)setCadMounted(true)},[stage]);
    useEffect(()=>{if(stage<5&&ready&&!readOnly&&!study.setupCompletedAt&&!wizardSeen.current.has(study.id)){wizardSeen.current.add(study.id);setModal('setup')}},[stage,ready,readOnly,study.id,study.setupCompletedAt]);
    useEffect(() => { if (!toast)
        return; const timer = setTimeout(() => setToast(''), 7000); return () => clearTimeout(timer); }, [toast]);
    useEffect(() => { setNavOpen(innerWidth>=900);const d = localStorage.getItem('vertice-theme') === 'dark'; setDark(d); if (innerWidth < 850)
        setRightOpen(false); if (innerWidth < 620)
        setLeftOpen(false); }, []);
    useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('vertice-theme', dark ? 'dark' : 'light'); }, [dark]);
    const mutate = (fn: (v: Study) => void) => { if (readOnly)
        return notify('Seu perfil permite apenas leitura.'); const prev = latest.current.study, next = structuredClone(prev); fn(next); for(const current of next.scenarios){const old=prev.scenarios.find(s=>s.id===current.id);if(old&&current.decision?.status==='reviewed'){const {decision:oldDecision,...oldInputs}=old;const {decision:newDecision,...newInputs}=current;if(JSON.stringify(oldInputs)!==JSON.stringify(newInputs))current.decision.status='draft';}} latest.current.study = next; setUndo(h => [...h.slice(-59), prev]); setRedo([]); setStudy(next); };
    const change = (fn: (v: Scenario) => void) => mutate(v => { fn(v.scenarios.find(x => x.id === v.activeId)!); });
    const updateBuilding = <K extends keyof Scenario['building']>(key: K, value: Scenario['building'][K]) => change(s => { s.building[key] = value; });
    const updateUrban = <K extends keyof Scenario['urban']>(key: K, value: Scenario['urban'][K]) => change(s => { s.urban[key] = value; });
    const updateTower = (key: 'width' | 'depth' | 'x' | 'y' | 'rotation', value: number) => change(v => { v.building.towers[Math.min(towerIndex, v.building.towers.length - 1)][key] = value; });
    const undoAction = () => { if (!undo.length || readOnly)
        return; setRedo(r => [...r, study]); setStudy(undo[undo.length - 1]); setUndo(h => h.slice(0, -1)); };
    const redoAction = () => { if (!redo.length || readOnly)
        return; setUndo(r => [...r, study]); setStudy(redo[redo.length - 1]); setRedo(h => h.slice(0, -1)); };
    async function saveNow() { if (!user || !company || readOnly || !ready)
        return; if (saving.current) {
        await saving.current;
        return saveNow();
    } const snapshot = latest.current.study, serialized = JSON.stringify(snapshot); if (serialized === saved.current) {
        setSaveState('Todas as alterações salvas');
        return;
    } setSaveState('Salvando…'); const task = (async () => { try {
        const r = await post<{
            revision: number;
            savedAt: string;
        }>('./api/studies', { company, study: snapshot, revision: revRef.current });
        saved.current = serialized;
        revRef.current = r.revision;
        setRevision(r.revision);
        setSaveState('Todas as alterações salvas');
        localStorage.setItem('vertice-last-' + company, snapshot.id);
    }
    catch (e) {
        setSaveState('Não foi possível salvar');
        notify((e as Error).message);
        throw e;
    } })(); saving.current = task; try {
        await task;
    }
    finally {
        saving.current = null;
    } }
    async function openWorkspace(id: string) { setReady(false); setCompany(id); localStorage.setItem('vertice-company', id); try {
        const list = await api<RecordRow[]>('./api/studies?company=' + encodeURIComponent(id));
        setProjects(list);
        const preferred = localStorage.getItem('vertice-last-' + id), row = list.find((x: RecordRow) => x.id === preferred) ?? list[0];
        if (row) {
            const r = await api<{
                study: Study;
                revision: number;
            }>(`./api/studies?company=${encodeURIComponent(id)}&id=${encodeURIComponent(row.id)}`);
            const parsed = studySchema.parse(r.study);
            setStudy(parsed);
            revRef.current = r.revision;
            setRevision(r.revision);
            saved.current = JSON.stringify(parsed);
            setSaveState('Todas as alterações salvas');
        }
        else {
            const blank = initialStudy();
            setStudy(blank);
            revRef.current = 0;
            setRevision(0);
            saved.current = '';
            setSaveState('Novo estudo demonstrativo');
        }
        setUndo([]);
        setRedo([]);
        setReady(true);
    }
    catch (e) {
        setReady(true);
        setSaveState('Falha ao abrir dados');
        notify((e as Error).message);
    } }
    useEffect(() => { if (!user)
        return; let stop = false; (async () => { try {
        const r = await api<{
            workspaces: Company[];
        }>('./api/workspaces');
        if (stop)
            return;
        setCompanies(r.workspaces);
        const preferred = localStorage.getItem('vertice-company'), ws = r.workspaces.find((w: Company) => w.id === preferred) ?? r.workspaces[0];
        if (ws)
            await openWorkspace(ws.id);
    }
    catch (e) {
        if (!stop) {
            setReady(true);
            setSaveState('Sem conexão com o banco');
            notify((e as Error).message);
        }
    } })(); return () => { stop = true; }; /* Load once for this signed-in identity. */ }, [user?.email]);
    useEffect(() => { if (!ready || !company || !user || readOnly || JSON.stringify(study) === saved.current)
        return; setSaveState('Alterações pendentes'); const timeout = setTimeout(() => { saveNow().catch(() => { }); }, 1300); return () => clearTimeout(timeout); }, [study, ready, company, revision]);
    useEffect(() => { const listener = (e: BeforeUnloadEvent) => { if (cadDirty || user && JSON.stringify(latest.current.study) !== saved.current) {
        e.preventDefault();
        e.returnValue = '';
    } }; window.addEventListener('beforeunload', listener); return () => window.removeEventListener('beforeunload', listener); }, [user,cadDirty]);
    useEffect(() => { const listener = (e: KeyboardEvent) => { if(stage===5)return; const input = (e.target as HTMLElement).closest('input,textarea,[contenteditable]'); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveNow().catch(() => { });
        return;
    } if (input)
        return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redoAction() : undoAction();
    } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redoAction();
    } if (e.key === 'Escape') {
        setDraw(false);
        setSelected(null);
        setDrawingTool('select');
        setModal(null);
    } }; window.addEventListener('keydown', listener); return () => window.removeEventListener('keydown', listener); });
    useEffect(() => { setFloor(f => Math.min(f, stage === 4 ? Math.max(1, b.garageFloors) : b.floors)); setSelected(null); setDraw(false); setDrawingTool('select'); if (stage === 4) {
        setLayers(l => ({ ...l, garage: true }));
        setFloor(1);
    } if (stage === 0)
        setView('map');
    else if (stage === 1)
        setView('2d');
    else if (stage === 2)
        setView('3d');
    else
        setView('2d'); }, [stage]);
    const setPoints = useCallback((points: Point[]) => { change(v => { v.terrain.points = points; v.terrain.edgeTypes = points.map((_, i) => v.terrain.edgeTypes[i] ?? 'Lateral'); }); }, [study, readOnly]);
    async function openProject(id: string) { try {
        await saveNow();
        const r = await api<{
            study: Study;
            revision: number;
        }>(`./api/studies?company=${company}&id=${id}`);
        setStudy(studySchema.parse(r.study));
        revRef.current = r.revision;
        setRevision(r.revision);
        saved.current = JSON.stringify(r.study);
        setUndo([]);
        setRedo([]);
        localStorage.setItem('vertice-last-' + company, id);
        setModal(null);
        setSaveState('Todas as alterações salvas');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function showProjects() { try {
        if (company)
            setProjects(await api<RecordRow[]>('./api/studies?company=' + company));
        setModal('projects');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function newProject() { try {
        await saveNow();
        const v = initialStudy();
        v.name = 'Novo estudo';
        v.scenarios[0].name = '01 · Estudo inicial';
        setStudy(v);
        saved.current = '';
        revRef.current = 0;
        setRevision(0);
        setUndo([]);
        setRedo([]);
        setModal(null);
    }
    catch (e) {
        notify((e as Error).message);
    } }
    function duplicate() { if (study.scenarios.length >= 12)
        return notify('Limite de 12 alternativas por estudo.'); mutate(v => { const copy = structuredClone(v.scenarios.find(a => a.id === v.activeId)!); copy.id = crypto.randomUUID(); copy.name = String(v.scenarios.length + 1).padStart(2, '0') + ' · Alternativa'; v.scenarios.push(copy); v.activeId = copy.id; }); notify('Alternativa duplicada com dados independentes.'); }
    async function showHistory() { try {
        if (!company || !revision)
            return notify('Salve o estudo para criar versões.');
        await saveNow();
        setVersions(await api<{
            revision: number;
            created_at: string;
        }[]>(`./api/studies?company=${company}&id=${study.id}&history=1`));
        setModal('versions');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function restore(n: number) { try {
        const r = await api<{
            study: Study;
            revision: number;
        }>(`./api/studies?company=${company}&id=${study.id}&revision=${n}`);
        const parsed = studySchema.parse(r.study);
        mutate(v => Object.assign(v, parsed));
        setModal(null);
        notify('Versão restaurada. A restauração será salva como nova versão.');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function importStudy(file?: File) { if (!file)
        return; try {
        if (file.size > 8000000)
            throw Error('O arquivo deve ter até 8 MB.');
        const raw = JSON.parse(await file.text()), result = studySchema.parse(raw.study ?? raw);
        for (const s of result.scenarios) {
            if(s.studio)parseStudio(s.studio);
            const err = validatePolygon(s.terrain.points);
            if (err)
                throw Error(err);
        }
        await saveNow();
        result.id = crypto.randomUUID();
        setStudy(result);
        saved.current = '';
        revRef.current = 0;
        setRevision(0);
        setUndo([]);
        setRedo([]);
        notify('Backup importado como novo estudo.');
    }
    catch (e) {
        notify('Não foi possível importar: ' + (e as Error).message);
    } }
    async function importGeo(file?: File,municipalSource?:{municipality:string,url:string}) { if (!file)
        return; try {
        if (file.size > 8000000)
            throw Error('Arquivo excede 1 MB.');
        const raw = JSON.parse(await file.text()), feature = raw.type === 'FeatureCollection' ? raw.features[0] : raw, geometry = feature.geometry ?? feature;
        if (geometry.type !== 'Polygon' || geometry.coordinates.length !== 1)
            throw Error('Use um único Polygon sem furos.');
        let coords = geometry.coordinates[0] as number[][];
        if (coords.length > 81 || coords.length < 4)
            throw Error('Use de 3 a 80 vértices.');
        if (coords.some(v => v.length < 2 || !Number.isFinite(v[0]) || !Number.isFinite(v[1]) || Math.abs(v[0]) > 179 || v[1] < -79 || v[1] > 83))
            throw Error('Coordenadas WGS84 inválidas.');
        if (coords[0][0] === coords[coords.length - 1][0] && coords[0][1] === coords[coords.length - 1][1])
            coords = coords.slice(0, -1);
        const origin = { lon: coords[0][0], lat: coords[0][1] }, p = projection(origin), points = coords.map(v => p.toLocal(v[0], v[1])), err = validatePolygon(points);
        if (err)
            throw Error(err);
        change(v => { v.terrain.origin = origin; v.terrain.points = points; v.terrain.edgeTypes = points.map((_, i) => i === 0 ? 'Frente' : 'Lateral');v.terrain.provenance=municipalSource?{...municipalSource,reference:'GeoJSON importado: '+file.name.slice(0,150),retrievedAt:new Date().toISOString()}:undefined; v.demo = false; });
        setMapMode(true);
        notify('Terreno importado. Revise frentes, recuos e posição das torres.');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function search() { const coords = address.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/); if (coords) {
        const lat = Number(coords[1]), lon = Number(coords[2]);
        if (lat < -79 || lat > 83 || Math.abs(lon) > 179)
            return notify('Coordenadas fora do intervalo suportado.');
        change(v => { v.terrain.origin = { lat, lon }; v.terrain.address = address; v.demo = false; });
        setSearchResults([]);
        notify('Origem atualizada. A forma do lote foi mantida.');
        return;
    } if(!confirm('Buscar o endereço informado no OpenStreetMap / Nominatim? Serão enviados o texto do endereço e informações técnicas da requisição. Resultado esperado: até quatro localizações no Brasil. Sem tarifa configurada no Vértice.'))return;setSearching(true); try {
        const r = await api<{
            lat: string;
            lon: string;
            display_name: string;
        }[]>('./api/geocode?q=' + encodeURIComponent(address));
        setSearchResults(r);
        if (!r.length)
            notify('Nenhum endereço encontrado. Use latitude, longitude.');
    }
    catch (e) {
        notify((e as Error).message);
    }
    finally {
        setSearching(false);
    } }
    async function exportFile(kind: string) { try {
        if(kind==='pdf'){notify('Preparando relatório PDF…');let profile=null;if(user){const r=await api<{profile:import('@/lib/profile').UserProfile|null}>('./api/profile');profile=r.profile}const {createStudyReport}=await import('@/lib/report');const pdf=await createStudyReport(latest.current.study,profile,view==='3d'&&stage<5?scene.current?.capture():null);pdf.save('Vertice-'+study.name.replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf');}
        if (kind === 'json')
            exportJSON(study);
        if (kind === 'geo')
            exportGeo(s);
        if (kind === 'csv')
            exportCSV(s);
        if (kind === 'units')
            exportUnitsCSV(s);
        if (kind === 'png') {
            const url = view === '3d' ? scene.current?.capture() : view === 'map' ? null : await svgPNG();
            if (!url)
                throw Error('Abra o modelo 3D ou uma planta 2D para capturar.');
            downloadDataURL(url, 'vertice-' + (view === '3d' ? 'modelo' : 'planta') + '.png');
        }
        if (kind === 'glb') {
            if (!scene.current || view !== '3d')
                throw Error('Abra a vista 3D para exportar o modelo.');
            const data = await scene.current.glb();
            download(new Blob([data], { type: 'model/gltf-binary' }), 'vertice-modelo.glb');
        }
        setModal(null);
        notify('Exportação preparada.');
    }
    catch (e) {
        notify((e as Error).message);
    } }
    const mode = stage === 0 ? 'terrain' : stage === 1 ? 'implantation' : stage === 4 ? 'parking' : 'apartments';
    const chosenUnit = units(s, t).find(u => u.id === selected), chosenParking = b.parking.find(p => p.id === selected), chosenDrawing = b.drawings.find(d => d.id === selected);
    const unitMove = (id: string, p: Point) => change(v => { const u = v.building.towers.flatMap(t => units(v, t)).find(u => u.id === id); if (!u)
        return; v.building.unitOverrides = v.building.unitOverrides.filter(x => x.id !== id); v.building.unitOverrides.push({ id, x: p.x, y: p.y, width: u.width, depth: u.depth }); });
    const parkingMove = (id: string, p: Point) => change(v => { const obj = v.building.parking.find(x => x.id === id); if (obj)
        Object.assign(obj, p); });
    const deleteSelected = () => { change(v => { v.building.parking = v.building.parking.filter(p => p.id !== selected); v.building.drawings = removeDrawing(v.building.drawings,selected??''); }); setSelected(null); };
    const helpText = 'A guia CadCraft abre o editor CAD completo com DXF. Ctrl+S dentro do editor grava o arquivo separado no estudo (até 1 MiB). O backup JSON não inclui esses DXFs: baixe-os pelo editor. Paredes LINE em VERTICE_WALLS e TEXT em VERTICE_NOTES podem ser aplicadas explicitamente ao modelo; outras entidades continuam no DXF. A edição guiada inclui paredes, aberturas e ambientes conceituais. Mapas municipais aceitam WMS 1.1.1 / EPSG:3857 ou XYZ com CORS, configurados pelo usuário. O mapa pode receber o mesmo modelo detalhado do estúdio, em escala, sem reconstrução do entorno. Mapas: motor MapLibre + PMTiles reaproveitado do PosteGrid. Envelope para lotes convexos. Desenhos livres não alteram áreas privativas automaticamente. Garagens: colisões e perímetro, sem rampas e análise de giro. Sem planta executiva, aprovação legal, modelagem estrutural ou topografia. Viabilidade estática, sensibilidade, comparação e PDF disponíveis. Fluxo mensal, financiamento simplificado, VPL/TIR com tratamento de ambiguidade e fontes urbanísticas estão disponíveis. Topografia, regras legais automáticas, tipologias gerais e geração Render IA continuam pendentes. Autenticação local por e-mail e senha; recuperação por e-mail configurado no servidor.';
    const resizePanel = (e: React.PointerEvent, side: 'left' | 'right') => { e.preventDefault(); const start = e.clientX, width = parseInt(getComputedStyle(document.documentElement).getPropertyValue(side === 'left' ? '--left-width' : '--right-width')) || 280; const move = (ev: PointerEvent) => { const next = Math.max(220, Math.min(420, width + (ev.clientX - start) * (side === 'left' ? 1 : -1))); document.documentElement.style.setProperty(side === 'left' ? '--left-width' : '--right-width', next + 'px'); }; const end = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); };
    return <div className="studio">
 <header className="topbar"><button className="icon-button workflow-menu-toggle" aria-label="Abrir ou recolher navegação" aria-expanded={navOpen} onClick={()=>setNavOpen(v=>!v)}><PanelsTopLeft size={20}/></button><button className="brand" onClick={() => setModal('help')} aria-label="Sobre o Vértice"><span className="brand-mark"><svg viewBox="0 0 32 32"><path d="m5 7 11 19L27 7M11 7l5 9 5-9"/></svg></span><span>vértice<span className="brand-dot">.</span><small>ESTÚDIO PARAMÉTRICO</small></span></button><span className="top-divider"/><div className="project-header"><span className="breadcrumb"><button onClick={showProjects}>Meus estudos</button><ChevronRight size={12}/><span>Concepção</span></span><input aria-label="Nome do estudo" className="study-name" value={study.name} onChange={e => mutate(v => { v.name = e.target.value || 'Estudo'; })}/></div><div className="save-status" title={saveState}><span className={'status-light ' + (saveState.includes('salvas') ? 'green' : '')}/><span>{saveState}</span></div><div className="top-actions"><button className="button subtle setup-button" onClick={()=>setModal('setup')} title="Parametrização inicial"><Settings2 size={15}/><span>Parametrização</span></button><button className="icon-button theme-toggle" title={dark ? 'Ativar tema claro' : 'Ativar tema escuro'} onClick={() => setDark(v => !v)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button><button className="button subtle history-top" onClick={showHistory}><History size={15}/>Versões</button><button className="button subtle" onClick={() => { if (!user)
        return notify('Entre com sua conta para salvar no banco.'); saveNow().catch(() => { }); }}><Save size={15}/><span className="hide-small">Salvar</span></button><button className="button primary" onClick={() => setModal('export')}><Download size={15}/>Exportar<ChevronDown size={12}/></button><button className="avatar" onClick={() => setStage(9)} title={user?.email ?? 'Acessar conta'}>{user ? (user.name[0] ?? 'A').toUpperCase() : 'V'}</button></div></header>
 <div className={'studio-body '+(navOpen?'navigation-open':'')}>
 {navOpen&&<><button className="navigation-backdrop" aria-label="Fechar navegação" onClick={()=>setNavOpen(false)}/><WorkflowNavigation stage={stage} onStage={n=>{if(n===25)setOpportunityCity(null);setStage(n);setSelected(null);if(innerWidth<900)setNavOpen(false)}} onAction={action=>{if(innerWidth<900)setNavOpen(false);if(action==='projects')void showProjects();else if(action==='history')void showHistory();else if(action==='legacy'){setStage(12);setMunicipalMenuOpen(true)}else if(action==='assistant')setAssistantOpen(v=>!v);else if(action==='map')setMapPreview(true);else if(action==='massing'){setStage(2);setView('3d');setMassing(true);setLayers(v=>({...v,garage:true}))}else if(action==='presentation'){setStage(2);setView('3d');setPresentation(true)}else if(action==='render'){setRenderCapture(scene.current?.capture()??null);setModal('render')}else setModal(action)}}/></>}
 <div className="studio-main">
 {(municipalMenuOpen||(stage>=10&&stage<25))&&<nav className="municipal-nav" aria-label="Integrações locais"><button onClick={()=>{setStage(26);setMunicipalMenuOpen(false)}}>Todos os municípios do Brasil</button><select className="municipality-selector" aria-label="Abrir integração local" value={stage>=10&&stage<25?String(stage):''} onChange={e=>{if(e.target.value)setStage(Number(e.target.value))}}><option value="">Integrações locais e acervos…</option><option value="10">Chapecó · Geoportal</option><option value="11">Xaxim · Cadastro e mapa</option><option value="12">Acervo regional AMOSC</option>{expandedCities.map((city,i)=><option key={city.id} value={13+i}>{city.name} / SC</option>)}</select></nav>}
 <div className={'workspace ' +(stage>=5?'cad-active ':'')+ (!leftOpen ? 'left-collapsed ' : '') + (!rightOpen ? 'right-collapsed' : '')}>
 {leftOpen && stage<5 && <aside className="parameters"><div className="resize-handle right" onPointerDown={e => resizePanel(e, 'left')} title="Redimensionar painel"/><div className="panel-heading"><span><SlidersHorizontal size={15}/>Parâmetros</span><button className="icon-button" title="Recolher parâmetros" onClick={() => setLeftOpen(false)}><PanelLeftClose size={15}/></button></div><div className="panel-scroll"><div className="scenario-box"><label>ALTERNATIVA ATIVA</label><div><select aria-label="Alternativa ativa" value={study.activeId} onChange={e => { mutate(v => { v.activeId = e.target.value; }); setSelected(null); setTowerIndex(0); }}>{study.scenarios.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select><button title="Duplicar alternativa" className="icon-button" onClick={duplicate}><Copy size={15}/></button></div><input aria-label="Nome da alternativa" className="scenario-rename" value={s.name} onChange={e => change(v => { v.name = e.target.value || 'Alternativa'; })}/>{s.demo && <span className="demo-tag">DADOS DEMONSTRATIVOS</span>}</div>
 {stage === 0 && <><Section title="Localização"><div className="address-search"><input placeholder="Endereço ou lat, lon" aria-label="Pesquisar endereço ou coordenadas" value={address} onChange={e => setAddress(e.target.value)} onKeyDown={e => { if (e.key === 'Enter')
            search(); }}/><button title="Pesquisar" className="icon-button" onClick={search}>{searching ? <Loader2 size={15} className="spin"/> : <Search size={15}/>}</button></div>{searchResults.map((r, i) => <button key={i} className="search-result" onClick={() => { change(v => { v.terrain.origin = { lat: Number(r.lat), lon: Number(r.lon) }; v.terrain.address = r.display_name; v.demo = false; }); setSearchResults([]); }}>{r.display_name}</button>)}<p className="hint">{s.terrain.address}</p><p className="hint">{projection(s.terrain.origin).label} · metros</p><div className="fields-grid"><Field label="Latitude" value={s.terrain.origin.lat} min={-79} max={83} step={.00001} onChange={n => change(v => { v.terrain.origin.lat = n; })}/><Field label="Longitude" value={s.terrain.origin.lon} min={-179} max={179} step={.00001} onChange={n => change(v => { v.terrain.origin.lon = n; })}/></div></Section><Section title="Perímetro do terreno" badge={s.terrain.points.length + ' vértices'}><button className="button full" onClick={() => setDraw(v => !v)}><PenLine size={14}/>{draw ? 'Cancelar desenho' : 'Desenhar novo terreno'}</button><p className="hint">Arraste vértices para editar. Use o botão direito para excluir.</p>{s.terrain.points.map((p, i) => <div className="vertex-row" key={i}><strong>P{i + 1}</strong><input aria-label={`P${i + 1} coordenada X`} type="number" value={Math.round(p.x * 100) / 100} step=".1" onChange={e => { const n = Number(e.target.value); if (Number.isFinite(n))
            setPoints(s.terrain.points.map((v, j) => j === i ? { ...v, x: n } : v)); }}/><input aria-label={`P${i + 1} coordenada Y`} type="number" value={Math.round(p.y * 100) / 100} step=".1" onChange={e => { const n = Number(e.target.value); if (Number.isFinite(n))
            setPoints(s.terrain.points.map((v, j) => j === i ? { ...v, y: n } : v)); }}/><small>m</small></div>)}<button className="text-button" onClick={() => geoInput.current?.click()}><Download size={13}/>Importar GeoJSON</button></Section><Section title="Frentes e confrontações" initial={false}>{s.terrain.points.map((p, i) => <label className="edge-row" key={i}><span>P{i + 1} → P{(i + 1) % s.terrain.points.length + 1}<small>{number(distance(p, s.terrain.points[(i + 1) % s.terrain.points.length]), 2)} m</small></span><select aria-label={`Tipo do segmento ${i + 1}`} value={s.terrain.edgeTypes[i] ?? 'Lateral'} onChange={e => change(v => { v.terrain.edgeTypes[i] = e.target.value as 'Frente'; })}><option>Frente</option><option>Lateral</option><option>Fundos</option></select></label>)}</Section></>}
 {stage !== 0 && <><Section title="Edificação" badge={b.towers.length + ' torres'}><Field label="Número de torres" value={b.towers.length} min={1} max={16} unit="torres" onChange={n=>{if(!Number.isInteger(n))return notify('Informe um número inteiro de torres.');change(v=>Object.assign(v,resizeTowers(v,n)));setTowerIndex(i=>Math.min(i,n-1))}}/><div className="tower-tabs">{b.towers.map((tower, i) => <button key={tower.id} className={towerIndex === i ? 'selected' : ''} onClick={() => { setTowerIndex(i); setSelected(null); }}>{tower.name}</button>)}<button title="Adicionar torre" disabled={b.towers.length >= 16} onClick={()=>change(v=>Object.assign(v,resizeTowers(v,v.building.towers.length+1)))}><Plus size={13}/></button></div><div className="fields-grid"><Field label="Largura da lâmina" value={t.width} min={8} max={80} step={.5} unit="m" onChange={v => updateTower('width', v)}/><Field label="Profundidade" value={t.depth} min={8} max={80} step={.5} unit="m" onChange={v => updateTower('depth', v)}/></div><Field label="Pavimentos tipo" value={b.floors} min={1} max={60} unit="pav." range onChange={n => { updateBuilding('floors', n); setFloor(f => Math.min(f, n)); }}/><div className="fields-grid"><Field label="Altura entre pisos" value={b.floorHeight} min={2.5} max={5} step={.1} unit="m" onChange={n => updateBuilding('floorHeight', n)}/><Field label="Altura do térreo" value={b.groundHeight} min={2.5} max={8} step={.1} unit="m" onChange={n => updateBuilding('groundHeight', n)}/></div><div className="derived-row"><span>Altura total</span><b>{number(c.height, 1)} m</b></div></Section><Section title="Posição e orientação" initial={stage === 1}><div className="fields-grid"><Field label="Posição X (leste)" value={t.x} min={-500} max={500} step={.5} unit="m" onChange={v => updateTower('x', v)}/><Field label="Posição Y (norte)" value={t.y} min={-500} max={500} step={.5} unit="m" onChange={v => updateTower('y', v)}/></div><Field label="Rotação da torre" value={t.rotation} min={-180} max={180} step={1} unit="°" range onChange={v => updateTower('rotation', v)}/>{b.towers.length > 1 && <button className="text-button danger" onClick={() => { change(v => { const id=v.building.towers[towerIndex].id;v.building.towers.splice(towerIndex,1);v.building.drawings=v.building.drawings.filter(d=>d.towerId!==id);v.building.unitOverrides=v.building.unitOverrides.filter(u=>!u.id.startsWith(id+'-u')); }); setTowerIndex(0); }}><Trash2 size={12}/>Remover esta torre</button>}</Section></>}
 {(stage === 1 || stage === 2) && <><Section title="Recuos e envelope" initial={stage === 1}><div className="fields-grid"><Field label="Frontal" value={s.urban.front} max={50} step={.5} unit="m" onChange={v => updateUrban('front', v)}/><Field label="Laterais" value={s.urban.side} max={50} step={.5} unit="m" onChange={v => updateUrban('side', v)}/><Field label="Fundos" value={s.urban.rear} max={50} step={.5} unit="m" onChange={v => updateUrban('rear', v)}/><Field label="Altura máxima" value={s.urban.maxHeight} min={3} max={400} unit="m" onChange={v => updateUrban('maxHeight', v)}/></div><div className="fields-grid"><Field label="TO máxima" value={s.urban.maxOccupancy} min={1} max={100} unit="%" onChange={v => updateUrban('maxOccupancy', v)}/><Field label="CA máximo" value={s.urban.maxCA} min={.1} max={30} step={.1} onChange={v => updateUrban('maxCA', v)}/></div><div className="fields-grid"><Field label="Permeável mínimo" value={s.urban.minPermeable} max={100} step={.5} unit="%" onChange={v=>updateUrban('minPermeable',v)}/><Field label="Pavimentos máximos" value={s.urban.maxFloors} min={1} max={80} onChange={v=>updateUrban('maxFloors',v)}/><Field label="Vagas por unidade" value={s.urban.parkingPerUnit} max={5} step={.1} onChange={v=>updateUrban('parkingPerUnit',v)}/></div><label className="check-field"><input type="checkbox" checked={s.urban.balconyComputable} onChange={e=>updateUrban('balconyComputable',e.target.checked)}/>Varandas computáveis</label><label className="check-field"><input type="checkbox" checked={s.urban.garageComputable} onChange={e=>updateUrban('garageComputable',e.target.checked)}/>Garagens computáveis</label><textarea aria-label="Fonte dos parâmetros" value={s.urban.source} onChange={e => updateUrban('source', e.target.value)} placeholder="Fonte dos parâmetros urbanísticos"/><p className="hint">Premissas informadas pelo usuário. Sem validação legal automática.</p></Section></>}
 {(stage === 2 || stage === 3) && <><Section title="Unidades e circulação" initial={stage === 3}><label className="field"><span>Unidades por pavimento / torre</span><select value={b.unitsPerFloor} onChange={e => { updateBuilding('unitsPerFloor', Number(e.target.value) as 4); setSelected(null); }}><option value={4}>4 unidades</option><option value={8}>8 unidades</option><option value={12}>12 unidades</option></select></label><div className="fields-grid"><Field label="Corredor" value={b.corridor} min={1.2} max={4} step={.1} unit="m" onChange={v => updateBuilding('corridor', v)}/><Field label="Núcleo · largura" value={b.coreWidth} min={3} max={8} step={.5} unit="m" onChange={v => updateBuilding('coreWidth', v)}/><Field label="Núcleo · profund." value={b.coreDepth} min={4} max={10} step={.5} unit="m" onChange={v => updateBuilding('coreDepth', v)}/><Field label="Varandas" value={b.balcony} min={0} max={4} step={.1} unit="m" onChange={v => updateBuilding('balcony', v)}/></div><button className="text-button" onClick={() => { updateBuilding('unitOverrides', []); notify('Distribuição simétrica regenerada.'); }}><Layers3 size={12}/>Redistribuir unidades</button><p className="hint">Quatro alas retangulares ao redor de um corredor e núcleo centrais. A distribuição é conceitual.</p></Section><Section title="Cobertura e paisagismo" initial={false}><Field label="Lazer adicional na cobertura" value={b.leisureArea} max={2000} unit="m²" onChange={v => updateBuilding('leisureArea', v)}/><Field label="Área permeável declarada" value={b.permeableArea} max={100000} unit="m²" onChange={v => updateBuilding('permeableArea', v)}/><p className="hint">Vegetação ilustrativa. A área permeável é uma premissa manual.</p></Section></>}
 {stage === 3 && <Section title="Elemento selecionado">{chosenUnit ? <><p className="hint">Unidade {floor}{chosenUnit.name} · arraste na planta para mover. Esta distribuição repete nos pavimentos tipo.</p><div className="fields-grid"><Field label="Largura" value={chosenUnit.width} min={.5} max={80} step={.1} unit="m" onChange={n => change(v => { v.building.unitOverrides = v.building.unitOverrides.filter(u => u.id !== chosenUnit.id); v.building.unitOverrides.push({ ...chosenUnit, width: n }); })}/><Field label="Profundidade" value={chosenUnit.depth} min={.5} max={80} step={.1} unit="m" onChange={n => change(v => { v.building.unitOverrides = v.building.unitOverrides.filter(u => u.id !== chosenUnit.id); v.building.unitOverrides.push({ ...chosenUnit, depth: n }); })}/></div></> : chosenDrawing ? <><p className="hint">{chosenDrawing.type === 'wall' ? 'Parede conceitual' : chosenDrawing.type === 'text' ? 'Anotação' : 'Volume livre'} · pavimento {chosenDrawing.floor}</p><button className="text-button danger" onClick={deleteSelected}><Trash2 size={13}/>Excluir elemento</button></> : <p className="hint">Selecione uma unidade ou desenho na planta. Use as ferramentas para traçar paredes, volumes e anotações.</p>}</Section>}
 {stage === 4 && <><Section title="Subsolos"><div className="fields-grid"><Field label="Pavimentos" value={b.garageFloors} min={0} max={5} onChange={n => { updateBuilding('garageFloors', n); setFloor(f => Math.max(1, Math.min(f, n))); }}/><Field label="Largura" value={b.garageWidth} min={8} max={150} unit="m" onChange={v => updateBuilding('garageWidth', v)}/><Field label="Profundidade" value={b.garageDepth} min={8} max={150} unit="m" onChange={v => updateBuilding('garageDepth', v)}/></div><button className="button full" onClick={() => { if (!b.garageFloors)
            return notify('Configure pelo menos um subsolo.'); updateBuilding('parking', autoParking(s)); notify('Duas fileiras com corredor central de 6 m foram distribuídas. Rampas não incluídas.'); }}><Grid2X2 size={14}/>Distribuição inicial</button><button className="text-button" onClick={() => { if (!b.garageFloors)
            return notify('Configure pelo menos um subsolo.'); const bb = bounds(s.terrain.points); updateBuilding('parking', [...b.parking, { id: crypto.randomUUID(), x: (bb.minX + bb.maxX) / 2, y: (bb.minY + bb.maxY) / 2, width: 2.5, depth: 5, rotation: 0, type: 'Comum', floor }]); }}><Plus size={13}/>Adicionar vaga</button></Section><Section title="Vaga selecionada">{chosenParking ? <><label className="field"><span>Tipo</span><select value={chosenParking.type} onChange={e => change(v => { v.building.parking.find(p => p.id === selected)!.type = e.target.value as 'Comum'; })}><option>Comum</option><option>Acessível</option><option>Elétrica</option></select></label><div className="fields-grid"><Field label="Largura" value={chosenParking.width} min={1.8} max={5} step={.1} unit="m" onChange={n => change(v => { v.building.parking.find(p => p.id === selected)!.width = n; })}/><Field label="Comprimento" value={chosenParking.depth} min={3} max={8} step={.1} unit="m" onChange={n => change(v => { v.building.parking.find(p => p.id === selected)!.depth = n; })}/></div><Field label="Rotação" value={chosenParking.rotation} min={-180} max={180} unit="°" range onChange={n => change(v => { v.building.parking.find(p => p.id === selected)!.rotation = n; })}/><button className="text-button danger" onClick={deleteSelected}><Trash2 size={12}/>Excluir vaga</button></> : <p className="hint">Selecione uma vaga para mover, girar e ajustar dimensões.</p>}</Section></>}
 <div className="scope-note"><Info size={14}/><p>Estudo de massa e desenhos conceituais.<br />Não substitui projeto técnico.</p></div></div><div className="panel-foot"><button onClick={() => setModal('help')}><Info size={13}/>Guia e limitações<ArrowUpRight size={13}/></button></div></aside>}
 <main className={'viewport '+(stage>=5?'cad-viewport':'')}>{cadMounted&&<CadCraftEditor active={stage===5} scenario={s} studyId={study.id} studyName={study.name} company={company} towerId={t.id} floor={floor} readOnly={!!readOnly} onTower={id=>setTowerIndex(Math.max(0,b.towers.findIndex(t=>t.id===id)))} onFloor={setFloor} beforeOpen={saveNow} onDirty={setCadDirty} onMessage={notify} onApply={(drawings,target)=>{if(b.drawings.some(d=>d.towerId===target.towerId&&d.floor===target.floor&&(d.type==='door'||d.type==='window'))&&!confirm('Aplicar as paredes do CAD substituirá as paredes e aberturas guiadas deste pavimento. As portas e janelas precisarão ser inseridas novamente. Continuar?'))return;change(v=>{const preserved=v.building.drawings.filter(d=>d.towerId!==target.towerId||d.floor!==target.floor||(['rectangle','room'] as string[]).includes(d.type));if(preserved.length+drawings.length>300)throw Error('O limite é de 300 desenhos no modelo.');v.building.drawings=[...preserved,...drawings]});notify('Paredes e anotações importadas. Confira a planta e o modelo 3D.')}}/>}
 {stage===34&&<BuildWorkspace key={company+s.id} study={study} s={s} company={company} readOnly={!!readOnly} onChange={change}/>}
 {stage===33&&<ProjectStudio company={company} studyId={study.id} key={study.id+"-"+s.id+"-"+company} s={s} studyName={study.name} readOnly={!!readOnly} onChange={change} onMessage={notify} onExport={()=>exportFile('json')}/> }
 {stage===32&&<SalesSimulation key={s.id} s={s} onChange={change} onMessage={notify} onEdit={(id,f)=>{setTowerIndex(Math.max(0,b.towers.findIndex(t=>t.id===id)));setFloor(f);setStage(7)}} dark={dark} readOnly={!!readOnly}/>}
 {stage===31&&<DecisionWorkspace key={s.id} s={s} onChange={value=>change(v=>{v.decision=value})} onPDF={()=>exportFile('pdf')} readOnly={!!readOnly}/>}
 {stage===27&&<ModelMapWorkspace key={s.id} s={s} onChange={change} onMessage={notify} readOnly={!!readOnly}/>}
 {stage===28&&<RegulationWorkspace key={s.id} s={s} onChange={value=>change(v=>{v.regulation=value})} readOnly={!!readOnly}/>}
 {stage===29&&<CashflowWorkspace key={s.id} s={s} onChange={value=>change(v=>{v.cashflow=value})} onPDF={()=>exportFile('pdf')} readOnly={!!readOnly}/>}
 {stage===30&&<MarketWorkspace key={s.id} s={s} onChange={value=>change(v=>{v.market=value})} onCosts={(values,reference)=>change(v=>{Object.assign(v.finance,values);v.market={comparables:v.market?.comparables??[],costReference:reference}})} onPrice={n=>change(v=>{v.finance.salePerM2=n})} readOnly={!!readOnly}/>}
 {stage===26&&<BrazilWorkspace s={s} readOnly={!!readOnly} onSettings={(id,settings)=>change(v=>{v.municipal={...v.municipal,[id]:settings}})} onPoints={setPoints} onLocate={(lon,lat,city,source)=>{change(v=>{v.terrain.origin={lon,lat};v.terrain.address='Implantação conceitual · '+city;v.terrain.provenance={municipality:city,url:source,reference:'Posicionamento manual por clique; perímetro não cadastral',retrievedAt:new Date().toISOString()};v.urban.source=('REVISAR parâmetros locais: estudo reposicionado em '+city+'. '+v.urban.source).slice(0,2000)});notify('Estudo posicionado. Desenhe o terreno real e revise os parâmetros locais.')}} onTowerMove={(id,p)=>change(v=>{const tower=v.building.towers.find(t=>t.id===id);if(tower)Object.assign(tower,p)})} onImport={(file,municipality,url)=>importGeo(file,{municipality,url})} onMessage={notify} onOpportunity={city=>{setOpportunityCity(city);setStage(25)}} onSetup={()=>setModal('setup')} onLegacy={()=>{setStage(12);setMunicipalMenuOpen(true)}}/>}
 {stage===25&&<Prospecting key={company} company={company} readOnly={!!readOnly} currentStudyId={study.id} initialCity={opportunityCity} onOpenStudy={async id=>{await openProject(id);setStage(8)}} onSources={()=>setStage(26)}/>}
 {stage===6&&<ContextMaps s={s} onChange={settings=>change(v=>{v.mapContext=settings})} onPoints={setPoints} onTowerMove={(id,p)=>change(v=>{const tower=v.building.towers.find(t=>t.id===id);if(tower)Object.assign(tower,p)})} onMessage={notify} readOnly={!!readOnly}/>}
 {stage===7&&<div className="guided-page"><div className="guided-page-header"><div><span className="eyebrow">ASSISTENTE DE DESENHO</span><h1>Desenhe por clique<span>.</span></h1></div><select aria-label="Alternativa do desenho guiado" value={study.activeId} onChange={e=>mutate(v=>{v.activeId=e.target.value})}>{study.scenarios.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div><GuidedDrawing key={s.id} initialTowerId={t.id} initialFloor={floor} s={s} onChange={drawings=>updateBuilding('drawings',drawings)} onMessage={notify} readOnly={!!readOnly} dark={dark}/></div>}
 {stage===8&&<Feasibility onCashflow={()=>setStage(29)} study={study} onChange={(k,n)=>change(v=>{v.finance[k]=n})} onDuplicate={duplicate} onActive={id=>mutate(v=>{v.activeId=id})} onPDF={()=>exportFile('pdf')} readOnly={!!readOnly}/>}
 {stage===9&&<AccountManager user={user} company={company} companies={companies} onCompany={async id=>{await saveNow();await openWorkspace(id)}} onCreateCompany={async c=>{await saveNow();setCompanies(a=>[...a,c]);await openWorkspace(c.id)}} onMessage={notify}/>}
 {stage>=13&&stage<13+expandedCities.length&&<RegionalCityWorkspace key={stage+'-'+s.id} city={expandedCities[stage-13]} s={s} onSettings={(id,settings)=>change(v=>{v.municipal={...v.municipal,[id]:settings}})} onPoints={setPoints} onLocate={(lon,lat,city,source)=>{change(v=>{v.terrain.origin={lon,lat};v.terrain.address='Implantação conceitual · '+city;v.terrain.provenance={municipality:city,url:source,reference:'Posicionamento manual por clique; perímetro não cadastral',retrievedAt:new Date().toISOString()};v.urban.source=('REVISAR: implantação reposicionada em '+city+'. Conferir lote, frentes, recuos e parâmetros legais. '+v.urban.source).slice(0,2000)});notify('Implantação posicionada em '+city+'. Dimensões preservadas; confira o perímetro real e as regras.')}} onTowerMove={(id,p)=>change(v=>{const tower=v.building.towers.find(t=>t.id===id);if(tower)Object.assign(tower,p)})} onImport={(file,municipality,url)=>importGeo(file,{municipality,url})} onMessage={notify} readOnly={!!readOnly}/>}
 {stage>=10&&stage<=12&&<MunicipalWorkspace key={stage+'-'+s.id} city={stage===10?'chapeco':stage===11?'xaxim':'region'} s={s} onSettings={(id,settings)=>change(v=>{v.municipal={...v.municipal,[id]:settings}})} onParcel={parcel=>{change(v=>Object.assign(v,useParcel(v,parcel)));notify('Lote cadastral aplicado à alternativa. Marque as frentes e confira os recuos, as torres e os conflitos.')}} onPoints={setPoints} onTowerMove={(id,p)=>change(v=>{const tower=v.building.towers.find(t=>t.id===id);if(tower)Object.assign(tower,p)})} onImport={(file,municipality,url)=>importGeo(file,{municipality,url})} onReview={()=>setStage(0)} onMessage={notify} readOnly={!!readOnly}/>}
 {stage<5&&<><div className="viewport-heading"><div><span className="eyebrow">{String(stage + 1).padStart(2, '0')} / CONCEPÇÃO DO EMPREENDIMENTO</span><h1>{stages[stage].name}<span className="concept-tag">CONCEITUAL</span></h1></div><div className="viewport-actions">{view==='3d'&&<button className="button" aria-pressed={massing} onClick={()=>setMassing(v=>!v)}>{massing?'Volumetria transparente':'Modelo arquitetônico'}</button>}<button className="button" onClick={()=>setMapPreview(true)}><Map size={14}/>Ver no mapa</button>{!leftOpen && <button title="Abrir parâmetros" className="icon-button" onClick={() => setLeftOpen(true)}><SlidersHorizontal size={17}/></button>}<div className="view-switch">{stage === 0 ? <><button className={mapMode ? 'selected' : ''} onClick={() => { setMapMode(true); setView('map'); }}><Map size={13}/>Mapa</button><button className={!mapMode ? 'selected' : ''} onClick={() => { setMapMode(false); setView('2d'); }}><Grid2X2 size={13}/>Grade</button></> : <><button className={view === '2d' ? 'selected' : ''} onClick={() => setView('2d')}><PanelsTopLeft size={13}/>2D</button><button className={view === '3d' ? 'selected' : ''} onClick={() => setView('3d')}><Box size={13}/>3D</button></>}</div>{!rightOpen && <button title="Abrir indicadores" className="icon-button" onClick={() => setRightOpen(true)}><Settings2 size={16}/></button>}</div></div>
 <div className={"viewport-canvas"+(presentation?" presentation-canvas":"")}><div className="canvas-topline"><div className="canvas-label"><span className="status-light green"/>{view === '3d' ? 'Perspectiva do conjunto' : stage === 0 ? 'Terreno georreferenciado' : stage === 4 ? 'Planta de estacionamento' : stage === 1 ? 'Implantação geral' : t.name + ' · Pavimento ' + floor}<small>{view === '3d' ? 'Órbita livre' : stage === 0 ? 'WGS84 / UTM' : 'Escala dinâmica'}</small></div><div className="undo-group"><button title="Desfazer (Ctrl+Z)" disabled={!undo.length} onClick={undoAction}><Undo2 size={15}/></button><button title="Refazer (Ctrl+Shift+Z)" disabled={!redo.length} onClick={redoAction}><Redo2 size={15}/></button></div></div>
 {stage === 0 && mapMode ? <PosteGridMap s={s} draw={draw} onDrawEnd={() => setDraw(false)} onPoints={setPoints} onMessage={notify}/> : view === '3d' ? <Scene3D ref={scene} scenario={s} layers={layers} cut={cut ? cutHeight : null} selectedFloor={floor} onFloor={setFloor} dark={dark} massing={massing}/> : <Plan2D s={s} mode={mode} draw={draw} onDrawEnd={() => setDraw(false)} onPoints={setPoints} onUnitMove={unitMove} onParkingMove={parkingMove} selected={selected} onSelect={setSelected} floor={floor} onMessage={notify} towerIndex={towerIndex} drawingTool={drawingTool} onDrawingMove={(id,p)=>change(v=>{const d=v.building.drawings.find(d=>d.id===id);if(d?.hostWallId)return;translateDrawing(v.building.drawings,id,p)})} onDrawing={d => { change(v => { if(v.building.drawings.length<300)v.building.drawings.push(d);else notify('Limite de 300 elementos por alternativa.'); }); setSelected(d.id); setDrawingTool('select'); }}/>}
 {presentation&&<button className="button primary exit-presentation" onClick={()=>setPresentation(false)}><X size={15}/>Voltar ao estúdio</button>}
 {view === '3d' && <><div className="floating-tools"><button title="Vista em perspectiva" onClick={() => scene.current?.view('iso')}><Rotate3D size={18}/></button><button title="Enquadrar modelo" onClick={()=>scene.current?.view('fit')}><Maximize size={17}/></button><button title="Vista superior" onClick={() => scene.current?.view('top')}><PanelsTopLeft size={17}/></button><span /><button title="Aproximar" onClick={() => scene.current?.zoom(.88)}><Plus size={18}/></button><button title="Afastar" onClick={() => scene.current?.zoom(1.12)}><Minus size={18}/></button><span /><button title="Camadas" className={showLayers ? 'selected' : ''} onClick={() => setShowLayers(v => !v)}><Layers3 size={18}/></button><button title="Exportar vista" onClick={() => exportFile('png')}><Download size={17}/></button></div><div className="orientation"><button title="Perspectiva" onClick={() => scene.current?.view('iso')}><svg viewBox="0 0 70 70"><path d="m35 5 27 16v32L35 68 8 53V21Z" fill="var(--panel)" stroke="var(--border)"/><path d="m8 21 27 16 27-16M35 37v31" fill="none" stroke="var(--border)"/><text x="35" y="25" textAnchor="middle">TOPO</text><text x="18" y="48">F</text><text x="47" y="48">L</text></svg></button><span>N</span></div><div className="view-presets"><button onClick={() => scene.current?.view('iso')}>Perspectiva</button><button onClick={() => scene.current?.view('front')}>Frontal</button><button onClick={() => scene.current?.view('side')}>Lateral</button><button onClick={() => scene.current?.view('top')}>Superior</button></div>{showLayers && <div className="layers-popover"><strong>Camadas do modelo</strong>{(Object.keys(layerLabels) as (keyof Layers)[]).map(k => <button key={k} onClick={() => setLayers(v => ({ ...v, [k]: !v[k] }))}>{layers[k] ? <Eye size={14}/> : <EyeOff size={14}/>}<span>{layerLabels[k]}</span><span className={'layer-check ' + (layers[k] ? 'checked' : '')}>{layers[k] && <Check size={11}/>}</span></button>)}</div>}</>}
 {stage === 3 && view === '2d' && <div className="drawing-tools">{[{ id: 'select', icon: MousePointer2, label: 'Selecionar' }, { id: 'wall', icon: PenLine, label: 'Parede' }, { id: 'rectangle', icon: Square, label: 'Volume' }, { id: 'text', icon: Type, label: 'Anotação' }].map(v => <button key={v.id} className={drawingTool === v.id ? 'selected' : ''} onClick={() => setDrawingTool(v.id)} title={v.label}><v.icon size={16}/><span>{v.label}</span></button>)}</div>}
 {view === '3d' && <div className="cut-panel"><div><label><input type="checkbox" checked={cut} onChange={e => setCut(e.target.checked)}/><span>Corte horizontal</span></label><small>{cut ? number(cutHeight, 1) + ' m' : 'Desativado'}</small></div>{cut && <input aria-label="Altura do corte horizontal" type="range" min="0" max={c.height + 3} step=".1" value={cutHeight} onChange={e => setCutHeight(Number(e.target.value))}/>}</div>}
 {view === '3d' && <div className="model-caption"><span className="caption-line"/><div><strong>{study.name}</strong><small>{b.towers.length} torres · {b.floors} pavimentos tipo · {number(c.height, 1)} m</small></div></div>}
 {!ready && <div className="loading-overlay"><Loader2 className="spin" size={22}/><span>Abrindo seus estudos…</span></div>}
 </div>
 <div className="viewport-bottom"><div className="floor-control"><Layers3 size={15}/><span>{stage === 4 ? 'Subsolo' : 'Pavimento'}</span><button title="Pavimento anterior" onClick={() => setFloor(f => Math.max(1, f - 1))}><Minus size={13}/></button><b>{String(Math.min(floor, stage === 4 ? Math.max(1, b.garageFloors) : b.floors)).padStart(2, '0')}</b><button title="Próximo pavimento" onClick={() => setFloor(f => Math.min(stage === 4 ? Math.max(1, b.garageFloors) : b.floors, f + 1))}><Plus size={13}/></button><span className="floor-total">/ {stage === 4 ? b.garageFloors : b.floors}</span></div><div className="usage-legend"><span><i className="residential-dot"/>Residencial</span><span><i className="common-dot"/>Circulação</span><span><i className="leisure-dot"/>Varandas / lazer</span></div><span className="metric-badge">METROS · m²</span></div>
 </>}</main>
 {rightOpen && stage<5 && <aside className="results"><div className="resize-handle left" onPointerDown={e => resizePanel(e, 'right')} title="Redimensionar painel"/><div className="panel-heading"><span><Building2 size={15}/>Resumo do modelo</span><button className="icon-button" title="Recolher resumo" onClick={() => setRightOpen(false)}><PanelRightClose size={15}/></button></div><div className="panel-scroll"><div className="summary-hero"><span>ÁREA CONSTRUÍDA TOTAL</span><div>{number(c.total)}<small>m²</small></div><p>{number(c.efficiency, 1)}% de área privativa vendável</p><div className="efficiency-bar"><i style={{ width: Math.max(0, Math.min(100, c.efficiency)) + '%' }}/></div><div className="hero-foot"><span>Área privativa</span><strong>{number(c.sellable)} m²</strong></div></div><div className="stats-grid"><div><span><Building2 size={14}/>Unidades</span><strong>{c.unitCount}</strong><small>{b.unitsPerFloor} por pav. / torre</small></div><div><span><CarFront size={14}/>Vagas</span><strong>{c.parkingEstimated}<sup>est.</sup></strong><small>{c.parkingDrawn} desenhadas</small></div></div><Section title="Viabilidade resumida"><div className="metric-row"><span>VGV estimado</span><b>R$ {number(c.vgv)}</b></div><div className="metric-row"><span>Custo da obra</span><b>R$ {number(c.construction)}</b></div><div className="metric-row"><span>Margem / receita</span><b>{number(c.margin,1)}%</b></div><button className="text-button" onClick={()=>setStage(8)}>Abrir análise e sensibilidade ↗</button></Section><Section title="Quadro de áreas"><div className="metric-row"><span>Terreno</span><b>{number(c.landArea, 1)} <small>m²</small></b></div><div className="metric-row"><span>Envelope edificável</span><b>{number(c.envelopeArea, 1)} <small>m²</small></b></div><div className="metric-row"><span>Residencial</span><b>{number(c.residential)} <small>m²</small></b></div><div className="metric-row"><span>Varandas</span><b>{number(c.balconies)} <small>m²</small></b></div><div className="metric-row"><span>Térreo</span><b>{number(c.ground)} <small>m²</small></b></div><div className="metric-row"><span>Subsolos</span><b>{number(c.garage)} <small>m²</small></b></div><div className="metric-row"><span>Lazer adicional</span><b>{number(c.leisure)} <small>m²</small></b></div><div className="metric-row total"><span>Área comum</span><b>{number(c.common)} <small>m²</small></b></div></Section><Section title="Parâmetros de ocupação"><div className="limit-header"><span>Taxa de ocupação</span><b>{number(c.occupancy, 1)}<small> / {s.urban.maxOccupancy}%</small></b></div><div className="limit-bar"><i className={c.occupancy > s.urban.maxOccupancy ? 'over' : ''} style={{ width: Math.min(100, c.occupancy / s.urban.maxOccupancy * 100) + '%' }}/></div><div className="limit-header"><span>Coef. de aproveitamento</span><b>{number(c.ca, 2)}<small> / {s.urban.maxCA}</small></b></div><div className="limit-bar"><i className={c.ca > s.urban.maxCA ? 'over' : ''} style={{ width: Math.min(100, c.ca / s.urban.maxCA * 100) + '%' }}/></div><p className="hint">Limites demonstrativos ou informados pelo usuário.</p></Section><Section title="Verificações geométricas" badge={String(c.alerts.length)}>{c.alerts.length ? c.alerts.slice(0, 8).map((a, i) => <div className={'alert ' + a.type} key={i}><AlertTriangle size={13}/><p>{a.text}</p></div>) : <div className="alert success"><CheckCircle2 size={14}/>Nenhum conflito geométrico detectado.</div>}<p className="hint">Checagens preliminares. Não representam aprovação técnica ou legal.</p></Section><button className="preview-card" onClick={() => { setStage(1); setView('2d'); }}><MiniModel s={s}/><span>Ver implantação<ArrowUpRight size={14}/></span></button></div><div className="panel-foot"><span className="status-light green"/>Modelo e viabilidade · v1.4</div></aside>}
 </div>
 </div></div>
 <footer className="statusbar"><div><span className="status-light green"/> {user ? <button onClick={() => setStage(9)}>{activeCompany?.name ?? 'Meu escritório'}</button> : <a href="./login.php" target="_top">Entre para salvar seus estudos<ArrowUpRight size={11}/></a>}<span className="status-sep"/> {s.demo ? 'Estudo demonstrativo' : 'Premissas do usuário'}</div><span>Arraste para {view === '3d' ? 'orbitar · scroll para aproximar' : 'editar'}<kbd>Ctrl</kbd><kbd>Z</kbd>desfazer</span><button onClick={() => setModal('help')}><Info size={12}/>Concepção, não projeto executivo</button></footer>
 <input type="file" accept=".json" ref={jsonInput} hidden onChange={e => { importStudy(e.target.files?.[0]); e.target.value = ''; }}/><input type="file" accept=".json,.geojson" ref={geoInput} hidden onChange={e => { importGeo(e.target.files?.[0]); e.target.value = ''; }}/>
 {toast && <div className="toast" role="status"><Info size={16}/><span>{toast}</span><button title="Fechar aviso" onClick={() => setToast('')}><X size={14}/></button></div>}
 {mapPreview&&<ProjectMapDialog s={s} onModelsChange={models=>change(v=>{v.mapModels=models})} onClose={closeMap} onPoints={setPoints} onTowerMove={(id,p)=>change(v=>{const tower=v.building.towers.find(t=>t.id===id);if(tower)Object.assign(tower,p)})} onMessage={notify} readOnly={!!readOnly}/>}
 {assistantOpen&&!mapPreview&&<StudyAssistant s={s} towerId={t.id} readOnly={!!readOnly} onClose={()=>setAssistantOpen(false)} onApply={next=>{change(v=>Object.assign(v,next));setFloor(f=>Math.min(f,next.building.floors));setTowerIndex(i=>Math.min(i,next.building.towers.length-1))}}/>}
 {modal==='setup'&&<SetupWizard key={study.id} study={study} onClose={()=>setModal(null)} onApply={next=>{mutate(v=>Object.assign(v,next));setModal(null);setTowerIndex(0);setStage(7);notify('Parametrização aplicada. Revise os alertas geométricos.')}}/>}
 {modal && modal!=='setup' && <div className="modal-backdrop" onClick={() => setModal(null)}><section className={'modal ' + (modal === 'projects' ? 'projects-modal' : '')} role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={e => e.stopPropagation()}><div className="modal-header"><div><span className="eyebrow">VÉRTICE / ESTÚDIO</span><h2 id="modal-title">{modal === 'export' ? 'Exportar estudo' : modal === 'projects' ? 'Meus estudos' : modal === 'versions' ? 'Histórico de versões' : modal === 'company' ? 'Escritório e acesso' : modal==='balconies'?'Varandas e fachadas':modal==='leisure'?'Lazer e cobertura':modal==='render'?'Renderização conceitual':'Do terreno à forma.'}</h2></div><button className="icon-button" aria-label="Fechar" onClick={() => setModal(null)}><X size={19}/></button></div>
 {modal==='balconies'&&<><p className="modal-intro">Ajuste as varandas das lâminas. O modelo, a planta e o quadro de áreas são recalculados juntos.</p><Field label="Profundidade das varandas" value={b.balcony} min={0} max={4} step={.1} unit="m" onChange={v=>updateBuilding('balcony',v)}/><label className="check-field"><input type="checkbox" checked={s.urban.balconyComputable} onChange={e=>updateUrban('balconyComputable',e.target.checked)}/>Incluir varandas na área computável</label><p>Área de varandas: <strong>{number(c.balconies)} m²</strong></p><button className="button primary" onClick={()=>{setStage(2);setView('3d');setModal(null)}}>Ver no edifício</button></>}
 {modal==='leisure'&&<><p className="modal-intro">Estudo preliminar das áreas adicionais na cobertura e da permeabilidade declarada.</p><Field label="Lazer adicional na cobertura" value={b.leisureArea} max={2000} unit="m²" onChange={v=>updateBuilding('leisureArea',v)}/><Field label="Área permeável declarada" value={b.permeableArea} max={100000} unit="m²" onChange={v=>updateBuilding('permeableArea',v)}/><p className="hint">A representação do lazer é ilustrativa. A área declarada não é medida automaticamente na imagem.</p><button className="button primary" onClick={()=>{setStage(2);setView('3d');setModal(null)}}>Ver cobertura em 3D</button></>}
 {modal==='render'&&<><p className="modal-intro">Captura da vista atual para apresentação ou referência de renderização.</p>{renderCapture?<img className="render-capture" src={renderCapture} alt="Captura do modelo conceitual atual"/>:<p className="hint">Abra o modelo 3D para capturar uma vista.</p>}<div className="page-actions"><button className="button" onClick={()=>{const image=scene.current?.capture();if(image)setRenderCapture(image);else {setStage(2);setView('3d');setModal(null);notify('Modelo 3D aberto. Ajuste a vista e reabra Render IA para capturar.')}}}>Recapturar vista</button><button className="button" disabled={!renderCapture} onClick={()=>{if(renderCapture)downloadDataURL(renderCapture,'vertice-referencia-render.png')}}>Baixar captura PNG</button></div><div className="integration-status"><strong>Provedor de IA não configurado</strong><p>A captura é uma imagem do modelo, não um render gerado por IA. Geração fotorealista, estilos e histórico dependem da integração de um provedor no backend.</p></div></>}
 {modal === 'export' && <><p className="modal-intro">Leve os desenhos e o modelo para a próxima etapa do projeto.</p><div className="export-grid">{[{id:'pdf',title:'Relatório de viabilidade',desc:'PDF · áreas, custos, desenhos e alertas',icon:Download}, { id: 'png', title: 'Imagem da vista', desc: 'PNG · modelo 3D ou planta 2D', icon: PanelsTopLeft }, { id: 'glb', title: 'Modelo tridimensional', desc: 'GLB · camadas ativas, sem corte físico', icon: Box }, { id: 'geo', title: 'Perímetro do terreno', desc: 'GeoJSON · WGS84', icon: MapPinned }, { id: 'json', title: 'Backup dos parâmetros', desc: 'JSON · estudos e alternativas, sem DXFs', icon: FolderOpen }, { id: 'csv', title: 'Quadro de áreas', desc: 'CSV · indicadores físicos e premissas', icon: Ruler }, { id: 'units', title: 'Relação de unidades', desc: 'CSV · unidades e áreas conceituais', icon: Layers3 }].map(v => <button key={v.id} onClick={() => exportFile(v.id)}><v.icon size={23}/><strong>{v.title}</strong><small>{v.desc}</small><ArrowUpRight size={15}/></button>)}</div><p className="hint">GLB e PNG 3D requerem a vista 3D aberta. PNG do mapa não está incluído. O corte horizontal é visual e não recorta a geometria exportada. PDF inclui as alternativas, fórmulas, premissas, implantação e planta conceitual. Os DXFs do CadCraft são arquivos separados: baixe-os no editor.</p></>}
 {modal === 'projects' && <><div className="modal-toolbar"><button className="button primary" onClick={newProject}><Plus size={15}/>Novo estudo</button><button className="button" onClick={() => jsonInput.current?.click()}><FolderOpen size={15}/>Importar backup</button></div><div className="project-list">{projects.map(p => <button key={p.id} onClick={() => openProject(p.id)}><span className="project-icon"><Building2 size={21}/></span><span><strong>{p.name}</strong><small>Versão {p.revision} · {new Date(p.updated_at).toLocaleString('pt-BR')}</small></span><ArrowUpRight size={17}/></button>)}{!projects.length && <p className="empty-list">{user ? 'Seu primeiro estudo será salvo automaticamente.' : 'Entre com sua conta para guardar e abrir estudos em outros dispositivos.'}</p>}</div>{!user && <a className="button primary" href="./login.php" target="_top">Entrar com e-mail<ArrowUpRight size={14}/></a>}</>}
 {modal === 'versions' && <><p className="modal-intro">Cada salvamento cria uma versão. Restaurar mantém o histórico e gera uma nova revisão.</p><div className="version-list">{versions.map(v => <button key={v.revision} onClick={() => restore(v.revision)}><History size={16}/><strong>Versão {v.revision}</strong><span>{new Date(v.created_at).toLocaleString('pt-BR')}</span><small>Restaurar</small></button>)}</div></>}
 {modal === 'help' && <><p className="modal-intro">Um espaço para explorar o potencial do terreno, desenhar alternativas e construir a primeira volumetria.</p><div className="help-flow">{stages.map((v, i) => <button key={v.name} onClick={() => { setStage(i); setModal(null); }}><span>{i + 1}</span><div><strong>{v.name}</strong><small>{v.sub}</small></div><ArrowRight size={16}/></button>)}</div><p className="help-limit">{helpText}</p><div className="help-shortcuts"><span><kbd>Ctrl</kbd><kbd>Z</kbd>Desfazer</span><span><kbd>Ctrl</kbd><kbd>S</kbd>Salvar</span><span><kbd>Esc</kbd>Selecionar</span></div></>}
 {modal === 'company' && <>{user ? <><p className="modal-intro">{user.name}<br /><small>{user.email}</small></p><label className="field"><span>Empresa ativa</span><select value={company} onChange={async (e) => { const id = e.target.value; try {
            await saveNow();
            await openWorkspace(id);
            setMembers([]);
        }
        catch (err) {
            notify((err as Error).message);
        } }}>{companies.map(v => <option key={v.id} value={v.id}>{v.name} · {v.role === 'owner' ? 'Proprietário' : v.role === 'editor' ? 'Editor' : 'Leitor'}</option>)}</select></label><div className="inline-form"><input placeholder="Nome de uma nova empresa" value={companyName} onChange={e => setCompanyName(e.target.value)}/><button className="button" onClick={async () => { try {
            const v = await post<Company>('./api/workspaces', { action: 'create', name: companyName });
            await saveNow();
            setCompanies(a => [...a, v]);
            await openWorkspace(v.id);
            setCompanyName('');
            notify('Empresa criada.');
        }
        catch (e) {
            notify((e as Error).message);
        } }}>Criar</button></div>{activeCompany?.role === 'owner' && <><h3>Permissões por e-mail</h3><p className="hint">Cadastre o e-mail da conta local do colaborador. O colaborador deve criar sua conta local com o e-mail autorizado; nenhum e-mail será enviado.</p><div className="inline-form"><input type="email" placeholder="colaborador@empresa.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}/><select value={inviteRole} onChange={e => setInviteRole(e.target.value)}><option value="editor">Editor</option><option value="viewer">Leitor</option></select></div><button className="button" onClick={async () => { try {
            await post('./api/workspaces', { action: 'invite', companyId: company, email: inviteEmail, role: inviteRole });
            notify('Permissão registrada. Nenhum e-mail foi enviado.');
            setInviteEmail('');
        }
        catch (e) {
            notify((e as Error).message);
        } }}>Conceder acesso</button><button className="text-button" onClick={async () => { try {
            setMembers(await post<{
                email: string;
                role: string;
            }[]>('./api/workspaces', { action: 'members', companyId: company }));
        }
        catch (e) {
            notify((e as Error).message);
        } }}>Ver membros</button>{members.map(m => <p key={m.email} className="member-row">{m.email}<small>{m.role}</small></p>)}</>}<p className="hint">Autenticação local. Recuperação de senha pela página de login.</p><a className="text-button" href="./logout.php" target="_top">Sair da conta<ExternalLink size={13}/></a></> : <><p className="modal-intro">A demonstração é editável. Entre para salvar no banco, manter versões e reabrir seus estudos.</p><a href="./login.php" target="_top" className="button primary">Entrar com e-mail<ArrowUpRight size={14}/></a></>}</>}
 </section></div>}
 </div>;
}
