import { drawingConflicts } from './drawing';
import type { Scenario } from './types';
import { area, perimeter, envelope, footprint, inside, overlaps, units, unitConflicts, parkingConflicts, garagePolygon, validatePolygon } from './geometry';
export function calculate(s: Scenario) {
    const b = s.building, f = s.finance, landArea = area(s.terrain.points), env = envelope(s), resFoot = b.towers.reduce((a, t) => a + t.width * t.depth, 0), balconyFloor = b.towers.reduce((a, t) => a + 2 * t.width * b.balcony, 0), residential = resFoot * b.floors, balconies = balconyFloor * b.floors, ground = resFoot, garage = b.garageFloors * b.garageWidth * b.garageDepth, leisure = b.leisureArea;
    const privateInterior = b.towers.reduce((a, t) => a + units(s, t).reduce((v, u) => v + u.width * u.depth, 0), 0) * b.floors;
    const sellable = privateInterior + balconies, total = residential + balconies + ground + garage + leisure, common = total - sellable, computable = residential + ground + (s.urban.balconyComputable ? balconies : 0) + (s.urban.garageComputable ? garage : 0) + leisure, nonComputable = total - computable, occupancy = (resFoot + balconyFloor) / landArea * 100, ca = computable / landArea, unitCount = b.towers.reduce((count,t)=>count+units(s,t).length*b.floors,0), height = b.groundHeight + b.floors * b.floorHeight, parkingEstimated = Math.floor(garage / 30), parkingDrawn = b.parking.filter(x => x.floor <= b.garageFloors).length, parkingRequired = Math.ceil(unitCount * s.urban.parkingPerUnit), efficiency = sellable / total * 100;
    const vgv = sellable * f.salePerM2, construction = (residential + balconies) * f.residentialCost + garage * f.garageCost + ground * f.groundCost + leisure * f.leisureCost, projects = construction * f.projects / 100, contingency = construction * f.contingency / 100, commercial = vgv * f.selling / 100, taxes = vgv * f.tax / 100, totalCost = construction + f.land + projects + contingency + commercial + taxes + f.other, result = vgv - totalCost, margin = vgv ? result / vgv * 100 : 0, returnOnCost = totalCost ? result / totalCost * 100 : 0;
    const alerts: {
        type: 'error' | 'warning';
        text: string;
    }[] = [];
    const add = (text: string, type: 'error' | 'warning' = 'warning') => alerts.push({ type, text });
    if(!s.terrain.edgeTypes.includes('Frente'))add('Marque pelo menos uma frente do lote para aplicar e revisar o recuo frontal.','error');
    if (env.error)
        add(env.error, 'error');
    if (occupancy > s.urban.maxOccupancy)
        add('Taxa de ocupação excede o limite informado.', 'error');
    if (ca > s.urban.maxCA)
        add('Coeficiente de aproveitamento excede o limite.', 'error');
    if (height > s.urban.maxHeight)
        add('Altura excede o limite informado.', 'error');
    if (b.floors + 1 > s.urban.maxFloors)
        add('Pavimentos (tipo + térreo) excedem o limite.', 'error');
    if (b.permeableArea / landArea * 100 < s.urban.minPermeable)
        add('Área permeável declarada abaixo do mínimo.');
    if (b.permeableArea > landArea - (resFoot + balconyFloor))
        add('Área permeável declarada excede o espaço livre projetado.', 'error');
    for (let i = 0; i < b.towers.length; i++) {
        const t = b.towers[i], p = footprint(t, b.balcony);
        if(t.width<=b.coreWidth||t.depth<=b.corridor||t.depth<b.coreDepth)add(`${t.name}: núcleo ou corredor incompatível com a lâmina. Ajuste as dimensões para distribuir unidades.`, 'error');
        if (env.points.length && !p.every(v => inside(v, env.points)))
            add(`${t.name} invade os recuos do envelope.`, 'error');
        for (let j = i + 1; j < b.towers.length; j++)
            if (overlaps(p, footprint(b.towers[j], b.balcony)))
                add(`${t.name} e ${b.towers[j].name} se sobrepõem.`, 'error');
        for (const e of unitConflicts(s, t))
            add(e, 'error');
    }
    if (b.garageFloors>0&&!garagePolygon(s).every(v => inside(v, s.terrain.points)))
        add('Projeção da garagem fora do terreno.', 'error');
    if(b.parking.some(p=>p.floor>b.garageFloors))add('Há vagas em subsolos removidos; elas não entram na contagem.');
    for (const e of parkingConflicts(s).slice(0, 12))
        add(e, 'error');
    if (parkingEstimated < parkingRequired)
        add('Capacidade estimada de vagas inferior à exigência informada.');
    if (b.parking.length && parkingDrawn < parkingRequired)add('Quantidade de vagas desenhadas inferior à exigência informada.');
    if (!b.parking.length)
        add('Vagas estimadas por 30 m²/vaga; distribua para verificar a geometria.');
    else
        add('Vagas desenhadas: colisões e perímetro verificados. Rampas, giro e acessibilidade pendentes.');
    for(const message of drawingConflicts(s))add(message,'error');
    if (privateInterior > residential)
        add('Área privativa inválida: revise a distribuição das unidades.', 'error');
    return { landArea, perimeter: perimeter(s.terrain.points), envelopeArea: area(env.points), residential, balconies, ground, garage, leisure, total, sellable, privateInterior, common, computable, nonComputable, occupancy, ca, unitCount, height, parkingEstimated, parkingDrawn, parkingRequired, efficiency, vgv, construction, projects, contingency, commercial, taxes, totalCost, result, margin, returnOnCost, alerts, valid: !validatePolygon(s.terrain.points) && !alerts.some(a => a.type === 'error') };
}
export function sensitivity(s: Scenario, priceDelta: number, costDelta: number) { const c = calculate(s), revenue = c.vgv * (1 + priceDelta / 100), construction = c.construction * (1 + costDelta / 100), cost = construction * (1 + (s.finance.projects + s.finance.contingency) / 100) + s.finance.land + s.finance.other + revenue * (s.finance.selling + s.finance.tax) / 100; return { result: revenue - cost, margin: (revenue - cost) / revenue * 100 }; }
export const formulas = [['Área construída', 'residencial + varandas + térreo + subsolos + lazer (adicional na cobertura)'], ['Área vendável', 'soma dos retângulos privativos + varandas, em todos os pavimentos tipo'], ['Área comum', 'área construída − área vendável'], ['Área computável', 'residencial + térreo + lazer + varandas/subsolos quando marcados'], ['Taxa de ocupação', 'soma das projeções das torres com varandas ÷ área do lote × 100; sobreposições invalidam o resultado'], ['Coeficiente de aproveitamento', 'área computável ÷ área do lote'], ['Eficiência', 'área vendável ÷ área construída × 100'], ['Vagas estimadas', 'piso(área total de subsolos ÷ 30 m²/vaga), incluindo circulação estimada'], ['VGV', 'área privativa vendável × preço por m²'], ['Custo de obra', 'Σ área por uso × custo por m² do uso'], ['Despesas', 'comerciais e tributos sobre VGV; projetos e contingência sobre custo de obra; outras em valor fixo'], ['Resultado', 'VGV − obra − terreno − despesas'], ['Margem sobre receita', 'resultado ÷ VGV × 100'], ['Retorno sobre custo', 'resultado ÷ custo total × 100']];
