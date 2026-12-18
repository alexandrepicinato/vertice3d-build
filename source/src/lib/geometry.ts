import proj4 from 'proj4';
import type { Point, Scenario, Tower, Parking } from './types';
export const cross = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
export const signedArea = (p: Point[]) => p.reduce((a, v, i) => { const n = p[(i + 1) % p.length]; return a + v.x * n.y - n.x * v.y; }, 0) / 2;
export const area = (p: Point[]) => Math.abs(signedArea(p));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const perimeter = (p: Point[]) => p.reduce((a, v, i) => a + distance(v, p[(i + 1) % p.length]), 0);
export function bounds(p: Point[]) { return { minX: Math.min(...p.map(x => x.x)), maxX: Math.max(...p.map(x => x.x)), minY: Math.min(...p.map(x => x.y)), maxY: Math.max(...p.map(x => x.y)) }; }
function onSegment(a: Point, b: Point, p: Point) { return Math.abs(cross(a, b, p)) < 1e-7 && p.x >= Math.min(a.x, b.x) - 1e-7 && p.x <= Math.max(a.x, b.x) + 1e-7 && p.y >= Math.min(a.y, b.y) - 1e-7 && p.y <= Math.max(a.y, b.y) + 1e-7; }
export function intersects(a: Point, b: Point, c: Point, d: Point) { return cross(a, b, c) * cross(a, b, d) < -1e-8 && cross(c, d, a) * cross(c, d, b) < -1e-8 || onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b); }
export function validatePolygon(p: Point[]): string | null { if (p.length < 3)
    return 'Adicione pelo menos três vértices.'; if (p.some((v, i) => distance(v, p[(i + 1) % p.length]) < .05))
    return 'Há vértices repetidos ou segmentos menores que 5 cm.'; for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++) {
        if (j === i + 1 || i === 0 && j === p.length - 1)
            continue;
        if (intersects(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length]))
            return 'O perímetro se cruza. Reposicione os vértices indicados.';
    } if (area(p) < 1)
    return 'O terreno precisa ter pelo menos 1 m².'; if (perimeter(p) > 5000)
    return 'Este núcleo atende lotes com perímetro até 5 km.'; return null; }
export function isConvex(p: Point[]) { const sign = Math.sign(signedArea(p)); return p.every((v, i) => cross(v, p[(i + 1) % p.length], p[(i + 2) % p.length]) * sign >= -1e-7); }
export function inside(p: Point, poly: Point[]) { let yes = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (onSegment(poly[j], poly[i], p))
        return true;
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)
        yes = !yes;
} return yes; }
export function envelope(s: Scenario): {
    points: Point[];
    error: string | null;
} { const p = s.terrain.points; const invalid = validatePolygon(p); if (invalid)
    return { points: [], error: invalid }; if (!isConvex(p))
    return { points: [], error: 'Lote côncavo: o envelope automático ainda não é suportado. Divida em lotes convexos ou revise a geometria.' }; let result = [...p]; const sign = Math.sign(signedArea(p)); for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], len = distance(a, b), type = s.terrain.edgeTypes[i] ?? 'Lateral';
    const offset = type === 'Frente' ? s.urban.front : type === 'Fundos' ? s.urban.rear : s.urban.side;
    const value = (v: Point) => sign * cross(a, b, v) / len - offset;
    const next: Point[] = [];
    for (let k = 0; k < result.length; k++) {
        const v = result[k], w = result[(k + 1) % result.length], fv = value(v), fw = value(w);
        if (fv >= -1e-8)
            next.push(v);
        if ((fv >= 0) !== (fw >= 0)) {
            const t = fv / (fv - fw);
            next.push({ x: v.x + (w.x - v.x) * t, y: v.y + (w.y - v.y) * t });
        }
    }
    result = next;
    if (result.length < 3 || area(result) < .01)
        return { points: [], error: 'Os recuos eliminam toda a área edificável. Revise os afastamentos.' };
} return { points: result, error: null }; }
export function rectangle(x: number, y: number, w: number, d: number, rotation = 0): Point[] { const a = rotation * Math.PI / 180; return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => ({ x: x + u * Math.cos(a) - v * Math.sin(a), y: y + u * Math.sin(a) + v * Math.cos(a) })); }
export const footprint = (t: Tower, balcony = 0) => rectangle(t.x, t.y, t.width, t.depth + balcony * 2, t.rotation);
export function overlaps(a: Point[], b: Point[]) { for (const poly of [a, b])
    for (let i = 0; i < poly.length; i++) {
        const v = poly[i], w = poly[(i + 1) % poly.length], axis = { x: -(w.y - v.y), y: w.x - v.x };
        const pa = a.map(x => x.x * axis.x + x.y * axis.y), pb = b.map(x => x.x * axis.x + x.y * axis.y);
        if (Math.max(...pa) <= Math.min(...pb) + 1e-7 || Math.max(...pb) <= Math.min(...pa) + 1e-7)
            return false;
    } return true; }
export function projection(origin: {
    lat: number;
    lon: number;
}) { const zone = Math.min(60, Math.max(1, Math.floor((origin.lon + 180) / 6) + 1)); const def = `+proj=utm +zone=${zone} ${origin.lat < 0 ? '+south' : ''} +datum=WGS84 +units=m +no_defs`; const base = proj4('EPSG:4326', def, [origin.lon, origin.lat]); return { label: `WGS84 / UTM ${zone}${origin.lat < 0 ? 'S' : 'N'}`, toLocal: (lon: number, lat: number) => { const [x, y] = proj4('EPSG:4326', def, [lon, lat]); return { x: x - base[0], y: y - base[1] }; }, toGeo: (p: Point) => proj4(def, 'EPSG:4326', [p.x + base[0], p.y + base[1]]) }; }
export type Unit = {
    id: string;
    name: string;
    x: number;
    y: number;
    width: number;
    depth: number;
    towerId: string;
};
export function units(s: Scenario, t: Tower): Unit[] { const b = s.building, n = b.unitsPerFloor / 4, wing = (t.width - b.coreWidth) / 2, depth = (t.depth - b.corridor) / 2; const out: Unit[] = [];
    if(wing<=.1||depth<=.1)return out; for (let side = 0; side < 2; side++)
    for (let row = 0; row < 2; row++)
        for (let k = 0; k < n; k++) {
            const index = out.length, id = t.id + '-u' + index;
            const w = wing / n;
            const u = { id, name: String(index + 1).padStart(2, '0'), towerId: t.id, x: (side === 0 ? -t.width / 2 : b.coreWidth / 2) + (k + .5) * w, y: (row === 0 ? -1 : 1) * (b.corridor / 2 + depth / 2), width: w, depth };
            out.push({ ...u, ...b.unitOverrides.find(v => v.id === id) });
        } return out; }
export function unitConflicts(s: Scenario, t: Tower) { const us = units(s, t), errors: string[] = []; const core = rectangle(0, 0, s.building.coreWidth, s.building.coreDepth), shell = rectangle(0, 0, t.width, t.depth), corridor = rectangle(0, 0, t.width, s.building.corridor); for (let i = 0; i < us.length; i++) {
    const u = us[i], p = rectangle(u.x, u.y, u.width, u.depth);
    if (!p.every(v => inside(v, shell)))
        errors.push(`${t.name} · unidade ${u.name} fora da lâmina`);
    if (overlaps(p, core) || overlaps(p, corridor))
        errors.push(`${t.name} · unidade ${u.name} invade circulação`);
    for (let j = i + 1; j < us.length; j++)
        if (overlaps(p, rectangle(us[j].x, us[j].y, us[j].width, us[j].depth)))
            errors.push(`${t.name} · unidades ${u.name}/${us[j].name} sobrepostas`);
} return errors; }
export function garagePolygon(s: Scenario) { const b = bounds(s.terrain.points); return rectangle((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, s.building.garageWidth, s.building.garageDepth); }
export function parkingConflicts(s: Scenario) { const issues: string[] = [], poly = garagePolygon(s), all = s.building.parking; for (let i = 0; i < all.length; i++) {
    const a = all[i], p = rectangle(a.x, a.y, a.width, a.depth, a.rotation);
    if (!p.every(v => inside(v, s.terrain.points) && inside(v, poly)))
        issues.push(`Vaga ${i + 1} fora da garagem ou lote`);
    for (let j = i + 1; j < all.length; j++)
        if (a.floor === all[j].floor && overlaps(p, rectangle(all[j].x, all[j].y, all[j].width, all[j].depth, all[j].rotation)))
            issues.push(`Vagas ${i + 1}/${j + 1} sobrepostas`);
} return issues; }
export function autoParking(s: Scenario): Parking[] { const box = bounds(garagePolygon(s)), centerY = (box.minY + box.maxY) / 2, list: Parking[] = []; for (let floor = 1; floor <= s.building.garageFloors; floor++)
    for (const y of [centerY - 5.5, centerY + 5.5])
        for (let x = box.minX + 1.25; x <= box.maxX - 1.25; x += 2.5) {
            const p = rectangle(x, y, 2.5, 5);
            if (p.every(v => inside(v, s.terrain.points) && inside(v, garagePolygon(s))))
                list.push({ id: crypto.randomUUID(), x, y, width: 2.5, depth: 5, rotation: 0, type: 'Comum', floor });
        } return list; }
