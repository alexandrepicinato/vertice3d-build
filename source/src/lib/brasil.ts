import municipalities from '@/data/brasil-municipios.json';
import states from '@/data/brasil-estados.json';
export type BrazilCity = typeof municipalities[number];
export const cities: BrazilCity[] = municipalities;
export {states};
export const normalize = (value:string) => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('pt-BR').trim();
export const cityLabel = (city:BrazilCity) => `${city.name} / ${city.uf}`;
export function searchCities(query:string,uf='',region=''){
 const tokens=normalize(query).split(/\s+/).filter(Boolean);
 const allowed=region?new Set(states.filter(s=>s.region===region).map(s=>s.uf)):null;
 return cities.filter(c=>(!uf||c.uf===uf)&&(!allowed||allowed.has(c.uf))&&tokens.every(t=>normalize(`${c.name} ${c.uf} ${c.ibge}`).includes(t)));
}
export const citySource = (city:BrazilCity) => 'https://servicodados.ibge.gov.br/api/v3/malhas/municipios/'+city.ibge+'?formato=application/vnd.geo%2Bjson&qualidade=minima';
