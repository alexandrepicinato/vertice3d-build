'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Scenario } from '@/lib/types';
import {buildSimulationModel,type SimulationView} from '@/lib/simulation-model';
import { bounds } from '@/lib/geometry';
import { buildModel, disposeModel, type Layers } from '@/lib/model';
export type SceneHandle = {
    capture: () => string | null;
    view: (v: string) => void;
    zoom: (factor: number) => void;
    glb: () => Promise<ArrayBuffer>;
};
export default forwardRef<SceneHandle, {
    scenario: Scenario;
    layers: Layers;
    cut: number | null;
    selectedFloor: number;
    onFloor: (n: number) => void;
    dark: boolean;
    massing?: boolean;
    simulation?: SimulationView;
    onUnit?: (key:string)=>void;
}>(function Scene3D({ scenario: s, layers, cut, selectedFloor, onFloor, dark, massing=false, simulation, onUnit }, ref) {
    const host = useRef<HTMLDivElement>(null), runtime = useRef<{
        renderer: THREE.WebGLRenderer;
        scene: THREE.Scene;
        camera: THREE.PerspectiveCamera;
        controls: OrbitControls;
        model: THREE.Group;
    } | null>(null), [error, setError] = useState('');
    const floorHandler = useRef(onFloor);
    floorHandler.current = onFloor;
    const unitHandler=useRef(onUnit);unitHandler.current=onUnit;
    useImperativeHandle(ref, () => ({ capture: () => { const r = runtime.current; if (!r)
            return null; r.renderer.render(r.scene, r.camera); return r.renderer.domElement.toDataURL('image/png'); }, view: v => { const r = runtime.current; if (!r)
            return; if(v==='fit'){const box=new THREE.Box3().setFromObject(r.model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),radius=size.length()/2;const dist=radius/Math.sin(r.camera.fov*Math.PI/360)*Math.max(1,1/r.camera.aspect)*1.05;const direction=r.camera.position.clone().sub(r.controls.target).normalize();r.controls.target.copy(center);r.camera.position.copy(center).add(direction.multiplyScalar(dist));r.controls.update();return;}
            const target = r.controls.target.clone(), distance = r.camera.position.distanceTo(target); const vector = v === 'top' ? new THREE.Vector3(0, 1, .001) : v === 'front' ? new THREE.Vector3(0, .05, 1) : v === 'side' ? new THREE.Vector3(1, .05, 0) : new THREE.Vector3(1, .7, 1); r.camera.position.copy(target).add(vector.normalize().multiplyScalar(distance)); r.controls.update(); }, zoom: factor => { const r = runtime.current; if (r) {
            r.camera.position.sub(r.controls.target).multiplyScalar(factor).add(r.controls.target);
            r.controls.update();
        } }, glb: async () => { const r = runtime.current; if (!r)
            throw Error('Modelo 3D indisponível.'); await r.model.userData.modelsReady; const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'); return await new GLTFExporter().parseAsync(r.model, { binary: true }) as ArrayBuffer; } }), []);
    useEffect(() => {
        if (!host.current)
            return;
        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
        }
        catch {
            setError('WebGL indisponível neste dispositivo. Use as plantas 2D para continuar o estudo.');
            return;
        }
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.localClippingEnabled = true;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.3;
        host.current.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#ecebe5');
        const camera = new THREE.PerspectiveCamera(36, 1, .1, 2000);
        const box = bounds(s.terrain.points), size = Math.max(box.maxX - box.minX, box.maxY - box.minY, s.building.floors * s.building.floorHeight);
        camera.position.set(size * 1.5, size * 1.1, size * 1.6);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, size * .3, 0);
        controls.enableDamping = true;
        controls.minDistance = 8;
        controls.maxDistance = 700;
        controls.maxPolarAngle = Math.PI * .55;
        controls.update();
        scene.add(new THREE.HemisphereLight('#fff9ee', '#a0a399', 2.7));
        const sun = new THREE.DirectionalLight('#fff3dc', 3.4);
        sun.position.set(-60, 110, 40);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, far: 400 });
        sun.shadow.bias = -.0004;
        scene.add(sun);
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: .13 }));
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = -.65;
        plane.receiveShadow = true;
        scene.add(plane);
        const grid = new THREE.GridHelper(300, 60, '#c7c9c0', '#dedfd5');
        grid.position.y = -.7;
        scene.add(grid);
        const model = simulation?buildSimulationModel(s,simulation):buildModel(s, layers, cut, selectedFloor,massing);
        scene.add(model);
        runtime.current = { renderer, scene, camera, controls, model };
        let frame = 0;
        const draw = () => { frame = requestAnimationFrame(draw); controls.update(); renderer.render(scene, camera); };
        draw();
        const resize = new ResizeObserver(() => { if (!host.current)
            return; const { width, height } = host.current.getBoundingClientRect(); if (width && height) {
            renderer.setSize(width, height);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        } });
        resize.observe(host.current);
        let start = { x: 0, y: 0 };
        const down = (e: PointerEvent) => { start = { x: e.clientX, y: e.clientY }; };
        const up = (e: PointerEvent) => { if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)
            return; const rect = renderer.domElement.getBoundingClientRect(), p = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(p, camera); const hits = ray.intersectObject(runtime.current!.model, true); const sale=hits.find(h=>h.object.userData.salesKey)?.object.userData.salesKey;if(sale){unitHandler.current?.(sale);return;}const floor = hits.find(h => h.object.userData.floor)?.object.userData.floor; if (floor)
            floorHandler.current(floor); };
        renderer.domElement.addEventListener('pointerdown', down);
        renderer.domElement.addEventListener('pointerup', up);
        return () => { cancelAnimationFrame(frame); resize.disconnect(); controls.dispose(); disposeModel(runtime.current?.model ?? model); renderer.dispose(); renderer.domElement.remove(); runtime.current = null; };
        // The camera persists during parameter updates; the model is replaced below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    useEffect(() => { const r = runtime.current; if (!r)
        return; const next = simulation?buildSimulationModel(s,simulation):buildModel(s, layers, cut, selectedFloor,massing); r.scene.remove(r.model); disposeModel(r.model); r.scene.add(next); r.model = next; r.scene.background = new THREE.Color(dark ? '#242b2c' : '#ecebe5'); }, [s, layers, cut, selectedFloor, dark,massing,simulation]);
    useEffect(()=>{const r=runtime.current;if(!r||!simulation)return;const b=new THREE.Box3().setFromObject(r.model),center=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3());const dist=Math.max(4,size.length()/2/Math.sin(r.camera.fov*Math.PI/360)*Math.max(1,1/r.camera.aspect)*1.12);r.controls.minDistance=simulation.mode==='interior'?1:8;r.controls.target.copy(center);r.camera.position.copy(center).add(new THREE.Vector3(1,.85,1).normalize().multiplyScalar(dist));r.controls.update();},[simulation?.mode,simulation?.towerId,simulation?.mode==='interior'?simulation?.selectedKey:null]);
    return <div className="scene-host" ref={host}>{error && <div className="empty-view">{error}</div>}</div>;
});
