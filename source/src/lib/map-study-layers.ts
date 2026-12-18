import type { mapGeometry } from './map-geometry';

// Preserve municipal browsing views; the study remains available through explicit framing.
export function frameStudyInitially(city?: { id: string } | null) {
  return !city || city.id === 'chapeco';
}

type StudyData = ReturnType<typeof mapGeometry>['data'];
type Layer = { id: string; type: string; source: string; [key: string]: unknown };
export interface StudyMap {
  getSource(id: string): { setData(data: StudyData): void } | undefined;
  addSource(id: string, source: { type: string; data: StudyData }): void;
  getLayer(id: string): unknown;
  addLayer(layer: Layer): void;
  setLayoutProperty(id: string, property: string, value: string): void;
}
const ids = ['study-fill', 'study-line', 'study-envelope', 'study-mass'];
export function studyLayersReady(map: StudyMap) {
  return !!map.getSource('study') && ids.every(id => !!map.getLayer(id));
}

// Recover every layer independently: a source can survive a partial installation.
// Install the study before external municipal layers so they cannot prevent 3D.
export function syncStudyLayers(map: StudyMap, data: StudyData, extrude: boolean) {
  const source = map.getSource('study');
  if (source) source.setData(data);
  else map.addSource('study', { type: 'geojson', data });
  const layers: Layer[] = [
    { id: 'study-fill', type: 'fill', source: 'study', paint: { 'fill-color': ['match', ['get', 'kind'], 'lote', '#f5a16c', 'envelope', '#b0c6a0', '#709fa4'], 'fill-opacity': ['match', ['get', 'kind'], 'torre', .62, .14] } },
    { id: 'study-line', type: 'line', source: 'study', filter: ['!=', ['get', 'kind'], 'envelope'], paint: { 'line-color': ['match', ['get', 'kind'], 'lote', '#e47632', '#3b6d74'], 'line-width': ['match', ['get', 'kind'], 'lote', 3, 2] } },
    { id: 'study-envelope', type: 'line', source: 'study', filter: ['==', ['get', 'kind'], 'envelope'], paint: { 'line-color': '#708c5b', 'line-width': 2, 'line-dasharray': [3, 2] } },
    { id: 'study-mass', type: 'fill-extrusion', source: 'study', filter: ['==', ['get', 'kind'], 'torre'], layout: { visibility: extrude ? 'visible' : 'none' }, paint: { 'fill-extrusion-color': '#e1af82', 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': .92 } },
  ];
  for (const layer of layers) if (!map.getLayer(layer.id)) map.addLayer(layer);
  map.setLayoutProperty('study-mass', 'visibility', extrude ? 'visible' : 'none');
}
