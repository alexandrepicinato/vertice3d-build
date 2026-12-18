import type {Market} from './analysis-types';
export function marketStats(market:Market|undefined,kind:'sale'|'rent'){
 const matching=(market?.comparables??[]).filter(c=>c.kind===kind&&c.area>0&&c.price>0&&c.date&&c.city.trim()&&(c.url||c.notes.trim())),values=matching.map(c=>c.price/c.area).sort((a,b)=>a-b),n=values.length;
 return {count:n,median:n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null,min:n?values[0]:null,max:n?values[n-1]:null};
}
export function parseCostCSV(text:string){
 if(text.length>1000000)throw Error('CSV excede 1 MB.');const clean=text.replace(/^\uFEFF/,''),first=clean.split(/\r?\n/)[0],sep=first.includes(';')?';':first.includes('\t')?'\t':',';const rows:string[][]=[];let row:string[]=[],cell='',quote=false;
 for(let i=0;i<clean.length;i++){const c=clean[i];if(c==='"'){if(quote&&clean[i+1]==='"'){cell+='"';i++}else quote=!quote}else if(!quote&&c===sep){row.push(cell);cell=''}else if(!quote&&(c==='\n'||c==='\r')){if(c==='\r'&&clean[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell=''}else cell+=c}
 if(quote)throw Error('Aspas não fechadas no CSV.');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(rows.length>1001)throw Error('Importe até 1.000 referências.');const header=rows.shift()?.map(v=>v.trim().toLowerCase())??[],required=['uf','mes','fonte','residencial_m2','garagem_m2','terreo_m2','lazer_m2'];if(required.some(k=>!header.includes(k)))throw Error('Cabeçalho esperado: '+required.join(';'));
 return rows.map((cells,i)=>{const v=Object.fromEntries(header.map((k,j)=>[k,cells[j]?.trim()??'']));const num=(k:string)=>{const raw=v[k];return Number(raw.includes(',')?raw.replaceAll('.','').replace(',','.'):raw)};if(!/^[A-Z]{2}$/.test(v.uf)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.mes)||!v.fonte)throw Error('Revise UF, mês e fonte na linha '+(i+2));const values={residentialCost:num('residencial_m2'),garageCost:num('garagem_m2'),groundCost:num('terreo_m2'),leisureCost:num('lazer_m2')};if(Object.values(values).some(n=>!Number.isFinite(n)||n<100||n>30000))throw Error('Custo fora de 100 a 30.000 R$/m² na linha '+(i+2));return {uf:v.uf,month:v.mes,source:v.fonte,values};});
}
