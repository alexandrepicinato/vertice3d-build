import type { Scenario, Point } from './types';
import { area, distance, envelope, footprint, projection } from './geometry';
import { number } from './types';
export function mapGeometry(s: Scenario) {
  const project = projection(s.terrain.origin);
  const geo = (p: Point) => project.toGeo(p) as [number, number];
  const polygon = (points: Point[], kind: string, height=0) => ({ type: 'Feature' as const, properties: { kind, height }, geometry: { type: 'Polygon' as const, coordinates: [[...points, points[0]].map(geo)] } });
  const features = [polygon(s.terrain.points, 'lote')];
  const buildable = envelope(s).points;
  if (buildable.length) features.push(polygon(buildable, 'envelope'));
  const all = [...s.terrain.points];
  const labels: { position: [number, number]; title: string; detail?: string; kind: 'tower' | 'edge' }[] = [];
  for (const t of s.building.towers) {
    const p = footprint(t, s.building.balcony); features.push(polygon(p, 'torre',s.building.groundHeight+s.building.floors*s.building.floorHeight)); all.push(...p);
    labels.push({ position: geo(t), title: t.name, detail: `${number(t.width, 1)} × ${number(t.depth, 1)} m · ${number(t.width * t.depth)} m²`, kind: 'tower' });
  }
  s.terrain.points.forEach((p, i) => {
    const q = s.terrain.points[(i + 1) % s.terrain.points.length];
    labels.push({ position: geo({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }), title: `${number(distance(p, q), 2)} m`, kind: 'edge' });
  });
  const coordinates = all.map(geo);
  const extent: [[number, number], [number, number]] = [
    [Math.min(...coordinates.map(p => p[0])), Math.min(...coordinates.map(p => p[1]))],
    [Math.max(...coordinates.map(p => p[0])), Math.max(...coordinates.map(p => p[1]))],
  ];
  return { data: { type: 'FeatureCollection' as const, features }, extent, labels, terrainArea: area(s.terrain.points), projectionArea: s.building.towers.reduce((sum, t) => sum + t.width * (t.depth + s.building.balcony * 2), 0) };
}
