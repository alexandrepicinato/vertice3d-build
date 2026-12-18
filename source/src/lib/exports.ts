import type { Study, Scenario } from './types';
import { calculate } from './engine';
import { projection, units } from './geometry';
import { number } from './types';
export function download(data: Blob | string, filename: string, type = 'text/plain') { const blob = typeof data === 'string' ? new Blob([data], { type }) : data, url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 3000); }
export const exportJSON = (s: Study) => download(JSON.stringify({ format: 'vertice-study', version: 1, study: s }, null, 2), 'vertice-estudo.json', 'application/json');
export function geoJSON(s: Scenario) { const p = projection(s.terrain.origin), coords = s.terrain.points.map(p.toGeo); return { type: 'Feature', properties: { name: s.name, address: s.terrain.address, edgeTypes: s.terrain.edgeTypes, origin: s.terrain.origin }, geometry: { type: 'Polygon', coordinates: [[...coords, coords[0]]] } }; }
export const exportGeo = (s: Scenario) => download(JSON.stringify(geoJSON(s), null, 2), 'vertice-terreno.geojson', 'application/geo+json');
const csv = (rows: (string | number)[][]) => '\ufeff' + rows.map(row => row.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';')).join('\r\n');
export function exportCSV(s: Scenario) { const c = calculate(s); const labels: Record<string, string> = { landArea: 'Área do terreno (m²)', total: 'Área construída (m²)', computable: 'Área computável (m²)', nonComputable: 'Área não computável (m²)', sellable: 'Área vendável (m²)', common: 'Área comum (m²)', unitCount: 'Unidades', parkingEstimated: 'Vagas estimadas (não validadas)', parkingDrawn: 'Vagas desenhadas', occupancy: 'Taxa de ocupação (%)', ca: 'Coeficiente de aproveitamento', efficiency: 'Eficiência (%)',vgv:'VGV estimado (R$)',construction:'Custo direto da obra (R$)',projects:'Projetos (R$)',contingency:'Contingência (R$)',commercial:'Comerciais (R$)',taxes:'Tributos (R$)',totalCost:'Custo total (R$)',result:'Resultado estimado (R$)',margin:'Margem sobre receita (%)',returnOnCost:'Retorno sobre custo (%)' }; download(csv([['Indicador', 'Valor'], ...Object.entries(labels).map(([k, v]) => [v, number(c[k as keyof typeof c] as number, 2)]), ['Custo do terreno (R$)',number(s.finance.land,2)],['Outras despesas (R$)',number(s.finance.other,2)],['Premissas', s.urban.source], ['Aviso', 'Estudo conceitual, sem aprovação legal automática']]), 'vertice-indicadores.csv', 'text/csv;charset=utf-8'); }
export function exportUnitsCSV(s: Scenario) { const rows: (string | number)[][] = [['Torre', 'Pavimento', 'Unidade', 'Área interior (m²)', 'Varanda média alocada (m²)']]; for (const t of s.building.towers)
    for (let f = 1; f <= s.building.floors; f++)
        for (const u of units(s, t))
            rows.push([t.name, f, `${f}${u.name}`, number(u.width * u.depth, 2), number(2 * t.width * s.building.balcony / s.building.unitsPerFloor, 2)]); download(csv(rows), 'vertice-unidades.csv', 'text/csv;charset=utf-8'); }
export async function svgPNG() { const el = document.querySelector('#main-plan'); if (!el)
    throw Error('Abra uma planta 2D para exportar.'); const clone = el.cloneNode(true) as SVGSVGElement; const styles = getComputedStyle(document.documentElement); const colors: Record<string, string> = { '--canvas': '#f1f0e9', '--grid': '#d6d8ce', '--muted': '#747b70', '--panel': '#ffffff', '--land-fill': '#dbe2cc' }; let str = new XMLSerializer().serializeToString(clone); for (const k of Object.keys(colors))
    str = str.replaceAll(`var(${k})`, styles.getPropertyValue(k).trim() || colors[k]); const url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' })); try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1800;
    canvas.height = 1400;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f1f0e9';
    ctx.fillRect(0, 0, 1800, 1400);
    ctx.drawImage(img, 0, 0, 1800, 1400);
    return canvas.toDataURL('image/png');
}
finally {
    URL.revokeObjectURL(url);
} }
export function downloadDataURL(url: string, name: string) { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
