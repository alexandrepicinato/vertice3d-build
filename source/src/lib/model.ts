import * as THREE from 'three';
import {appendMapModels} from './model-assets';
import { wallPieces } from './drawing';
import type { Scenario, Point } from './types';
import { bounds, envelope, inside, footprint, units } from './geometry';
export type Layers = {
    terrain: boolean;
    envelope: boolean;
    building: boolean;
    garage: boolean;
    landscape: boolean;
};
export const defaultLayers: Layers = { terrain: true, envelope: true, building: true, garage: false, landscape: true };
export function buildModel(s: Scenario, layers = defaultLayers, cut: number | null = null, selectedFloor = 0, massing=false) {
    const root = new THREE.Group();
    root.name = 'Vértice — modelo conceitual';
    const b = s.building, box = bounds(s.terrain.points), cx = (box.minX + box.maxX) / 2, cy = (box.minY + box.maxY) / 2;
    const clip = cut === null ? [] : [new THREE.Plane(new THREE.Vector3(0, -1, 0), cut)];
    const mat = (color: string, opacity = 1, clipped = true) => new THREE.MeshStandardMaterial({ color, roughness: .7, metalness: .08, transparent: opacity < 1, opacity, clippingPlanes: clipped ? clip : [], side: THREE.DoubleSide });
    const slab = mat(s.visual?.slab??'#e9e2d4'), wall = mat(s.visual?.facade??'#c8c5b7'), glass = mat(massing?'#dc9d75':s.visual?.glass??'#7eaaa5', massing?.18:.8), accent = mat(massing?'#963b47':'#bf704c'), ground = mat('#d7cec0'), green = mat('#7d9472', 1, false), white = mat('#f4efe5'), highlight = mat('#f17e48');
    const mesh = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, parent: THREE.Object3D = root) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
    const polygon = (p: Point[], y: number, m: THREE.Material) => { if (p.length < 3)
        return; const shape = new THREE.Shape(p.map(v => new THREE.Vector2(v.x - cx, v.y - cy))); const o = new THREE.Mesh(new THREE.ShapeGeometry(shape), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; root.add(o); };
    const line = (p: Point[], y: number, color: string) => { if (p.length < 2)
        return; const pts = [...p, p[0]].map(v => new THREE.Vector3(v.x - cx, y, -(v.y - cy))); const g = new THREE.BufferGeometry().setFromPoints(pts); root.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: .7 }))); };
    if (layers.terrain) {
        polygon(s.terrain.points, 0, mat('#c9d0b8', massing?.25:1, false));
        line(s.terrain.points, .12, '#c56d3c');
        const pad = mesh(box.maxX - box.minX + 2, .45, box.maxY - box.minY + 2, 0, -.3, 0, mat('#d7d5c9', 1, false));
        pad.castShadow = false;
    }
    if (layers.envelope) {
        const e = envelope(s);
        line(e.points, .18, '#d88d5b');
        if (e.points.length) {
            const max = s.urban.maxHeight;
            const points = e.points.flatMap(p => [new THREE.Vector3(p.x - cx, .1, -(p.y - cy)), new THREE.Vector3(p.x - cx, max, -(p.y - cy))]);
            root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineDashedMaterial({ color: '#d3a484', transparent: true, opacity: .23, dashSize: 1, gapSize: 1 })));
        }
    }
    if (layers.garage)
        for (let i = 1; i <= b.garageFloors; i++) {
            mesh(b.garageWidth, .25, b.garageDepth, 0, -i * 3, 0, mat('#a1a5b0', .5));
            for (const p of b.parking.filter(v => v.floor === i)) {
                const r = mesh(p.width, .08, p.depth, p.x - cx, -i * 3 + .2, -(p.y - cy), mat(p.type === 'Acessível' ? '#6496cb' : '#d7ac72'));
                r.rotation.y = p.rotation * Math.PI / 180;
            }
        }
    if (layers.building)
        for (const t of b.towers) {
            const group = new THREE.Group();
            group.name = t.name;
            group.position.set(t.x - cx, 0, -(t.y - cy));
            group.rotation.y = t.rotation * Math.PI / 180;
            root.add(group);
            mesh(t.width, .35, t.depth, 0, .25, 0, ground, group);
            mesh(t.width - .8, b.groundHeight - .5, t.depth - .8, 0, b.groundHeight / 2, 0, glass, group);
            mesh(b.coreWidth, b.groundHeight, b.coreDepth, 0, b.groundHeight / 2, 0, accent, group);
            for (let f = 1; f <= b.floors; f++) {
                const base = b.groundHeight + (f - 1) * b.floorHeight;
                const selected = f === selectedFloor;
                const floorMat = selected ? highlight : slab;
                const o = mesh(t.width, .21, t.depth + b.balcony * 2, 0, base, 0, floorMat, group);
                o.userData = { floor: f, tower: t.id };
                if(massing){const edges=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry),new THREE.LineBasicMaterial({color:'#fff5e5',clippingPlanes:clip}));edges.position.copy(o.position);group.add(edges);}
                const g = mesh(t.width - .65, b.floorHeight - .24, t.depth - .65, 0, base + b.floorHeight / 2, 0, glass, group);
                g.userData = o.userData;
                for (const z of (massing?[]:[-1, 1])) {
                    if (b.balcony > 0) {
                        mesh(t.width, 1.05, .08, 0, base + .7, z * (t.depth / 2 + b.balcony - .08), glass, group);
                        mesh(t.width, .08, .09, 0, base + 1.25, z * (t.depth / 2 + b.balcony - .08), white, group);
                    }
                    for (let x = -t.width / 2 + .35; x < t.width / 2; x += t.width / 4)
                        mesh(.22, b.floorHeight, .28, x, base + b.floorHeight / 2, z * (t.depth / 2), wall, group);
                }
                for (const u of units(s, t)) {
                    const material = selected ? mat('#e8ad79', massing?.3:.8) : mat(massing?'#dd9a72':'#c8d1c0', massing?.12:.7);
                    const block = mesh(u.width - .12, b.floorHeight - .3, u.depth - .12, u.x, base + b.floorHeight / 2, -u.y, material, group);
                    block.userData = { floor: f, tower: t.id, unit: u.id };
                    if (cut !== null && cut >= base && cut <= base + b.floorHeight)
                        mesh(u.width - .12, .025, u.depth - .12, u.x, cut - .02, -u.y, material, group);
                }
                mesh(b.coreWidth, b.floorHeight, b.coreDepth, 0, base + b.floorHeight / 2, 0, accent, group);
                if (cut !== null && cut >= base && cut <= base + b.floorHeight)
                    mesh(b.coreWidth, .025, b.coreDepth, 0, cut - .02, 0, accent, group);
            }
            for (const d of b.drawings.filter(d => d.towerId === t.id)) {
                const base = b.groundHeight + (d.floor - 1) * b.floorHeight;
                if (d.type === 'wall') {
                    const length=Math.hypot(d.x2-d.x,d.y2-d.y);for(const piece of wallPieces(d,b.drawings,Math.min(2.8,b.floorHeight-.21))){const center=(piece.start+piece.end)/2,o=mesh(piece.end-piece.start,piece.top-piece.bottom,.15,d.x+(d.x2-d.x)*center/length,base+(piece.top+piece.bottom)/2,-(d.y+(d.y2-d.y)*center/length),white,group);o.rotation.y=Math.atan2(d.y2-d.y,d.x2-d.x);}
                }else if(d.type==='window'){const length=Math.hypot(d.x2-d.x,d.y2-d.y),o=mesh(length,1.2,.06,(d.x+d.x2)/2,base+1.6,-(d.y+d.y2)/2,glass,group);o.rotation.y=Math.atan2(d.y2-d.y,d.x2-d.x);
                }
                else if (d.type === 'rectangle') {
                    mesh(Math.abs(d.x2 - d.x), .7, Math.abs(d.y2 - d.y), (d.x + d.x2) / 2, base + .4, -(d.y + d.y2) / 2, wall, group);
                }
            }
            const roof = b.groundHeight + b.floors * b.floorHeight;
            mesh(t.width + .4, .35, t.depth + b.balcony * 2 + .4, 0, roof, 0, white, group);
            const leisure = Math.min(b.leisureArea / b.towers.length, t.width * t.depth * .6);
            if (leisure > 0) {
                const pw = Math.min(t.width - 3, Math.sqrt(leisure * .6)), pd = Math.min(t.depth - 3, leisure / pw);
                mesh(pw, .3, pd, 0, roof + .3, 0, mat('#739e9b'), group);
                for (let j = 0; j < 5; j++)
                    mesh(.18, .2, 4, -t.width / 2 + 1 + j * .8, roof + 2.5, 3, white, group);
            }
        }
    if (layers.landscape && b.permeableArea > 0) {
        let count = 0;
        for (let x = box.minX + 2; x < box.maxX; x += 4.7)
            for (let y = box.minY + 2; y < box.maxY; y += 7.1) {
                if (count > 45)
                    break;
                const p = { x, y };
                if (!inside(p, s.terrain.points) || b.towers.some(t => inside(p, footprint({ ...t, width: t.width + 4, depth: t.depth + 4 }, b.balcony))))
                    continue;
                count++;
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .17, 1.6, 6), mat('#8d7f66', 1, false));
                trunk.position.set(x - cx, .8, -(y - cy));
                root.add(trunk);
                const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35 + (count % 3) * .15, 1), green);
                tree.scale.y = 1.3;
                tree.position.set(x - cx, 2.4, -(y - cy));
                tree.castShadow = true;
                root.add(tree);
            }
    }
    appendMapModels(root,s);
    return root;
}
export function disposeModel(root: THREE.Object3D) { root.userData.disposed=true; const materials = new Set<THREE.Material>(); root.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.Sprite) {
    if ('geometry' in o) o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material])
        materials.add(m);
} }); materials.forEach(m => {const map=(m as THREE.MeshStandardMaterial).map;map?.dispose();m.dispose();}); }
